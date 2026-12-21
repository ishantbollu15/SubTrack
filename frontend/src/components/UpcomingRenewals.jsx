import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { listSubscriptions } from "../api/subscriptions";
import { formatDate, formatMoney } from "../utils/format";

function daysUntil(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);

  const renewalDay = Date.UTC(year, month - 1, day);

  const now = new Date();
  const today = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  return Math.round((renewalDay - today) / 86400000);
}

function getDaysLabel(days) {
  if (days === 0) return "Due today";
  if (days === 1) return "Tomorrow";
  if (days < 0) return "Overdue";
  return `In ${days} days`;
}

export default function UpcomingRenewals() {
  const {
    data,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: listSubscriptions,
  });

  const upcoming = useMemo(() => {
    return (data ?? [])
      .filter(
        (subscription) =>
          subscription.status === "active" &&
          subscription.next_renewal_date
      )
      .sort((a, b) =>
        a.next_renewal_date.localeCompare(b.next_renewal_date)
      )
      .slice(0, 5);
  }, [data]);

  return (
    <section
      aria-labelledby="upcoming-renewals-heading"
      className="border border-rule bg-sheet p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stamp">
            Your subscriptions
          </p>
          <h2
            id="upcoming-renewals-heading"
            className="mt-1 font-display text-xl font-semibold text-ink"
          >
            Upcoming renewals
          </h2>
        </div>

        <Link
          to="/subscriptions"
          className="text-sm font-medium text-pencil underline underline-offset-4 hover:text-ink"
        >
          View all
        </Link>
      </div>

      {isPending && (
        <div className="mt-5 space-y-3" aria-label="Loading renewals">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-16 animate-pulse border border-rule bg-sheet"
            />
          ))}
        </div>
      )}

      {isError && (
        <div className="mt-5 border border-rule p-4">
          <p className="text-sm text-pencil">
            Could not load upcoming renewals.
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

      {!isPending && !isError && upcoming.length === 0 && (
        <div className="mt-5 border border-dashed border-rule p-5">
          <p className="text-sm text-pencil">
            No upcoming renewals yet. Add an active subscription to see its
            next billing date here.
          </p>
          <Link
            to="/subscriptions"
            className="mt-3 inline-block text-sm font-semibold text-ink underline underline-offset-4"
          >
            Manage subscriptions
          </Link>
        </div>
      )}

      {!isPending && !isError && upcoming.length > 0 && (
        <ul className="mt-5 divide-y divide-rule">
          {upcoming.map((subscription) => {
            const days = daysUntil(subscription.next_renewal_date);

            return (
              <li
                key={subscription.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">
                    {subscription.name}
                  </p>
                  <p className="mt-1 text-sm text-pencil">
                    {formatDate(subscription.next_renewal_date)}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-medium tabular-nums text-ink">
                    {formatMoney(
                      subscription.amount,
                      subscription.currency
                    )}
                  </p>
                  <p className="mt-1 text-xs text-stamp">
                    {getDaysLabel(days)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}