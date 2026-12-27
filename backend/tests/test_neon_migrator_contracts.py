"""Unit tests for source-document normalization in the Mongo -> Neon migrator."""

from datetime import datetime, timezone
from decimal import Decimal

from scripts.migrate_mongo_to_neon import normalize_ebook, normalize_settings


def test_normalize_ebook_preserves_identity_and_aware_timestamp():
    created = datetime(2026, 1, 2, 3, 4, 5)
    row = normalize_ebook({
        "id": "ebook-123",
        "title": "Livro de teste",
        "category": "Infantil (0-5)",
        "price": 29.90,
        "created_at": created,
        "_id": "mongo-internal-id",
    })
    assert row["id"] == "ebook-123"
    assert row["price"] == Decimal("29.9")
    assert row["created_at"].tzinfo == timezone.utc
    assert "_id" not in row


def test_normalize_ebook_keeps_optional_sale_price_null():
    row = normalize_ebook({
        "id": "ebook-456",
        "title": "Outro livro",
        "category": "Contos (6-10)",
        "price": 0,
    })
    assert row["sale_price"] is None
    assert row["featured"] is False


def test_normalize_settings_preserves_editor_json_fields():
    row = normalize_settings({
        "id": "site",
        "site_content": {"home": {"headline": "Bem-vindo"}},
        "site_brand": {"name": "AVKI"},
        "site_theme": {"primary": "#123456"},
        "videos": [{"id": "v1", "title": "Apresentação"}],
    })
    assert row["site_content"]["home"]["headline"] == "Bem-vindo"
    assert row["site_brand"]["name"] == "AVKI"
    assert row["site_theme"]["primary"] == "#123456"
    assert row["videos"][0]["id"] == "v1"


def test_missing_settings_document_uses_model_defaults():
    row = normalize_settings(None)
    assert row["id"] == "site"
    assert row["site_content"] == {}
