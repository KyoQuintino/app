"""PostgreSQL repository for the AVKI singleton site settings."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from models.postgres import SiteSettingsRow


DEFAULT_SETTINGS: dict[str, Any] = {
    "id": "site",
    "banner_enabled": True,
    "banner_text": "Acesso imediato: seus e-books chegam por e-mail em segundos.",
    "whatsapp": "",
    "email": "contato@ebookparatodafamilia.com.br",
    "instagram": "",
    "spreadsheet_url": "",
    "videos": [],
    "site_content": {},
    "site_brand": {},
    "site_theme": {},
}
SETTING_FIELDS = set(DEFAULT_SETTINGS) - {"id"}
JSON_FIELDS = {"videos", "site_content", "site_brand", "site_theme"}


def _payload(row: SiteSettingsRow) -> dict[str, Any]:
    # Return every persisted editor field; updated_at is included for cache/version checks.
    return {
        **{key: getattr(row, key) for key in DEFAULT_SETTINGS},
        "updated_at": row.updated_at,
    }


async def get_settings(session: AsyncSession) -> dict[str, Any]:
    stmt = insert(SiteSettingsRow).values(**DEFAULT_SETTINGS).on_conflict_do_nothing(
        index_elements=["id"]
    )
    await session.execute(stmt)
    result = await session.execute(
        select(SiteSettingsRow).where(SiteSettingsRow.id == "site")
    )
    row = result.scalar_one()
    return _payload(row)


async def update_settings(session: AsyncSession, changes: dict[str, Any]) -> dict[str, Any]:
    # Preserve explicit empty values and ignore unknown keys instead of silently
    # constructing invalid ORM attributes. Never overwrite omitted settings.
    safe = {key: value for key, value in changes.items() if key in SETTING_FIELDS}
    if safe:
        stmt = insert(SiteSettingsRow).values(
            id="site", **safe
        ).on_conflict_do_update(
            index_elements=["id"],
            set_={**safe, "updated_at": func.now()},
        )
        await session.execute(stmt)
    return await get_settings(session)
