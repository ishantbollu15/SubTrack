import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { getErrorMessage } from "../api/client";
import { fetchSummary } from "../api/summary";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { formatMoney } from "../utils/format";

function LoadingBlocks() {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-20 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
        />
      ))}
    </div>
  );
}

function CategoryBars({ categories, currency, yearlyTotal }) {
  const total = Number(yearlyTotal);

  return (
    <ul className="mt-3 space-y-3">
      {categories.map((c) => {
        const share = total > 0 ? (Number(c.yearly_cost) / total) * 100 : 0;
        return (
          <li key={c.category}>
            <div className="flex justify-between text-sm">
              <span className="font-medium text-slate-700">{c.category}</span>
              <span className="text-slate-600">
                {formatMoney(c.monthly_cost, currency)} / month
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-blue-500"
                style={{ width: `${share}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["summary"],
    queryFn: fetchSummary,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">
        Welcome, {user.name}
      </h1>
      <p className="mt-1 text-slate-600">Here is what your subscriptions cost.</p>

      {isPending && <LoadingBlocks />}

      {isError && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm text-red-700">
            {getErrorMessage(error, "Could not load your summary")}
          </p>
          <button
            onClick={() => refetch()}
            className="mt-2 text-sm font-medium text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {data && data.totals.length === 0 && (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-medium text-slate-900">
            No active subscriptions yet
          </p>
          <Link
            to="/subscriptions"
            className="mt-2 inline-block text-sm font-medium text-blue-600 hover:underline"
          >
            Add your first subscription
          </Link>
        </div>
      )}

      {data &&
        data.totals.map((t) => (
          <section key={t.currency} className="mt-8">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              {t.currency}
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Monthly total"
                value={formatMoney(t.monthly_total, t.currency)}
              />
              <StatCard
                label="Yearly total"
                value={formatMoney(t.yearly_total, t.currency)}
              />
              <StatCard label="Active subscriptions" value={t.active_count} />
            </div>
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="font-semibold text-slate-900">By category</h3>
              <CategoryBars
                categories={t.by_category}
                currency={t.currency}
                yearlyTotal={t.yearly_total}
              />
            </div>
          </section>
        ))}
    </div>
  );
}