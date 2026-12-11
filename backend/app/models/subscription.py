from sqlalchemy import (
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import relationship

from app.database import Base


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name = Column(String(100), nullable=False)
    category = Column(String(50), nullable=True)
    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), nullable=False, default="INR")
    billing_cycle = Column(String(20), nullable=False)  # weekly/monthly/quarterly/yearly
    start_date = Column(Date, nullable=False)
    last_used_date = Column(Date, nullable=True)
    status = Column(
        String(20), nullable=False, default="active", server_default="active"
    )
    cancelled_on = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    user = relationship("User", back_populates="subscriptions")
    notifications = relationship(
        "Notification", back_populates="subscription", cascade="all, delete-orphan"
    )
    price_history = relationship(
        "PriceHistory",
        back_populates="subscription",
        cascade="all, delete-orphan",
        order_by="PriceHistory.changed_on",
    )