from datetime import date, timedelta
from app.models.notification import Notification
from app.models.subscription import Subscription

from conftest import TestingSessionLocal


def make_user(client, email):
    client.post(
        "/auth/register",
        json={
            "name": "User",
            "email": email,
            "password": "Testpass123!",
        },
    )
    token = client.post(
        "/auth/login",
        data={"username": email, "password": "Testpass123!"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def create_subscription(client, headers):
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
    return response.json()["id"]


def create_notification(client, headers, message="Netflix renewal coming up"):
    subscription_id = create_subscription(client, headers)

    with TestingSessionLocal() as db:
        notification = Notification(
            user_id=db.query(Subscription)
            .filter(Subscription.id == subscription_id)
            .one()
            .user_id,
            subscription_id=subscription_id,
            message=message,
            is_read=False,
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification.id


def test_notifications_require_auth(client):
    assert client.get("/notifications").status_code == 401
    assert client.get("/notifications/unread-count").status_code == 401
    assert client.patch("/notifications/1/read").status_code == 401
    assert client.patch("/notifications/read-all").status_code == 401
    assert client.delete("/notifications/1").status_code == 401


def test_list_notifications_and_unread_count(client):
    headers = make_user(client, "notifications@gmail.com")

    first_id = create_notification(client, headers, "First renewal")
    second_id = create_notification(client, headers, "Second renewal")

    response = client.get("/notifications", headers=headers)

    assert response.status_code == 200
    body = response.json()

    assert body["unread_count"] == 2
    assert len(body["notifications"]) == 2
    assert {item["id"] for item in body["notifications"]} == {
        first_id,
        second_id,
    }
    assert all(item["is_read"] is False for item in body["notifications"])


def test_unread_count_updates_after_marking_read(client):
    headers = make_user(client, "read@gmail.com")
    notification_id = create_notification(client, headers)

    response = client.patch(
        f"/notifications/{notification_id}/read",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["is_read"] is True

    count = client.get("/notifications/unread-count", headers=headers)
    assert count.json()["unread_count"] == 0


def test_mark_all_notifications_read(client):
    headers = make_user(client, "readall@gmail.com")

    create_notification(client, headers, "First")
    create_notification(client, headers, "Second")

    response = client.patch("/notifications/read-all", headers=headers)

    assert response.status_code == 204

    listing = client.get("/notifications", headers=headers).json()
    assert listing["unread_count"] == 0
    assert all(item["is_read"] is True for item in listing["notifications"])


def test_delete_notification(client):
    headers = make_user(client, "delete@gmail.com")
    notification_id = create_notification(client, headers)

    response = client.delete(
        f"/notifications/{notification_id}",
        headers=headers,
    )

    assert response.status_code == 204

    listing = client.get("/notifications", headers=headers).json()
    assert listing["notifications"] == []
    assert listing["unread_count"] == 0

    # Dismissed notifications must remain hidden after refreshing.
    refreshed = client.get("/notifications", headers=headers).json()
    assert refreshed["notifications"] == []
    assert refreshed["unread_count"] == 0

    # Verify that the record still exists but is dismissed.
    with TestingSessionLocal() as db:
        notification = db.get(Notification, notification_id)
        assert notification is not None
        assert notification.is_dismissed is True


def test_cannot_access_another_users_notification(client):
    user_a = make_user(client, "owner@gmail.com")
    user_b = make_user(client, "other@gmail.com")

    notification_id = create_notification(client, user_a)

    assert (
        client.patch(
            f"/notifications/{notification_id}/read",
            headers=user_b,
        ).status_code
        == 404
    )

    assert (
        client.delete(
            f"/notifications/{notification_id}",
            headers=user_b,
        ).status_code
        == 404
    )

    owner_listing = client.get("/notifications", headers=user_a).json()
    assert len(owner_listing["notifications"]) == 1
    assert owner_listing["notifications"][0]["is_read"] is False

    other_listing = client.get("/notifications", headers=user_b).json()
    assert other_listing["notifications"] == []
    assert other_listing["unread_count"] == 0

def test_generated_renewal_notification_stays_dismissed(client):
    headers = make_user(client, "generated-dismissal@gmail.com")

    response = client.post(
        "/subscriptions",
        json={
            "name": "Netflix",
            "amount": "649.00",
            "currency": "INR",
            "billing_cycle": "monthly",
            "start_date": (date.today() + timedelta(days=1)).isoformat(),
        },
        headers=headers,
    )
    assert response.status_code == 201

    # First visit automatically generates the renewal notification.
    listing = client.get("/notifications", headers=headers)
    assert listing.status_code == 200
    assert len(listing.json()["notifications"]) == 1

    notification_id = listing.json()["notifications"][0]["id"]

    # Dismiss the generated notification.
    deleted = client.delete(
        f"/notifications/{notification_id}",
        headers=headers,
    )
    assert deleted.status_code == 204

    # Refresh must not regenerate the dismissed notification.
    refreshed = client.get("/notifications", headers=headers)
    assert refreshed.status_code == 200
    assert refreshed.json()["notifications"] == []
    assert refreshed.json()["unread_count"] == 0

    # Confirm the dismissed record remains in the database.
    with TestingSessionLocal() as db:
        notification = db.get(Notification, notification_id)
        assert notification is not None
        assert notification.is_dismissed is True
