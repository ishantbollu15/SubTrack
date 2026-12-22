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


class ForecastCurrencyTotal(BaseModel):
    currency: str
    total: Decimal


class ForecastMonth(BaseModel):
    month: str
    currencies: list[ForecastCurrencyTotal]


class ForecastOut(BaseModel):
    months: list[ForecastMonth]


class SummaryOut(BaseModel):
    totals: list[CurrencySummary]
    forecast: ForecastOut