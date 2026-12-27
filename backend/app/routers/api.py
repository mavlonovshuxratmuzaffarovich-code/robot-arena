import os
import socket
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request

from ..schemas import Info, Match, MatchIn, Room

router = APIRouter(prefix="/api")


def lan_ip() -> str | None:
    """Адрес компьютера в локальной сети, по нему подключается телефон."""
    if override := os.getenv("ARENA_LAN_IP"):
        return override
    if Path("/.dockerenv").exists():  # внутренний IP контейнера телефону не подойдёт
        return None
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))  # пакеты не отправляются
            return s.getsockname()[0]
    except OSError:
        return None


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/info")
def info() -> Info:
    return Info(lan_ip=lan_ip())


@router.post("/rooms", status_code=201)
def create_room(request: Request) -> Room:
    room = request.app.state.rooms.create()
    if room is None:
        raise HTTPException(503, "Слишком много комнат")
    return Room(code=room.code, host_token=room.host_token)


@router.get("/matches")
def list_matches(request: Request) -> list[Match]:
    return request.app.state.matches.latest()


@router.post("/matches", status_code=201)
def add_match(match: MatchIn, request: Request) -> Match:
    return request.app.state.matches.add(match)
