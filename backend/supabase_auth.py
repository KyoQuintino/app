"""Supabase JWT verification adapter for the staged Clerk -> Supabase migration.

This module is intentionally not wired into existing routes yet. Existing Clerk
sessions remain authoritative until the frontend and account/role mapping are
migrated and tested. Never treat the JWT's user-editable metadata as an admin role.
"""

import os
from functools import lru_cache
from typing import Any

import jwt
from fastapi import HTTPException, Request


def _supabase_url() -> str:
    return os.environ.get("SUPABASE_URL", "").strip().rstrip("/")


@lru_cache(maxsize=1)
def _jwks_client(url: str) -> jwt.PyJWKClient:
    if not url:
        raise RuntimeError("SUPABASE_URL is not configured")
    return jwt.PyJWKClient(f"{url}/auth/v1/.well-known/jwks.json", cache_jwk_set=True)


def verify_supabase_token(token: str) -> dict[str, Any]:
    """Validate signature, issuer, audience and expiry; return verified claims."""
    url = _supabase_url()
    if not url:
        raise HTTPException(status_code=503, detail="Supabase Auth is not configured")
    try:
        signing_key = _jwks_client(url).get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=f"{url}/auth/v1",
            options={"require": ["exp", "sub", "iss", "aud"]},
            leeway=5,
        )
        if not claims.get("sub"):
            raise jwt.InvalidTokenError("Missing subject")
        return claims
    except (jwt.PyJWTError, ValueError, RuntimeError) as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired Supabase session") from exc


def require_supabase_user(request: Request) -> dict[str, Any]:
    """FastAPI dependency for routes explicitly migrated to Supabase Auth."""
    authorization = request.headers.get("authorization", "")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(status_code=401, detail="Not signed in")
    claims = verify_supabase_token(token.strip())
    return {
        "user_id": claims["sub"],
        "email": claims.get("email"),
        "auth_provider": "supabase",
        "claims": claims,
    }
