"""Unit tests for the staged Supabase JWT adapter (no network calls)."""

import pytest
from fastapi import HTTPException
from starlette.requests import Request

import supabase_auth


class FakeSigningKey:
    key = "test-public-key"


class FakeJwksClient:
    def get_signing_key_from_jwt(self, token):
        assert token == "valid.token.value"
        return FakeSigningKey()


def make_request(headers=None):
    raw_headers = [
        (key.lower().encode(), value.encode())
        for key, value in (headers or {}).items()
    ]
    return Request({"type": "http", "method": "GET", "path": "/", "headers": raw_headers})


def test_verify_supabase_token_checks_expected_issuer_and_audience(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co/")
    monkeypatch.setattr(supabase_auth, "_jwks_client", lambda url: FakeJwksClient())
    calls = {}

    def fake_decode(token, key, **kwargs):
        calls.update(kwargs)
        assert token == "valid.token.value"
        assert key == "test-public-key"
        return {"sub": "00000000-0000-0000-0000-000000000001", "aud": "authenticated"}

    monkeypatch.setattr(supabase_auth.jwt, "decode", fake_decode)

    claims = supabase_auth.verify_supabase_token("valid.token.value")

    assert claims["sub"].endswith("0001")
    assert calls["audience"] == "authenticated"
    assert calls["issuer"] == "https://example.supabase.co/auth/v1"
    assert set(calls["algorithms"]) == {"ES256", "RS256"}
    assert calls["options"]["require"] == ["exp", "sub", "iss", "aud"]


def test_verify_supabase_token_fails_when_url_is_not_configured(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL", raising=False)

    with pytest.raises(HTTPException) as exc:
        supabase_auth.verify_supabase_token("anything")

    assert exc.value.status_code == 503


def test_require_supabase_user_requires_bearer_token():
    with pytest.raises(HTTPException) as exc:
        supabase_auth.require_supabase_user(make_request({"Authorization": "Basic abc"}))

    assert exc.value.status_code == 401


def test_require_supabase_user_returns_verified_identity(monkeypatch):
    expected = {"sub": "user-uuid", "email": "reader@example.com"}
    monkeypatch.setattr(supabase_auth, "verify_supabase_token", lambda token: expected)

    user = supabase_auth.require_supabase_user(
        make_request({"Authorization": "Bearer valid.token.value"})
    )

    assert user["user_id"] == "user-uuid"
    assert user["email"] == "reader@example.com"
    assert user["auth_provider"] == "supabase"
