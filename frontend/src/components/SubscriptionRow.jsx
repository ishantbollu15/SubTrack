import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { getErrorMessage } from "../api/client";
import { deleteSubscription, updateSubscription } from "../api/subscriptions";
import useRefreshSubscriptions from "../hooks/useRefreshSubscriptions";
import { formatDate, formatMoney } from "../utils/format";

const CYCLE_LABEL = {
  weekly: "a week",
  monthly: "a month",
  quarterly: "a quarter",
  yearly: "a year",
};

const ACTION =
  "text-sm font-medium underline underline-offset-4 hover:decoration-2 disabled:opacity-50";

function StatusMark({ subscription: s }) {
  if (s.status === "active") {
    return <span className="text-sm text-pencil">Active</span>;
  }
  return (
    <div>
      <span className="stamp">
        {s.status === "paused" ? "Paused" : "Cancelled"}
      </span>
      {s.status === "cancelled" && s.cancelled_on && (
        <p className="mt-1 text-sm text-pencil">
          since {formatDate(s.cancelled_on)}
        </p>
      )}
    </div>
  );
}

export default function SubscriptionRow({ subscription: s, onEdit }) {
  const refresh = useRefreshSubscriptions();
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState("");

  const statusMutation = useMutation({
    mutationFn: (status) => updateSubscription(s.id, { status }),
    onSuccess: () => {
      setConfirm(null);
      setError("");
      refresh();
    },
    onError: (e) => setError(getErrorMessage(e, "Could not update this entry")),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteSubscription(s.id),
    onSuccess: refresh,
    onError: (e) => setError(getErrorMessage(e, "Could not delete this entry")),
  });

  const busy = statusMutation.isPending || deleteMutation.isPending;
  const dimmed = s.status !== "active";

  return (
    <tr
      className={`border-b border-rule align-top ${dimmed ? "text-pencil" : ""}`}
    >
      <th scope="row" className="px-4 py-3 text-left font-medium">
        {s.name}
        {s.category && (
          <span className="block text-sm font-normal text-pencil">
            {s.category}
          </span>
        )}
      </th>
      <td className="figure px-4 py-3">
        {formatMoney(s.amount, s.currency)}
        <span className="block font-sans text-sm text-pencil">
          {CYCLE_LABEL[s.billing_cycle]}
        </span>
      </td>
      <td className="figure hidden px-4 py-3 text-right md:table-cell">
        {formatMoney(s.monthly_cost, s.currency)}
      </td>
      <td className="px-4 py-3">
        <StatusMark subscription={s} />
      </td>
      <td className="px-4 py-3 text-right">
        {confirm ? (
          <div className="flex flex-col items-end gap-1">
            <p className="text-sm text-ink">
              {confirm === "delete"
                ? "Delete this entry for good?"
                : "Mark as cancelled today?"}
            </p>
            <div className="flex gap-4">
              <button
                className={`${ACTION} text-stamp`}
                disabled={busy}
                onClick={() =>
                  confirm === "delete"
                    ? deleteMutation.mutate()
                    : statusMutation.mutate("cancelled")
                }
              >
                {confirm === "delete" ? "Yes, delete" : "Yes, cancel"}
              </button>
              <button className={ACTION} onClick={() => setConfirm(null)}>
                Keep
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-x-4 gap-y-1">
            <button className={ACTION} onClick={() => onEdit(s)}>
              Edit
            </button>
            {s.status === "active" && (
              <button
                className={ACTION}
                disabled={busy}
                onClick={() => statusMutation.mutate("paused")}
              >
                Pause
              </button>
            )}
            {s.status !== "active" && (
              <button
                className={ACTION}
                disabled={busy}
                onClick={() => statusMutation.mutate("active")}
              >
                {s.status === "paused" ? "Resume" : "Reactivate"}
              </button>
            )}
            {s.status !== "cancelled" && (
              <button className={ACTION} onClick={() => setConfirm("cancel")}>
                Cancel
              </button>
            )}
            <button
              className={`${ACTION} text-stamp`}
              onClick={() => setConfirm("delete")}
            >
              Delete
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-1 text-sm text-stamp">
            {error}
          </p>
        )}
      </td>
    </tr>
  );
}