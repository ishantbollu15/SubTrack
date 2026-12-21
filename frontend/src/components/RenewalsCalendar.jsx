import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { listSubscriptions } from "../api/subscriptions";
import { formatDate, formatMoney } from "../utils/format";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseISO(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function addMonthsFromAnchor(anchor, months) {
    const monthIndex = anchor.getMonth() + months;
    const year = anchor.getFullYear() + Math.floor(monthIndex / 12);
    const month = ((monthIndex % 12) + 12) % 12;

    const lastDay = new Date(year, month + 1, 0).getDate();

    return new Date(
        year,
        month,
        Math.min(anchor.getDate(), lastDay)
    );
}

function getRenewalsForMonth(subscription, monthStart, monthEnd) {
    const anchor = parseISO(subscription.start_date);

    if (anchor > monthEnd) return [];

    const dates = [];
    const cycle = subscription.billing_cycle;

    if (cycle === "weekly") {
        const difference = Math.floor(
            (monthStart - anchor) / 86400000
        );

        const periods = Math.max(0, Math.ceil(difference / 7));

        let renewal = new Date(anchor);
        renewal.setDate(renewal.getDate() + periods * 7);

        while (renewal <= monthEnd) {
            if (renewal >= monthStart) {
                dates.push(toISO(renewal));
            }

            renewal.setDate(renewal.getDate() + 7);
        }

        return dates;
    }

    const monthsPerCycle = {
        monthly: 1,
        quarterly: 3,
        yearly: 12,
    };

    const step = monthsPerCycle[cycle];

    if (!step) return dates;

    const monthDifference =
        (monthStart.getFullYear() - anchor.getFullYear()) * 12 +
        monthStart.getMonth() -
        anchor.getMonth();

    let periods = Math.max(0, Math.ceil(monthDifference / step));

    let renewal = addMonthsFromAnchor(anchor, periods * step);

    while (renewal <= monthEnd) {
        if (renewal >= monthStart) {
            dates.push(toISO(renewal));
        }

        periods += 1;
        renewal = addMonthsFromAnchor(anchor, periods * step);
    }

    return dates;
}

function getCalendarDays(year, month) {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Convert Sunday-first JavaScript weekdays to Monday-first.
    const leadingDays = (firstDay.getDay() + 6) % 7;
    const totalCells = Math.ceil(
        (leadingDays + lastDay.getDate()) / 7
    ) * 7;

    return Array.from({ length: totalCells }, (_, index) => {
        const day = index - leadingDays + 1;

        if (day < 1 || day > lastDay.getDate()) return null;

        return new Date(year, month, day);
    });
}

export default function RenewalsCalendar() {
    const [today] = useState(() => new Date());

    const [currentMonth, setCurrentMonth] = useState(
        () => new Date(today.getFullYear(), today.getMonth(), 1)
    );

    const [selectedDate, setSelectedDate] = useState(() =>
        toISO(today)
    );

    const {
        data,
        isPending,
        isError,
        refetch,
    } = useQuery({
        queryKey: ["subscriptions"],
        queryFn: listSubscriptions,
    });

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const calendarDays = useMemo(
        () => getCalendarDays(year, month),
        [year, month]
    );

    const renewalsByDate = useMemo(() => {
        const result = {};

        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month + 1, 0);

        (data ?? [])
            .filter(
                (subscription) =>
                    subscription.status === "active" &&
                    subscription.start_date
            )
            .forEach((subscription) => {
                const dates = getRenewalsForMonth(
                    subscription,
                    monthStart,
                    monthEnd
                );

                dates.forEach((date) => {
                    if (!result[date]) result[date] = [];
                    result[date].push(subscription);
                });
            });

        return result;
    }, [data, year, month]);

    const selectedRenewals = renewalsByDate[selectedDate] ?? [];

    function changeMonth(offset) {
        const nextMonth = new Date(year, month + offset, 1);

        setCurrentMonth(nextMonth);
        setSelectedDate(toISO(nextMonth));
    }

    const monthLabel = new Intl.DateTimeFormat("en-GB", {
        month: "long",
        year: "numeric",
    }).format(currentMonth);

    return (
        <section
            aria-labelledby="renewals-calendar-heading"
            className="border border-rule bg-sheet p-5 md:p-6"
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stamp">
                        Plan ahead
                    </p>

                    <h2
                        id="renewals-calendar-heading"
                        className="mt-1 font-display text-xl font-semibold text-ink"
                    >
                        Renewals calendar
                    </h2>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => changeMonth(-1)}
                        aria-label="Previous month"
                        className="btn btn-quiet"
                    >
                        ←
                    </button>

                    <p
                        aria-live="polite"
                        className="min-w-32 text-center text-sm font-semibold text-ink"
                    >
                        {monthLabel}
                    </p>

                    <button
                        type="button"
                        onClick={() => changeMonth(1)}
                        aria-label="Next month"
                        className="btn btn-quiet"
                    >
                        →
                    </button>
                </div>
            </div>

            {isPending && (
                <div
                    className="mt-6 h-64 animate-pulse border border-rule bg-sheet"
                    aria-label="Loading calendar"
                />
            )}

            {isError && (
                <div className="mt-5 border border-rule p-4">
                    <p className="text-sm text-pencil">
                        Could not load the renewals calendar.
                    </p>

                    <button
                        type="button"
                        onClick={() => refetch()}
                        className="mt-2 text-sm font-semibold underline underline-offset-4"
                    >
                        Try again
                    </button>
                </div>
            )}

            {!isPending && !isError && (
                <>
                    <div className="mt-6 grid grid-cols-7 gap-1">
                        {WEEKDAYS.map((day) => (
                            <div
                                key={day}
                                className="py-2 text-center text-xs font-semibold text-stamp"
                            >
                                {day}
                            </div>
                        ))}

                        {calendarDays.map((date, index) => {
                            if (!date) {
                                return <div key={`empty-${index}`} />;
                            }

                            const dateKey = toISO(date);
                            const renewals = renewalsByDate[dateKey] ?? [];
                            const isSelected = selectedDate === dateKey;
                            const isToday = dateKey === toISO(today);

                            return (
                                <button
                                    key={dateKey}
                                    type="button"
                                    onClick={() => setSelectedDate(dateKey)}
                                    aria-pressed={isSelected}
                                    aria-label={`${formatDate(dateKey)}${renewals.length
                                            ? `, ${renewals.length} renewal${renewals.length === 1 ? "" : "s"}`
                                            : ", no renewals"
                                        }`}
                                    className={[
                                        "flex min-h-12 flex-col items-center justify-center gap-1 rounded-sm border text-sm transition-colors sm:min-h-16",
                                        isSelected
                                            ? "border-ink bg-ink text-white"
                                            : "border-transparent text-ink hover:border-rule hover:bg-sheet",
                                        isToday && !isSelected ? "font-bold underline underline-offset-4" : "",
                                    ].join(" ")}
                                >
                                    <span>{date.getDate()}</span>

                                    {renewals.length > 0 && (
                                        <span
                                            aria-hidden="true"
                                            className={[
                                                "h-1.5 w-1.5 rounded-full",
                                                isSelected ? "bg-white" : "bg-stamp",
                                            ].join(" ")}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-6 border-t border-rule pt-5">
                        <h3 className="font-display text-lg font-semibold text-ink">
                            {formatDate(selectedDate)}
                        </h3>

                        {selectedRenewals.length === 0 ? (
                            <p className="mt-3 text-sm text-pencil">
                                No subscriptions renew on this date.
                            </p>
                        ) : (
                            <ul className="mt-3 divide-y divide-rule">
                                {selectedRenewals.map((subscription) => (
                                    <li
                                        key={subscription.id}
                                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                                    >
                                        <p className="font-medium text-ink">
                                            {subscription.name}
                                        </p>

                                        <p className="font-medium tabular-nums text-ink">
                                            {formatMoney(
                                                subscription.amount,
                                                subscription.currency
                                            )}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}