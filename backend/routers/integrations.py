"""Integrações com contas conectadas do dono da loja (connectors):
- Newsletter real via Mailchimp (inscrição do rodapé);
- Catálogo sincronizado com Google Sheets (importar/exportar);
- Novidades publicadas no Notion (lidas pela Home).

Toda mudança começa de uma ação do usuário no app (formulário/botão do Painel)."""

import hashlib
import os
import re
import time

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field

from lib.db import db
from lib.postgres import SessionLocal
from lib.repositories.neon_catalog import create_ebook, get_ebook, list_ebooks, update_ebook
from lib.repositories.neon_settings import get_settings
from lib.providers import call_provider
from lib.roles import require_role
from models.ebook import Ebook

router = APIRouter()


# ---------- Newsletter (Mailchimp) ----------

class NewsletterIn(BaseModel):
    email: EmailStr


@router.post("/newsletter/subscribe", status_code=201)
async def newsletter_subscribe(body: NewsletterIn):
    endpoint = os.environ.get("MAILCHIMP_API_ENDPOINT", "").rstrip("/")
    list_id = os.environ.get("MAILCHIMP_LIST_ID", "")
    connection = os.environ.get("MAILCHIMP_CONNECTION_ID", "")
    if not (endpoint and list_id and connection):
        raise HTTPException(status_code=503, detail="Newsletter temporariamente indisponível")

    email = body.email.lower()
    subscriber_hash = hashlib.md5(email.encode()).hexdigest()
    r = await call_provider(
        connection,
        "PUT",
        f"{endpoint}/3.0/lists/{list_id}/members/{subscriber_hash}",
        json={"email_address": email, "status_if_new": "pending"},
    )
    if r.status_code not in (200, 201):
        raise HTTPException(status_code=502, detail="Não foi possível concluir a inscrição agora")
    member = r.json()
    if member.get("status") == "pending":
        return {"status": "pending", "message": "Confirme a inscrição pelo e-mail que você receberá."}
    return {"status": member.get("status", "subscribed"), "message": "Inscrição confirmada!"}


# ---------- Catálogo via Google Sheets ----------

SHEET_COLUMNS = [
    "id", "titulo", "autor", "categoria", "faixa_etaria", "preco", "link_hotmart",
    "capa_url", "destaque", "paginas", "formato", "sinopse", "descricao",
]


class SheetSyncIn(BaseModel):
    mode: str = Field(pattern="^(import|export)$")


def _use_postgres() -> bool:
    return os.environ.get("AVKI_DB_BACKEND", "mongo").lower() == "postgres"


def _sheet_id(url: str) -> str | None:
    m = re.search(r"/spreadsheets/d/([a-zA-Z0-9_-]+)", url or "")
    if m:
        return m.group(1)
    bare = (url or "").strip()
    return bare if re.fullmatch(r"[a-zA-Z0-9_-]{20,}", bare) else None


def _parse_price(raw: str) -> float:
    cleaned = raw.replace("R$", "").replace("r$", "").strip().replace(".", "").replace(",", ".")
    if cleaned.count(".") > 1:  # "1.234,56" já tratado acima; proteção extra
        cleaned = cleaned.replace(".", "", cleaned.count(".") - 1)
    try:
        return max(0.0, float(cleaned or 0))
    except ValueError:
        return 0.0


@router.post("/catalog/sync-sheet")
async def sync_sheet(body: SheetSyncIn, admin: dict = Depends(require_role("admin"))):
    connection = os.environ.get("SHEETS_CONNECTION_ID", "")
    if not connection:
        raise HTTPException(status_code=503, detail="Google Sheets não está conectado")

    if _use_postgres():
        if SessionLocal is None:
            raise HTTPException(status_code=503, detail="Banco PostgreSQL não está configurado")
        async with SessionLocal() as session:
            settings_doc = await get_settings(session)
    else:
        settings_doc = await db.settings.find_one({"id": "site"}, {"_id": 0})
    sheet_id = _sheet_id((settings_doc or {}).get("spreadsheet_url", ""))
    if not sheet_id:
        raise HTTPException(status_code=400, detail="Configure o link da planilha em Configurações primeiro")

    if body.mode == "export":
        if _use_postgres():
            async with SessionLocal() as session:
                ebooks = await list_ebooks(session, limit=500)
        else:
            ebooks = await db.ebooks.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
        values = [SHEET_COLUMNS]
        for e in ebooks:
            values.append([
                e.get("id", ""), e.get("title", ""), e.get("author", ""), e.get("category", ""),
                e.get("age_range", ""), f"{float(e.get('price', 0)):.2f}", e.get("hotmart_url", ""),
                e.get("cover_url", ""), "sim" if e.get("featured") else "nao",
                str(e.get("pages", 32)), e.get("file_format", "PDF + ePub"),
                e.get("synopsis", ""), e.get("description", ""),
            ])
        r = await call_provider(
            connection, "PUT",
            f"https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}/values/Cat%C3%A1logo!A1:M{len(values)}?valueInputOption=RAW",
            json={"values": values},
        )
        if r.status_code not in (200, 201):
            raise HTTPException(status_code=502, detail="O Google recusou a escrita na planilha (verifique o link em Configurações)")
        return {"mode": "export", "rows": len(ebooks)}

    # import
    r = await call_provider(
        connection, "GET",
        f"https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}/values/Cat%C3%A1logo!A1:M1000",
    )
    if r.status_code != 200:
        raise HTTPException(status_code=502, detail="Não foi possível ler a planilha (verifique o link em Configurações)")
    rows = r.json().get("values", [])
    if not rows:
        raise HTTPException(status_code=400, detail="A planilha está vazia — use Exportar para criar o cabeçalho")

    header = [str(cell).strip().lower() for cell in rows[0]]
    idx = {name: header.index(name) for name in SHEET_COLUMNS if name in header}
    if "titulo" not in idx:
        raise HTTPException(status_code=400, detail="A planilha precisa de uma coluna 'titulo'")

    criados, atualizados = 0, 0
    for row in rows[1:]:
        row = list(row) + [""] * (len(SHEET_COLUMNS) - len(row))

        def g(name: str, default: str = "") -> str:
            i = idx.get(name)
            value = str(row[i]).strip() if i is not None and row[i] else ""
            return value or default

        title = g("titulo")
        if not title:
            continue
        try:
            pages = int(float(g("paginas", "32") or 32))
        except ValueError:
            pages = 32
        changes = {
            "title": title,
            "author": g("autor", "E-book para toda família"),
            "category": g("categoria", "Valores & Família"),
            "age_range": g("faixa_etaria"),
            "price": _parse_price(g("preco", "0")),
            "hotmart_url": g("link_hotmart"),
            "cover_url": g("capa_url"),
            "featured": g("destaque").lower() in ("sim", "true", "1", "x"),
            "pages": max(1, pages),
            "file_format": g("formato", "PDF + ePub"),
            "synopsis": g("sinopse"),
            "description": g("descricao"),
        }
        if _use_postgres():
            async with SessionLocal() as session:
                async with session.begin():
                    doc = await get_ebook(session, g("id")) if g("id") else None
                    if not doc:
                        matches = await list_ebooks(session, query=title, limit=500)
                        doc = next((item for item in matches if item.get("title") == title), None)
                    if doc:
                        await update_ebook(session, doc["id"], changes)
                        atualizados += 1
                    else:
                        obj = Ebook(**changes)
                        await create_ebook(session, obj.model_dump())
                        criados += 1
        else:
            doc = None
            existing_id = g("id")
            if existing_id:
                doc = await db.ebooks.find_one({"id": existing_id}, {"_id": 0})
            if not doc:
                doc = await db.ebooks.find_one({"title": title}, {"_id": 0})
            if doc:
                await db.ebooks.update_one({"id": doc["id"]}, {"$set": changes})
                atualizados += 1
            else:
                obj = Ebook(**changes)
                await db.ebooks.insert_one(obj.model_dump())
                criados += 1
    return {"mode": "import", "criados": criados, "atualizados": atualizados}


# ---------- Novidades via Notion ----------

class Novidade(BaseModel):
    id: str
    title: str
    date: str | None = None
    tipo: str | None = None
    resumo: str = ""


NOVIDADES_DB_TITLE = "Novidades — E-book para toda família"
_novidades_cache: dict[str, tuple[float, list[Novidade]]] = {}


@router.get("/novidades", response_model=list[Novidade])
async def list_novidades():
    now = time.time()
    cached = _novidades_cache.get("items")
    if cached and now - cached[0] < 300:
        return cached[1]

    connection = os.environ.get("NOTION_CONNECTION_ID", "")
    if not connection:
        return []

    notion_headers = {"Notion-Version": "2022-06-28", "User-Agent": "emergent-ebook-store"}
    try:
        search = await call_provider(
            connection, "POST", "https://api.notion.com/v1/search",
            headers=notion_headers,
            json={"query": NOVIDADES_DB_TITLE, "filter": {"property": "object", "value": "database"}},
        )
        results = search.json().get("results", [])
        if not results:
            _novidades_cache["items"] = (now, [])  # banco ainda não criado/compartilhado
            return []

        database_id = results[0]["id"]
        query = await call_provider(
            connection, "POST", f"https://api.notion.com/v1/databases/{database_id}/query",
            headers=notion_headers,
            json={
                "filter": {"property": "Publicado", "checkbox": {"equals": True}},
                "sorts": [{"property": "Data", "direction": "descending"}],
            },
        )
        items: list[Novidade] = []
        for page in query.json().get("results", [])[:12]:
            props = page.get("properties", {})
            title = "".join(t.get("plain_text", "") for t in props.get("Nome", {}).get("title", []))
            if not title:
                continue
            date_value = props.get("Data", {}).get("date") or {}
            tipo = (props.get("Tipo", {}).get("select") or {}).get("name")
            resumo = "".join(t.get("plain_text", "") for t in props.get("Resumo", {}).get("rich_text", []))
            items.append(Novidade(id=page["id"], title=title, date=date_value.get("start"), tipo=tipo, resumo=resumo))
        _novidades_cache["items"] = (now, items)
        return items
    except Exception:
        # Notion fora do ar / banco não compartilhado: a Home segue sem a seção
        return []
