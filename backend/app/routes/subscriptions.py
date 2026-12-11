
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.price_history import PriceHistory
from app.models.subscription import Subscription
from app.models.user import User
from app.schemas.subscription import (
    PriceHistoryOut,
    Status,
    SubscriptionCreate,
    SubscriptionOut,
    SubscriptionUpdate,
)

router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])


def get_owned_subscription(
    db: Session, subscription_id: int, user: User
) -> Subscription:
    subscription = db.scalar(
        select(Subscription).where(
            Subscription.id == subscription_id,
            Subscription.user_id == user.id
        )
    )
    if subscription is None:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return subscription


@router.post("", response_model=SubscriptionOut, status_code=status.HTTP_201_CREATED)
def create_subscription(
    payload: SubscriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subscription = Subscription(**payload.model_dump(), user_id=current_user.id)

    if subscription.status == "cancelled":
        subscription.cancelled_on = date.today()

    db.add(subscription)
    db.commit()
    db.refresh(subscription)
    return subscription


@router.get("", response_model=list[SubscriptionOut])
def list_subscriptions(
    status_filter: Status | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Subscription).where(Subscription.user_id == current_user.id)

    if status_filter is not None:
        query = query.where(Subscription.status == status_filter)

    return list(db.scalars(query.order_by(Subscription.name)))


@router.get("/{subscription_id}", response_model=SubscriptionOut)
def get_subscription(
    subscription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_subscription(db, subscription_id, current_user)


@router.patch("/{subscription_id}", response_model=SubscriptionOut)
def update_subscription(
    subscription_id: int,
    payload: SubscriptionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subscription = get_owned_subscription(db, subscription_id, current_user)

    changes = payload.model_dump(exclude_unset=True)

    new_amount = changes.get("amount")

    if new_amount is not None and new_amount != subscription.amount:
        db.add(
            PriceHistory(
                subscription_id=subscription.id,
                old_amount=subscription.amount,
                new_amount=new_amount,
                changed_on=date.today(),
            )
        )

    old_status = subscription.status

    for field, value in changes.items():
        setattr(subscription, field, value)

    if subscription.status != old_status:
        subscription.cancelled_on = (
            date.today() if subscription.status == "cancelled" else None
        )

    db.commit()
    db.refresh(subscription)
    return subscription


@router.delete("/{subscription_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subscription(
    subscription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subscription = get_owned_subscription(db, subscription_id, current_user)

    db.delete(subscription)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{subscription_id}/price-history", response_model=list[PriceHistoryOut])
def get_price_history(
    subscription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subscription = get_owned_subscription(db, subscription_id, current_user)

    return subscription.price_history
