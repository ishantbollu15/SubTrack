from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from app.services import calculations, renewals

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    computed_field,
    field_validator,
    model_validator,
)

BillingCycle = Literal["weekly", "monthly", "quarterly", "yearly"]
Status = Literal["active", "paused", "cancelled"]

NON_NULLABLE_FIELDS = {
    "name",
    "amount",
    "currency",
    "billing_cycle",
    "start_date",
    "status",
}


class SubscriptionBase(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    category: str | None = Field(default=None, max_length=50)
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    currency: str = Field(default="INR", min_length=3, max_length=3)
    billing_cycle: BillingCycle
    start_date: date
    last_used_date: date | None = None
    status: Status = "active"
    notes: str | None = Field(default=None, max_length=1000)

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str) -> str:
        return value.upper()

    @field_validator("last_used_date")
    @classmethod
    def validate_last_used_date(cls, value: date | None) -> date | None:
        if value is not None and value > date.today():
            raise ValueError("Last used date cannot be in the future")
        return value


class SubscriptionCreate(SubscriptionBase):
    pass


class SubscriptionUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=100)
    category: str | None = Field(default=None, max_length=50)
    amount: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    billing_cycle: BillingCycle | None = None
    start_date: date | None = None
    last_used_date: date | None = None
    status: Status | None = None
    notes: str | None = Field(default=None, max_length=1000)

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str | None) -> str | None:
        return value.upper() if value else value

    @field_validator("last_used_date")
    @classmethod
    def validate_last_used_date(cls, value: date | None) -> date | None:
        if value is not None and value > date.today():
            raise ValueError("Last used date cannot be in the future")
        return value

    @model_validator(mode="after")
    def required_fields_not_null(self):
        for field in NON_NULLABLE_FIELDS & self.model_fields_set:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class SubscriptionOut(SubscriptionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    cancelled_on: date | None = None
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def monthly_cost(self) -> Decimal:
        return calculations.monthly_cost(self.amount, self.billing_cycle)

    @computed_field
    @property
    def yearly_cost(self) -> Decimal:
        return calculations.yearly_cost(self.amount, self.billing_cycle)

    @computed_field
    @property
    def next_renewal_date(self) -> date | None:
        if self.status != "active":
            return None

        return renewals.get_next_renewal_date(
            self.start_date,
            self.billing_cycle,
        )


class PriceHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    subscription_id: int
    old_amount: Decimal
    new_amount: Decimal
    changed_on: date