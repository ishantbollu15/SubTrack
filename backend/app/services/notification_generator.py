from datetime import date

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.subscription import Subscription
from app.services.renewals import get_next_renewal_date


NOTIFICATION_WINDOW_DAYS = 3


def generate_renewal_notifications(
    db: Session,
    user_id: int,
    today: date | None = None,
) -> int:
    """Create missing notifications for renewals within the next three days."""
    if today is None:
        today = date.today()

    subscriptions = db.scalars(
        select(Subscription).where(
            Subscription.user_id == user_id,
            Subscription.status == "active",
        )
    ).all()

    created_count = 0

    for subscription in subscriptions:
        renewal_date = get_next_renewal_date(
            start_date=subscription.start_date,
            billing_cycle=subscription.billing_cycle,
            today=today,
        )

        days_until_renewal = (renewal_date - today).days

        if not 0 <= days_until_renewal <= NOTIFICATION_WINDOW_DAYS:
            continue

        existing = db.scalar(
            select(Notification.id).where(
                Notification.subscription_id == subscription.id,
                Notification.renewal_date == renewal_date,
            )
        )

        if existing is not None:
            continue

        if days_until_renewal == 0:
            message = f"{subscription.name} renews today."
        elif days_until_renewal == 1:
            message = f"{subscription.name} renews tomorrow."
        else:
            message = (
                f"{subscription.name} renews in {days_until_renewal} days."
            )

        notification = Notification(
            user_id=user_id,
            subscription_id=subscription.id,
            renewal_date=renewal_date,
            message=message,
        )

        try:
            # The unique constraint also protects against concurrent requests.
            with db.begin_nested():
                db.add(notification)
                db.flush()
            created_count += 1
        except IntegrityError:
            # Another request may have inserted the same renewal notification.
            continue

    return created_count