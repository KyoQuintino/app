"""Verify both identities for a future Clerk -> Supabase account-link flow.

This module deliberately does not persist links or modify purchases. Persistence
must be added only after the private Supabase table/RPC and transactional rules
have been reviewed and tested.
"""

from typing import Any

from fastapi import HTTPException

try:  # package import when launched from the repository root
    from backend.clerk_auth import verify_session_token
    from backend.supabase_auth import verify_supabase_token
except ModuleNotFoundError:  # launched with backend/ as the working directory
    from clerk_auth import verify_session_token
    from supabase_auth import verify_supabase_token


def verify_account_linking_tokens(
    clerk_token: str,
    supabase_token: str,
) -> dict[str, str]:
    """Return verified provider IDs only when both sessions are valid.

    E-mail equality is intentionally not used as proof of identity. The caller
    must never accept IDs supplied separately by the browser.
    """
    if not clerk_token or not supabase_token:
        raise HTTPException(status_code=401, detail="Both authenticated sessions are required")

    clerk_claims: dict[str, Any] = verify_session_token(clerk_token)
    supabase_claims: dict[str, Any] = verify_supabase_token(supabase_token)

    clerk_user_id = clerk_claims.get("sub")
    supabase_user_id = supabase_claims.get("sub")

    if not isinstance(clerk_user_id, str) or not clerk_user_id.strip():
        raise HTTPException(status_code=401, detail="Invalid Clerk identity")
    if not isinstance(supabase_user_id, str) or not supabase_user_id.strip():
        raise HTTPException(status_code=401, detail="Invalid Supabase identity")

    return {
        "legacy_provider": "clerk",
        "legacy_user_id": clerk_user_id,
        "supabase_user_id": supabase_user_id,
    }
