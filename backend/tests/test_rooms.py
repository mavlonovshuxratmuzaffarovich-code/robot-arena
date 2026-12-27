import pytest
from starlette.websockets import WebSocketDisconnect


def make_room(client):
    return client.post("/api/rooms").json()


def host_url(room):
    return f"/ws/rooms/{room['code']}?role=host&token={room['host_token']}"


def test_pilot_input_reaches_host_and_state_reaches_pilot(client):
    room = make_room(client)
    with client.websocket_connect(host_url(room)) as host:
        with client.websocket_connect(f"/ws/rooms/{room['code']}?role=pilot&team=1") as pilot:
            assert pilot.receive_json() == {"type": "joined", "team": 1}
            assert host.receive_json() == {"type": "pilot", "team": 1, "connected": True}
            pilot.send_json({"type": "input", "t": 5, "s": "x", "b": True})
            assert host.receive_json() == {"type": "input", "team": 1, "t": 1.0, "s": 0.0, "b": True}
            host.send_json({"type": "state", "time": 42})
            assert pilot.receive_json()["time"] == 42
        assert host.receive_json() == {"type": "pilot", "team": 1, "connected": False}


def close_code(client, url):
    with pytest.raises(WebSocketDisconnect) as error:
        with client.websocket_connect(url) as ws:
            ws.receive_json()
    return error.value.code


def test_one_operator_per_robot(client):
    room = make_room(client)
    url = f"/ws/rooms/{room['code']}?role=pilot&team=0"
    with client.websocket_connect(url) as first:
        first.receive_json()
        assert close_code(client, url) == 4009


def test_unknown_room_and_wrong_token(client):
    assert close_code(client, "/ws/rooms/ZZZZZ?role=pilot&team=0") == 4004
    room = make_room(client)
    assert close_code(client, f"/ws/rooms/{room['code']}?role=host&token=no") == 4003
