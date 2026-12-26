"""Contract checks for the staged Neon schema; no database connection is required."""

from models.ebook import Ebook, EbookCreate, EbookUpdate
from models.site import SettingsUpdate, SiteSettings
from models.postgres import (
    ChatSessionRow,
    ContactMessageRow,
    EbookRow,
    SiteSettingsRow,
    TestimonialRow,
    UserRow,
)


def test_ebook_create_defaults_match_postgres_contract():
    ebook = Ebook(**EbookCreate(
        title="Livro de teste",
        category="Valores & Família",
        price=29.90,
    ).model_dump())

    assert ebook.id
    assert ebook.views == 0
    assert ebook.clicks == 0
    assert ebook.on_sale is False
    assert ebook.sale_price is None
    assert ebook.created_at.tzinfo is not None


def test_ebook_update_excludes_unset_fields_and_keeps_explicit_null():
    update = EbookUpdate(sale_price=None, featured=True)
    changes = update.model_dump(exclude_unset=True)

    assert changes == {"sale_price": None, "featured": True}


def test_ebook_postgres_model_preserves_catalog_fields():
    expected = {
        "id", "title", "author", "category", "age_range", "synopsis",
        "description", "pages", "file_format", "price", "cover_url",
        "hotmart_url", "featured", "on_sale", "sale_price", "views",
        "clicks", "created_at",
    }
    assert expected.issubset(EbookRow.__table__.columns.keys())


def test_settings_model_and_postgres_model_preserve_editor_payload():
    settings = SiteSettings(
        videos=[{"title": "Apresentação", "url": "https://example.com/video"}],
        site_content={"home": {"headline": "Bem-vindo"}},
        site_brand={"name": "AVKI"},
        site_theme={"primary": "#123456"},
    )
    payload = settings.model_dump()

    assert payload["site_content"]["home"]["headline"] == "Bem-vindo"
    assert payload["site_brand"]["name"] == "AVKI"
    assert payload["site_theme"]["primary"] == "#123456"
    assert {"videos", "site_content", "site_brand", "site_theme"}.issubset(
        SiteSettingsRow.__table__.columns.keys()
    )


def test_settings_update_preserves_explicit_empty_json_objects():
    changes = SettingsUpdate(site_content={}, site_brand={}, site_theme={}).model_dump(
        exclude_unset=True
    )

    assert changes == {"site_content": {}, "site_brand": {}, "site_theme": {}}


def test_migrated_tables_have_stable_primary_keys_and_timestamps():
    for model in (ChatSessionRow, ContactMessageRow, TestimonialRow):
        assert len(model.__table__.primary_key.columns) == 1
        assert "created_at" in model.__table__.columns

    assert "user_id" in UserRow.__table__.primary_key.columns
