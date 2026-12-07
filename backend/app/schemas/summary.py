from decimal import Decimal

from pydantic import BaseModel


class CategoryCost(BaseModel):
    category: str
    monthly_cost: Decimal
    yearly_cost: Decimal


class CurrencySummary(BaseModel):
    currency: str
    active_count: int
    monthly_total: Decimal
    yearly_total: Decimal
    by_category: list[CategoryCost]


class SummaryOut(BaseModel):
    totals: list[CurrencySummary]