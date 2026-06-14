from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from app.auth import RedirectException, redirect_exception_handler
from app.config import settings
from app.routers import dashboard, webhooks

BASE_DIR = Path(__file__).resolve().parent


def create_app() -> FastAPI:
    app = FastAPI(title="Family Grocery Assistant")
    app.add_middleware(SessionMiddleware, secret_key=settings.dashboard_secret)
    app.add_exception_handler(RedirectException, redirect_exception_handler)
    app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
    app.include_router(dashboard.router)
    app.include_router(webhooks.router)
    return app


app = create_app()
