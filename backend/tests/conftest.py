import pytest

import main as backend


@pytest.fixture(autouse=True)
def clear_caches():
    backend._cache.clear()
    backend._explain_cache.clear()
    yield
    backend._cache.clear()
    backend._explain_cache.clear()
