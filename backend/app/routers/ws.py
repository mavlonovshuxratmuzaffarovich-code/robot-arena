import json
import math
import secrets

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

# формат сообщений описан в docs/ARCHITECTURE.md
router = APIRouter()

NOT_FOUND, FORBIDDEN, BUSY = 4004, 4003, 4009


async def safe_send(ws: WebSocket | None, data: dict) -> None:
    if ws is None:
        return
    try:
        await ws.send_json(data)
    except (RuntimeError, WebSocketDisconnect):
        pass  # соединение уже закрыто


def axis(value: object) -> float:
    if not isinstance(value, (int, float)) or not math.isfinite(value):
        return 0.0
    return max(-1.0, min(1.0, float(value)))


async def messages(ws: WebSocket, limit: int):
    while True:
        text = await ws.receive_text()
        if len(text.encode()) > limit:
            continue
        try:
            data = json.loads(text)
        except json.JSONDecodeError:
            continue
        if isinstance(data, dict):
            yield data


@router.websocket("/ws/rooms/{code}")
async def room_socket(ws: WebSocket, code: str, role: str = "pilot", team: int = 0, token: str = "") -> None:
    await ws.accept()
    room = ws.app.state.rooms.get(code)
    if room is None:
        await ws.close(NOT_FOUND)
        return
    limit = ws.app.state.settings.max_message_bytes
    if role == "host":
        await serve_host(ws, room, token, limit)
    else:
        await serve_pilot(ws, room, team, limit)


async def serve_host(ws: WebSocket, room, token: str, limit: int) -> None:
    if not secrets.compare_digest(token.encode(), room.host_token.encode()) or room.host is not None:
        await ws.close(FORBIDDEN)
        return
    room.host = ws
    try:
        for team in room.pilots:
            await safe_send(ws, {"type": "pilot", "team": team, "connected": True})
        async for data in messages(ws, limit):
            if data.get("type") == "state":
                for pilot in list(room.pilots.values()):
                    await safe_send(pilot, data)
    except WebSocketDisconnect:
        pass
    finally:
        room.host = None


async def serve_pilot(ws: WebSocket, room, team: int, limit: int) -> None:
    if team not in (0, 1) or team in room.pilots:
        await ws.close(BUSY)
        return
    room.pilots[team] = ws
    try:
        await safe_send(ws, {"type": "joined", "team": team})
        await safe_send(room.host, {"type": "pilot", "team": team, "connected": True})
        async for data in messages(ws, limit):
            if data.get("type") == "input":
                await safe_send(room.host, {
                    "type": "input", "team": team,
                    "t": axis(data.get("t")), "s": axis(data.get("s")), "b": data.get("b") is True,
                })
    except WebSocketDisconnect:
        pass
    finally:
        room.pilots.pop(team, None)
        await safe_send(room.host, {"type": "pilot", "team": team, "connected": False})
