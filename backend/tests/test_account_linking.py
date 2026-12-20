"""Tests for dual-session verification; no database writes or network calls."""

import pytest
from fastapi import HTTPException

import account_linking


def test_requires_both_tokens():
    with pytest.raises(HTTPException) as exc:
        account_linking.verify_account_linking_tokens("", "supabase-token")
    assert exc.value.status_code == 401


def test_returns_only_verified_subjects(monkeypatch):
    monkeypatch.setattr(
        account_linking,
        "verify_session_token",
        lambda token: {"sub": "user_clerk_123", "email": "same@example.com"},
    )
    monkeypatch.setattr(
        account_linking,
        "verify_supabase_token",
        lambda token: {"sub": "00000000-0000-0000-0000-000000000123", "email": "same@example.com"},
    )

    result = account_linking.verify_account_linking_tokens("clerk-jwt", "supabase-jwt")

    assert result == {
        "legacy_provider": "clerk",
        "legacy_user_id": "user_clerk_123",
        "supabase_user_id": "00000000-0000-0000-0000-000000000123",
    }


def test_does_not_use_email_as_identity_proof(monkeypatch):
    monkeypatch.setattr(
        account_linking,
        "verify_session_token",
        lambda token: {"email": "same@example.com"},
    )
    monkeypatch.setattr(
        account_linking,
        "verify_supabase_token",
        lambda token: {"sub": "supabase-uuid"},
    )

    with pytest.raises(HTTPException) as exc:
        account_linking.verify_account_linking_tokens("clerk-jwt", "supabase-jwt")

    assert exc.value.status_code == 401


def test_rejects_missing_supabase_subject(monkeypatch):
    monkeypatch.setattr(
        account_linking,
        "verify_session_token",
        lambda token: {"sub": "clerk-user"},
    )
    monkeypatch.setattr(account_linking, "verify_supabase_token", lambda token: {})

    with pytest.raises(HTTPException) as exc:
        account_linking.verify_account_linking_tokens("clerk-jwt", "supabase-jwt")

    assert exc.value.status_code == 401
