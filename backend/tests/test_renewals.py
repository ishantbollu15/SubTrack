from datetime import date

import pytest

from app.services.renewals import (
    get_next_renewal_date,
    iter_renewal_dates,
)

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

@pytest.mark.parametrize(
    "start_date,billing_cycle,range_start,range_end,expected",
    [
        # Weekly renewals
        (
            date(2026, 12, 14),
            "weekly",
            date(2026, 12, 20),
            date(2027, 1, 4),
            [
                date(2026, 12, 21),
                date(2026, 12, 28),
                date(2027, 1, 4),
            ],
        ),

        # Monthly renewals
        (
            date(2026, 1, 15),
            "monthly",
            date(2026, 2, 1),
            date(2026, 4, 30),
            [
                date(2026, 2, 15),
                date(2026, 3, 15),
                date(2026, 4, 15),
            ],
        ),

        # Month-end preservation
        (
            date(2026, 1, 31),
            "monthly",
            date(2026, 2, 1),
            date(2026, 4, 30),
            [
                date(2026, 2, 28),
                date(2026, 3, 31),
                date(2026, 4, 30),
            ],
        ),

        # Leap-year preservation
        (
            date(2024, 1, 31),
            "monthly",
            date(2024, 2, 1),
            date(2024, 3, 31),
            [
                date(2024, 2, 29),
                date(2024, 3, 31),
            ],
        ),

        # Quarterly renewals
        (
            date(2026, 1, 15),
            "quarterly",
            date(2026, 2, 1),
            date(2026, 12, 31),
            [
                date(2026, 4, 15),
                date(2026, 7, 15),
                date(2026, 10, 15),
            ],
        ),

        # Yearly renewals
        (
            date(2024, 2, 29),
            "yearly",
            date(2025, 1, 1),
            date(2027, 12, 31),
            [
                date(2025, 2, 28),
                date(2026, 2, 28),
                date(2027, 2, 28),
            ],
        ),

        # Future subscription starts inside the range
        (
            date(2027, 1, 15),
            "monthly",
            date(2026, 12, 1),
            date(2027, 3, 31),
            [
                date(2027, 1, 15),
                date(2027, 2, 15),
                date(2027, 3, 15),
            ],
        ),

        # Renewal exactly on range boundaries
        (
            date(2026, 1, 15),
            "monthly",
            date(2026, 2, 15),
            date(2026, 3, 15),
            [
                date(2026, 2, 15),
                date(2026, 3, 15),
            ],
        ),

        # No renewal inside the requested range
        (
            date(2026, 1, 15),
            "yearly",
            date(2026, 2, 1),
            date(2026, 12, 31),
            [],
        ),
    ],
)
def test_iter_renewal_dates(
    start_date,
    billing_cycle,
    range_start,
    range_end,
    expected,
):
    assert list(
        iter_renewal_dates(
            start_date,
            billing_cycle,
            range_start,
            range_end,
        )
    ) == expected


def test_iter_renewal_dates_empty_range():
    assert list(
        iter_renewal_dates(
            date(2026, 1, 15),
            "monthly",
            date(2026, 4, 1),
            date(2026, 3, 31),
        )
    ) == []


def test_iter_renewal_dates_unsupported_cycle():
    with pytest.raises(ValueError, match="Unsupported billing cycle"):
        list(
            iter_renewal_dates(
                date(2026, 1, 15),
                "daily",
                date(2026, 2, 1),
                date(2026, 3, 31),
            )
        )