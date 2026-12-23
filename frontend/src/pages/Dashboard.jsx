import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  useReducedMotion,
} from "motion/react";
import { lazy, Suspense, useEffect } from "react";

import { getErrorMessage } from "../api/client";
import { fetchSummary } from "../api/summary";
import CategoryTable from "../components/CategoryTable";
import UpcomingRenewals from "../components/UpcomingRenewals";
import RenewalsCalendar from "../components/RenewalsCalendar";
import { currencyName, formatMoney } from "../utils/format";
import SlowNotice from "../components/SlowNotice";
import DashboardSkeleton from "../components/DashboardSkeleton";
import SmartSpendingInsights from "../components/SmartSpendingInsights";
import SubscriptionOptimization from "../components/SubscriptionOptimization";

const ExpenseForecast = lazy(
  () => import("../components/ExpenseForecast"),
);

function AnimatedMoney({ amount, currency }) {
  const count = useMotionValue(0);
  const shouldReduceMotion = useReducedMotion();

  const formattedValue = useTransform(count, (value) =>
    formatMoney(value, currency)
  );

  useEffect(() => {
    const target = Number(amount) || 0;

    if (shouldReduceMotion) {
      count.set(target);
      return undefined;
    }

    count.set(0);

    const controls = animate(count, target, {
      duration: 1,
      ease: [0.22, 1, 0.36, 1],
    });

    return () => controls.stop();
  }, [amount, currency, count, shouldReduceMotion]);

  return (
    <>
      <motion.span aria-hidden="true">
        {formattedValue}
      </motion.span>
      <span className="sr-only">
        {formatMoney(amount, currency)}
      </span>
    </>
  );
}

function biggestShare(block) {
  const total = Number(block.yearly_total);
  const top = block.by_category[0];

  if (!top || block.by_category.length < 2 || total <= 0) return null;

  return {
    name: top.category,
    percent: Math.round((Number(top.yearly_cost) / total) * 100),
  };
}

export default function Dashboard() {
  const shouldReduceMotion = useReducedMotion();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["summary"],
    queryFn: fetchSummary,
  });

  return (
    <div>
      <h1 className="sr-only">Dashboard</h1>

      {isPending && (
        <>
          <DashboardSkeleton />
          <SlowNotice active />
        </>
      )}

      {isError && (
        <div role="alert" className="max-w-md border-l-4 border-stamp pl-4">
          <p className="font-semibold">Your totals did not load.</p>

          <p className="mt-1 text-sm text-pencil">
            {getErrorMessage(error, "Something went wrong on our side.")}
          </p>

          <button onClick={() => refetch()} className="btn btn-quiet mt-3">
            Try again
          </button>
        </div>
      )}

      {data && data.totals.length === 0 && (
        <section
          aria-labelledby="empty-dashboard-heading"
          className="max-w-2xl border border-rule bg-sheet p-6 sm:p-8"
        >
          <p className="text-sm font-semibold uppercase tracking-widest text-stamp">
            Your financial overview starts here
          </p>

          <h2
            id="empty-dashboard-heading"
            className="mt-4 font-display text-2xl font-semibold leading-snug sm:text-3xl"
          >
            Every recurring expense deserves a place.
          </h2>

          <p className="mt-3 max-w-lg leading-relaxed text-pencil">
            Start tracking your subscriptions to understand where your
            money goes each month and how much you spend throughout the year.
          </p>

          <div className="mt-8 space-y-5">
            <div className="flex items-start gap-4">
              <span className="font-display text-xl font-semibold text-stamp">
                01
              </span>
              <div>
                <h3 className="font-semibold text-ink">
                  Add your subscriptions
                </h3>
                <p className="mt-1 text-sm text-pencil">
                  Enter services such as streaming, software and memberships.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="font-display text-xl font-semibold text-stamp">
                02
              </span>
              <div>
                <h3 className="font-semibold text-ink">
                  Track recurring costs
                </h3>
                <p className="mt-1 text-sm text-pencil">
                  Keep an overview of your active subscriptions and expenses.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="font-display text-xl font-semibold text-stamp">
                03
              </span>
              <div>
                <h3 className="font-semibold text-ink">
                  Understand your spending
                </h3>
                <p className="mt-1 text-sm text-pencil">
                  See monthly totals, yearly costs and category breakdowns.
                </p>
              </div>
            </div>
          </div>

          <Link
            to="/subscriptions?new=1"
            className="btn btn-primary mt-8"
          >
            Add your first subscription
          </Link>
        </section>
      )}

      {data &&
        data.totals.map((block, index) => {
          const top = biggestShare(block);

          return (
            <motion.section
              key={block.currency}
              initial={
                shouldReduceMotion ? false : { opacity: 0, y: 12 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : {
                    duration: 0.45,
                    delay: index * 0.12,
                    ease: [0.22, 1, 0.36, 1],
                  }
              }
              className={index > 0 ? "mt-10 sm:mt-16" : undefined}
            >
              {data.totals.length > 1 && (
                <p className="mb-4 flex items-center gap-3">
                  <span className="stamp">{block.currency}</span>

                  <span className="text-sm text-pencil">
                    {currencyName(block.currency)}
                  </span>
                </p>
              )}

              <h2 className="max-w-2xl text-balance font-display text-2xl font-semibold leading-snug sm:text-3xl md:text-4xl">
                You spend{" "}
                <AnimatedMoney
                  amount={block.monthly_total}
                  currency={block.currency}
                />{" "}
                a month across {block.active_count}{" "}
                {block.active_count === 1
                  ? "subscription"
                  : "subscriptions"}
                ,{" "}
                <AnimatedMoney
                  amount={block.yearly_total}
                  currency={block.currency}
                />{" "}
                a year.
              </h2>

              {/* Animated double underline */}
              <div
                aria-hidden="true"
                className="mt-5 max-w-2xl space-y-1"
              >
                <motion.div
                  initial={
                    shouldReduceMotion ? false : { scaleX: 0 }
                  }
                  animate={{ scaleX: 1 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : {
                        duration: 0.8,
                        delay: 0.35 + index * 0.12,
                        ease: [0.22, 1, 0.36, 1],
                      }
                  }
                  style={{ originX: 0 }}
                  className="h-[2px] bg-ink"
                />

                <motion.div
                  initial={
                    shouldReduceMotion ? false : { scaleX: 0 }
                  }
                  animate={{ scaleX: 1 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : {
                        duration: 0.8,
                        delay: 0.48 + index * 0.12,
                        ease: [0.22, 1, 0.36, 1],
                      }
                  }
                  style={{ originX: 0 }}
                  className="h-px bg-rule"
                />
              </div>

              {top && (
                <p className="mt-3 text-pencil">
                  {top.name} is the biggest share, at {top.percent}%.
                </p>
              )}

              <div className="mt-8">
                <CategoryTable
                  currency={block.currency}
                  categories={block.by_category}
                  monthlyTotal={block.monthly_total}
                  yearlyTotal={block.yearly_total}
                />
              </div>
            </motion.section>
          );
        })}

      {data && data.totals.length > 0 && (
        <>
          <Suspense
            fallback={
              <div className="mt-10 border border-rule bg-sheet p-8 text-sm text-pencil">
                Loading expense forecast...
              </div>
            }
          >
            <ExpenseForecast forecast={data.forecast} />
          </Suspense>

          <SmartSpendingInsights summary={data} />

          <SubscriptionOptimization />

          <div className="mt-10 sm:mt-16 space-y-6">
            <UpcomingRenewals />
            <RenewalsCalendar />
          </div>

          <p className="mt-12">
            <Link
              to="/subscriptions"
              className="text-sm font-medium underline underline-offset-4 hover:decoration-2"
            >
              Manage subscriptions
            </Link>
          </p>
        </>
      )}
    </div>
  );
}