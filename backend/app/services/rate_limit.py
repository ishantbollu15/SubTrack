import time
from collections import deque

from fastapi import HTTPException, status


class RateLimiter:
    """Sliding-window limiter kept in memory.

    Fine for a single server process. It resets when the server restarts
    and is not shared between several servers.
    """

    def __init__(self, max_events: int, window_seconds: int):
        self.max_events = max_events
        self.window = window_seconds
        self.events: dict[str, deque[float]] = {}

    def _recent(self, key: str, now: float) -> deque[float] | None:
        queue = self.events.get(key)
        if queue is None:
            return None
        while queue and now - queue[0] > self.window:
            queue.popleft()
        if not queue:
            del self.events[key]
            return None
        return queue

    def _sweep(self, now: float) -> None:
        for key in list(self.events):
            self._recent(key, now)

    def check(self, key: str) -> None:
        now = time.monotonic()
        queue = self._recent(key, now)
        if queue is not None and len(queue) >= self.max_events:
            retry_after = int(self.window - (now - queue[0])) + 1
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many attempts. Please try again later.",
                headers={"Retry-After": str(retry_after)},
            )

    def record(self, key: str) -> None:
        now = time.monotonic()
        if len(self.events) > 5000:
            self._sweep(now)
        queue = self._recent(key, now)
        if queue is None:
            queue = deque()
            self.events[key] = queue
        queue.append(now)

    def reset(self, key: str) -> None:
        self.events.pop(key, None)