"""Pure contract tests for the Neon chat repository; no DB is contacted."""

from datetime import datetime, timezone

from lib.repositories.neon_chat import build_turn_messages


def test_chat_turn_preserves_existing_history_message_contract():
    timestamp = datetime(2026, 12, 27, tzinfo=timezone.utc)
    messages = build_turn_messages("Olá", "Como posso ajudar?", timestamp)

    assert messages == [
        {"role": "user", "content": "Olá", "ts": timestamp},
        {"role": "assistant", "content": "Como posso ajudar?", "ts": timestamp},
    ]


def test_chat_turn_uses_same_timestamp_for_both_messages():
    timestamp = datetime.now(timezone.utc)
    user_message, assistant_message = build_turn_messages("Pergunta", "Resposta", timestamp)

    assert user_message["ts"] == assistant_message["ts"]
    assert user_message["role"] == "user"
    assert assistant_message["role"] == "assistant"
