MATCH = {"at": "2026-12-27T10:00:00Z", "red": "A", "yellow": "B", "red_score": 10, "yellow_score": 7, "winner": 0, "reason": "time"}


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_match_is_saved_and_listed(client):
    assert client.post("/api/matches", json=MATCH).status_code == 201
    assert client.get("/api/matches").json()[0]["red"] == "A"


def test_impossible_score_is_rejected(client):
    assert client.post("/api/matches", json={**MATCH, "red_score": 11}).status_code == 422
