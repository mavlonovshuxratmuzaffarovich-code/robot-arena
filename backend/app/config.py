import os
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Settings:
    db_path: Path = field(default_factory=lambda: Path(os.getenv("ARENA_DB", ROOT / "backend" / "data" / "arena.db")))
    static_dir: Path = field(default_factory=lambda: Path(os.getenv("ARENA_STATIC", ROOT / "frontend" / "dist")))
    cors_origins: list[str] = field(default_factory=lambda: [o for o in os.getenv("ARENA_CORS", "").split(",") if o])
    max_rooms: int = 200
    room_ttl_seconds: int = 6 * 60 * 60
    max_message_bytes: int = 1024
