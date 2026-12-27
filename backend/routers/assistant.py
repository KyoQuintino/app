"""AI assistant ("Assistente de Leitura Familiar") — streams replies over SSE and
recommends e-books from the live catalog. Model: OpenAI gpt-5.2 via the Emergent
LLM universal key."""

import json
import os
import re
from datetime import datetime, timezone

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from litellm import acompletion

from lib.db import db
from lib.postgres import SessionLocal
from lib.repositories.neon_chat import append_turn, get_history
from models.ebook import ebook_from_doc
from models.site import ChatIn

router = APIRouter()

MODEL_NAME = "openai/gpt-5.2"

SYSTEM_BASE = """Você é o Assistente de Leitura Familiar da loja "E-book para toda família", uma livraria digital brasileira de e-books para famílias.

Sua missão: ajudar pais, mães, avós e crianças a encontrarem o e-book perfeito e responder dúvidas sobre a loja.

Regras:
- Responda SEMPRE em português do Brasil, com tom acolhedor, caloroso e objetivo.
- Respostas curtas (máximo de 120 palavras). Use frases simples, como uma conversa entre amigos.
- Recomende SEMPRE títulos específicos do catálogo abaixo, citando o nome exato do e-book.
- Não invente títulos, autores ou preços fora do catálogo.
- Entrega: após o pagamento, o e-book é enviado por e-mail em segundos, em formato PDF e ePub (funciona em celular, tablet, computador e Kindle).
- Pagamento: processado com segurança pela Hotmart, com garantia incondicional de 7 dias.
- Se pedirem falar com a equipe, indique a página de Contato.
- Se não souber algo (ex.: links de pagamento específicos), diga com honestidade que a equipe está finalizando o detalhe e sugira a página Contato.

CATÁLOGO ATUAL:
"""

CATEGORY_HINTS = {
    "Infantil (0-5)": ["bebê", "bebe", "pequeno", "pequena", "pequenos", "infantil", "pré-escola", "pre-escola", "primeira infância", "ler para bebê"],
    "Contos (6-10)": ["conto", "contos", "histórias", "historias", "escolar", "escola", "infância", "infancia", "estrelas", "mar"],
    "Valores & Família": ["valores", "família", "familia", "avós", "avos", "vovó", "vovo", "memórias", "memorias", "amizade", "emoções", "emocoes", "compartilhar", "união", "uniao"],
    "Guia para Pais": ["pais", "mãe", "mae", "mães", "maes", "pai", "educação", "educacao", "rotina", "rotinas", "criar", "maternidade", "paternidade", "guia", "dicas"],
    "Aventuras Juvenis": ["juvenil", "adolescente", "aventura", "aventuras", "mistério", "misterio", "mapa", "tesouro", "fantasia", "magia"],
}


AGE_RE = re.compile(r"(\d{1,2})\s*anos?")
WORD_RE = re.compile(r"[a-zà-ú]{5,}")


def _sse(obj: dict) -> str:
    return f"data: {json.dumps(obj, ensure_ascii=False)}\n\n"


def _catalog_block(docs: list[dict]) -> str:
    lines = []
    for d in docs:
        price = f"R$ {d.get('price', 0):.2f}".replace(".", ",")
        synopsis = (d.get("synopsis") or "").strip()[:110]
        lines.append(
            f"- {d.get('title', '')} | Categoria: {d.get('category', '')} | Idade: {d.get('age_range', 'todas')} | Preço: {price} | {synopsis}"
        )
    return "\n".join(lines)


def _recommend(docs: list[dict], text: str, reply: str) -> list[dict]:
    t = f" {text.lower()} {reply.lower()} "
    scored: list[tuple[float, dict]] = []
    for d in docs:
        score = 0.0
        title = d.get("title", "").lower()
        if title and title[:25] in t:
            score += 5
        title_words = set(WORD_RE.findall(title))
        score += min(3, sum(1 for w in title_words if f" {w} " in t))
        for hint in CATEGORY_HINTS.get(d.get("category", ""), []):
            if hint in t:
                score += 2
        ages = [int(n) for n in re.findall(r"\d{1,2}", d.get("age_range", ""))]
        mentioned = [int(v) for v in AGE_RE.findall(t)]
        if ages and mentioned:
            for v in mentioned:
                if min(ages) - 1 <= v <= max(ages) + 1:
                    score += 3
        if d.get("featured"):
            score += 0.4
        scored.append((score, d))
    scored.sort(key=lambda pair: -pair[0])
    top = [d for s, d in scored if s > 0.4][:3]
    if not top:
        featured = [d for d in docs if d.get("featured")]
        top = (featured or docs)[:3]
    return top


def _use_postgres() -> bool:
    return os.getenv("AVKI_DB_BACKEND", "mongo").strip().lower() == "postgres"


async def _save_turn(session_id: str, user_message: str, reply: str) -> None:
    now = datetime.now(timezone.utc)
    if _use_postgres():
        if SessionLocal is None:
            raise RuntimeError("DATABASE_URL não está configurada para o histórico do assistente")
        async with SessionLocal() as session:
            async with session.begin():
                await append_turn(session, session_id, user_message, reply, now)
        return
    await db.chat_sessions.update_one(
        {"id": session_id},
        {
            "$push": {
                "messages": {
                    "$each": [
                        {"role": "user", "content": user_message, "ts": now},
                        {"role": "assistant", "content": reply, "ts": now},
                    ]
                }
            },
            "$setOnInsert": {"id": session_id, "created_at": now},
            "$set": {"updated_at": now},
        },
        upsert=True,
    )


@router.get("/assistant/history/{session_id}")
async def assistant_history(session_id: str):
    if _use_postgres():
        if SessionLocal is None:
            raise RuntimeError("DATABASE_URL não está configurada para o histórico do assistente")
        async with SessionLocal() as session:
            messages = await get_history(session, session_id, limit=40)
    else:
        doc = await db.chat_sessions.find_one({"id": session_id}, {"_id": 0, "messages": 1})
        messages = (doc or {}).get("messages", [])[-40:]
    for m in messages:
        ts = m.get("ts")
        if isinstance(ts, datetime):
            m["ts"] = (ts if ts.tzinfo else ts.replace(tzinfo=timezone.utc)).isoformat()
    return {"messages": messages}


@router.post("/assistant/chat")
async def assistant_chat(body: ChatIn):
    docs = await db.ebooks.find({}, {"_id": 0}).to_list(200)
    system_message = SYSTEM_BASE + (_catalog_block(docs) or "(catálogo temporariamente vazio)")

    async def event_stream():
        parts: list[str] = []
        try:
            response = await acompletion(
                model=MODEL_NAME,
                api_key=os.environ["EMERGENT_LLM_KEY"],
                messages=[
                    {"role": "system", "content": system_message},
                    {"role": "user", "content": body.message},
                ],
                stream=True,
            )
            async for chunk in response:
                delta = chunk.choices[0].delta
                content = getattr(delta, "content", None)
                if content:
                    parts.append(content)
                    yield _sse({"type": "delta", "content": content})
        except Exception:
            yield _sse({
                "type": "error",
                "detail": "O assistente está temporariamente indisponível. Tente novamente em instantes.",
            })
            return

        reply = "".join(parts)
        try:
            await _save_turn(body.session_id, body.message, reply)
        except Exception:
            pass  # history persistence must never break the answer
        recommendations = [_sse_ebook(d) for d in _recommend(docs, body.message, reply)]
        yield _sse({"type": "done", "recommendations": recommendations})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def _sse_ebook(doc: dict) -> dict:
    return ebook_from_doc(doc).model_dump(mode="json")
