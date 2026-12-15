import os
import re
from contextlib import asynccontextmanager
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


def render_index() -> str:
    html = (STATIC_DIR / "index.html").read_text(encoding="utf-8")
    if os.environ.get("X3_DEV") != "1":
        html = DEV_ONLY_RE.sub("", html)
    return html


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    purge_expired_tokens()
    yield


app = FastAPI(title="Cubetimer", lifespan=lifespan)


class ApiGZipMiddleware(GZipMiddleware):
    """Compress API payloads while leaving already-compressed static files alone."""

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http" and scope.get("path", "").startswith("/api/"):
            await super().__call__(scope, receive, send)
        else:
            await self.app(scope, receive, send)


app.add_middleware(ApiGZipMiddleware, minimum_size=1024, compresslevel=3)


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
