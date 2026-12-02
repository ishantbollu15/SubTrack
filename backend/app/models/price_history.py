from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, Numeric, func
from sqlalchemy.orm import relationship

from app.database import Base


class PriceHistory(Base):
    __tablename__ = "price_history"

    id = Column(Integer, primary_key=True, index=True)
    subscription_id = Column(
        Integer,
        ForeignKey("subscriptions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    old_amount = Column(Numeric(10, 2), nullable=False)
    new_amount = Column(Numeric(10, 2), nullable=False)
    changed_on = Column(Date, nullable=False)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)

    subscription = relationship("Subscription", back_populates="price_history")