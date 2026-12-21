import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";

import { getErrorMessage } from "../api/client";
import { listSubscriptions } from "../api/subscriptions";
import SubscriptionForm from "../components/SubscriptionForm";
import SubscriptionRow from "../components/SubscriptionRow";
import SlowNotice from "../components/SlowNotice";
import SubscriptionSkeleton from "../components/SubscriptionSkeleton";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "cancelled", label: "Cancelled" },
];

export default function Subscriptions() {
  const shouldReduceMotion = useReducedMotion();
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
        <h1 className="font-display text-3xl font-semibold">
          Subscriptions
        </h1>

        <button
          className="btn btn-primary"
          onClick={() => setEditing("new")}
        >
          Add subscription
        </button>
      </div>

      <AnimatePresence initial={false}>
        {editing && (
          <motion.div
            key={editing === "new" ? "new" : editing.id}
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, height: 0, y: -8 }
            }
            animate={{
              opacity: 1,
              height: "auto",
              y: 0,
            }}
            exit={{
              opacity: 0,
              height: 0,
              y: shouldReduceMotion ? 0 : -8,
            }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                  duration: 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }
            }
            className="mt-8 overflow-hidden"
          >
            <SubscriptionForm
              key={editing === "new" ? "new" : editing.id}
              subscription={editing === "new" ? null : editing}
              categories={categories}
              onDone={() => setEditing(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {isPending && (
        <>
          <SubscriptionSkeleton />
          <SlowNotice active />
        </>
      )}

      {isError && (
        <div
          role="alert"
          className="mt-8 max-w-md border-l-4 border-stamp pl-4"
        >
          <p className="font-semibold">
            Your entries did not load.
          </p>

          <p className="mt-1 text-sm text-pencil">
            {getErrorMessage(error, "Something went wrong on our side.")}
          </p>

          <button
            onClick={() => refetch()}
            className="btn btn-quiet mt-3"
          >
            Try again
          </button>
        </div>
      )}


      {data && subscriptions.length === 0 && !editing && (
        <section
          aria-labelledby="empty-subscriptions-heading"
          className="mt-10 max-w-2xl border border-rule bg-sheet p-6 sm:p-8"
        >
          <p className="text-sm font-semibold uppercase tracking-widest text-stamp">
            Start your subscription ledger
          </p>

          <h2
            id="empty-subscriptions-heading"
            className="mt-4 font-display text-2xl font-semibold"
          >
            Nothing tracked yet.
          </h2>

          <p className="mt-3 max-w-lg leading-relaxed text-pencil">
            Add the services and memberships you pay for regularly.
            SubTrack will organise their costs and help you understand
            your recurring expenses.
          </p>

          <ul className="mt-6 space-y-3 text-sm text-pencil">
            <li className="flex gap-3">
              <span className="font-semibold text-stamp">01</span>
              Service name, category and amount.
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-stamp">02</span>
              Billing frequency and currency.
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-stamp">03</span>
              Subscription status and price history.
            </li>
          </ul>
        </section>
      )}

      {subscriptions.length > 0 && (
        <>
          <div
            role="group"
            aria-label="Filter by status"
            className="mt-8 flex flex-wrap gap-x-6 border-b border-rule"
          >
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={`-mb-px min-h-11 border-b-2 text-sm font-medium ${filter === value
                  ? "border-ink text-ink"
                  : "border-transparent text-pencil hover:text-ink"
                  }`}
              >
                {label} ({countOf(value)})
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="mt-6 text-pencil">
              No {filter} entries.
            </p>
          ) : (
            <div className="mt-6 overflow-x-auto border border-rule bg-sheet">
              <table className="w-full min-w-[620px] text-left">
                <caption className="sr-only">
                  Your subscriptions
                </caption>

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

                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>

                <tbody>
                  <AnimatePresence>
                    {visible.map((s) => (
                      <SubscriptionRow
                        key={s.id}
                        subscription={s}
                        onEdit={setEditing}
                      />
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}