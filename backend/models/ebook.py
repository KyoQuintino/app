"""E-book models — the Pydantic side of the typed-fetch boundary."""

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, Field

CATEGORIES = [
    "Infantil (0-5)",
    "Contos (6-10)",
    "Valores & Família",
    "Guia para Pais",
    "Aventuras Juvenis",
]


class Ebook(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    author: str = "E-book para toda família"
    category: str
    age_range: str = ""
    synopsis: str = ""
    description: str = ""
    pages: int = 32
    file_format: str = "PDF + ePub"
    price: float = Field(ge=0)
    cover_url: str = ""
    hotmart_url: str = ""
    featured: bool = False
    on_sale: bool = False
    sale_price: float | None = Field(default=None, ge=0)
    views: int = 0
    clicks: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class EbookCreate(BaseModel):
    title: str = Field(min_length=2, max_length=140)
    category: str
    price: float = Field(ge=0)
    author: str = "E-book para toda família"
    age_range: str = ""
    synopsis: str = ""
    description: str = ""
    pages: int = Field(default=32, ge=1)
    file_format: str = "PDF + ePub"
    cover_url: str = ""
    hotmart_url: str = ""
    featured: bool = False
    on_sale: bool = False
    sale_price: float | None = Field(default=None, ge=0)


class EbookUpdate(BaseModel):
    title: str | None = None
    author: str | None = None
    category: str | None = None
    age_range: str | None = None
    synopsis: str | None = None
    description: str | None = None
    pages: int | None = None
    file_format: str | None = None
    price: float | None = None
    cover_url: str | None = None
    hotmart_url: str | None = None
    featured: bool | None = None
    on_sale: bool | None = None
    sale_price: float | None = None


def ebook_from_doc(doc: dict) -> Ebook:
    data = dict(doc)
    created = data.get("created_at")
    if isinstance(created, datetime) and created.tzinfo is None:
        data["created_at"] = created.replace(tzinfo=timezone.utc)
    return Ebook(**data)
