from calendar import monthrange
from collections import defaultdict
from datetime import date
from decimal import Decimal

from app.services.calculations import money
from app.services.renewals import iter_renewal_dates


FORECAST_MONTHS = 12


def build_forecast(
    subscriptions,
    today: date | None = None,
) -> dict:
    """Build a 12-month forecast using actual subscription renewal dates."""
    if today is None:
        today = date.today()

    first_month = date(today.year, today.month, 1)
    month_totals: dict[str, dict[str, Decimal]] = {}

    for offset in range(FORECAST_MONTHS):
        month_index = first_month.month - 1 + offset
        year = first_month.year + month_index // 12
        month = month_index % 12 + 1

        month_key = f"{year:04d}-{month:02d}"
        month_totals[month_key] = defaultdict(Decimal)

    last_month_index = first_month.month - 1 + FORECAST_MONTHS - 1
    last_year = first_month.year + last_month_index // 12
    last_month = last_month_index % 12 + 1

    range_end = date(
        last_year,
        last_month,
        monthrange(last_year, last_month)[1],
    )

    for sub in subscriptions:
        if sub.status != "active":
            continue

        for renewal_date in iter_renewal_dates(
            start_date=sub.start_date,
            billing_cycle=sub.billing_cycle,
            range_start=first_month,
            range_end=range_end,
        ):
            month_key = renewal_date.strftime("%Y-%m")
            month_totals[month_key][sub.currency] += Decimal(
                str(sub.amount)
            )

    months = []

    for month_key, currency_totals in month_totals.items():
        currencies = [
            {
                "currency": currency,
                "total": money(total),
            }
            for currency, total in sorted(currency_totals.items())
        ]

        months.append(
            {
                "month": month_key,
                "currencies": currencies,
            }
        )

    return {"months": months}