from __future__ import annotations

import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import SessionLocal, init_db
from app.routers import analyze, education, health, history
from app.seed_data import seed_database


# Simple in-memory sliding-window rate limiter per client IP for analysis endpoints
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Explainable Scam Inspector & Cyber Awareness Platform API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-Client-Token"],
)


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    # Rate limit POST analysis calls and prune stale IP buckets
    if request.method == "POST" and request.url.path.startswith("/api/analyze"):
        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        if len(_RATE_BUCKETS) > 1000:
            stale = [ip for ip, b in _RATE_BUCKETS.items() if not b or now - b[-1] > 60.0]
            for ip in stale:
                _RATE_BUCKETS.pop(ip, None)
        bucket = _RATE_BUCKETS[client_ip]
        while bucket and now - bucket[0] > 60.0:
            bucket.popleft()
        if len(bucket) >= settings.rate_limit_requests_per_minute:
            return JSONResponse(
                status_code=429,
                content={"detail": "Rate limit exceeded. Please wait a moment before running another inspection."},
            )
        bucket.append(now)

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


app.include_router(health.router)
app.include_router(analyze.router)
app.include_router(history.router)
app.include_router(education.router)
