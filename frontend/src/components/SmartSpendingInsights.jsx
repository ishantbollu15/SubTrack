import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { listSubscriptions } from "../api/subscriptions";
import { formatMoney } from "../utils/format";

const BILLING_LABELS = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

function formatMonth(month) {
  const [year, monthNumber] = month.split("-").map(Number);

  return new Date(year, monthNumber - 1, 1).toLocaleDateString(
    "en-US",
    { month: "short", year: "numeric" },
  );
}

function getExpensiveSubscriptions(subscriptions) {
  const active = subscriptions.filter(
    (subscription) => subscription.status === "active",
  );

  const currencies = [...new Set(active.map((item) => item.currency))];

  return currencies.map((currency) => ({
    currency,
    subscriptions: active
      .filter((item) => item.currency === currency)
      .sort(
        (a, b) => Number(b.yearly_cost) - Number(a.yearly_cost),
      )
      .slice(0, 3),
  }));
}

function getSpendingPeaks(forecast) {
  return (forecast?.months ?? []).flatMap((month) =>
    month.currencies
      .map((item) => ({
        month: month.month,
        currency: item.currency,
        total: Number(item.total),
      }))
      .filter((item) => item.total > 0),
  );
}

function InsightSection({ title, description, children }) {
  return (
    <section className="border border-rule bg-white/40 p-4 sm:p-5">
      <h3 className="font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-sm text-pencil">{description}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function CurrencyInsights({ currency, subscriptions, summary, forecast }) {
  const categoryData = summary?.by_category ?? [];
  const yearlyTotal = Number(summary?.yearly_total ?? 0);

  const topCategory = categoryData[0];

  const categoryShare =
    topCategory && yearlyTotal > 0
      ? Math.round((Number(topCategory.yearly_cost) / yearlyTotal) * 100)
      : 0;

  const currencyForecast = (forecast?.months ?? []).map((month) => ({
    month: month.month,
    total: Number(
      month.currencies.find((item) => item.currency === currency)?.total ?? 0,
    ),
  }));

  const averageMonthly =
    currencyForecast.length > 0
      ? currencyForecast.reduce((sum, item) => sum + item.total, 0) /
        currencyForecast.length
      : 0;

  const peakMonths = currencyForecast.filter(
    (item) =>
      averageMonthly > 0 &&
      item.total > averageMonthly * 1.2,
  );

  return (
    <div className="mt-5 first:mt-0">
      <div className="mb-3">
        <h3 className="font-display text-lg font-semibold text-ink">
          {currency}
        </h3>
        <p className="text-sm text-pencil">
          Spending observations for this currency
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <InsightSection
          title="Highest-cost subscriptions"
          description="Ranked by estimated yearly cost"
        >
          {subscriptions.length === 0 ? (
            <p className="text-sm text-pencil">
              No active subscriptions.
            </p>
          ) : (
            <ol className="space-y-3">
              {subscriptions.map((subscription, index) => (
                <li
                  key={subscription.id}
                  className="flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {index + 1}. {subscription.name}
                    </p>
                    <p className="mt-1 text-xs text-pencil">
                      {BILLING_LABELS[subscription.billing_cycle]}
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
            </ol>
          )}
        </InsightSection>

        <InsightSection
          title="Upcoming spending peaks"
          description="Months projected to exceed the average by more than 20%"
        >
          {peakMonths.length === 0 ? (
            <p className="text-sm text-pencil">
              No unusually high spending months are projected.
            </p>
          ) : (
            <ul className="space-y-3">
              {peakMonths.map((item) => (
                <li
                  key={item.month}
                  className="flex items-center justify-between gap-3"
                >
                  <p className="text-sm font-medium text-ink">
                    {formatMonth(item.month)}
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-ink">
                    {formatMoney(item.total, currency)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </InsightSection>

        <InsightSection
          title="Category spending pattern"
          description="Your largest annual spending category"
        >
          {!topCategory || yearlyTotal <= 0 ? (
            <p className="text-sm text-pencil">
              Not enough category data yet.
            </p>
          ) : (
            <>
              <p className="font-medium text-ink">
                {topCategory.category}
              </p>

              <p className="mt-2 text-xl font-semibold tabular-nums text-ink">
                {categoryShare}%
              </p>

              <p className="mt-1 text-xs text-pencil">
                {formatMoney(topCategory.yearly_cost, currency)} per year
              </p>

              <div
                className="mt-4 h-2 overflow-hidden bg-rule"
                role="img"
                aria-label={`${topCategory.category} accounts for ${categoryShare}% of annual spending`}
              >
                <div
                  className="h-full bg-stamp"
                  style={{ width: `${Math.min(categoryShare, 100)}%` }}
                />
              </div>
            </>
          )}
        </InsightSection>
      </div>
    </div>
  );
}

export default function SmartSpendingInsights({ summary }) {
  const {
    data: subscriptions,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: listSubscriptions,
  });

  const insights = useMemo(
    () => getExpensiveSubscriptions(subscriptions ?? []),
    [subscriptions],
  );

  const currencies = [
    ...new Set([
      ...insights.map((item) => item.currency),
      ...(summary?.totals ?? []).map((item) => item.currency),
      ...getSpendingPeaks(summary?.forecast).map((item) => item.currency),
    ]),
  ].sort();

  if (!summary || currencies.length === 0) return null;

  return (
    <section
      aria-labelledby="smart-insights-heading"
      className="mt-10 border border-rule bg-sheet p-5 sm:mt-16 sm:p-8"
    >
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-stamp">
          Understand your expenses
        </p>

        <h2
          id="smart-insights-heading"
          className="mt-2 font-display text-2xl font-semibold leading-snug sm:text-3xl"
        >
          Smart spending insights
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-pencil">
          Explore your most expensive subscriptions, projected spending peaks
          and largest spending categories.
        </p>
      </div>

      {isPending && (
        <p className="mt-6 text-sm text-pencil">
          Loading subscription insights...
        </p>
      )}

      {isError && (
        <div role="alert" className="mt-6 border border-rule p-4">
          <p className="text-sm text-pencil">
            Subscription insights could not be loaded.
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

      {!isPending &&
        !isError &&
        currencies.map((currency) => {
          const subscriptionGroup = insights.find(
            (item) => item.currency === currency,
          );

          const summaryGroup = summary.totals.find(
            (item) => item.currency === currency,
          );

          return (
            <CurrencyInsights
              key={currency}
              currency={currency}
              subscriptions={subscriptionGroup?.subscriptions ?? []}
              summary={summaryGroup}
              forecast={summary.forecast}
            />
          );
        })}
    </section>
  );
}