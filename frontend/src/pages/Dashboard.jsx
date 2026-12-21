import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  useReducedMotion,
} from "motion/react";
import { useEffect } from "react";

import { getErrorMessage } from "../api/client";
import { fetchSummary } from "../api/summary";
import CategoryTable from "../components/CategoryTable";
import { currencyName, formatMoney } from "../utils/format";
import SlowNotice from "../components/SlowNotice";
import DashboardSkeleton from "../components/DashboardSkeleton";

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
    <motion.span
      aria-label={formatMoney(amount, currency)}
      aria-live="off"
    >
      {formattedValue}
    </motion.span>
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
        <div className="max-w-md">
          <p className="font-display text-3xl font-semibold">
            Nothing tracked yet.
          </p>

          <p className="mt-2 text-pencil">
            Add your first subscription and this page will total it up.
          </p>

          <Link to="/subscriptions?new=1" className="btn btn-primary mt-5">
            Add a subscription
          </Link>
        </div>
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
              className={index > 0 ? "mt-16" : undefined}
            >
              {data.totals.length > 1 && (
                <p className="mb-4 flex items-center gap-3">
                  <span className="stamp">{block.currency}</span>

                  <span className="text-sm text-pencil">
                    {currencyName(block.currency)}
                  </span>
                </p>
              )}

              <h2 className="max-w-2xl text-balance font-display text-3xl font-semibold leading-snug md:text-4xl">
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
              <div className="mt-5 max-w-2xl space-y-1">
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
        <p className="mt-12">
          <Link
            to="/subscriptions"
            className="text-sm font-medium underline underline-offset-4 hover:decoration-2"
          >
            Manage subscriptions
          </Link>
        </p>
      )}
    </div>
  );
}