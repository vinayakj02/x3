<div align="center">

# x3

**A speedcubing timer for the browser.**

[![live](https://img.shields.io/badge/x3-live_site-1e6fd9)](https://x3.vinayakj02.com)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[![x3 speedcubing timer demo](assets/demo.gif)](https://x3.vinayakj02.com)

</div>

Inspired by csTimer. Hold to start, WCA random-state scrambles, a few fun themes, and optional Google sign-in to sync your solves across devices.

## Features

- **Timer**: hold-to-start (keyboard or touch) with a stackmat-style arm and `+2` / `DNF` penalties
- **Scrambles**: WCA random-state scrambles via [cubing.js](https://js.cubing.net/cubing/), with an offline fallback
- **Sync**: fully local by default (your solves stay in the browser); sign in with Google to sync across devices
- **Themes**: a handful of fun ones, searchable

## Tech stack

vanilla HTML/CSS/JS (ES modules) · [cubing.js](https://js.cubing.net/cubing/) · [FastAPI](https://fastapi.tiangolo.com/) · SQLite via [SQLAlchemy 2.0](https://www.sqlalchemy.org/) + [Alembic](https://alembic.sqlalchemy.org/) · Docker

## Getting started

Run it locally, test, or set up Google sign-in for local dev: see [docs/README.md](docs/README.md).

## API benchmark

The read-only benchmark records client-observed latency percentiles and request rates,
and emits OpenTelemetry spans and metrics. Install its optional dependencies and run
against a local instance:

```sh
python3 -m pip install -r requirements-benchmark.txt
python3 scripts/benchmark_api.py --base-url http://localhost:8080
```

Without a token it measures `/api/health`. To include the authenticated session, sync,
solve-list, and stats endpoints, set `X3_BENCH_TOKEN` to a development bearer token.
Set `OTEL_EXPORTER_OTLP_ENDPOINT` to export telemetry to an OTLP HTTP collector; without
it, sampled spans and metrics are printed to stderr. Use a local or staging instance for
load runs. The script issues only GET requests. The app exports server-side FastAPI
traces and request metrics when `OTEL_EXPORTER_OTLP_ENDPOINT` is set; set the same
endpoint on the benchmark process to correlate client and server spans. For local
diagnostics, `X3_OTEL_CONSOLE=1` prints server telemetry to the app log.

## Credits

Scrambles and the 3D cube viewer are powered by [cubing.js](https://github.com/cubing/cubing.js/).

## License

[MIT](LICENSE) · Copyright (c) 2026 vinayakj02
