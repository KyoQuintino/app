"""PostgreSQL repository for the AVKI ebook catalog.

Used by feature-flagged HTTP routes. Mongo remains the live source of truth
until a data copy, reconciliation, and end-to-end route tests are completed.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func, or_, select, update, delete
from sqlalchemy.ext.asyncio import AsyncSession

from models.postgres import EbookRow


# Explicit allowlists prevent arbitrary request keys from reaching SQLAlchemy.
CREATE_FIELDS = {
    "id", "title", "author", "category", "age_range", "synopsis", "description",
    "pages", "file_format", "price", "cover_url", "hotmart_url", "featured",
    "on_sale", "sale_price", "views", "clicks", "created_at",
}
UPDATE_FIELDS = CREATE_FIELDS - {"id", "created_at"}
SEARCHABLE_FIELDS = ("title", "author", "synopsis", "description")


def _payload(row: EbookRow) -> dict[str, Any]:
    return {
        "id": row.id, "title": row.title, "author": row.author, "category": row.category,
        "age_range": row.age_range, "synopsis": row.synopsis, "description": row.description,
        "pages": row.pages, "file_format": row.file_format, "price": float(row.price),
        "cover_url": row.cover_url, "hotmart_url": row.hotmart_url, "featured": row.featured,
        "on_sale": row.on_sale, "sale_price": float(row.sale_price) if row.sale_price is not None else None,
        "views": row.views, "clicks": row.clicks, "created_at": row.created_at,
    }


def _filter_fields(data: dict[str, Any], allowed: set[str]) -> dict[str, Any]:
    return {key: value for key, value in data.items() if key in allowed}


async def list_ebooks(session: AsyncSession, *, category: str | None = None,
                      featured: bool | None = None, query: str | None = None,
                      limit: int = 500) -> list[dict[str, Any]]:
    stmt = select(EbookRow)
    if category:
        stmt = stmt.where(EbookRow.category == category)
    if featured is not None:
        stmt = stmt.where(EbookRow.featured.is_(featured))
    if query:
        pattern = f"%{query.strip()}%"
        stmt = stmt.where(or_(*(getattr(EbookRow, field).ilike(pattern)
                                for field in SEARCHABLE_FIELDS)))
    stmt = stmt.order_by(EbookRow.created_at.desc()).limit(min(max(int(limit), 1), 500))
    result = await session.execute(stmt)
    return [_payload(row) for row in result.scalars().all()]


async def get_ebook(session: AsyncSession, ebook_id: str) -> dict[str, Any] | None:
    result = await session.execute(select(EbookRow).where(EbookRow.id == ebook_id))
    row = result.scalar_one_or_none()
    return _payload(row) if row else None


async def create_ebook(session: AsyncSession, data: dict[str, Any]) -> dict[str, Any]:
    values = _filter_fields(data, CREATE_FIELDS)
    values.setdefault("created_at", datetime.now(timezone.utc))
    required = {"id", "title", "category", "price"}
    missing = required - values.keys()
    if missing:
        raise ValueError(f"Campos obrigatórios ausentes para e-book: {', '.join(sorted(missing))}")
    row = EbookRow(**values)
    session.add(row)
    await session.flush()
    return _payload(row)


async def update_ebook(session: AsyncSession, ebook_id: str, changes: dict[str, Any]) -> dict[str, Any] | None:
    safe = _filter_fields(changes, UPDATE_FIELDS)
    if not safe:
        return await get_ebook(session, ebook_id)
    await session.execute(update(EbookRow).where(EbookRow.id == ebook_id).values(**safe))
    await session.flush()
    return await get_ebook(session, ebook_id)


async def delete_ebook(session: AsyncSession, ebook_id: str) -> bool:
    result = await session.execute(delete(EbookRow).where(EbookRow.id == ebook_id))
    return bool(result.rowcount)


async def increment_counter(session: AsyncSession, ebook_id: str, counter: str) -> int | None:
    if counter not in {"views", "clicks"}:
        raise ValueError("Counter not allowed")
    column = getattr(EbookRow, counter)
    stmt = update(EbookRow).where(EbookRow.id == ebook_id).values(
        {counter: column + 1}
    ).returning(column)
    result = await session.execute(stmt)
    return result.scalar_one_or_none()


async def count_ebooks(session: AsyncSession) -> int:
    return int((await session.execute(select(func.count()).select_from(EbookRow))).scalar_one())
