"""Optional async SQLAlchemy connection for the staged Neon migration.

MongoDB remains the active application store until each router is migrated.
Set DATABASE_URL only in the target deployment environment; never commit secrets.
"""
from __future__ import annotations

import os
from contextlib import asynccontextmanager
from typing import AsyncIterator
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


def _async_database_url(raw: str) -> tuple[str, dict]:
    """Convert Neon PostgreSQL URLs to asyncpg URLs and enforce TLS."""
    parts = urlsplit(raw)
    scheme = parts.scheme
    if scheme in {"postgres", "postgresql"}:
        scheme = "postgresql+asyncpg"
    elif scheme != "postgresql+asyncpg":
        raise ValueError("DATABASE_URL precisa ser uma URL PostgreSQL do Neon")

    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    # asyncpg uses its ssl argument rather than libpq's sslmode/channel_binding URL parameters.
    query.pop("sslmode", None)
    query.pop("channel_binding", None)
    clean = urlunsplit((scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))
    return clean, {"ssl": "require"}


DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
engine = None
SessionLocal = None

if DATABASE_URL:
    normalized_url, connect_args = _async_database_url(DATABASE_URL)
    engine = create_async_engine(
        normalized_url,
        connect_args=connect_args,
        pool_pre_ping=True,
        pool_recycle=300,
    )
    SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def get_postgres_session() -> AsyncIterator[AsyncSession]:
    if SessionLocal is None:
        raise RuntimeError("DATABASE_URL não está configurada neste ambiente")
    async with SessionLocal() as session:
        yield session


async def check_postgres_connection() -> bool:
    if engine is None:
        return False
    from sqlalchemy import text

    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))
    return True


async def close_postgres() -> None:
    if engine is not None:
        await engine.dispose()
