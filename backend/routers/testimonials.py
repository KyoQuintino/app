"""Reader testimonials (seeded content, public read)."""

from fastapi import APIRouter

from lib.db import db
from models.site import testimonial_from_doc

router = APIRouter()


@router.get("/testimonials")
async def list_testimonials():
    docs = await db.testimonials.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [testimonial_from_doc(d).model_dump(mode="json") for d in docs]
