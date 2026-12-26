"""SQLAlchemy models for the AVKI Neon schema.

These models describe the target schema; application routes still use MongoDB
until their repository adapters and data reconciliation are completed.
"""
from datetime import datetime
from typing import Any

from sqlalchemy import BigInteger, Boolean, CheckConstraint, DateTime, Integer, Numeric, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from lib.postgres import Base


class StatusCheckRow(Base):
    __tablename__ = "status_checks"
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    client_name: Mapped[str] = mapped_column(Text)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class EbookRow(Base):
    __tablename__ = "ebooks"
    __table_args__ = (
        CheckConstraint("pages > 0", name="ck_ebooks_pages_positive"),
        CheckConstraint("price >= 0", name="ck_ebooks_price_nonnegative"),
        CheckConstraint("views >= 0 AND clicks >= 0", name="ck_ebooks_counters_nonnegative"),
    )
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    title: Mapped[str] = mapped_column(Text)
    author: Mapped[str] = mapped_column(Text, server_default="E-book para toda família")
    category: Mapped[str] = mapped_column(Text)
    age_range: Mapped[str] = mapped_column(Text, server_default="")
    synopsis: Mapped[str] = mapped_column(Text, server_default="")
    description: Mapped[str] = mapped_column(Text, server_default="")
    pages: Mapped[int] = mapped_column(Integer, server_default="32")
    file_format: Mapped[str] = mapped_column(Text, server_default="PDF + ePub")
    price: Mapped[float] = mapped_column(Numeric(12, 2))
    cover_url: Mapped[str] = mapped_column(Text, server_default="")
    hotmart_url: Mapped[str] = mapped_column(Text, server_default="")
    featured: Mapped[bool] = mapped_column(Boolean, server_default="false")
    on_sale: Mapped[bool] = mapped_column(Boolean, server_default="false")
    sale_price: Mapped[float | None] = mapped_column(Numeric(12, 2))
    views: Mapped[int] = mapped_column(BigInteger, server_default="0")
    clicks: Mapped[int] = mapped_column(BigInteger, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class SiteSettingsRow(Base):
    __tablename__ = "site_settings"
    id: Mapped[str] = mapped_column(Text, primary_key=True, default="site")
    banner_enabled: Mapped[bool] = mapped_column(Boolean, server_default="true")
    banner_text: Mapped[str] = mapped_column(Text, server_default="")
    whatsapp: Mapped[str] = mapped_column(Text, server_default="")
    email: Mapped[str] = mapped_column(Text, server_default="")
    instagram: Mapped[str] = mapped_column(Text, server_default="")
    spreadsheet_url: Mapped[str] = mapped_column(Text, server_default="")
    videos: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default="[]")
    site_content: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default="{}")
    site_brand: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default="{}")
    site_theme: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default="{}")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ContactMessageRow(Base):
    __tablename__ = "contact_messages"
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    email: Mapped[str] = mapped_column(Text)
    subject: Mapped[str] = mapped_column(Text)
    message: Mapped[str] = mapped_column(Text)
    read: Mapped[bool] = mapped_column(Boolean, server_default="false")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class TestimonialRow(Base):
    __tablename__ = "testimonials"
    __table_args__ = (CheckConstraint("rating BETWEEN 1 AND 5", name="ck_testimonials_rating"),)
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(Text, server_default="")
    city: Mapped[str] = mapped_column(Text, server_default="")
    rating: Mapped[int] = mapped_column(Integer, server_default="5")
    text: Mapped[str] = mapped_column(Text)
    verified: Mapped[bool] = mapped_column(Boolean, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ChatSessionRow(Base):
    __tablename__ = "chat_sessions"
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    messages: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default="[]")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class UserRow(Base):
    __tablename__ = "users"
    user_id: Mapped[str] = mapped_column(Text, primary_key=True)
    email: Mapped[str] = mapped_column(Text, server_default="")
    role: Mapped[str] = mapped_column(Text, server_default="member")
    env: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AdminCredentialRow(Base):
    __tablename__ = "admin_credentials"
    id: Mapped[str] = mapped_column(Text, primary_key=True, default="primary")
    email: Mapped[str] = mapped_column(Text)
    password_hash: Mapped[str] = mapped_column(Text)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AdminPasswordResetRow(Base):
    __tablename__ = "admin_password_resets"
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    email: Mapped[str] = mapped_column(Text)
    token_hash: Mapped[str] = mapped_column(Text, unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
