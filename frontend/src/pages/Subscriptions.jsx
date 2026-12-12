import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";

import { getErrorMessage } from "../api/client";
import { listSubscriptions } from "../api/subscriptions";
import SubscriptionForm from "../components/SubscriptionForm";
import SubscriptionRow from "../components/SubscriptionRow";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "cancelled", label: "Cancelled" },
];

export default function Subscriptions() {
  const [searchParams] = useSearchParams();
  const [editing, setEditing] = useState(
    searchParams.get("new") ? "new" : null,
  );
  const [filter, setFilter] = useState("all");

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: listSubscriptions,
  });

  const subscriptions = useMemo(() => data ?? [], [data]);
  const categories = useMemo(
    () => [...new Set(subscriptions.map((s) => s.category).filter(Boolean))],
    [subscriptions],
  );

  const countOf = (value) =>
    value === "all"
      ? subscriptions.length
      : subscriptions.filter((s) => s.status === value).length;

  const visible =
    filter === "all"
      ? subscriptions
      : subscriptions.filter((s) => s.status === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-pencil">
            Entries
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold">Subscriptions</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing("new")}>
          Add subscription
        </button>
      </div>

      {editing && (
        <div className="mt-8">
          <SubscriptionForm
            key={editing === "new" ? "new" : editing.id}
            subscription={editing === "new" ? null : editing}
            categories={categories}
            onDone={() => setEditing(null)}
          />
        </div>
      )}

      {isPending && <p className="mt-8 text-pencil">Loading your entries…</p>}

      {isError && (
        <div role="alert" className="mt-8 max-w-md border-l-4 border-stamp pl-4">
          <p className="font-semibold">Your entries did not load.</p>
          <p className="mt-1 text-sm text-pencil">
            {getErrorMessage(error, "Something went wrong on our side.")}
          </p>
          <button onClick={() => refetch()} className="btn btn-quiet mt-3">
            Try again
          </button>
        </div>
      )}

      {data && subscriptions.length === 0 && !editing && (
        <div className="mt-10 max-w-md">
          <p className="font-display text-2xl font-semibold">
            Nothing tracked yet.
          </p>
          <p className="mt-2 text-pencil">
            Add what you pay for once and the dashboard totals it for you.
          </p>
        </div>
      )}

      {subscriptions.length > 0 && (
        <>
          <div
            role="group"
            aria-label="Filter by status"
            className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-b border-rule"
          >
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={`-mb-px border-b-2 pb-2 text-sm font-medium ${
                  filter === value
                    ? "border-ink text-ink"
                    : "border-transparent text-pencil hover:text-ink"
                }`}
              >
                {label} ({countOf(value)})
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="mt-6 text-pencil">No {filter} entries.</p>
          ) : (
            <div className="mt-6 overflow-x-auto border border-rule bg-sheet">
              <table className="w-full text-left">
                <caption className="sr-only">Your subscriptions</caption>
                <thead>
                  <tr className="border-b-2 border-ink text-sm text-pencil">
                    <th scope="col" className="px-4 py-3 font-medium">
                      Particulars
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Amount
                    </th>
                    <th
                      scope="col"
                      className="hidden px-4 py-3 text-right font-medium md:table-cell"
                    >
                      Per month
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((s) => (
                    <SubscriptionRow
                      key={s.id}
                      subscription={s}
                      onEdit={setEditing}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}