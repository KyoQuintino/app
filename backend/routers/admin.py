"""Admin dashboard metrics with opt-in Neon storage."""
import os

from fastapi import APIRouter, Depends
from sqlalchemy import func, select

from lib.db import db
from lib.roles import require_role
from models.site import AdminStats

router = APIRouter()


def _use_neon() -> bool:
    return os.getenv("AVKI_DB_BACKEND", "mongo").strip().lower() == "postgres"


@router.get("/admin/stats", response_model=AdminStats)
async def admin_stats(admin: dict = Depends(require_role("admin"))):
    if _use_neon():
        from lib.postgres import get_postgres_session
        from models.postgres import EbookRow, ContactMessageRow, ChatSessionRow
        async for session in get_postgres_session():
            ebook_result = await session.execute(
                select(
                    func.count(EbookRow.id),
                    func.count(EbookRow.id).filter(EbookRow.featured.is_(True)),
                    func.coalesce(func.sum(EbookRow.views), 0),
                    func.coalesce(func.sum(EbookRow.clicks), 0),
                )
            )
            ebooks, featured, views_total, clicks_total = ebook_result.one()
            contact_result = await session.execute(
                select(
                    func.count(ContactMessageRow.id),
                    func.count(ContactMessageRow.id).filter(ContactMessageRow.read.is_(False)),
                )
            )
            contact_messages, unread_messages = contact_result.one()
            chat_sessions = await session.scalar(select(func.count(ChatSessionRow.id)))
            return AdminStats(
                ebooks=int(ebooks), featured=int(featured), views_total=int(views_total),
                clicks_total=int(clicks_total), contact_messages=int(contact_messages),
                unread_messages=int(unread_messages), chat_sessions=int(chat_sessions or 0),
            )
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
