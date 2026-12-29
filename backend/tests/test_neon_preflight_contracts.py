from scripts.preflight_neon_migration import (
    _clean_database_url,
    _normalize_async_url,
)


def test_preflight_cleans_wrapped_database_url():
    assert _clean_database_url('  "postgresql://user:pass@example/neondb"  ') == (
        "postgresql://user:pass@example/neondb"
    )


def test_preflight_normalizes_neon_url_for_asyncpg():
    assert _normalize_async_url("postgres://user:pass@example/neondb") == (
        "postgresql+asyncpg://user:pass@example/neondb"
    )
    assert _normalize_async_url("postgresql://user:pass@example/neondb") == (
        "postgresql+asyncpg://user:pass@example/neondb"
    )
    assert _normalize_async_url("postgresql+psycopg://user:pass@example/neondb") == (
        "postgresql+asyncpg://user:pass@example/neondb"
    )
