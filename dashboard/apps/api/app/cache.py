"""Thread-safe, lightweight in-memory LRU & TTL cache for aggregate and analytics endpoints.

Invalidated upon ingestion commit so response data is always accurate while eliminating
redundant database queries during rapid page navigation or tab switching.
"""

import time
import functools
import threading
from typing import Any, Callable, Dict, Tuple

_cache: Dict[str, Tuple[float, Any]] = {}
_cache_lock = threading.Lock()
DEFAULT_TTL = 300  # 5 minutes in seconds


def get_cached_response(key: str, ttl_seconds: float = DEFAULT_TTL) -> Any | None:
    with _cache_lock:
        if key in _cache:
            timestamp, data = _cache[key]
            if time.time() - timestamp < ttl_seconds:
                return data
            del _cache[key]
    return None


def set_cached_response(key: str, data: Any) -> None:
    with _cache_lock:
        # Simple size cap at 1000 items
        if len(_cache) > 1000:
            _cache.clear()
        _cache[key] = (time.time(), data)


def invalidate_cache() -> None:
    """Clear all cached responses (e.g. after ingestion job commits new facts)."""
    with _cache_lock:
        _cache.clear()


def cache_endpoint(ttl_seconds: float = DEFAULT_TTL):
    """Decorator to cache API endpoint results based on positional and keyword arguments."""
    def decorator(func: Callable):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            # Extract common string representation of args/kwargs excluding DB session
            cache_args = [a for a in args if not hasattr(a, "execute")]
            cache_kwargs = {k: v for k, v in kwargs.items() if k != "db"}
            cache_key = f"{func.__module__}.{func.__name__}:{cache_args}:{cache_kwargs}"
            
            cached = get_cached_response(cache_key, ttl_seconds)
            if cached is not None:
                return cached
            
            result = func(*args, **kwargs)
            set_cached_response(cache_key, result)
            return result
        return wrapper
    return decorator
