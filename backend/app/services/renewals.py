from calendar import monthrange
from datetime import date, timedelta
from collections.abc import Iterator


def _add_months_from_anchor(anchor: date, months: int) -> date:
    """Calculate a renewal date while preserving the original day when possible."""
    month_index = anchor.month - 1 + months
    year = anchor.year + month_index // 12
    month = month_index % 12 + 1

    day = min(anchor.day, monthrange(year, month)[1])

    return date(year, month, day)


def iter_renewal_dates(
    start_date: date,
    billing_cycle: str,
    range_start: date,
    range_end: date,
) -> Iterator[date]:
    """Yield all renewal dates within an inclusive date range."""
    if range_end < range_start:
        return

    if billing_cycle == "weekly":
        if start_date >= range_start:
            renewal_date = start_date
        else:
            elapsed_days = (range_start - start_date).days
            periods = (elapsed_days + 6) // 7
            renewal_date = start_date + timedelta(days=periods * 7)

        while renewal_date <= range_end:
            yield renewal_date
            renewal_date += timedelta(days=7)

        return

    months_per_cycle = {
        "monthly": 1,
        "quarterly": 3,
        "yearly": 12,
    }

    if billing_cycle not in months_per_cycle:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")

    months = months_per_cycle[billing_cycle]

    if start_date >= range_start:
        periods = 0
    else:
        month_difference = (
            (range_start.year - start_date.year) * 12
            + range_start.month
            - start_date.month
        )
        periods = max(0, month_difference // months)

        renewal_date = _add_months_from_anchor(
            start_date,
            periods * months,
        )

        if renewal_date < range_start:
            periods += 1

    while True:
        renewal_date = _add_months_from_anchor(
            start_date,
            periods * months,
        )

        if renewal_date > range_end:
            break

        yield renewal_date
        periods += 1


def get_next_renewal_date(
    start_date: date,
    billing_cycle: str,
    today: date | None = None,
) -> date:
    """Return the next renewal date, including today, from the original anchor."""
    if today is None:
        today = date.today()

    if start_date > today:
        return start_date

    if billing_cycle == "weekly":
        elapsed_days = (today - start_date).days
        periods = elapsed_days // 7
        renewal_date = start_date + timedelta(days=periods * 7)

        if renewal_date < today:
            renewal_date += timedelta(days=7)

        return renewal_date

    months_per_cycle = {
        "monthly": 1,
        "quarterly": 3,
        "yearly": 12,
    }

    if billing_cycle not in months_per_cycle:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")

    months = months_per_cycle[billing_cycle]

    month_difference = (
        (today.year - start_date.year) * 12
        + today.month
        - start_date.month
    )

    periods = month_difference // months

    renewal_date = _add_months_from_anchor(
        start_date,
        periods * months,
    )

    if renewal_date < today:
        periods += 1
        renewal_date = _add_months_from_anchor(
            start_date,
            periods * months,
        )

    return renewal_date