"""Contact form and admin inbox with opt-in Neon storage."""
import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update

from lib.db import db
from lib.roles import require_role
from models.site import ContactCreate, ContactMessage, contact_from_doc

router = APIRouter()


def _use_neon() -> bool:
    return os.getenv("AVKI_DB_BACKEND", "mongo").strip().lower() == "postgres"


def _session_dependency():
    from lib.postgres import get_postgres_session
    return get_postgres_session


@router.post("/contact", response_model=ContactMessage, status_code=201)
async def create_message(body: ContactCreate):
    obj = ContactMessage(**body.model_dump(), id=str(uuid.uuid4()), created_at=datetime.now(timezone.utc))
    if _use_neon():
        from models.postgres import ContactMessageRow
        async for session in _session_dependency()():
            session.add(ContactMessageRow(**obj.model_dump()))
            await session.commit()
            return obj
    await db.contact_messages.insert_one(obj.model_dump())
    return obj


@router.get("/contact", response_model=list[ContactMessage])
async def list_messages(admin: dict = Depends(require_role("admin"))):
    if _use_neon():
        from models.postgres import ContactMessageRow
        async for session in _session_dependency()():
            result = await session.execute(select(ContactMessageRow).order_by(ContactMessageRow.created_at.desc()).limit(500))
            docs = [
                {"id": row.id, "name": row.name, "email": row.email, "subject": row.subject,
                 "message": row.message, "read": row.read, "created_at": row.created_at}
                for row in result.scalars().all()
            ]
            return [contact_from_doc(d) for d in docs]
    docs = await db.contact_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [contact_from_doc(d) for d in docs]


@router.patch("/contact/{message_id}/read", response_model=ContactMessage)
async def mark_read(message_id: str, admin: dict = Depends(require_role("admin"))):
    if _use_neon():
        from models.postgres import ContactMessageRow
        async for session in _session_dependency()():
            result = await session.execute(
                update(ContactMessageRow).where(ContactMessageRow.id == message_id)
                .values(read=True).returning(ContactMessageRow)
            )
            row = result.scalar_one_or_none()
            if row is None:
                await session.rollback()
                raise HTTPException(status_code=404, detail="Mensagem não encontrada")
            await session.commit()
            return contact_from_doc({
                "id": row.id, "name": row.name, "email": row.email, "subject": row.subject,
                "message": row.message, "read": row.read, "created_at": row.created_at,
            })
    doc = await db.contact_messages.find_one_and_update(
        {"id": message_id}, {"$set": {"read": True}}, projection={"_id": 0}, return_document=True
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Mensagem não encontrada")
    return contact_from_doc(doc)
