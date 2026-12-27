"""Per-process sliding window. Use a shared store if running several instances."""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

_hits: dict[str, deque] = defaultdict(deque)


def limit(name: str, maximum: int, seconds: int):
    def check(request: Request):
        # Behind a proxy, start uvicorn with --proxy-headers and trusted --forwarded-allow-ips.
        key = f"{name}:{request.client.host if request.client else '?'}"
        now, hits = time.monotonic(), _hits[key]
        while hits and now - hits[0] > seconds:
            hits.popleft()
        if len(hits) >= maximum:
            raise HTTPException(429, "Too many attempts. Please try again in a few minutes.")
        hits.append(now)

    return check


def reset():
    _hits.clear()
