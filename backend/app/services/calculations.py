from collections import defaultdict
from decimal import ROUND_HALF_UP, Decimal

PERIODS_PER_YEAR = {
    "weekly": Decimal(52),
    "monthly": Decimal(12),
    "quarterly": Decimal(4),
    "yearly": Decimal(1),
}

TWO_PLACES = Decimal("0.01")
UNCATEGORIZED = "Uncategorized"


def money(value: Decimal) -> Decimal:
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def _annual(amount, billing_cycle: str) -> Decimal:
    return Decimal(str(amount)) * PERIODS_PER_YEAR[billing_cycle]


def yearly_cost(amount, billing_cycle: str) -> Decimal:
    return money(_annual(amount, billing_cycle))


def monthly_cost(amount, billing_cycle: str) -> Decimal:
    return money(_annual(amount, billing_cycle) / 12)


def build_summary(subscriptions) -> dict:
    """Totals per currency for active subscriptions, with a category breakdown."""
    buckets: dict[str, dict] = {}

    for sub in subscriptions:
        if sub.status != "active":
            continue
        bucket = buckets.setdefault(
            sub.currency,
            {"yearly": Decimal(0), "count": 0, "categories": defaultdict(Decimal)},
        )
        annual = _annual(sub.amount, sub.billing_cycle)
        bucket["yearly"] += annual
        bucket["count"] += 1
        bucket["categories"][sub.category or UNCATEGORIZED] += annual

    totals = []
    for currency in sorted(buckets):
        data = buckets[currency]
        categories = [
            {
                "category": name,
                "monthly_cost": money(annual / 12),
                "yearly_cost": money(annual),
            }
            for name, annual in sorted(
                data["categories"].items(), key=lambda item: item[1], reverse=True
            )
        ]
        totals.append(
            {
                "currency": currency,
                "active_count": data["count"],
                "monthly_total": money(data["yearly"] / 12),
                "yearly_total": money(data["yearly"]),
                "by_category": categories,
            }
        )
    return {"totals": totals}