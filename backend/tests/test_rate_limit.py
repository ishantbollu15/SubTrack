from app.routes import auth as auth_routes
from app.services.rate_limit import RateLimiter

USER = {"name": "Test User", "email": "limit@example.com", "password": "Testpass123!"}


def login(client, email, password):
    return client.post("/auth/login", data={"username": email, "password": password})


def test_login_locks_after_repeated_failures(client):
    client.post("/auth/register", json=USER)
    for _ in range(5):
        assert login(client, USER["email"], "wrong-password").status_code == 401
    r = login(client, USER["email"], USER["password"])
    assert r.status_code == 429
    assert "retry-after" in r.headers


def test_successful_login_resets_the_counter(client):
    client.post("/auth/register", json=USER)
    for _ in range(4):
        login(client, USER["email"], "wrong-password")
    assert login(client, USER["email"], USER["password"]).status_code == 200
    for _ in range(4):
        assert login(client, USER["email"], "wrong-password").status_code == 401


def test_signups_are_capped(client, monkeypatch):
    monkeypatch.setattr(
        auth_routes, "signups", RateLimiter(max_events=2, window_seconds=60)
    )
    for i in range(2):
        r = client.post("/auth/register", json={**USER, "email": f"user{i}@example.com"})
        assert r.status_code == 201
    r = client.post("/auth/register", json={**USER, "email": "user3@example.com"})
    assert r.status_code == 429