from decimal import Decimal


def make_user(client, email):
    client.post(
        "/auth/register",
        json={"name": "User", "email": email, "password": "Testpass123!"},
    )
    token = client.post(
        "/auth/login", data={"username": email, "password": "Testpass123!"}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def add(client, headers, **fields):
    body = {
        "name": "Sub",
        "amount": "100.00",
        "billing_cycle": "monthly",
        "start_date": "2026-01-01",
        **fields,
    }
    return client.post("/subscriptions", json=body, headers=headers)


def test_summary_requires_auth(client):
    assert client.get("/summary").status_code == 401


def test_summary_empty_for_new_user(client):
    a = make_user(client, "a@gmail.com")
    r = client.get("/summary", headers=a)
    assert r.status_code == 200
    assert r.json() == {"totals": []}


def test_summary_totals_and_isolation(client):
    a = make_user(client, "a@gmail.com")
    b = make_user(client, "b@gmail.com")

    add(client, a, name="Netflix", amount="649.00", category="Entertainment")
    add(client, a, name="Domain", amount="1200.00", billing_cycle="yearly")
    add(client, a, name="Paused", amount="500.00", status="paused")
    add(client, b, name="ChatGPT", amount="20.00", currency="USD")

    totals = client.get("/summary", headers=a).json()["totals"]
    assert len(totals) == 1
    inr = totals[0]
    assert inr["currency"] == "INR"
    assert inr["active_count"] == 2
    assert Decimal(inr["monthly_total"]) == Decimal("749.00")
    assert Decimal(inr["yearly_total"]) == Decimal("8988.00")
    assert [c["category"] for c in inr["by_category"]] == [
        "Entertainment",
        "Uncategorized",
    ]


def test_subscription_includes_computed_costs(client):
    a = make_user(client, "a@gmail.com")
    r = add(client, a, amount="1200.00", billing_cycle="yearly")
    body = r.json()
    assert Decimal(body["monthly_cost"]) == Decimal("100.00")
    assert Decimal(body["yearly_cost"]) == Decimal("1200.00")

def test_summary_counts_only_active(client):
    a = make_user(client, "a@gmail.com")
    add(client, a, name="Live", amount="100.00")
    add(client, a, name="Paused", amount="100.00", status="paused")
    add(client, a, name="Cancelled", amount="100.00", status="cancelled")
    totals = client.get("/summary", headers=a).json()["totals"]
    assert len(totals) == 1
    assert totals[0]["active_count"] == 1
    assert Decimal(totals[0]["monthly_total"]) == Decimal("100.00")    