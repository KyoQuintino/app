"""Public site settings (banner, contact, videos) + admin update."""

from fastapi import APIRouter, Depends

from lib.db import db
from lib.roles import require_role
from models.site import SiteSettings, SettingsUpdate

router = APIRouter()


@router.get("/settings", response_model=SiteSettings)
async def get_settings():
    doc = await db.settings.find_one({"id": "site"}, {"_id": 0})
    if not doc:
        await db.settings.update_one({"id": "site"}, {"$setOnInsert": SiteSettings().model_dump()}, upsert=True)
        doc = SiteSettings().model_dump()
    return SiteSettings(**doc)


@router.put("/settings", response_model=SiteSettings)
async def update_settings(body: SettingsUpdate, admin: dict = Depends(require_role("admin"))):
    await get_settings()  # make sure the singleton exists
    changes = body.model_dump(exclude_unset=True)
    if changes:
        await db.settings.update_one({"id": "site"}, {"$set": changes})
    doc = await db.settings.find_one({"id": "site"}, {"_id": 0})
    return SiteSettings(**doc)
