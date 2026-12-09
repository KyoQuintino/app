"""Signed-in identity (/me) and the admin Users page (role management)."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from lib.db import db
from lib.roles import (
    IN_ENV,
    ROLES,
    RANK,
    current_member,
    effective_role,
    require_role,
)

router = APIRouter()


class RoleIn(BaseModel):
    role: str


@router.get("/me")
async def me(member: dict = Depends(current_member)):
    return member


@router.get("/users")
async def list_users(admin: dict = Depends(require_role("admin"))):
    people = await db.users.find(IN_ENV, {"_id": 0}).to_list(1000)
    return {
        "roles": [r for r in ROLES if RANK[r] <= RANK[admin["role"]]],
        "users": [{**p, "role": effective_role(p.get("role"))} for p in people],
    }


@router.patch("/users/{user_id}/role")
async def set_role(user_id: str, body: RoleIn, admin: dict = Depends(require_role("admin"))):
    if body.role not in ROLES or RANK[body.role] > RANK[admin["role"]]:
        raise HTTPException(status_code=403, detail="Not allowed")
    target = await db.users.find_one({"user_id": user_id, **IN_ENV}, {"_id": 0})
    if target is None:
        raise HTTPException(status_code=404, detail="Not found")
    if (
        effective_role(target.get("role")) == "admin"
        and body.role != "admin"
        and await db.users.count_documents({"role": "admin", **IN_ENV}) <= 1
    ):
        raise HTTPException(status_code=409, detail="Keep at least one admin")
    await db.users.update_one({"user_id": user_id}, {"$set": {"role": body.role}})
    return {"user_id": user_id, "role": body.role}
