from datetime import date, timedelta
from decimal import Decimal

SUB = {
    "name": "Netflix",
    "category": "Entertainment",
    "amount": "649.00",
    "currency": "inr",
    "billing_cycle": "monthly",
    "start_date": "2026-01-15",
}


def freeze_today(monkeypatch):
    class FrozenDate(date):
        @classmethod
        def today(cls):
            return cls(2026, 12, 21)

    monkeypatch.setattr("app.services.renewals.date", FrozenDate)


def make_user(client, email):
    client.post(
        "/auth/register",
        json={"name": "User", "email": email, "password": "Testpass123!"},
    )
    token = client.post(
        "/auth/login", data={"username": email, "password": "Testpass123!"}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def create(client, headers, **overrides):
    return client.post("/subscriptions", json={**SUB, **overrides}, headers=headers)


def test_requires_auth(client):
    assert client.get("/subscriptions").status_code == 401
    assert client.post("/subscriptions", json=SUB).status_code == 401


def test_create_success(client):
    headers = make_user(client, "a@gmail.com")
    r = create(client, headers)
    assert r.status_code == 201
    body = r.json()
    assert body["name"] == "Netflix"
    assert body["currency"] == "INR"
    assert Decimal(body["amount"]) == Decimal("649.00")
    assert body["status"] == "active"


def test_create_rejects_future_last_used_date(client):
    headers = make_user(client, "future-usage@gmail.com")
    future_date = (date.today() + timedelta(days=1)).isoformat()

    response = create(
        client,
        headers,
        last_used_date=future_date,
    )

    assert response.status_code == 422


def test_patch_rejects_future_last_used_date(client):
    headers = make_user(client, "future-patch@gmail.com")
    sub_id = create(client, headers).json()["id"]
    future_date = (date.today() + timedelta(days=1)).isoformat()

    response = client.patch(
        f"/subscriptions/{sub_id}",
        json={"last_used_date": future_date},
        headers=headers,
    )

    assert response.status_code == 422


def test_create_invalid_amount(client):
    headers = make_user(client, "a@gmail.com")
    for bad in ["0", "-5", "abc"]:
        assert create(client, headers, amount=bad).status_code == 422


def test_create_invalid_billing_cycle(client):
    headers = make_user(client, "a@gmail.com")
    assert create(client, headers, billing_cycle="daily").status_code == 422


def test_create_missing_fields(client):
    headers = make_user(client, "a@gmail.com")
    r = client.post("/subscriptions", json={"name": "Only a name"}, headers=headers)
    assert r.status_code == 422


def test_list_only_own(client):
    a = make_user(client, "a@gmail.com")
    b = make_user(client, "b@gmail.com")
    create(client, a, name="Netflix")
    create(client, a, name="Spotify")
    create(client, b, name="Hotstar")
    assert len(client.get("/subscriptions", headers=a).json()) == 2
    assert len(client.get("/subscriptions", headers=b).json()) == 1


def test_get_own(client):
    a = make_user(client, "a@gmail.com")
    sub_id = create(client, a).json()["id"]
    r = client.get(f"/subscriptions/{sub_id}", headers=a)
    assert r.status_code == 200
    assert r.json()["id"] == sub_id


def test_cannot_access_other_users_subscription(client):
    a = make_user(client, "a@gmail.com")
    b = make_user(client, "b@gmail.com")
    sub_id = create(client, a).json()["id"]

    assert client.get(f"/subscriptions/{sub_id}", headers=b).status_code == 404
    assert (
        client.patch(
            f"/subscriptions/{sub_id}", json={"name": "Hacked"}, headers=b
        ).status_code
        == 404
    )
    assert client.delete(f"/subscriptions/{sub_id}", headers=b).status_code == 404
    assert (
        client.get(f"/subscriptions/{sub_id}/price-history", headers=b).status_code
        == 404
    )

    r = client.get(f"/subscriptions/{sub_id}", headers=a)
    assert r.status_code == 200
    assert r.json()["name"] == "Netflix"


def test_patch_partial_update(client):
    a = make_user(client, "a@gmail.com")
    sub_id = create(client, a).json()["id"]
    r = client.patch(f"/subscriptions/{sub_id}", json={"name": "Netflix 4K"}, headers=a)
    assert r.status_code == 200
    assert r.json()["name"] == "Netflix 4K"
    assert Decimal(r.json()["amount"]) == Decimal("649.00")


def test_patch_null_required_field_rejected(client):
    a = make_user(client, "a@gmail.com")
    sub_id = create(client, a).json()["id"]
    r = client.patch(f"/subscriptions/{sub_id}", json={"amount": None}, headers=a)
    assert r.status_code == 422


def test_amount_change_records_price_history(client):
    a = make_user(client, "a@gmail.com")
    sub_id = create(client, a).json()["id"]
    url = f"/subscriptions/{sub_id}"

    client.patch(url, json={"name": "Renamed"}, headers=a)
    client.patch(url, json={"amount": "649.00"}, headers=a)
    assert client.get(f"{url}/price-history", headers=a).json() == []

    client.patch(url, json={"amount": "799.00"}, headers=a)
    history = client.get(f"{url}/price-history", headers=a).json()
    assert len(history) == 1
    assert Decimal(history[0]["old_amount"]) == Decimal("649.00")
    assert Decimal(history[0]["new_amount"]) == Decimal("799.00")


def test_delete_subscription(client):
    a = make_user(client, "a@gmail.com")
    sub_id = create(client, a).json()["id"]
    assert client.delete(f"/subscriptions/{sub_id}", headers=a).status_code == 204
    assert client.get(f"/subscriptions/{sub_id}", headers=a).status_code == 404


def test_filter_by_status(client):
    a = make_user(client, "a@gmail.com")
    create(client, a, name="Active one")
    create(client, a, name="Paused one", status="paused")
    r = client.get("/subscriptions", params={"status": "active"}, headers=a)
    assert [s["name"] for s in r.json()] == ["Active one"]


def test_invalid_status_rejected(client):
    a = make_user(client, "a@gmail.com")
    assert create(client, a, status="deleted").status_code == 422


def test_pause_cancel_reactivate(client):
    a = make_user(client, "a@gmail.com")
    sub_id = create(client, a).json()["id"]
    url = f"/subscriptions/{sub_id}"

    r = client.patch(url, json={"status": "paused"}, headers=a)
    assert r.json()["status"] == "paused"
    assert r.json()["cancelled_on"] is None

    r = client.patch(url, json={"status": "cancelled"}, headers=a)
    assert r.json()["status"] == "cancelled"
    assert r.json()["cancelled_on"] == date.today().isoformat()

    r = client.patch(url, json={"status": "active"}, headers=a)
    assert r.json()["status"] == "active"
    assert r.json()["cancelled_on"] is None


def test_patch_null_status_rejected(client):
    a = make_user(client, "a@gmail.com")
    sub_id = create(client, a).json()["id"]
    r = client.patch(f"/subscriptions/{sub_id}", json={"status": None}, headers=a)
    assert r.status_code == 422


def test_create_includes_next_renewal_date(client, monkeypatch):
    freeze_today(monkeypatch)
    headers = make_user(client, "renewal-create@gmail.com")

    r = create(
        client,
        headers,
        start_date="2026-12-15",
    )

    assert r.status_code == 201
    assert r.json()["next_renewal_date"] == "2027-01-15"


def test_list_includes_next_renewal_dates(client, monkeypatch):
    freeze_today(monkeypatch)
    headers = make_user(client, "renewal-list@gmail.com")

    create(
        client,
        headers,
        name="Active subscription",
        start_date="2026-12-15",
    )
    create(
        client,
        headers,
        name="Paused subscription",
        start_date="2026-12-15",
        status="paused",
    )

    r = client.get("/subscriptions", headers=headers)

    assert r.status_code == 200

    subscriptions = {item["name"]: item for item in r.json()}

    assert subscriptions["Active subscription"]["next_renewal_date"] == "2027-01-15"
    assert subscriptions["Paused subscription"]["next_renewal_date"] is None


def test_cancelled_subscription_has_no_next_renewal_date(client):
    headers = make_user(client, "renewal-cancel@gmail.com")

    r = create(
        client,
        headers,
        status="cancelled",
        start_date="2026-12-15",
    )

    assert r.status_code == 201
    assert r.json()["next_renewal_date"] is None


def test_reactivated_subscription_gets_next_renewal_date(client, monkeypatch):
    freeze_today(monkeypatch)
    headers = make_user(client, "renewal-reactivate@gmail.com")

    r = create(
        client,
        headers,
        status="paused",
        start_date="2026-12-15",
    )

    sub_id = r.json()["id"]
    url = f"/subscriptions/{sub_id}"

    assert r.json()["next_renewal_date"] is None

    r = client.patch(
        url,
        json={"status": "active"},
        headers=headers,
    )

    assert r.status_code == 200
    assert r.json()["next_renewal_date"] == "2027-01-15"