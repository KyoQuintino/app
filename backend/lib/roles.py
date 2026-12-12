"""Roles and admin gating on top of Emergent-managed Clerk auth.

The role LIST is code (ships on every publish); each person's role is data in the
`users` collection keyed by the stable Clerk user id. The first admin is whoever
signs in with a verified email listed in ADMIN_EMAIL.
"""

import os

import requests
from fastapi import Depends, HTTPException, Request
from pymongo import ReturnDocument

from clerk_auth import require_user, read_admin_session
from lib.db import db

# Highest first; keep `admin`.
ROLES = ["admin", "member"]
DEFAULT_ROLE = "member"
RETIRED_ROLES: dict[str, str] = {}  # removed role -> role its people move to
RANK = {r: len(ROLES) - i for i, r in enumerate(ROLES)}

# Which Clerk instance signed the person in: the first publish copies preview users into Live's database.
ENV = "live" if os.environ.get("CLERK_PUBLISHABLE_KEY", "").startswith("pk_live_") else "preview"
IN_ENV = {"env": {"$in": [ENV, None]}}


def effective_role(role) -> str:
    role = RETIRED_ROLES.get(role, role)
    return role if role in ROLES else DEFAULT_ROLE


def _clerk_user(user_id: str) -> dict:
    key = os.environ.get("CLERK_SECRET_KEY", "")
    r = requests.get(
        f"https://api.clerk.com/v1/users/{user_id}",
        timeout=10,
        headers={"Authorization": f"Bearer {key}", "User-Agent": "emergent-app"},
    )
    r.raise_for_status()
    return r.json()


def _admin_emails() -> set[str]:
    return {e.strip().lower() for e in os.environ.get("ADMIN_EMAIL", "").split(",") if e.strip()}


def _is_admin_email(clerk_user: dict) -> bool:
    admins = _admin_emails()
    return any(
        e["email_address"].lower() in admins and (e.get("verification") or {}).get("status") == "verified"
        for e in clerk_user.get("email_addresses", [])
    )


def _primary_email(clerk_user: dict) -> str:
    emails = clerk_user.get("email_addresses", [])
    primary_id = clerk_user.get("primary_email_address_id")
    for e in emails:
        if e.get("id") == primary_id:
            return e["email_address"]
    return emails[0]["email_address"] if emails else ""


async def current_member(request: Request) -> dict:
    admin_session = read_admin_session(request)
    if admin_session:
        return {"user_id": "site-admin", "email": admin_session["email"], "role": "admin", "env": ENV}
    user = require_user(request)
    uid = user["user_id"]
    member = await db.users.find_one({"user_id": uid}, {"_id": 0})
    if member is None or not member.get("role"):
        # First sign-in (or a user from before roles existed): one Clerk lookup, never per request.
        clerk_user = _clerk_user(uid)
        role = "admin" if _is_admin_email(clerk_user) else DEFAULT_ROLE
        email = _primary_email(clerk_user)
        await db.users.update_one(
            {"user_id": uid, "role": {"$in": [None, ""]}},
            {"$set": {"role": role, "email": email}},
        )
        member = await db.users.find_one_and_update(
            {"user_id": uid},
            {"$setOnInsert": {"user_id": uid, "role": role, "email": email}},
            upsert=True,
            projection={"_id": 0},
            return_document=ReturnDocument.AFTER,
        )
    if member.get("env") != ENV:
        await db.users.update_one({"user_id": uid}, {"$set": {"env": ENV}})
    return {**member, "env": ENV, "role": effective_role(member.get("role"))}


def require_role(*roles: str):
    async def check(member: dict = Depends(current_member)) -> dict:
        if member["role"] not in roles:
            raise HTTPException(status_code=403, detail="Not allowed")
        return member

    return check
