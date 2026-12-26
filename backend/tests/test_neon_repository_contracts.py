"""Pure contract tests for the staged Neon repositories; no DB is contacted."""

from lib.repositories.neon_catalog import CREATE_FIELDS, UPDATE_FIELDS, _filter_fields
from lib.repositories.neon_settings import SETTING_FIELDS


def test_catalog_repository_filters_unrecognized_fields():
    supplied = {
        "title": "Teste",
        "price": 29.90,
        "is_admin": True,
        "unexpected_sql_attribute": "ignored",
    }
    assert _filter_fields(supplied, CREATE_FIELDS) == {
        "title": "Teste",
        "price": 29.90,
    }


def test_catalog_updates_cannot_change_identity_or_creation_timestamp():
    supplied = {
        "title": "Novo título",
        "id": "changed-id",
        "created_at": "2000-01-01T00:00:00Z",
        "views": 10,
    }
    assert _filter_fields(supplied, UPDATE_FIELDS) == {
        "title": "Novo título",
        "views": 10,
    }


def test_settings_allowlist_keeps_all_editor_fields():
    assert {
        "banner_enabled", "banner_text", "whatsapp", "email", "instagram",
        "spreadsheet_url", "videos", "site_content", "site_brand", "site_theme",
    } == SETTING_FIELDS
    assert "id" not in SETTING_FIELDS
