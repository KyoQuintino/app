"""Public site settings with an opt-in Neon backend; Mongo remains the default."""
import os

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from lib.db import db
from lib.roles import require_role
from models.site import SiteSettings, SettingsUpdate

router = APIRouter()


def _use_neon() -> bool:
    return os.getenv("AVKI_DB_BACKEND", "mongo").strip().lower() == "postgres"


def _postgres_session():
    from lib.postgres import get_postgres_session
    return get_postgres_session


@router.get("/settings", response_model=SiteSettings)
async def get_settings():
    if _use_neon():
        from lib.repositories.neon_settings import get_settings as neon_get
        async for session in _postgres_session()():
            doc = await neon_get(session)
            await session.commit()
            return SiteSettings(**doc)
    doc = await db.settings.find_one({"id": "site"}, {"_id": 0})
    if not doc:
        await db.settings.update_one({"id": "site"}, {"$setOnInsert": SiteSettings().model_dump()}, upsert=True)
        doc = SiteSettings().model_dump()
    return SiteSettings(**doc)


@router.put("/settings", response_model=SiteSettings)
async def update_settings(body: SettingsUpdate, admin: dict = Depends(require_role("admin"))):
    changes = body.model_dump(exclude_unset=True)
    if _use_neon():
        from lib.repositories.neon_settings import update_settings as neon_update
        async for session in _postgres_session()():
            doc = await neon_update(session, changes)
            await session.commit()
            return SiteSettings(**doc)
    await get_settings()  # make sure the singleton exists
    if changes:
        await db.settings.update_one({"id": "site"}, {"$set": changes})
    doc = await db.settings.find_one({"id": "site"}, {"_id": 0})
    return SiteSettings(**doc)
