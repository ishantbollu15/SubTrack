from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.notification import Notification
from app.models.price_history import PriceHistory
from app.models.subscription import Subscription
from app.models.user import User
from app.schemas.user import (
    DeleteAccountRequest,
    Token,
    UserCreate,
    UserOut,
)
from app.services import calculations
from app.services.rate_limit import RateLimiter
from app.services.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])

# In-memory limits: fine for one server process, reset on restart.
login_failures = RateLimiter(max_events=5, window_seconds=15 * 60)
signups = RateLimiter(max_events=30, window_seconds=60 * 60)

# Checked when the email is unknown, so the response time doesn't reveal
# which emails are registered.
DUMMY_HASH = hash_password("not-a-real-password")


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    signups.check("all")
    signups.record("all")

    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        name=payload.name.strip(),
        email=email,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Email already registered")
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(
    form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
):
    key = form.username.strip().lower()
    login_failures.check(key)

    user = db.scalar(select(User).where(User.email == key))
    password_ok = verify_password(
        form.password, user.hashed_password if user else DUMMY_HASH
    )
    if user is None or not password_ok:
        login_failures.record(key)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    login_failures.reset(key)
    return Token(access_token=create_access_token(user.id))


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/me/export")
def export_account_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    subscriptions = list(
        db.scalars(
            select(Subscription)
            .where(Subscription.user_id == current_user.id)
            .order_by(Subscription.id)
        )
    )

    subscription_ids = [subscription.id for subscription in subscriptions]

    price_history = []
    if subscription_ids:
        price_history = list(
            db.scalars(
                select(PriceHistory)
                .where(PriceHistory.subscription_id.in_(subscription_ids))
                .order_by(PriceHistory.changed_on)
            )
        )

    notifications = list(
        db.scalars(
            select(Notification)
            .where(Notification.user_id == current_user.id)
            .order_by(Notification.created_at)
        )
    )

    history_by_subscription = {}
    for entry in price_history:
        history_by_subscription.setdefault(entry.subscription_id, []).append(
            {
                "id": entry.id,
                "old_amount": entry.old_amount,
                "new_amount": entry.new_amount,
                "changed_on": entry.changed_on,
                "created_at": entry.created_at,
            }
        )

    export_data = {
        "export_version": 1,
        "exported_at": datetime.now(timezone.utc),
        "profile": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
            "monthly_budget": current_user.monthly_budget,
            "created_at": current_user.created_at,
        },
        "subscriptions": [
            {
                "id": subscription.id,
                "name": subscription.name,
                "category": subscription.category,
                "amount": subscription.amount,
                "currency": subscription.currency,
                "billing_cycle": subscription.billing_cycle,
                "monthly_cost": calculations.monthly_cost(
                    subscription.amount, subscription.billing_cycle
                ),
                "yearly_cost": calculations.yearly_cost(
                    subscription.amount, subscription.billing_cycle
                ),
                "start_date": subscription.start_date,
                "last_used_date": subscription.last_used_date,
                "status": subscription.status,
                "cancelled_on": subscription.cancelled_on,
                "notes": subscription.notes,
                "created_at": subscription.created_at,
                "updated_at": subscription.updated_at,
                "price_history": history_by_subscription.get(
                    subscription.id, []
                ),
            }
            for subscription in subscriptions
        ],
        "notifications": [
            {
                "id": notification.id,
                "subscription_id": notification.subscription_id,
                "message": notification.message,
                "is_read": notification.is_read,
                "created_at": notification.created_at,
            }
            for notification in notifications
        ],
    }

    return JSONResponse(
        content=jsonable_encoder(export_data),
        headers={
            "Content-Disposition": (
                'attachment; filename="subtrack-data-export.json"'
            ),
            "Cache-Control": "no-store",
        },
    )


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    payload: DeleteAccountRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect password",
        )

    db.delete(current_user)
    db.commit()

    return None
