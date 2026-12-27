import secrets
import time
from dataclasses import dataclass, field

from fastapi import WebSocket

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # без похожих 0/O и 1/I


@dataclass
class Room:
    code: str
    host_token: str
    created: float = field(default_factory=time.monotonic)
    host: WebSocket | None = None
    pilots: dict[int, WebSocket] = field(default_factory=dict)


# комнаты живут в памяти, поэтому сервер запускается одним процессом
class RoomManager:
    def __init__(self, max_rooms: int, ttl: int) -> None:
        self.max_rooms = max_rooms
        self.ttl = ttl
        self.rooms: dict[str, Room] = {}

    def create(self) -> Room | None:
        self.cleanup()
        if len(self.rooms) >= self.max_rooms:
            return None
        code = "".join(secrets.choice(ALPHABET) for _ in range(5))
        while code in self.rooms:
            code = "".join(secrets.choice(ALPHABET) for _ in range(5))
        room = self.rooms[code] = Room(code=code, host_token=secrets.token_urlsafe(16))
        return room

    def get(self, code: str) -> Room | None:
        return self.rooms.get(code.upper())

    def cleanup(self) -> None:
        now = time.monotonic()
        for code, room in list(self.rooms.items()):
            if room.host is None and not room.pilots and now - room.created > self.ttl:
                del self.rooms[code]
