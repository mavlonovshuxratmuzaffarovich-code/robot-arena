import sqlite3
from contextlib import closing
from pathlib import Path

from ..schemas import Match, MatchIn

SCHEMA = """
CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    at TEXT NOT NULL,
    red TEXT NOT NULL,
    yellow TEXT NOT NULL,
    red_score INTEGER NOT NULL,
    yellow_score INTEGER NOT NULL,
    winner INTEGER NOT NULL,
    reason TEXT NOT NULL
)
"""


class MatchStore:
    def __init__(self, path: Path) -> None:
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self._connect()) as db, db:
            db.execute(SCHEMA)

    def _connect(self) -> sqlite3.Connection:
        db = sqlite3.connect(self.path)
        db.row_factory = sqlite3.Row
        return db

    def add(self, match: MatchIn) -> Match:
        data = match.model_dump(mode="json")
        with closing(self._connect()) as db, db:
            cursor = db.execute(
                "INSERT INTO matches (at, red, yellow, red_score, yellow_score, winner, reason) "
                "VALUES (:at, :red, :yellow, :red_score, :yellow_score, :winner, :reason)",
                data,
            )
        return Match(id=cursor.lastrowid, **data)

    def latest(self, limit: int = 50) -> list[Match]:
        with closing(self._connect()) as db:
            rows = db.execute("SELECT * FROM matches ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
        return [Match(**dict(row)) for row in rows]
