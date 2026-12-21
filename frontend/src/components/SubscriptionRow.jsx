import { useMutation } from "@tanstack/react-query";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import { useState } from "react";

import { getErrorMessage } from "../api/client";
import { deleteSubscription, updateSubscription } from "../api/subscriptions";
import useRefreshSubscriptions from "../hooks/useRefreshSubscriptions";
import { formatDate, formatMoney } from "../utils/format";
import { useToast } from "../context/ToastContext";

const CYCLE_LABEL = {
  weekly: "a week",
  monthly: "a month",
  quarterly: "a quarter",
  yearly: "a year",
};

const ACTION =
  "inline-flex min-h-11 items-center px-1 text-sm font-medium underline underline-offset-4 hover:decoration-2 disabled:cursor-not-allowed disabled:opacity-50";

function StatusMark({ subscription: s, shouldReduceMotion }) {
  const isActive = s.status === "active";

  return (
    <div>
      <AnimatePresence mode="wait" initial={false}>
        {isActive ? (
          <motion.span
            key="active"
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0 }
            }
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            className="text-sm text-pencil"
          >
            Active
          </motion.span>
        ) : (
          <motion.span
            key={s.status}
            initial={
              shouldReduceMotion
                ? false
                : {
                    opacity: 0,
                    scale: 1.3,
                    y: -8,
                    rotate: -6,
                  }
            }
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              rotate: 0,
            }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    scale: 0.85,
                    y: 4,
                  }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                    type: "spring",
                    stiffness: 350,
                    damping: 16,
                  }
            }
            className="stamp inline-block"
          >
            {s.status === "paused" ? "Paused" : "Cancelled"}
          </motion.span>
        )}
      </AnimatePresence>

      {s.status === "cancelled" && s.cancelled_on && (
        <motion.p
          initial={
            shouldReduceMotion
              ? false
              : { opacity: 0, y: 4 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
          className="mt-1 text-sm text-pencil"
        >
          since {formatDate(s.cancelled_on)}
        </motion.p>
      )}
    </div>
  );
}

export default function SubscriptionRow({ subscription: s, onEdit }) {
  const refresh = useRefreshSubscriptions();
  const shouldReduceMotion = useReducedMotion();
  const { notify } = useToast();

  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState("");

  const statusMutation = useMutation({
    mutationFn: (status) => updateSubscription(s.id, { status }),

    onSuccess: (_, status) => {
      setConfirm(null);
      setError("");
      refresh();

      const messages = {
        active: "Subscription reactivated successfully",
        paused: "Subscription paused successfully",
        cancelled: "Subscription cancelled successfully",
      };

      notify(messages[status] ?? "Subscription status updated");
    },

    onError: (error) => {
      const message = getErrorMessage(
        error,
        "Could not update this entry"
      );

      setError(message);
      notify(message, "error");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteSubscription(s.id),

    onSuccess: () => {
      refresh();
      notify("Subscription deleted successfully");
    },

    onError: (error) => {
      const message = getErrorMessage(
        error,
        "Could not delete this entry"
      );

      setError(message);
      notify(message, "error");
    },
  });

  const busy = statusMutation.isPending || deleteMutation.isPending;
  const dimmed = s.status !== "active";

  return (
    <motion.tr
      layout={!shouldReduceMotion}
      initial={
        shouldReduceMotion
          ? false
          : { opacity: 0, y: 12 }
      }
      animate={{ opacity: 1, y: 0 }}
      exit={
        shouldReduceMotion
          ? { opacity: 0 }
          : { opacity: 0, y: -8 }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              duration: 0.3,
              ease: [0.22, 1, 0.36, 1],
              layout: {
                duration: 0.25,
              },
            }
      }
      className={`border-b border-rule align-top ${
        dimmed ? "text-pencil" : ""
      }`}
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
        <StatusMark
          subscription={s}
          shouldReduceMotion={shouldReduceMotion}
        />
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

              <button
                className={ACTION}
                onClick={() => setConfirm(null)}
              >
                Keep
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-x-4 gap-y-1">
            <button
              className={ACTION}
              onClick={() => onEdit(s)}
            >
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
              <button
                className={ACTION}
                onClick={() => setConfirm("cancel")}
              >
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
    </motion.tr>
  );
}