import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { getErrorMessage } from "../api/client";
import { fetchSummary } from "../api/summary";
import CategoryTable from "../components/CategoryTable";
import { currencyName, formatMoney } from "../utils/format";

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
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["summary"],
    queryFn: fetchSummary,
  });

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-pencil">
            Overview
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold">
            Your spending
          </h1>
        </div>
        {data && data.totals.length > 0 && (
          <Link to="/subscriptions?new=1" className="btn btn-primary">
            Add subscription
          </Link>
        )}
      </header>

      {isPending && (
        <p className="text-pencil">Adding up your subscriptions…</p>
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
            <section
              key={block.currency}
              className={index > 0 ? "mt-14" : "mt-8"}
            >
              {data.totals.length > 1 && (
                <p className="mb-4 flex items-center gap-3">
                  <span className="stamp">{block.currency}</span>
                  <span className="text-sm text-pencil">
                    {currencyName(block.currency)}
                  </span>
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <article className="border border-rule bg-sheet p-5">
                  <p className="text-sm font-medium text-pencil">Per month</p>
                  <p className="figure mt-2 text-3xl font-semibold">
                    {formatMoney(block.monthly_total, block.currency)}
                  </p>
                </article>
                <article className="border border-rule bg-sheet p-5">
                  <p className="text-sm font-medium text-pencil">Per year</p>
                  <p className="figure mt-2 text-3xl font-semibold">
                    {formatMoney(block.yearly_total, block.currency)}
                  </p>
                </article>
                <article className="border border-rule bg-sheet p-5 sm:col-span-2 lg:col-span-1">
                  <p className="text-sm font-medium text-pencil">Active subscriptions</p>
                  <p className="mt-2 font-display text-3xl font-semibold">
                    {block.active_count}
                  </p>
                  {top && (
                    <p className="mt-1 text-sm text-pencil">
                      Largest: {top.name} ({top.percent}%)
                    </p>
                  )}
                </article>
              </div>
              <div className="mt-7">
                <h2 className="mb-3 font-display text-xl font-semibold">
                  Spending by category
                </h2>
                <CategoryTable
                  currency={block.currency}
                  categories={block.by_category}
                  monthlyTotal={block.monthly_total}
                  yearlyTotal={block.yearly_total}
                />
              </div>
            </section>
          );
        })}
    </div>
  );
}