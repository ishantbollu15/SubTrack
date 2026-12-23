import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { listSubscriptions } from "../api/subscriptions";
import { formatDate, formatMoney } from "../utils/format";

const USAGE_THRESHOLD_DAYS = 30;

function daysSince(dateValue, today) {
  if (!dateValue || typeof dateValue !== "string") return null;

  const parts = dateValue.split("-").map(Number);

  if (
    parts.length !== 3 ||
    parts.some((part) => !Number.isInteger(part)) ||
    parts[0] < 1 ||
    parts[1] < 1 ||
    parts[1] > 12 ||
    parts[2] < 1 ||
    parts[2] > 31
  ) {
    return null;
  }

  const [year, month, day] = parts;
  const usedTime = Date.UTC(year, month - 1, day);
  const currentTime = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const parsed = new Date(usedTime);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return Math.floor((currentTime - usedTime) / 86400000);
}

function groupByCurrency(subscriptions) {
  const groups = new Map();

  for (const subscription of subscriptions) {
    const currency = subscription.currency;

    if (!groups.has(currency)) {
      groups.set(currency, []);
    }

    groups.get(currency).push(subscription);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, items]) => ({
      currency,
      subscriptions: items,
    }));
}

function ReviewCard({ title, description, children }) {
  return (
    <section className="border border-rule bg-white/40 p-4 sm:p-5">
      <h3 className="font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-sm text-pencil">{description}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function CurrencyReview({ currency, subscriptions }) {
  const potentialSavings = subscriptions.reduce(
    (total, subscription) =>
      total + (Number(subscription.yearly_cost) || 0),
    0,
  );

  const highestCost = [...subscriptions]
    .sort(
      (a, b) =>
        (Number(b.yearly_cost) || 0) -
        (Number(a.yearly_cost) || 0),
    )
    .slice(0, 3);

  return (
    <div className="mt-6 first:mt-0">
      <h3 className="font-display text-lg font-semibold text-ink">
        {currency}
      </h3>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ReviewCard
          title="Usage review"
          description="Active subscriptions with no recorded use in more than 30 days."
        >
          <ul className="space-y-3">
            {subscriptions.map((subscription) => (
              <li
                key={subscription.id}
                className="flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {subscription.name}
                  </p>
                  <p className="mt-1 text-xs text-pencil">
                    Last used {formatDate(subscription.last_used_date)}
                    {" · "}
                    {subscription.days_since_use} days ago
                  </p>
                </div>

                <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-ink">
                  {formatMoney(subscription.yearly_cost, currency)}
                  <span className="block text-xs font-normal text-pencil">
                    per year
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </ReviewCard>

        <ReviewCard
          title="High-cost review"
          description="The highest annual costs among subscriptions flagged for a usage review."
        >
          <ul className="space-y-3">
            {highestCost.map((subscription) => (
              <li
                key={subscription.id}
                className="flex items-center justify-between gap-3"
              >
                <p className="min-w-0 truncate text-sm font-medium text-ink">
                  {subscription.name}
                </p>
                <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                  {formatMoney(subscription.yearly_cost, currency)}
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs text-pencil">
            These are review candidates, not automatic cancellation
            recommendations.
          </p>
        </ReviewCard>
      </div>

      <div className="mt-3 border border-rule bg-white/40 p-4 sm:p-5">
        <p className="text-sm font-semibold text-ink">
          Potential annual savings to review
        </p>
        <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-ink">
          {formatMoney(potentialSavings, currency)}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-pencil">
          Estimated annual cost of all subscriptions flagged above.
          This is hypothetical, not guaranteed savings. Review each
          subscription before deciding whether to keep or cancel it.
        </p>
      </div>
    </div>
  );
}

export default function SubscriptionOptimization() {
  const {
    data: subscriptions,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: listSubscriptions,
  });

  const [today] = useState(() => new Date());

  const reviewGroups = useMemo(() => {
    const candidates = (subscriptions ?? [])
      .filter((subscription) => subscription.status === "active")
      .map((subscription) => ({
        ...subscription,
        days_since_use: daysSince(subscription.last_used_date, today),
      }))
      .filter(
        (subscription) =>
          subscription.days_since_use !== null &&
          subscription.days_since_use > USAGE_THRESHOLD_DAYS,
      );

    return groupByCurrency(candidates);
  }, [subscriptions, today]);

  if (isPending) {
    return (
      <section className="mt-10 border border-rule bg-sheet p-5 sm:mt-16 sm:p-8">
        <p className="text-sm text-pencil">
          Loading subscription recommendations...
        </p>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="mt-10 border border-rule bg-sheet p-5 sm:mt-16 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-ink">
          Subscription optimization
        </h2>
        <p className="mt-2 text-sm text-pencil">
          Recommendations could not be loaded.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="btn btn-quiet mt-3"
        >
          Try again
        </button>
      </section>
    );
  }

  const totalCandidates = reviewGroups.reduce(
    (total, group) => total + group.subscriptions.length,
    0,
  );

  return (
    <section
      aria-labelledby="subscription-optimization-heading"
      className="mt-10 border border-rule bg-sheet p-5 sm:mt-16 sm:p-8"
    >
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-stamp">
          Make informed subscription decisions
        </p>

        <h2
          id="subscription-optimization-heading"
          className="mt-2 font-display text-2xl font-semibold leading-snug sm:text-3xl"
        >
          Subscription optimization
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-pencil">
          Review active subscriptions that have not been recorded as
          used in more than {USAGE_THRESHOLD_DAYS} days. Check their
          annual costs before deciding what to keep.
        </p>
      </div>

      {totalCandidates === 0 ? (
        <div className="mt-6 border border-rule p-4">
          <p className="font-medium text-ink">
            No subscriptions currently need a usage review.
          </p>
          <p className="mt-1 text-sm text-pencil">
            Subscriptions with missing usage dates are not treated as
            unused. Update the last-used date when you review a service.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-5 text-sm text-pencil">
            {totalCandidates} active{" "}
            {totalCandidates === 1
              ? "subscription has"
              : "subscriptions have"}{" "}
            a recorded last-used date older than 30 days.
          </p>

          {reviewGroups.map((group) => (
            <CurrencyReview
              key={group.currency}
              currency={group.currency}
              subscriptions={group.subscriptions}
            />
          ))}
        </>
      )}
    </section>
  );
}