"""E-book catalog: public reads, admin writes, click tracking for the Hotmart CTAs."""

import re
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from lib.db import db
from lib.roles import require_role
from models.ebook import Ebook, EbookCreate, EbookUpdate, ebook_from_doc

router = APIRouter()


@router.get("/ebooks", response_model=list[Ebook])
async def list_ebooks(categoria: str | None = None, destaque: bool | None = None, q: str | None = None):
    flt: dict = {}
    if categoria:
        flt["category"] = categoria
    if destaque is not None:
        flt["featured"] = destaque
    if q:
        rx = {"$regex": re.escape(q), "$options": "i"}
        flt["$or"] = [{"title": rx}, {"author": rx}, {"synopsis": rx}]
    docs = await db.ebooks.find(flt, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [ebook_from_doc(d) for d in docs]


@router.get("/ebooks/{ebook_id}", response_model=Ebook)
async def get_ebook(ebook_id: str):
    await db.ebooks.update_one({"id": ebook_id}, {"$inc": {"views": 1}})
    doc = await db.ebooks.find_one({"id": ebook_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="E-book não encontrado")
    return ebook_from_doc(doc)


@router.post("/ebooks", response_model=Ebook, status_code=201)
async def create_ebook(body: EbookCreate, admin: dict = Depends(require_role("admin"))):
    obj = Ebook(**body.model_dump(), created_at=datetime.now(timezone.utc))
    await db.ebooks.insert_one(obj.model_dump())
    return obj


@router.put("/ebooks/{ebook_id}", response_model=Ebook)
async def update_ebook(ebook_id: str, body: EbookUpdate, admin: dict = Depends(require_role("admin"))):
    changes = body.model_dump(exclude_unset=True)
    doc = await db.ebooks.find_one_and_update(
        {"id": ebook_id}, {"$set": changes}, projection={"_id": 0}, return_document=True
    )
    if not doc:
        raise HTTPException(status_code=404, detail="E-book não encontrado")
    return ebook_from_doc(doc)


@router.delete("/ebooks/{ebook_id}")
async def delete_ebook(ebook_id: str, admin: dict = Depends(require_role("admin"))):
    result = await db.ebooks.delete_one({"id": ebook_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="E-book não encontrado")
    return {"detail": "E-book removido"}


@router.post("/ebooks/{ebook_id}/click")
async def track_click(ebook_id: str):
    doc = await db.ebooks.find_one_and_update(
        {"id": ebook_id}, {"$inc": {"clicks": 1}}, projection={"_id": 0, "clicks": 1}, return_document=True
    )
    if not doc:
        raise HTTPException(status_code=404, detail="E-book não encontrado")
    return {"clicks": doc.get("clicks", 0)}
