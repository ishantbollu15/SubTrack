import pytest
from datetime import date, timedelta

from sqlalchemy import func, select

from app.models.notification import Notification
from app.models.subscription import Subscription
from app.services.notification_generator import generate_renewal_notifications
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


def create_subscription(client, headers, start_date):
    response = client.post(
        "/subscriptions",
        json={
            "name": "Netflix",
            "amount": "649.00",
            "currency": "INR",
            "billing_cycle": "monthly",
            "start_date": start_date.isoformat(),
        },
        headers=headers,
    )

    assert response.status_code == 201
    return response.json()["id"]


def get_user_id_for_subscription(db, subscription_id):
    return db.scalar(
        select(Subscription.user_id).where(Subscription.id == subscription_id)
    )


def test_generates_notification_within_three_days(client):
    headers = make_user(client, "generator@gmail.com")
    today = date.today()

    subscription_id = create_subscription(
        client,
        headers,
        today + timedelta(days=2),
    )

    with TestingSessionLocal() as db:
        user_id = get_user_id_for_subscription(db, subscription_id)
        created = generate_renewal_notifications(
            db,
            user_id=user_id,
            today=today,
        )

        assert created == 1

        notification = db.scalar(
            select(Notification).where(
                Notification.subscription_id == subscription_id
            )
        )

        assert notification is not None
        assert notification.renewal_date == today + timedelta(days=2)
        assert notification.message == "Netflix renews in 2 days."


def test_does_not_generate_duplicate_notifications(client):
    headers = make_user(client, "duplicate@gmail.com")
    today = date.today()

    subscription_id = create_subscription(
        client,
        headers,
        today + timedelta(days=1),
    )

    with TestingSessionLocal() as db:
        user_id = get_user_id_for_subscription(db, subscription_id)
        first_run = generate_renewal_notifications(db, user_id, today)
        second_run = generate_renewal_notifications(db, user_id, today)

        count = db.scalar(
            select(func.count()).select_from(Notification)
        )

        assert first_run == 1
        assert second_run == 0
        assert count == 1


def test_does_not_generate_notification_outside_window(client):
    headers = make_user(client, "outside@gmail.com")
    today = date.today()

    subscription_id = create_subscription(
        client,
        headers,
        today + timedelta(days=4),
    )

    with TestingSessionLocal() as db:
        user_id = get_user_id_for_subscription(db, subscription_id)
        created = generate_renewal_notifications(db, user_id, today)

        assert created == 0


def test_does_not_generate_notification_for_paused_subscription(client):
    headers = make_user(client, "paused@gmail.com")
    today = date.today()

    subscription_id = create_subscription(
        client,
        headers,
        today + timedelta(days=1),
    )

    response = client.patch(
        f"/subscriptions/{subscription_id}",
        json={"status": "paused"},
        headers=headers,
    )

    assert response.status_code == 200

    with TestingSessionLocal() as db:
        user_id = get_user_id_for_subscription(db, subscription_id)
        created = generate_renewal_notifications(db, user_id, today)

        assert created == 0


@pytest.mark.parametrize("days_until_renewal", [0, 3])
def test_generates_notification_at_window_boundaries(
    client,
    days_until_renewal,
):
    headers = make_user(
        client,
        f"boundary-{days_until_renewal}@gmail.com",
    )
    today = date.today()

    subscription_id = create_subscription(
        client,
        headers,
        today + timedelta(days=days_until_renewal),
    )

    with TestingSessionLocal() as db:
        user_id = get_user_id_for_subscription(db, subscription_id)
        created = generate_renewal_notifications(
            db,
            user_id=user_id,
            today=today,
        )

        notification = db.scalar(
            select(Notification).where(
                Notification.subscription_id == subscription_id
            )
        )

        assert created == 1
        assert notification is not None
        assert notification.renewal_date == (
            today + timedelta(days=days_until_renewal)
        )
