from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.subscription import Subscription
from app.models.user import User
from app.schemas.summary import SummaryOut
from app.services import calculations, forecast

router = APIRouter(prefix="/summary", tags=["summary"])


@router.get("", response_model=SummaryOut)
def get_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subscriptions = list(
        db.scalars(
            select(Subscription).where(
                Subscription.user_id == current_user.id,
                Subscription.status == "active",
            )
        )
    )

    return {
        **calculations.build_summary(subscriptions),
        "forecast": forecast.build_forecast(subscriptions),
    }