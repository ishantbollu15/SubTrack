import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";

import { getErrorMessage } from "../api/client";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notifications";
import { useToast } from "../context/ToastContext";
import SlowNotice from "../components/SlowNotice";

function formatNotificationDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function Notifications() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const shouldReduceMotion = useReducedMotion();

  const {
    data,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["notifications"],
    queryFn: listNotifications,
  });

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unread_count ?? 0;

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      notify("Notification marked as read.");
    },
    onError: (error) => {
      notify(getErrorMessage(error), "error");
    },
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      notify("All notifications marked as read.");
    },
    onError: (error) => {
      notify(getErrorMessage(error), "error");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNotification,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      notify("Notification deleted.");
    },
    onError: (error) => {
      notify(getErrorMessage(error), "error");
    },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-stamp">
            Your activity
          </p>

          <h1 className="mt-2 font-display text-3xl font-semibold">
            Notifications
          </h1>

          <p className="mt-2 text-sm text-pencil">
            Keep track of your saved notifications.
          </p>
        </div>

        <button
          type="button"
          onClick={() => markAllMutation.mutate()}
          disabled={unreadCount === 0 || markAllMutation.isPending}
          className="btn btn-quiet"
        >
          <CheckCheck size={17} aria-hidden="true" />
          {markAllMutation.isPending ? "Updating..." : "Mark all as read"}
        </button>
      </div>

      {isPending && (
        <div className="mt-8">
          <div className="space-y-3" aria-label="Loading notifications">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse border border-rule bg-sheet"
              />
            ))}
          </div>
          <SlowNotice active />
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="mt-8 max-w-md border-l-4 border-stamp pl-4"
        >
          <p className="font-semibold">
            Your notifications did not load.
          </p>

          <p className="mt-1 text-sm text-pencil">
            {getErrorMessage(error, "Something went wrong on our side.")}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="btn btn-quiet mt-3"
          >
            Try again
          </button>
        </div>
      )}

      {!isPending && !isError && (
        <>
          <div className="mt-8 flex items-center gap-3 border-y border-rule py-4">
            <Bell size={19} className="text-stamp" aria-hidden="true" />

            <p className="text-sm text-pencil">
              <span className="font-semibold text-ink">
                {unreadCount}
              </span>{" "}
              unread {unreadCount === 1 ? "notification" : "notifications"}
            </p>
          </div>

          {notifications.length === 0 ? (
            <section
              aria-labelledby="empty-notifications-heading"
              className="mt-8 max-w-2xl border border-rule bg-sheet p-6 sm:p-8"
            >
              <Bell
                size={28}
                strokeWidth={1.5}
                className="text-stamp"
                aria-hidden="true"
              />

              <h2
                id="empty-notifications-heading"
                className="mt-5 font-display text-2xl font-semibold"
              >
                All quiet here.
              </h2>

              <p className="mt-3 leading-relaxed text-pencil">
                You don't have any saved notifications yet.
                Your notification records will appear here when available.
              </p>
            </section>
          ) : (
            <div className="mt-6 space-y-3">
              <AnimatePresence initial={false}>
                {notifications.map((notification) => (
                  <motion.article
                    key={notification.id}
                    layout={!shouldReduceMotion}
                    initial={
                      shouldReduceMotion
                        ? false
                        : { opacity: 0, y: 8 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: 12 }
                    }
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { duration: 0.25, ease: "easeOut" }
                    }
                    className={`border bg-sheet p-4 sm:p-5 ${
                      notification.is_read
                        ? "border-rule"
                        : "border-l-4 border-l-stamp border-y-rule border-r-rule"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-1 size-2 shrink-0 rounded-full ${
                          notification.is_read
                            ? "bg-rule"
                            : "bg-stamp"
                        }`}
                        aria-hidden="true"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                          {notification.message}
                        </p>

                        <p className="mt-2 text-xs text-pencil">
                          {formatNotificationDate(notification.created_at)}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                          {!notification.is_read && (
                            <button
                              type="button"
                              onClick={() =>
                                markReadMutation.mutate(notification.id)
                              }
                              disabled={markReadMutation.isPending}
                              className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-ink underline underline-offset-4 hover:decoration-2 disabled:opacity-50"
                            >
                              <Check size={15} aria-hidden="true" />
                              Mark as read
                            </button>
                          )}

                          {notification.is_read && (
                            <span className="inline-flex items-center gap-2 text-xs font-medium text-pencil">
                              <Check size={14} aria-hidden="true" />
                              Read
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              deleteMutation.mutate(notification.id)
                            }
                            disabled={deleteMutation.isPending}
                            className="inline-flex min-h-9 items-center gap-2 text-sm text-pencil hover:text-stamp disabled:opacity-50"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}
    </div>
  );
}