"""Safe, one-way MongoDB -> Neon copy for catalog and site settings.

Default mode is a read-only dry run. Writes require --apply and use
ON CONFLICT DO NOTHING so existing Neon rows are never overwritten.
"""
from __future__ import annotations

import argparse
import asyncio
import os
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from models.ebook import Ebook
from models.postgres import EbookRow, SiteSettingsRow
from models.site import SiteSettings

load_dotenv()


def _aware(value: Any) -> Any:
    if isinstance(value, datetime) and value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def normalize_ebook(document: dict[str, Any]) -> dict[str, Any]:
    source = {key: value for key, value in document.items() if key != "_id"}
    if "created_at" in source:
        source["created_at"] = _aware(source["created_at"])
    ebook = Ebook.model_validate(source)
    data = ebook.model_dump()
    data["price"] = Decimal(str(data["price"]))
    if data["sale_price"] is not None:
        data["sale_price"] = Decimal(str(data["sale_price"]))
    return data


def normalize_settings(document: dict[str, Any] | None) -> dict[str, Any]:
    source = {key: value for key, value in (document or {}).items() if key != "_id"}
    settings = SiteSettings.model_validate(source)
    data = settings.model_dump(mode="json")
    data["videos"] = data["videos"]
    return data


async def run(apply: bool) -> int:
    mongo_url = os.getenv("MONGO_URL")
    db_name = os.getenv("DB_NAME")
    # Prefer the isolated migration secret; keep DATABASE_URL as a backwards-
    # compatible fallback for controlled local runs.
    database_url = os.getenv("NEON_MIGRATION_DATABASE_URL") or os.getenv("DATABASE_URL")
    if not mongo_url or not db_name:
        raise RuntimeError("Configure MONGO_URL e DB_NAME no ambiente seguro.")
    if not database_url:
        raise RuntimeError(
            "Configure NEON_MIGRATION_DATABASE_URL com a conexão da branch "
            "avki-migration-dev no ambiente seguro."
        )
    if database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql+asyncpg://", 1)
    elif database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)

    mongo = AsyncIOMotorClient(mongo_url)
    engine = create_async_engine(database_url, pool_pre_ping=True, connect_args={"ssl": "require"})
    Session = async_sessionmaker(engine, expire_on_commit=False)
    try:
        source_ebooks = await mongo[db_name]["ebooks"].find({}, {"_id": 0}).to_list(length=None)
        settings_doc = await mongo[db_name]["settings"].find_one({"id": "site"}, {"_id": 0})
        ebook_rows = [normalize_ebook(doc) for doc in source_ebooks]
        settings_row = normalize_settings(settings_doc)

        async with Session() as session:
            target_ebooks = int((await session.execute(select(func.count()).select_from(EbookRow))).scalar_one())
            target_settings = int((await session.execute(select(func.count()).select_from(SiteSettingsRow))).scalar_one())
        print("MODO:", "APLICAR" if apply else "SIMULAÇÃO (nenhuma gravação)")
        print(f"E-books na origem: {len(ebook_rows)} | linhas atuais no Neon: {target_ebooks}")
        print(f"Configuração na origem: {'1 (documento)' if settings_doc else 'padrão (documento ausente)'} | linhas atuais no Neon: {target_settings}")
        print("Estratégia: inserir somente IDs ainda inexistentes; nunca sobrescrever dados no Neon.")
        if not apply:
            print("Simulação concluída. Revise os totais e faça backup antes de executar com --apply.")
            return 0

        async with Session() as session:
            async with session.begin():
                if ebook_rows:
                    stmt = insert(EbookRow).values(ebook_rows).on_conflict_do_nothing(index_elements=["id"])
                    inserted_ebooks = len((await session.execute(stmt.returning(EbookRow.id))).scalars().all())
                else:
                    inserted_ebooks = 0
                settings_stmt = insert(SiteSettingsRow).values(**settings_row).on_conflict_do_nothing(index_elements=["id"])
                inserted_settings = len((await session.execute(settings_stmt.returning(SiteSettingsRow.id))).scalars().all())

            async with Session() as verify:
                final_ebooks = int((await verify.execute(select(func.count()).select_from(EbookRow))).scalar_one())
                final_settings = int((await verify.execute(select(func.count()).select_from(SiteSettingsRow))).scalar_one())
            print(f"Inseridos: {inserted_ebooks} e-books e {inserted_settings} configuração.")
            print(f"Totais no Neon após cópia: {final_ebooks} e-books; {final_settings} configuração.")
            print("Atenção: valide IDs e conteúdo no ambiente de desenvolvimento antes de habilitar qualquer rota.")
        return 0
    finally:
        mongo.close()
        await engine.dispose()


def main() -> None:
    parser = argparse.ArgumentParser(description="Cópia controlada de MongoDB para Neon (catálogo e configurações).")
    parser.add_argument("--apply", action="store_true", help="Grava no Neon. Sem esta opção, apenas simula.")
    args = parser.parse_args()
    raise SystemExit(asyncio.run(run(apply=args.apply)))


if __name__ == "__main__":
    main()
