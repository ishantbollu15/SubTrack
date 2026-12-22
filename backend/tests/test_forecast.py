from datetime import date
from decimal import Decimal
from types import SimpleNamespace

from app.services.forecast import build_forecast


def make_subscription(
    name="Test",
    amount="100.00",
    currency="INR",
    billing_cycle="monthly",
    start_date=date(2026, 12, 15),
    status="active",
):
    return SimpleNamespace(
        name=name,
        amount=Decimal(amount),
        currency=currency,
        billing_cycle=billing_cycle,
        start_date=start_date,
        status=status,
    )


def test_forecast_returns_12_months():
    result = build_forecast([], today=date(2026, 12, 21))

    months = result["months"]

    assert len(months) == 12
    assert months[0]["month"] == "2026-12"
    assert months[-1]["month"] == "2027-11"


def test_forecast_monthly_subscription():
    subscription = make_subscription(
        amount="649.00",
        billing_cycle="monthly",
        start_date=date(2026, 12, 15),
    )

    result = build_forecast(
        [subscription],
        today=date(2026, 12, 21),
    )

    assert result["months"][0] == {
        "month": "2026-12",
        "currencies": [
            {"currency": "INR", "total": Decimal("649.00")}
        ],
    }

    for month in result["months"][1:]:
        assert month["currencies"] == [
            {"currency": "INR", "total": Decimal("649.00")}
        ]


def test_forecast_yearly_subscription_charged_only_in_renewal_month():
    subscription = make_subscription(
        amount="1200.00",
        billing_cycle="yearly",
        start_date=date(2027, 3, 10),
    )

    result = build_forecast(
        [subscription],
        today=date(2026, 12, 21),
    )

    march = next(
        month for month in result["months"]
        if month["month"] == "2027-03"
    )

    assert march["currencies"] == [
        {"currency": "INR", "total": Decimal("1200.00")}
    ]

    december = result["months"][0]
    assert december["currencies"] == []


def test_forecast_keeps_currencies_separate():
    subscriptions = [
        make_subscription(
            name="Netflix",
            amount="649.00",
            currency="INR",
        ),
        make_subscription(
            name="ChatGPT",
            amount="20.00",
            currency="USD",
        ),
    ]

    result = build_forecast(
        subscriptions,
        today=date(2026, 12, 21),
    )

    assert result["months"][0]["currencies"] == [
        {"currency": "INR", "total": Decimal("649.00")},
        {"currency": "USD", "total": Decimal("20.00")},
    ]


def test_forecast_ignores_inactive_subscriptions():
    subscriptions = [
        make_subscription(name="Active", amount="100.00"),
        make_subscription(
            name="Paused",
            amount="200.00",
            status="paused",
        ),
        make_subscription(
            name="Cancelled",
            amount="300.00",
            status="cancelled",
        ),
    ]

    result = build_forecast(
        subscriptions,
        today=date(2026, 12, 21),
    )

    assert result["months"][0]["currencies"] == [
        {"currency": "INR", "total": Decimal("100.00")}
    ]


def test_forecast_weekly_subscription():
    subscription = make_subscription(
        amount="50.00",
        billing_cycle="weekly",
        start_date=date(2026, 12, 21),
    )

    result = build_forecast(
        [subscription],
        today=date(2026, 12, 21),
    )

    december = result["months"][0]

    # Dec 21, Dec 28: two weekly renewals.
    assert december["currencies"] == [
        {"currency": "INR", "total": Decimal("100.00")}
    ]


def test_forecast_quarterly_subscription():
    subscription = make_subscription(
        amount="300.00",
        billing_cycle="quarterly",
        start_date=date(2027, 1, 15),
    )

    result = build_forecast(
        [subscription],
        today=date(2026, 12, 21),
    )

    expected = {
        "2027-01": Decimal("300.00"),
        "2027-04": Decimal("300.00"),
        "2027-07": Decimal("300.00"),
        "2027-10": Decimal("300.00"),
    }

    for month in result["months"]:
        total = (
            month["currencies"][0]["total"]
            if month["currencies"]
            else Decimal("0.00")
        )
        assert total == expected.get(
            month["month"],
            Decimal("0.00"),
        )


def test_forecast_preserves_month_end_dates():
    subscription = make_subscription(
        amount="100.00",
        billing_cycle="monthly",
        start_date=date(2027, 1, 31),
    )

    result = build_forecast(
        [subscription],
        today=date(2027, 1, 1),
    )

    february = next(
        month for month in result["months"]
        if month["month"] == "2027-02"
    )

    march = next(
        month for month in result["months"]
        if month["month"] == "2027-03"
    )

    assert february["currencies"][0]["total"] == Decimal("100.00")
    assert march["currencies"][0]["total"] == Decimal("100.00")


def test_forecast_rounds_currency_totals():
    subscriptions = [
        make_subscription(amount="10.005"),
        make_subscription(amount="10.005"),
    ]

    result = build_forecast(
        subscriptions,
        today=date(2026, 12, 21),
    )

    assert result["months"][0]["currencies"][0]["total"] == Decimal(
        "20.01"
    )