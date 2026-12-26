"""Reader testimonials with opt-in Neon storage."""
import os

from fastapi import APIRouter
from sqlalchemy import select

from lib.db import db
from models.site import testimonial_from_doc

router = APIRouter()


def _use_neon() -> bool:
    return os.getenv("AVKI_DB_BACKEND", "mongo").strip().lower() == "postgres"


@router.get("/testimonials")
async def list_testimonials():
    if _use_neon():
        from lib.postgres import get_postgres_session
        from models.postgres import TestimonialRow
        async for session in get_postgres_session():
            result = await session.execute(
                select(TestimonialRow).order_by(TestimonialRow.created_at.desc()).limit(100)
            )
            docs = [
                {"id": row.id, "name": row.name, "role": row.role, "city": row.city,
                 "rating": row.rating, "text": row.text, "verified": row.verified,
                 "created_at": row.created_at}
                for row in result.scalars().all()
            ]
            return [testimonial_from_doc(d).model_dump(mode="json") for d in docs]
    docs = await db.testimonials.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [testimonial_from_doc(d).model_dump(mode="json") for d in docs]
