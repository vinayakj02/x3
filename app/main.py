import os
import re
from contextlib import asynccontextmanager
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.gzip import GZipMiddleware
from starlette.types import Receive, Scope, Send

from app.auth import purge_expired_tokens
from app.db import init_db
from app.routers import auth, health, sessions, solves, sync

STATIC_DIR = Path(__file__).parent / "static"

DEV_ONLY_RE = re.compile(r"<!-- DEV_ONLY_BEGIN -->.*?<!-- DEV_ONLY_END -->", re.DOTALL)

MAX_REQUEST_BYTES = 10 * 1024 * 1024  # 10 MB

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
}

CONTENT_SECURITY_POLICY = (
    "default-src 'self'; "
    "script-src 'self' https://cdn.cubing.net 'wasm-unsafe-eval'; "
    "worker-src 'self' blob: https://cdn.cubing.net; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' https://fonts.gstatic.com; "
    "img-src 'self' data: https:; "
    "connect-src 'self' https:; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "form-action 'self'; "
    "frame-ancestors 'none'"
)


def configure_telemetry(app: FastAPI):
    console = os.environ.get("X3_OTEL_CONSOLE") == "1"
    traces_enabled = console or any(
        os.environ.get(name)
        for name in ("OTEL_EXPORTER_OTLP_ENDPOINT", "OTEL_EXPORTER_OTLP_TRACES_ENDPOINT")
    )
    metrics_enabled = console or any(
        os.environ.get(name)
        for name in ("OTEL_EXPORTER_OTLP_ENDPOINT", "OTEL_EXPORTER_OTLP_METRICS_ENDPOINT")
    )
    if not traces_enabled and not metrics_enabled:
        return None

    from opentelemetry import metrics, trace
    from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
    from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
    from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
    from opentelemetry.sdk.metrics import MeterProvider
    from opentelemetry.sdk.metrics.export import (
        ConsoleMetricExporter,
        PeriodicExportingMetricReader,
    )
    from opentelemetry.sdk.resources import Resource
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter

    resource = Resource.create({"service.name": "x3-api"})
    tracer_provider = None
    meter_provider = None
    if traces_enabled:
        span_exporter = ConsoleSpanExporter() if console else OTLPSpanExporter()
        tracer_provider = TracerProvider(resource=resource)
        tracer_provider.add_span_processor(BatchSpanProcessor(span_exporter))
        trace.set_tracer_provider(tracer_provider)
    if metrics_enabled:
        metric_exporter = ConsoleMetricExporter() if console else OTLPMetricExporter()
        metric_reader = PeriodicExportingMetricReader(metric_exporter)
        meter_provider = MeterProvider(resource=resource, metric_readers=[metric_reader])
        metrics.set_meter_provider(meter_provider)
    # OAuth callback query strings carry one-time codes; keep that route out of spans.
    FastAPIInstrumentor.instrument_app(app, excluded_urls=r"/api/auth/callback")
    return tracer_provider, meter_provider


@lru_cache(maxsize=2)
def _render_index(dev_mode: bool) -> str:
    html = (STATIC_DIR / "index.html").read_text(encoding="utf-8")
    if not dev_mode:
        html = DEV_ONLY_RE.sub("", html)
    return html


def render_index() -> str:
    return _render_index(os.environ.get("X3_DEV") == "1")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    purge_expired_tokens()
    try:
        yield
    finally:
        if telemetry_providers:
            tracer_provider, meter_provider = telemetry_providers
            if tracer_provider:
                tracer_provider.shutdown()
            if meter_provider:
                meter_provider.shutdown()


app = FastAPI(title="Cubetimer", lifespan=lifespan)
telemetry_providers = configure_telemetry(app)


class SmartGZipMiddleware(GZipMiddleware):
    """Compress API and text assets while skipping pre-compressed static files."""

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        path = scope.get("path", "")
        compressible = (
            path in {"/", "/index.html"}
            or path.startswith("/api/")
            or path.endswith((".html", ".css", ".js", ".svg", ".json"))
        )
        if scope["type"] == "http" and compressible:
            await super().__call__(scope, receive, send)
        else:
            await self.app(scope, receive, send)


app.add_middleware(SmartGZipMiddleware, minimum_size=1024, compresslevel=3)


@app.middleware("http")
async def limit_body_size(request: Request, call_next):
    length = request.headers.get("content-length")
    if length and length.isdigit() and int(length) > MAX_REQUEST_BYTES:
        return JSONResponse(
            {"detail": "request body too large"}, status_code=413
        )
    return await call_next(request)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    for name, value in SECURITY_HEADERS.items():
        response.headers.setdefault(name, value)
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
        return response
    ctype = response.headers.get("content-type", "")
    qs = request.url.query
    path = request.url.path
    is_asset = path.endswith(".css") or path.endswith(".js")
    if ctype.startswith("text/html"):
        # HTML must revalidate: new asset versions (?v=) only arrive via fresh HTML.
        response.headers.setdefault("Cache-Control", "no-cache")
    elif is_asset and "v=" in qs:
        # Versioned assets are immutable: version bumps bust the URL.
        response.headers.setdefault("Cache-Control", "public, max-age=31536000, immutable")
    else:
        # Unversioned static (favicon, fonts, images): short cache + etag revalidation.
        response.headers.setdefault("Cache-Control", "public, max-age=3600")
    if ctype.startswith("text/html"):
        response.headers.setdefault("Content-Security-Policy", CONTENT_SECURITY_POLICY)
    return response


app.include_router(auth.router)
app.include_router(health.router)
app.include_router(sessions.router)
app.include_router(solves.router)
app.include_router(sync.router)

app.add_api_route("/", lambda: HTMLResponse(render_index()), methods=["GET"], include_in_schema=False)
app.add_api_route("/index.html", lambda: HTMLResponse(render_index()), methods=["GET"], include_in_schema=False)

app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
