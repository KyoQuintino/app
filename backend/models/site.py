"""Site-level models: settings, testimonials, contact messages, assistant, stats."""

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, EmailStr, Field


class VideoItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str = ""
    url: str = ""
    poster_url: str = ""


class SiteSettings(BaseModel):
    id: str = "site"
    banner_enabled: bool = True
    banner_text: str = "Acesso imediato: seus e-books chegam por e-mail em segundos."
    whatsapp: str = ""
    email: str = "contato@ebookparatodafamilia.com.br"
    instagram: str = ""
    spreadsheet_url: str = ""
    videos: list[VideoItem] = Field(default_factory=list)
    # Flexible page builder content, branding and theme are managed by the admin editor.
    site_content: dict[str, dict] = Field(default_factory=dict)
    site_brand: dict[str, str] = Field(default_factory=dict)
    site_theme: dict[str, str] = Field(default_factory=dict)


class SettingsUpdate(BaseModel):
    banner_enabled: bool | None = None
    banner_text: str | None = None
    whatsapp: str | None = None
    email: str | None = None
    instagram: str | None = None
    spreadsheet_url: str | None = None
    videos: list[VideoItem] | None = None
    site_content: dict[str, dict] | None = None
    site_brand: dict[str, str] | None = None
    site_theme: dict[str, str] | None = None


class Testimonial(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    role: str = ""
    city: str = ""
    rating: int = Field(default=5, ge=1, le=5)
    text: str
    verified: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ContactCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(min_length=2, max_length=160)
    message: str = Field(min_length=5, max_length=4000)


class ContactMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    subject: str
    message: str
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ChatIn(BaseModel):
    session_id: str = Field(min_length=8, max_length=64)
    message: str = Field(min_length=1, max_length=2000)


class ChatMessageOut(BaseModel):
    role: str
    content: str
    ts: datetime | None = None


class AdminStats(BaseModel):
    ebooks: int
    featured: int
    views_total: int
    clicks_total: int
    contact_messages: int
    unread_messages: int
    chat_sessions: int


def _aware(value) -> datetime | None:
    if isinstance(value, datetime) and value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def testimonial_from_doc(doc: dict) -> Testimonial:
    data = dict(doc)
    data["created_at"] = _aware(data.get("created_at")) or datetime.now(timezone.utc)
    return Testimonial(**data)


def contact_from_doc(doc: dict) -> ContactMessage:
    data = dict(doc)
    data["created_at"] = _aware(data.get("created_at")) or datetime.now(timezone.utc)
    return ContactMessage(**data)
