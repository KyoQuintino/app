"""E-book catalog with an opt-in Neon backend; Mongo remains the default."""
import os
import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from lib.db import db
from lib.roles import require_role
from models.ebook import Ebook, EbookCreate, EbookUpdate, ebook_from_doc

router = APIRouter()


def _use_neon() -> bool:
    # Explicit opt-in only after the Preview database has been seeded and reconciled.
    return os.getenv("AVKI_DB_BACKEND", "mongo").strip().lower() == "postgres"


def _postgres_session():
    from lib.postgres import get_postgres_session
    return get_postgres_session


@router.get("/ebooks", response_model=list[Ebook])
async def list_ebooks(categoria: str | None = None, destaque: bool | None = None, q: str | None = None):
    if _use_neon():
        from lib.repositories.neon_catalog import list_ebooks as neon_list
        async for session in _postgres_session()():
            docs = await neon_list(session, category=categoria, featured=destaque, query=q, limit=500)
            return [ebook_from_doc(d) for d in docs]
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
    if _use_neon():
        from lib.repositories.neon_catalog import get_ebook as neon_get, increment_counter
        async for session in _postgres_session()():
            await increment_counter(session, ebook_id, "views")
            await session.commit()
            doc = await neon_get(session, ebook_id)
            if not doc:
                raise HTTPException(status_code=404, detail="E-book não encontrado")
            return ebook_from_doc(doc)
    await db.ebooks.update_one({"id": ebook_id}, {"$inc": {"views": 1}})
    doc = await db.ebooks.find_one({"id": ebook_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="E-book não encontrado")
    return ebook_from_doc(doc)


@router.post("/ebooks", response_model=Ebook, status_code=201)
async def create_ebook(body: EbookCreate, admin: dict = Depends(require_role("admin"))):
    obj = Ebook(**body.model_dump(), created_at=datetime.now(timezone.utc))
    if _use_neon():
        from lib.repositories.neon_catalog import create_ebook as neon_create
        async for session in _postgres_session()():
            result = await neon_create(session, obj.model_dump())
            await session.commit()
            return ebook_from_doc(result)
    await db.ebooks.insert_one(obj.model_dump())
    return obj


@router.put("/ebooks/{ebook_id}", response_model=Ebook)
async def update_ebook(ebook_id: str, body: EbookUpdate, admin: dict = Depends(require_role("admin"))):
    changes = body.model_dump(exclude_unset=True)
    if _use_neon():
        from lib.repositories.neon_catalog import update_ebook as neon_update
        async for session in _postgres_session()():
            doc = await neon_update(session, ebook_id, changes)
            if not doc:
                await session.rollback()
                raise HTTPException(status_code=404, detail="E-book não encontrado")
            await session.commit()
            return ebook_from_doc(doc)
    doc = await db.ebooks.find_one_and_update(
        {"id": ebook_id}, {"$set": changes}, projection={"_id": 0}, return_document=True
    )
    if not doc:
        raise HTTPException(status_code=404, detail="E-book não encontrado")
    return ebook_from_doc(doc)


@router.delete("/ebooks/{ebook_id}")
async def delete_ebook(ebook_id: str, admin: dict = Depends(require_role("admin"))):
    if _use_neon():
        from lib.repositories.neon_catalog import delete_ebook as neon_delete
        async for session in _postgres_session()():
            deleted = await neon_delete(session, ebook_id)
            if not deleted:
                await session.rollback()
                raise HTTPException(status_code=404, detail="E-book não encontrado")
            await session.commit()
            return {"detail": "E-book removido"}
    result = await db.ebooks.delete_one({"id": ebook_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="E-book não encontrado")
    return {"detail": "E-book removido"}


@router.post("/ebooks/{ebook_id}/click")
async def track_click(ebook_id: str):
    if _use_neon():
        from lib.repositories.neon_catalog import increment_counter
        async for session in _postgres_session()():
            clicks = await increment_counter(session, ebook_id, "clicks")
            if clicks is None:
                await session.rollback()
                raise HTTPException(status_code=404, detail="E-book não encontrado")
            await session.commit()
            return {"clicks": clicks}
    doc = await db.ebooks.find_one_and_update(
        {"id": ebook_id}, {"$inc": {"clicks": 1}}, projection={"_id": 0, "clicks": 1}, return_document=True
    )
    if not doc:
        raise HTTPException(status_code=404, detail="E-book não encontrado")
    return {"clicks": doc.get("clicks", 0)}
