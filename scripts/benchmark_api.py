#!/usr/bin/env python3
"""Read-only API load benchmark with OpenTelemetry spans and metrics."""

from __future__ import annotations

import argparse
import asyncio
import math
import os
import statistics
import sys
import time
from collections import Counter, defaultdict
from dataclasses import dataclass

import httpx


@dataclass(frozen=True)
class Target:
    route: str
    path: str


def percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    rank = max(0, math.ceil((p / 100) * len(ordered)) - 1)
    return ordered[rank]


async def get_targets(client: httpx.AsyncClient, token: str) -> list[Target]:
    targets = [Target("GET /api/health", "/api/health")]
    if not token:
        return targets

    response = await client.get("/api/sessions")
    response.raise_for_status()
    sessions = response.json()
    targets.extend(
        [
            Target("GET /api/sessions", "/api/sessions"),
            Target("GET /api/sync", "/api/sync"),
        ]
    )
    for session in sessions:
        client_id = session.get("client_id")
        if not client_id:
            continue
        targets.extend(
            [
                Target("GET /api/sessions/{id}/solves", f"/api/sessions/{client_id}/solves"),
                Target("GET /api/sessions/{id}/stats", f"/api/sessions/{client_id}/stats"),
            ]
        )
    return targets


async def benchmark(args: argparse.Namespace) -> int:
    try:
        from opentelemetry import metrics, trace
        from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
        from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
        from opentelemetry.sdk.metrics import MeterProvider
        from opentelemetry.sdk.metrics.export import (
            ConsoleMetricExporter,
            PeriodicExportingMetricReader,
        )
        from opentelemetry.sdk.resources import Resource
        from opentelemetry.sdk.trace import TracerProvider
        from opentelemetry.sdk.trace.export import (
            BatchSpanProcessor,
            ConsoleSpanExporter,
        )
        from opentelemetry.sdk.trace.sampling import TraceIdRatioBased
        from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator
    except ImportError as exc:
        print(
            "OpenTelemetry benchmark dependencies missing. Install with: "
            "python3 -m pip install -r requirements-benchmark.txt",
            file=sys.stderr,
        )
        raise SystemExit(2) from exc

    resource = Resource.create(
        {
            "service.name": "x3-api-benchmark",
            "service.version": "1",
            "deployment.environment.name": args.environment,
        }
    )
    otlp_endpoint = os.environ.get("OTEL_EXPORTER_OTLP_ENDPOINT")
    if otlp_endpoint:
        span_exporter = OTLPSpanExporter()
        metric_exporter = OTLPMetricExporter()
        print(f"Exporting OpenTelemetry to {otlp_endpoint}")
    else:
        span_exporter = ConsoleSpanExporter(out=sys.stderr)
        metric_exporter = ConsoleMetricExporter(out=sys.stderr)
        print("No OTLP endpoint set; exporting sampled spans and metrics to stderr.")

    tracer_provider = TracerProvider(
        resource=resource,
        sampler=TraceIdRatioBased(args.sample_rate),
    )
    tracer_provider.add_span_processor(BatchSpanProcessor(span_exporter))
    trace.set_tracer_provider(tracer_provider)
    metric_reader = PeriodicExportingMetricReader(
        metric_exporter,
        export_interval_millis=max(1000, min(5000, int(args.duration * 500))),
    )
    meter_provider = MeterProvider(resource=resource, metric_readers=[metric_reader])
    metrics.set_meter_provider(meter_provider)

    tracer = trace.get_tracer("x3.api.benchmark")
    propagator = TraceContextTextMapPropagator()
    meter = metrics.get_meter("x3.api.benchmark")
    request_count = meter.create_counter(
        "x3.benchmark.requests", unit="{request}", description="API requests issued"
    )
    request_duration = meter.create_histogram(
        "x3.benchmark.request.duration", unit="ms", description="Client-observed API latency"
    )

    headers = {"Authorization": f"Bearer {args.token}"} if args.token else {}
    limits = httpx.Limits(
        max_connections=max(args.concurrency, 1),
        max_keepalive_connections=max(args.concurrency, 1),
    )
    timeout = httpx.Timeout(args.timeout)
    results: dict[str, list[float]] = defaultdict(list)
    statuses: Counter[tuple[str, int]] = Counter()
    failures: Counter[str] = Counter()

    async with httpx.AsyncClient(
        base_url=args.base_url.rstrip("/"), headers=headers, timeout=timeout, limits=limits
    ) as client:
        targets = await get_targets(client, args.token)
        if args.route:
            targets = [target for target in targets if target.route == args.route]
            if not targets:
                raise SystemExit(f"No available route matched {args.route!r}")

        async def hit(target: Target, warmup: bool = False) -> None:
            started = time.perf_counter()
            status_code = 0
            error_name = ""
            with tracer.start_as_current_span(
                target.route,
                attributes={
                    "http.request.method": "GET",
                    "url.path": target.route.removeprefix("GET "),
                    "x3.benchmark.warmup": warmup,
                },
                record_exception=False,
            ) as span:
                try:
                    trace_headers: dict[str, str] = {}
                    propagator.inject(trace_headers)
                    response = await client.get(target.path, headers=trace_headers)
                    status_code = response.status_code
                    span.set_attribute("http.response.status_code", status_code)
                    if status_code >= 400:
                        span.set_status(trace.Status(trace.StatusCode.ERROR))
                        error_name = f"HTTP {status_code}"
                    elapsed = (time.perf_counter() - started) * 1000
                    if not warmup:
                        results[target.route].append(elapsed)
                        statuses[(target.route, status_code)] += 1
                        if error_name:
                            failures[target.route] += 1
                        request_count.add(1, {"http.route": target.route, "http.status_code": status_code})
                        request_duration.record(elapsed, {"http.route": target.route, "http.status_code": status_code})
                except Exception as exc:  # network/timeouts are benchmark outcomes
                    error_name = type(exc).__name__
                    span.set_attribute("error.type", error_name)
                    span.set_status(trace.Status(trace.StatusCode.ERROR, error_name))
                    if not warmup:
                        elapsed = (time.perf_counter() - started) * 1000
                        results[target.route].append(elapsed)
                        failures[target.route] += 1
                        request_count.add(1, {"http.route": target.route, "error.type": error_name})
                        request_duration.record(elapsed, {"http.route": target.route, "error.type": error_name})

        for i in range(args.warmup):
            await hit(targets[i % len(targets)], warmup=True)

        start = time.perf_counter()
        deadline = start + args.duration

        async def worker(worker_id: int) -> None:
            index = worker_id
            while time.perf_counter() < deadline:
                target = targets[index % len(targets)]
                await hit(target)
                index += args.concurrency

        await asyncio.gather(*(worker(i) for i in range(args.concurrency)))
        elapsed = time.perf_counter() - start

    total = sum(map(len, results.values()))
    print(f"\nAPI benchmark: {args.base_url} ({args.environment})")
    print(f"duration={elapsed:.2f}s concurrency={args.concurrency} requests={total} rps={total / elapsed:.2f}")
    print("route                                      count   p50 ms   p95 ms   p99 ms    max ms   errors")
    for route in sorted(results):
        values = results[route]
        print(
            f"{route:<42} {len(values):>5} {statistics.median(values):>8.2f} "
            f"{percentile(values, 95):>8.2f} {percentile(values, 99):>8.2f} "
            f"{max(values, default=0):>9.2f} {failures[route]:>7}"
        )
    if statuses:
        print("status codes:")
        for (route, status), count in sorted(statuses.items()):
            print(f"  {route}: {status} x {count}")

    meter_provider.force_flush(timeout_millis=5000)
    tracer_provider.force_flush(timeout_millis=5000)
    meter_provider.shutdown(timeout_millis=5000)
    tracer_provider.shutdown()
    return 1 if failures else 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=os.getenv("X3_BENCH_URL", "http://localhost:8080"))
    parser.add_argument("--token", default=os.getenv("X3_BENCH_TOKEN", ""), help="Bearer token; GET-only workload")
    parser.add_argument("--duration", type=float, default=15, help="Measured seconds")
    parser.add_argument("--concurrency", type=int, default=8)
    parser.add_argument("--warmup", type=int, default=5, help="Warmup requests, excluded from metrics")
    parser.add_argument("--timeout", type=float, default=5)
    parser.add_argument("--sample-rate", type=float, default=0.05, help="OpenTelemetry trace sampling ratio")
    parser.add_argument("--environment", default="local")
    parser.add_argument("--route", help="Benchmark one route label, e.g. 'GET /api/sync'")
    args = parser.parse_args()
    if args.duration <= 0 or args.concurrency <= 0 or args.warmup < 0:
        parser.error("duration and concurrency must be positive; warmup cannot be negative")
    if not 0 <= args.sample_rate <= 1:
        parser.error("sample-rate must be between 0 and 1")
    return args


if __name__ == "__main__":
    raise SystemExit(asyncio.run(benchmark(parse_args())))
