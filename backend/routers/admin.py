"""Admin dashboard metrics."""

from fastapi import APIRouter, Depends

from lib.db import db
from lib.roles import require_role
from models.site import AdminStats

router = APIRouter()


@router.get("/admin/stats", response_model=AdminStats)
async def admin_stats(admin: dict = Depends(require_role("admin"))):
    ebooks = await db.ebooks.find({}, {"_id": 0, "featured": 1, "views": 1, "clicks": 1}).to_list(500)
    return AdminStats(
        ebooks=len(ebooks),
        featured=sum(1 for e in ebooks if e.get("featured")),
        views_total=sum(int(e.get("views", 0)) for e in ebooks),
        clicks_total=sum(int(e.get("clicks", 0)) for e in ebooks),
        contact_messages=await db.contact_messages.count_documents({}),
        unread_messages=await db.contact_messages.count_documents({"read": {"$ne": True}}),
        chat_sessions=await db.chat_sessions.count_documents({}),
    )
