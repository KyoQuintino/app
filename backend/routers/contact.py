"""Contact form: public submit, admin inbox."""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from lib.db import db
from lib.roles import require_role
from models.site import ContactCreate, ContactMessage, contact_from_doc

router = APIRouter()


@router.post("/contact", response_model=ContactMessage, status_code=201)
async def create_message(body: ContactCreate):
    obj = ContactMessage(**body.model_dump(), id=str(uuid.uuid4()), created_at=datetime.now(timezone.utc))
    await db.contact_messages.insert_one(obj.model_dump())
    return obj


@router.get("/contact", response_model=list[ContactMessage])
async def list_messages(admin: dict = Depends(require_role("admin"))):
    docs = await db.contact_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [contact_from_doc(d) for d in docs]


@router.patch("/contact/{message_id}/read", response_model=ContactMessage)
async def mark_read(message_id: str, admin: dict = Depends(require_role("admin"))):
    doc = await db.contact_messages.find_one_and_update(
        {"id": message_id}, {"$set": {"read": True}}, projection={"_id": 0}, return_document=True
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Mensagem não encontrada")
    return contact_from_doc(doc)
