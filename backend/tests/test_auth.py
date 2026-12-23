from sqlalchemy import func, select

from app.database import get_db
from app.main import app
from app.models.notification import Notification
from app.models.price_history import PriceHistory
from app.models.subscription import Subscription
from app.models.user import User
from datetime import datetime, timedelta, timezone

import jwt

from app.services.security import (
    ALGORITHM,
    SECRET_KEY,
    hash_password,
    verify_password,
)

USER = {"name": "Test User", "email": "tester@gmail.com", "password": "Testpass123!"}


def register(client, **overrides):
    return client.post("/auth/register", json={**USER, **overrides})


def login(client, email=USER["email"], password=USER["password"]):
    return client.post("/auth/login", data={"username": email, "password": password})


def auth_header(client):
    register(client)
    token = login(client).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_register_success(client):
    r = register(client)
    assert r.status_code == 201
    body = r.json()
    assert body["email"] == USER["email"]
    assert "password" not in body
    assert "hashed_password" not in body


def test_register_duplicate_email(client):
    register(client)
    assert register(client).status_code == 400


def test_register_duplicate_email_different_case(client):
    register(client)
    assert register(client, email="TESTER@gmail.com").status_code == 400


def test_register_invalid_email(client):
    assert register(client, email="notanemail").status_code == 422


def test_register_whitespace_only_name(client):
    response = register(client, name="     ")
    assert response.status_code == 422


def test_register_short_password(client):
    assert register(client, password="short").status_code == 422


def test_login_success(client):
    register(client)
    r = login(client)
    assert r.status_code == 200
    assert r.json()["token_type"] == "bearer"
    assert r.json()["access_token"]


def test_login_wrong_password(client):
    register(client)
    assert login(client, password="wrongpass123").status_code == 401


def test_login_unknown_email(client):
    assert login(client, email="nobody@gmail.com").status_code == 401


def test_me_without_token(client):
    assert client.get("/auth/me").status_code == 401


def test_me_with_garbage_token(client):
    r = client.get("/auth/me", headers={"Authorization": "Bearer abc"})
    assert r.status_code == 401


def test_me_with_valid_token(client):
    r = client.get("/auth/me", headers=auth_header(client))
    assert r.status_code == 200
    assert r.json()["email"] == USER["email"]


def test_expired_token_rejected(client):
    register(client)
    expired = jwt.encode(
        {"sub": "1", "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
        SECRET_KEY,
        algorithm=ALGORITHM,
    )
    r = client.get("/auth/me", headers={"Authorization": f"Bearer {expired}"})
    assert r.status_code == 401


def test_password_is_hashed():
    hashed = hash_password("Testpass123!")
    assert hashed != "Testpass123!"
    assert hashed.startswith("$argon2")
    assert verify_password("Testpass123!", hashed)
    assert not verify_password("wrongpass", hashed)


def test_cors_allows_react_origin(client):
    r = client.options(
        "/auth/login",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_delete_account_success(client):
    register(client)
    token = login(client).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    response = client.request(
        "DELETE",
        "/auth/me",
        json={"password": USER["password"]},
        headers=headers,
    )

    assert response.status_code == 204

    # The deleted user's existing token must no longer work.
    assert client.get("/auth/me", headers=headers).status_code == 401


def test_delete_account_wrong_password(client):
    register(client)
    headers = auth_header(client)

    response = client.request(
        "DELETE",
        "/auth/me",
        json={"password": "Wrongpass123!"},
        headers=headers,
    )

    assert response.status_code == 400

    # Account must still exist.
    assert client.get("/auth/me", headers=headers).status_code == 200


def test_delete_account_without_authentication(client):
    response = client.request(
        "DELETE",
        "/auth/me",
        json={"password": USER["password"]},
    )

    assert response.status_code == 401


def test_delete_account_removes_related_data(client):
    register(client)

    token = login(client).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create a subscription.
    subscription_response = client.post(
        "/subscriptions",
        json={
            "name": "Netflix",
            "amount": "649.00",
            "currency": "INR",
            "billing_cycle": "monthly",
            "start_date": "2026-01-15",
        },
        headers=headers,
    )
    assert subscription_response.status_code == 201
    subscription_id = subscription_response.json()["id"]

    # Create a price-history record by changing the amount.
    history_response = client.patch(
        f"/subscriptions/{subscription_id}",
        json={"amount": "799.00"},
        headers=headers,
    )
    assert history_response.status_code == 200

    # Access the same test database session used by the API.
    db_generator = app.dependency_overrides[get_db]()
    db = next(db_generator)

    try:
        user = db.scalar(
            select(User).where(User.email == USER["email"])
        )

        db.add(
            Notification(
                user_id=user.id,
                subscription_id=subscription_id,
                message="Netflix renewal reminder",
            )
        )
        db.commit()

        assert db.scalar(
            select(func.count()).select_from(Subscription)
        ) == 1
        assert db.scalar(
            select(func.count()).select_from(Notification)
        ) == 1
        assert db.scalar(
            select(func.count()).select_from(PriceHistory)
        ) == 1

        # Delete the account.
        response = client.request(
            "DELETE",
            "/auth/me",
            json={"password": USER["password"]},
            headers=headers,
        )

        assert response.status_code == 204

        # Verify all associated records are gone.
        assert db.scalar(
            select(func.count()).select_from(User)
        ) == 0
        assert db.scalar(
            select(func.count()).select_from(Subscription)
        ) == 0
        assert db.scalar(
            select(func.count()).select_from(Notification)
        ) == 0
        assert db.scalar(
            select(func.count()).select_from(PriceHistory)
        ) == 0

    finally:
        try:
            next(db_generator)
        except StopIteration:
            pass


def test_export_account_data_includes_all_user_data(client):
    register(client)
    headers = {
        "Authorization": f"Bearer {login(client).json()['access_token']}"
    }

    # Create a subscription.
    response = client.post(
        "/subscriptions",
        json={
            "name": "Netflix",
            "amount": "649.00",
            "currency": "INR",
            "billing_cycle": "monthly",
            "start_date": "2026-01-15",
        },
        headers=headers,
    )
    assert response.status_code == 201
    subscription_id = response.json()["id"]

    # Create price history by changing the subscription amount.
    response = client.patch(
        f"/subscriptions/{subscription_id}",
        json={"amount": "799.00"},
        headers=headers,
    )
    assert response.status_code == 200

    # Add a notification to the test database.
    db_generator = app.dependency_overrides[get_db]()
    db = next(db_generator)

    try:
        user = db.scalar(select(User).where(User.email == USER["email"]))
        db.add(
            Notification(
                user_id=user.id,
                subscription_id=subscription_id,
                message="Netflix renewal reminder",
            )
        )
        db.commit()
    finally:
        try:
            next(db_generator)
        except StopIteration:
            pass

    # Download the export.
    response = client.get("/auth/me/export", headers=headers)

    assert response.status_code == 200
    assert "attachment" in response.headers["content-disposition"]
    assert "subtrack-data-export.json" in response.headers["content-disposition"]
    assert response.headers["cache-control"] == "no-store"

    data = response.json()

    # Profile.
    assert data["profile"]["email"] == USER["email"]
    assert data["profile"]["name"] == USER["name"]

    # Subscription and price history.
    assert len(data["subscriptions"]) == 1
    subscription = data["subscriptions"][0]
    assert subscription["name"] == "Netflix"
    assert subscription["amount"] == 799.0
    assert len(subscription["price_history"]) == 1
    assert subscription["price_history"][0]["old_amount"] == 649.0
    assert subscription["price_history"][0]["new_amount"] == 799.0

    # Notifications.
    assert len(data["notifications"]) == 1
    assert data["notifications"][0]["message"] == "Netflix renewal reminder"

    # Sensitive information must never appear.
    assert "hashed_password" not in str(data)
    assert "access_token" not in str(data)
    assert USER["password"] not in str(data)


def test_export_account_data_requires_authentication(client):
    response = client.get("/auth/me/export")

    assert response.status_code == 401


def test_export_account_data_only_contains_current_users_data(client):
    # Register and create the first user's subscription.
    register(client)
    first_token = login(client).json()["access_token"]
    first_headers = {"Authorization": f"Bearer {first_token}"}

    response = client.post(
        "/subscriptions",
        json={
            "name": "Netflix",
            "amount": "649.00",
            "currency": "INR",
            "billing_cycle": "monthly",
            "start_date": "2026-01-15",
        },
        headers=first_headers,
    )
    assert response.status_code == 201

    # Register a second user and create a different subscription.
    second_user = {
        "name": "Second User",
        "email": "second@gmail.com",
        "password": "Secondpass123!",
    }
    response = register(client, **second_user)
    assert response.status_code == 201

    second_token = login(
        client,
        email=second_user["email"],
        password=second_user["password"],
    ).json()["access_token"]
    second_headers = {"Authorization": f"Bearer {second_token}"}

    response = client.post(
        "/subscriptions",
        json={
            "name": "Spotify",
            "amount": "119.00",
            "currency": "INR",
            "billing_cycle": "monthly",
            "start_date": "2026-02-01",
        },
        headers=second_headers,
    )
    assert response.status_code == 201

    # First user must only receive their own data.
    export = client.get("/auth/me/export", headers=first_headers)

    assert export.status_code == 200
    data = export.json()

    assert data["profile"]["email"] == USER["email"]
    assert [item["name"] for item in data["subscriptions"]] == ["Netflix"]
    assert "Spotify" not in str(data)


def test_export_account_data_with_empty_account(client):
    register(client)
    token = login(client).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/auth/me/export", headers=headers)

    assert response.status_code == 200

    data = response.json()

    assert data["profile"]["email"] == USER["email"]
    assert data["subscriptions"] == []
    assert data["notifications"] == []