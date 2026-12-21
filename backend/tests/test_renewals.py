from datetime import date

import pytest

from app.services.renewals import get_next_renewal_date

@pytest.mark.parametrize(
    "start_date,billing_cycle,today,expected",
    [
        # Weekly
        (
            date(2026, 12, 14),
            "weekly",
            date(2026, 12, 21),
            date(2026, 12, 21),
        ),
        (
            date(2026, 12, 14),
            "weekly",
            date(2026, 12, 22),
            date(2026, 12, 28),
        ),
        (
            date(2026, 12, 14),
            "weekly",
            date(2026, 12, 15),
            date(2026, 12, 21),
        ),

        # Monthly
        (
            date(2026, 1, 15),
            "monthly",
            date(2026, 2, 10),
            date(2026, 2, 15),
        ),
        (
            date(2026, 1, 15),
            "monthly",
            date(2026, 2, 15),
            date(2026, 2, 15),
        ),
        (
            date(2026, 1, 15),
            "monthly",
            date(2026, 2, 16),
            date(2026, 3, 15),
        ),

        # Month-end preservation
        (
            date(2026, 1, 31),
            "monthly",
            date(2026, 2, 10),
            date(2026, 2, 28),
        ),
        (
            date(2026, 1, 31),
            "monthly",
            date(2026, 3, 1),
            date(2026, 3, 31),
        ),
        (
            date(2024, 1, 31),
            "monthly",
            date(2024, 2, 1),
            date(2024, 2, 29),
        ),

        # Quarterly
        (
            date(2026, 1, 15),
            "quarterly",
            date(2026, 2, 20),
            date(2026, 4, 15),
        ),
        (
            date(2026, 1, 15),
            "quarterly",
            date(2026, 4, 15),
            date(2026, 4, 15),
        ),

        # Yearly and leap-year handling
        (
            date(2024, 2, 29),
            "yearly",
            date(2025, 2, 1),
            date(2025, 2, 28),
        ),
        (
            date(2024, 2, 29),
            "yearly",
            date(2025, 3, 1),
            date(2026, 2, 28),
        ),

        # Future start date
        (
            date(2027, 1, 15),
            "monthly",
            date(2026, 12, 21),
            date(2027, 1, 15),
        ),
    ],
)
def test_next_renewal_date(start_date, billing_cycle, today, expected):
    assert (
        get_next_renewal_date(start_date, billing_cycle, today)
        == expected
    )


def test_unsupported_billing_cycle():
    with pytest.raises(ValueError, match="Unsupported billing cycle"):
        get_next_renewal_date(
            date(2026, 1, 15),
            "daily",
            date(2026, 2, 1),
        )