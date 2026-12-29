"""Read-only preflight for the staged MongoDB -> Neon migration.

Run from backend/ in a trusted one-off environment. This script never writes
to either database and never prints credentials or complete connection URLs.
"""
from __future__ import annotations

import asyncio
import os
from urllib.parse import urlparse

from dotenv import load_dotenv
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

load_dotenv()


def _clean_database_url(value: str) -> str:
    return value.strip().strip("\"'")


def _normalize_async_url(value: str) -> str:
    value = _clean_database_url(value)
    if value.startswith("postgres://"):
        return value.replace("postgres://", "postgresql+asyncpg://", 1)
    if value.startswith("postgresql://"):
        return value.replace("postgresql://", "postgresql+asyncpg://", 1)
    if value.startswith("postgresql+"):
        return "postgresql+asyncpg://" + value.split("://", 1)[1]
    return value


async def main() -> int:
    mongo_url = os.getenv("MONGO_URL")
    db_name = os.getenv("DB_NAME")
    neon_url = _clean_database_url(os.getenv("NEON_MIGRATION_DATABASE_URL") or "")
    missing = [
        name for name, value in (
            ("MONGO_URL", mongo_url),
            ("DB_NAME", db_name),
            ("NEON_MIGRATION_DATABASE_URL", neon_url),
        ) if not value
    ]
    if missing:
        print("PREFLIGHT: BLOQUEADO")
        print("Variáveis ausentes no ambiente seguro: " + ", ".join(missing))
        return 2

    parsed = urlparse(neon_url)
    if (
        parsed.scheme not in {"postgres", "postgresql", "postgresql+asyncpg"}
        and not parsed.scheme.startswith("postgresql+")
    ) or not parsed.hostname:
        print("PREFLIGHT: BLOQUEADO")
        print("NEON_MIGRATION_DATABASE_URL não parece ser uma URL PostgreSQL válida.")
        return 2

    # Only display non-secret host/database metadata.
    print("Origem MongoDB: variáveis presentes (valores ocultos).")
    print("Destino Neon: variáveis presentes (credenciais ocultas).")
    print(f"Host informado: {parsed.hostname}")
    print(f"Database informado: {parsed.path.lstrip('/') or '(não informado)'}")
    print("Branch esperada: avki-migration-dev (confirme no painel Neon; não inferida pela URL).")

    engine = create_async_engine(
        _normalize_async_url(neon_url),
        pool_pre_ping=True,
        connect_args={"ssl": "require"},
    )
    try:
        async with engine.connect() as connection:
            version = (await connection.execute(text("select version()"))).scalar_one()
            tables = (
                await connection.execute(
                    text("""
                        select table_name
                        from information_schema.tables
                        where table_schema = 'public'
                        order by table_name
                    """)
                )
            ).scalars().all()
        required = {
            "ebooks", "site_settings", "contact_messages", "testimonials",
            "chat_sessions", "users", "admin_credentials",
            "admin_password_resets", "status_checks", "migration_audit",
        }
        found = set(tables)
        absent = sorted(required - found)
        print("Conexão PostgreSQL: OK")
        print("Versão:", version.splitlines()[0])
        print(f"Tabelas públicas encontradas: {len(found)}")
        print("Tabelas esperadas ausentes:", ", ".join(absent) if absent else "nenhuma")
        if absent:
            print("PREFLIGHT: INCOMPLETO — nenhuma gravação foi feita.")
            return 3
        print("PREFLIGHT: CONEXÃO E SCHEMA OK.")
        print("ATENÇÃO: este teste não comprova a branch. Confirme avki-migration-dev no Neon antes de qualquer migração.")
        print("Nenhuma gravação foi feita em MongoDB ou Neon.")
        return 0
    except Exception as exc:
        # Avoid exception strings: drivers may include connection details.
        print("PREFLIGHT: FALHOU — conexão ou consulta não concluída.")
        print("Tipo do erro:", type(exc).__name__)
        return 4
    finally:
        await engine.dispose()


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
