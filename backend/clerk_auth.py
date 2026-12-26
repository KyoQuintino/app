"""Emergent-managed Clerk auth, inert until CLERK_PUBLISHABLE_KEY/CLERK_SECRET_KEY
are set: /api/clerk/config for the frontend, the /api/__clerk production relay
(zero DNS per app), and the require_user dependency for protected routes."""

import os
import hmac
import hashlib
import json
import time
import secrets
from functools import lru_cache

from pydantic import BaseModel, EmailStr

import jwt
import requests
from fastapi import APIRouter, HTTPException, Request, Response
from requests.adapters import HTTPAdapter
from starlette.concurrency import run_in_threadpool
from urllib3.util.retry import Retry
from passlib.context import CryptContext
import httpx

try:
    from backend.lib.db import db
except ModuleNotFoundError:
    from lib.db import db

CLERK_FRONTEND_API = "https://frontend-api.clerk.dev"
CLERK_BACKEND_API = "https://api.clerk.com/v1"
PROXY_PATH = "/api/__clerk"

# Per-hop headers are never relayed; requests decodes the body, so its encoding goes too.
_HOP_HEADERS = {
    "host", "connection", "keep-alive", "content-length", "transfer-encoding",
    "te", "trailer", "upgrade", "proxy-authorization", "proxy-authenticate",
    "content-encoding",
}

clerk_router = APIRouter(prefix="/api")
_http = requests.Session()
# Clerk's edge closes idle keep-alive connections; retry idempotent calls on a dropped one.
_retry = Retry(total=2, connect=2, read=2, status=0, backoff_factor=0.1,
               allowed_methods=frozenset({"GET", "HEAD", "OPTIONS"}))
_http.mount("https://", HTTPAdapter(pool_maxsize=40, max_retries=_retry))  # matches the threadpool size


def _publishable_key() -> str:
    return os.environ.get("CLERK_PUBLISHABLE_KEY", "")


def _secret_key() -> str:
    return os.environ.get("CLERK_SECRET_KEY", "")


def _is_production() -> bool:
    # Only production instances are served through the /api/__clerk proxy.
    return _publishable_key().startswith("pk_live_")


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else ""


@clerk_router.get("/clerk/config")
def clerk_config():
    """What the frontend needs to start Clerk (the publishable key is public)."""
    key = _publishable_key()
    return {
        "enabled": bool(key and _secret_key()),
        "publishable_key": key,
        "proxy_url": PROXY_PATH if _is_production() else "",
    }


@clerk_router.api_route("/__clerk/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def clerk_proxy(path: str, request: Request):
    """Relay Clerk's Frontend API through this app's own domain."""
    if not _is_production():
        raise HTTPException(status_code=404)
    host = request.headers.get("x-forwarded-host") or request.headers.get("host", "")
    headers = {k: v for k, v in request.headers.items() if k.lower() not in _HOP_HEADERS}
    headers["Clerk-Proxy-Url"] = f"https://{host.split(',')[0].strip()}{PROXY_PATH}"
    headers["Clerk-Secret-Key"] = _secret_key()
    headers["X-Forwarded-For"] = _client_ip(request)
    headers["Accept-Encoding"] = "gzip"  # requests cannot decode brotli

    try:
        upstream = await run_in_threadpool(
            _http.request,
            request.method,
            f"{CLERK_FRONTEND_API}/{path}",
            params=list(request.query_params.multi_items()),
            headers=headers,
            data=await request.body(),
            allow_redirects=False,
            timeout=30,
        )
    except requests.RequestException:
        # Clerk's frontend retries a 502; an unhandled error would be a bare 500.
        return Response(status_code=502)
    response = Response(content=upstream.content, status_code=upstream.status_code)
    raw = upstream.raw.headers
    for name in {n.lower() for n in raw.keys()} - _HOP_HEADERS:
        # getlist keeps every Set-Cookie separate; joining them breaks sessions.
        for value in raw.getlist(name):
            response.raw_headers.append((name.encode(), value.encode()))
    return response


@lru_cache(maxsize=1)
def _jwks_client(secret_key: str) -> jwt.PyJWKClient:
    # Caches Clerk's signing keys and refetches when it meets a new key id.
    return jwt.PyJWKClient(
        f"{CLERK_BACKEND_API}/jwks",
        # Clerk's edge rejects urllib's default User-Agent (Cloudflare 1010).
        headers={"Authorization": f"Bearer {secret_key}", "User-Agent": "emergent-clerk-auth"},
        lifespan=3600,
        timeout=10,
    )


def verify_session_token(token: str) -> dict:
    """Return the verified claims of a Clerk session token, or raise 401."""
    try:
        key = _jwks_client(_secret_key()).get_signing_key_from_jwt(token).key
        return jwt.decode(token, key=key, algorithms=["RS256"], leeway=5)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired session")


def require_user(request: Request) -> dict:
    """FastAPI dependency: the signed-in user from `Authorization: Bearer`
    (frontend getToken()) or Clerk's `__session` cookie; user["user_id"] is stable."""
    if not _secret_key():
        raise HTTPException(status_code=503, detail="Clerk is not configured")
    auth = request.headers.get("authorization", "")
    token = auth[7:] if auth.lower().startswith("bearer ") else request.cookies.get("__session", "")
    if not token:
        raise HTTPException(status_code=401, detail="Not signed in")
    claims = verify_session_token(token)
    return {"user_id": claims["sub"], "session_id": claims.get("sid"), "claims": claims}


class AdminLoginBody(BaseModel):
    email: EmailStr
    password: str


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetComplete(BaseModel):
    token: str
    password: str


_passwords = CryptContext(schemes=["bcrypt"], deprecated="auto")


_ADMIN_EMAIL = "markyoquintino@gmail.com"
_ADMIN_COOKIE = "dq_admin_session"
_SESSION_TTL = 12 * 60 * 60


def _session_secret() -> str:
    return os.environ.get("SESSION_SECRET", "")


def _sign_session(email: str) -> str:
    payload = json.dumps({"email": email, "exp": int(time.time()) + _SESSION_TTL}, separators=(",", ":")).encode()
    encoded = __import__("base64").urlsafe_b64encode(payload).decode().rstrip("=")
    signature = hmac.new(_session_secret().encode(), encoded.encode(), hashlib.sha256).hexdigest()
    return encoded + "." + signature


def read_admin_session(request: Request) -> dict | None:
    token = request.cookies.get(_ADMIN_COOKIE, "")
    secret = _session_secret()
    if not token or not secret:
        return None
    try:
        encoded, signature = token.rsplit(".", 1)
        expected = hmac.new(secret.encode(), encoded.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        padded = encoded + "=" * (-len(encoded) % 4)
        claims = json.loads(__import__("base64").urlsafe_b64decode(padded))
        if claims.get("email") != _ADMIN_EMAIL or int(claims.get("exp", 0)) < int(time.time()):
            return None
        return claims
    except (ValueError, TypeError, json.JSONDecodeError):
        return None


async def _admin_password_hash() -> str:
    record = await db["admin_auth"].find_one({"_id": "primary"})
    if record and record.get("password_hash"):
        return record["password_hash"]
    configured = os.environ.get("ADMIN_PASSWORD", "")
    if not configured:
        return ""
    password_hash = _passwords.hash(configured)
    await db["admin_auth"].update_one(
        {"_id": "primary"},
        {"$setOnInsert": {"password_hash": password_hash}},
        upsert=True,
    )
    record = await db["admin_auth"].find_one({"_id": "primary"})
    return record.get("password_hash", password_hash)


@clerk_router.post("/admin-auth/login")
async def admin_login(body: AdminLoginBody, response: Response):
    secret = _session_secret()
    stored_hash = await _admin_password_hash()
    if not stored_hash or not secret:
        raise HTTPException(status_code=503, detail="A autenticação administrativa ainda não foi configurada.")
    if body.email.lower() != _ADMIN_EMAIL or not _passwords.verify(body.password, stored_hash):
        raise HTTPException(status_code=401, detail="E-mail ou senha incorretos.")
    response.set_cookie(
        key=_ADMIN_COOKIE,
        value=_sign_session(_ADMIN_EMAIL),
        max_age=_SESSION_TTL,
        httponly=True,
        secure=os.environ.get("COOKIE_SECURE", "true").lower() == "true",
        samesite="strict",
        path="/",
    )
    return {"email": _ADMIN_EMAIL, "role": "admin"}


@clerk_router.post("/admin-auth/password-reset/request")
async def request_admin_password_reset(body: PasswordResetRequest, request: Request):
    # Always return the same response to avoid revealing whether an address is registered.
    if body.email.lower() == _ADMIN_EMAIL:
        api_key = os.environ.get("RESEND_API_KEY", "")
        if api_key:
            token = secrets.token_urlsafe(32)
            token_hash = hashlib.sha256(token.encode()).hexdigest()
            expires_at = int(time.time()) + 30 * 60
            await db["admin_password_resets"].delete_many({"email": _ADMIN_EMAIL})
            await db["admin_password_resets"].insert_one({
                "email": _ADMIN_EMAIL,
                "token_hash": token_hash,
                "expires_at": expires_at,
                "used": False,
            })
            base_url = os.environ.get("APP_PUBLIC_URL", str(request.base_url).rstrip("/"))
            reset_url = f"{base_url}/reset-password?token={token}"
            async with httpx.AsyncClient(timeout=15) as client:
                result = await client.post(
                    "https://api.resend.com/emails",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={
                        "from": os.environ.get("RESEND_FROM_EMAIL", "AVKI <onboarding@resend.dev>"),
                        "to": [_ADMIN_EMAIL],
                        "subject": "Recuperação de senha do AVKI",
                        "html": (
                            "<p>Recebemos uma solicitação para redefinir a senha administrativa do AVKI.</p>"
                            f'<p><a href="{reset_url}">Criar uma nova senha</a></p>'
                            "<p>Este link expira em 30 minutos e só pode ser usado uma vez. "
                            "Se você não solicitou, ignore esta mensagem.</p>"
                        ),
                    },
                )
            if result.is_error:
                await db["admin_password_resets"].delete_many({"email": _ADMIN_EMAIL})
                raise HTTPException(status_code=502, detail="Não foi possível enviar o e-mail de recuperação.")
    return {"message": "Se o endereço estiver autorizado, você receberá instruções por e-mail."}


@clerk_router.post("/admin-auth/password-reset/confirm")
async def confirm_admin_password_reset(body: PasswordResetComplete):
    if len(body.password) < 12:
        raise HTTPException(status_code=400, detail="A nova senha deve ter pelo menos 12 caracteres.")
    token_hash = hashlib.sha256(body.token.encode()).hexdigest()
    reset = await db["admin_password_resets"].find_one({
        "email": _ADMIN_EMAIL,
        "token_hash": token_hash,
        "used": False,
        "expires_at": {"$gt": int(time.time())},
    })
    if not reset:
        raise HTTPException(status_code=400, detail="Link inválido ou expirado. Solicite outro.")
    await db["admin_auth"].update_one(
        {"_id": "primary"},
        {"$set": {"password_hash": _passwords.hash(body.password), "updated_at": int(time.time())}},
        upsert=True,
    )
    await db["admin_password_resets"].update_one({"_id": reset["_id"]}, {"$set": {"used": True}})
    await db["admin_password_resets"].delete_many({"email": _ADMIN_EMAIL, "used": {"$ne": True}})
    return {"message": "Senha atualizada. Você já pode entrar no painel."}


@clerk_router.post("/admin-auth/logout")
def admin_logout(response: Response):
    response.delete_cookie(_ADMIN_COOKIE, path="/", httponly=True, secure=os.environ.get("COOKIE_SECURE", "true").lower() == "true", samesite="strict")
    return {"ok": True}


@clerk_router.get("/admin-auth/me")
def admin_me(request: Request):
    session = read_admin_session(request)
    if not session:
        raise HTTPException(status_code=401, detail="Sessão administrativa inválida ou expirada.")
    return {"email": session["email"], "role": "admin"}
