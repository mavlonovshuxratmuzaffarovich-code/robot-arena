from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import Settings
from .routers import api, ws
from .services.matches import MatchStore
from .services.rooms import RoomManager


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    app = FastAPI(title="Robot Arena API", version="1.0.0")
    app.state.settings = settings
    app.state.matches = MatchStore(settings.db_path)
    app.state.rooms = RoomManager(settings.max_rooms, settings.room_ttl_seconds)

    if settings.cors_origins:
        app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])

    app.include_router(api.router)
    app.include_router(ws.router)

    # если фронтенд собран, раздаём его отсюда же
    if (settings.static_dir / "index.html").is_file():
        app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="frontend")
    return app


app = create_app()
