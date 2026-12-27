import asyncio
from contextlib import asynccontextmanager, suppress
from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List
import uuid
from datetime import datetime


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
from lib.db import client, db, ensure_indexes
from lib.postgres import check_postgres_connection, close_postgres, engine as postgres_engine

try:  # launched as `backend.server` (the default)
    from backend.clerk_auth import clerk_router
except ModuleNotFoundError:  # launched from inside backend/ as `server`
    from clerk_auth import clerk_router

from routers import admin, assistant, contact, ebooks, integrations, site_settings, testimonials, users


# Startup runs before the yield, shutdown after it. Add your own setup/teardown here.
@asynccontextmanager
async def lifespan(app: FastAPI):
    use_postgres = os.environ.get("AVKI_DB_BACKEND", "mongo").lower() == "postgres"
    if use_postgres:
        if postgres_engine is None:
            raise RuntimeError("AVKI_DB_BACKEND=postgres exige DATABASE_URL configurada")
        # Fail fast in Preview if Neon is unreachable; never silently fall back to Mongo.
        await check_postgres_connection()
    app.state.index_task = asyncio.create_task(ensure_indexes())  # Mongo remains available during staged migration
    try:
        yield
    finally:
        app.state.index_task.cancel()
        with suppress(asyncio.CancelledError):
            await app.state.index_task
        client.close()
        await close_postgres()


# Create the main app without a prefix
app = FastAPI(lifespan=lifespan)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    _ = await db.status_checks.insert_one(status_obj.model_dump())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

# Emergent-managed Clerk auth (/api/clerk/config + /api/__clerk production relay)
app.include_router(clerk_router)

# Resource routers, each exposing its own APIRouter
api_router.include_router(ebooks.router)
api_router.include_router(site_settings.router)
api_router.include_router(contact.router)
api_router.include_router(testimonials.router)
api_router.include_router(assistant.router)
api_router.include_router(users.router)
api_router.include_router(integrations.router)
api_router.include_router(admin.router)

# Include the router in the main app (stays last)
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
