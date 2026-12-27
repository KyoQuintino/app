"""PostgreSQL repository for assistant conversation history.

Appends each completed turn atomically while preserving the Mongo history shape.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from models.postgres import ChatSessionRow


def build_turn_messages(user_message: str, reply: str, timestamp: datetime) -> list[dict[str, Any]]:
    """Build the exact message shape consumed by the history endpoint."""
    return [
        {"role": "user", "content": user_message, "ts": timestamp},
        {"role": "assistant", "content": reply, "ts": timestamp},
    ]


async def append_turn(
    session: AsyncSession,
    session_id: str,
    user_message: str,
    reply: str,
    timestamp: datetime,
) -> None:
    """Atomically append a turn; concurrent requests won't overwrite messages."""
    messages = build_turn_messages(user_message, reply, timestamp)
    stmt = insert(ChatSessionRow).values(
        id=session_id,
        messages=messages,
        created_at=timestamp,
        updated_at=timestamp,
    ).on_conflict_do_update(
        index_elements=[ChatSessionRow.id],
        set_={
            "messages": ChatSessionRow.messages.op("||")(insert(ChatSessionRow).excluded.messages),
            "updated_at": func.now(),
        },
    )
    await session.execute(stmt)


async def get_history(session: AsyncSession, session_id: str, *, limit: int = 40) -> list[dict[str, Any]]:
    result = await session.execute(
        select(ChatSessionRow.messages).where(ChatSessionRow.id == session_id)
    )
    messages = result.scalar_one_or_none() or []
    return messages[-min(max(int(limit), 1), 40):]
