from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.notification import Notification
from app.models.user import User
from app.schemas.notification import (
    NotificationListOut,
    NotificationOut,
    NotificationUnreadCountOut,
)
from app.services.notification_generator import generate_renewal_notifications

router = APIRouter(prefix="/notifications", tags=["notifications"])


def get_owned_notification(
    db: Session, notification_id: int, user: User
) -> Notification:
    notification = db.scalar(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == user.id,
        )
    )
    if notification is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found",
        )
    return notification


@router.get("", response_model=NotificationListOut)
def list_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    created_count = generate_renewal_notifications(db, current_user.id)

    # Persist generated notifications before returning the response.
    if created_count:
        db.commit()

    notifications = list(
        db.scalars(
            select(Notification)
            .where(
                Notification.user_id == current_user.id,
                Notification.is_dismissed.is_(False),
            )
            .order_by(Notification.created_at.desc(), Notification.id.desc())
        )
    )

    unread_count = db.scalar(
        select(func.count())
        .select_from(Notification)
        .where(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
            Notification.is_dismissed.is_(False),
        )
    )

    return {
        "notifications": notifications,
        "unread_count": unread_count or 0,
    }


@router.get("/unread-count", response_model=NotificationUnreadCountOut)
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    unread_count = db.scalar(
        select(func.count())
        .select_from(Notification)
        .where(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
            Notification.is_dismissed.is_(False),
        )
    )
    return {"unread_count": unread_count or 0}


@router.patch("/{notification_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notification = get_owned_notification(db, notification_id, current_user)
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification


@router.patch("/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notifications = db.scalars(
        select(Notification).where(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
            Notification.is_dismissed.is_(False),
        )
    )

    for notification in notifications:
        notification.is_read = True

    db.commit()
    return None


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notification = get_owned_notification(db, notification_id, current_user)
    notification.is_dismissed = True
    db.commit()
    return None
