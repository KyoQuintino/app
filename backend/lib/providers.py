"""Token de acesso a contas conectadas (connectors) para o backend chamar
APIs de terceiros — conforme references/apps.md do skill de connectors.

O token fica só em memória, nunca em arquivo, banco ou log."""

import os
import time
from datetime import datetime

import httpx

CONNECTORS_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
# A chave é opcional para o site iniciar. Só operações de integrações conectadas
# precisam dela; sua ausência não pode impedir login nem derrubar a API inteira.
EMERGENT_KEY = (os.environ.get("EMERGENT_LLM_KEY") or "").strip()
_tokens: dict[str, tuple[str, float]] = {}


class ConnectorError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


def _expiry(expires_at: str | None) -> float:
    # Sem expiração legível: reutiliza por 5 minutos e pede outro.
    try:
        return datetime.fromisoformat(expires_at.replace("Z", "+00:00")).timestamp()  # type: ignore[union-attr]
    except (AttributeError, ValueError):
        return time.time() + 300


async def provider_token(connection_id: str, fresh: bool = False) -> str:
    if not EMERGENT_KEY:
        raise ConnectorError("integration_not_configured", "Integrações externas não estão configuradas neste ambiente")
    token, expires = _tokens.get(connection_id, ("", 0.0))
    if token and not fresh and time.time() < expires - 60:
        return token
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            CONNECTORS_BASE.rstrip("/") + "/connectors/v2/access-token",
            headers={"Authorization": f"Bearer {EMERGENT_KEY}"},
            json={"connection_id": connection_id},
        )
    body = r.json()
    if r.status_code != 200:
        raise ConnectorError(body.get("code", "provider_error"), body.get("message", r.text))
    _tokens[connection_id] = (body["access_token"], _expiry(body.get("expires_at")))
    return body["access_token"]


async def call_provider(connection_id: str, method: str, url: str, headers: dict | None = None, **kwargs) -> httpx.Response:
    """Chama a API do provedor; em 401 pega um token novo uma vez e repete."""
    for fresh in (False, True):
        token = await provider_token(connection_id, fresh=fresh)
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.request(method, url, headers={**(headers or {}), "Authorization": f"Bearer {token}"}, **kwargs)
        if r.status_code != 401:
            return r
    return r
