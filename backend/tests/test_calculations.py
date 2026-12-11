from decimal import Decimal
from types import SimpleNamespace

import pytest

from app.services import calculations as calc


def make_sub(amount, cycle, currency="INR", category=None, status="active"):
    return SimpleNamespace(
        amount=Decimal(amount),
        billing_cycle=cycle,
        currency=currency,
        category=category,
        status=status,
    )


@pytest.mark.parametrize(
    "amount,cycle,monthly,yearly",
    [
        ("649.00", "monthly", "649.00", "7788.00"),
        ("1200.00", "yearly", "100.00", "1200.00"),
        ("300.00", "quarterly", "100.00", "1200.00"),
        ("100.00", "weekly", "433.33", "5200.00"),
        ("1000.00", "yearly", "83.33", "1000.00"),
    ],
)
def test_cost_conversion(amount, cycle, monthly, yearly):
    assert calc.monthly_cost(Decimal(amount), cycle) == Decimal(monthly)
    assert calc.yearly_cost(Decimal(amount), cycle) == Decimal(yearly)


def test_rounding_is_half_up():
    # 0.06 / 12 = 0.005 exactly, which must round up to 0.01
    assert calc.monthly_cost(Decimal("0.06"), "yearly") == Decimal("0.01")


def test_summary_excludes_inactive_and_splits_currencies():
    subs = [
        make_sub("649.00", "monthly", category="Entertainment"),
        make_sub("119.00", "monthly", category="Entertainment"),
        make_sub("1200.00", "yearly"),
        make_sub("500.00", "monthly", status="paused"),
        make_sub("20.00", "monthly", currency="USD", category="Tools"),
    ]
    result = calc.build_summary(subs)["totals"]

    assert [t["currency"] for t in result] == ["INR", "USD"]

    inr = result[0]
    assert inr["active_count"] == 3
    assert inr["monthly_total"] == Decimal("868.00")
    assert inr["yearly_total"] == Decimal("10416.00")
    assert inr["by_category"][0]["category"] == "Entertainment"
    assert inr["by_category"][0]["monthly_cost"] == Decimal("768.00")
    assert inr["by_category"][1]["category"] == "Uncategorized"
    assert inr["by_category"][1]["monthly_cost"] == Decimal("100.00")

    usd = result[1]
    assert usd["active_count"] == 1
    assert usd["monthly_total"] == Decimal("20.00")


def test_summary_empty():
    assert calc.build_summary([]) == {"totals": []}