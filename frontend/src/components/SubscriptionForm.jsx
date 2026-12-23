import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { getErrorMessage } from "../api/client";
import { createSubscription, updateSubscription } from "../api/subscriptions";
import useRefreshSubscriptions from "../hooks/useRefreshSubscriptions";
import FormField from "./FormField";
import { useToast } from "../context/ToastContext";

const CYCLES = [
  { value: "weekly", label: "Every week" },
  { value: "monthly", label: "Every month" },
  { value: "quarterly", label: "Every 3 months" },
  { value: "yearly", label: "Every year" },
];

const COMMON_CURRENCIES = ["INR", "USD", "EUR", "GBP"];

function todayISO() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function toDefaults(subscription) {
  if (!subscription) {
    return {
      name: "",
      category: "",
      amount: "",
      currency: "INR",
      billing_cycle: "monthly",
      start_date: todayISO(),
      last_used_date: "",
      notes: "",
    };
  }
  return {
    name: subscription.name,
    category: subscription.category ?? "",
    amount: subscription.amount,
    currency: subscription.currency,
    billing_cycle: subscription.billing_cycle,
    start_date: subscription.start_date,
    last_used_date: subscription.last_used_date ?? "",
    notes: subscription.notes ?? "",
  };
}

function toPayload(values) {
  return {
    name: values.name.trim(),
    category: values.category.trim() || null,
    amount: values.amount.trim(),
    currency: values.currency.trim().toUpperCase(),
    billing_cycle: values.billing_cycle,
    start_date: values.start_date,
    last_used_date: values.last_used_date || null,
    notes: values.notes.trim() || null,
  };
}

export default function SubscriptionForm({ subscription, categories, onDone }) {
  const refresh = useRefreshSubscriptions();
  const { notify } = useToast();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: toDefaults(subscription) });

  const mutation = useMutation({
    mutationFn: (payload) =>
      subscription
        ? updateSubscription(subscription.id, payload)
        : createSubscription(payload),

    onSuccess: () => {
      refresh();

      notify(
        subscription
          ? "Subscription updated successfully"
          : "Subscription added successfully"
      );

      onDone();
    },

    onError: (error) => {
      const message = getErrorMessage(
        error,
        "Could not save this entry"
      );

      setServerError(message);
      notify(message, "error");
    },
  });

  const onSubmit = (values) => {
    setServerError("");
    mutation.mutate(toPayload(values));
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="border border-rule bg-sheet p-5 md:p-6"
    >
      <h2 className="font-display text-xl font-semibold">
        {subscription ? "Edit entry" : "New entry"}
      </h2>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <FormField
          label="Name"
          id="name"
          autoFocus
          autoComplete="off"
          registration={register("name", {
            required: "Name is required",
            maxLength: { value: 100, message: "Name is too long" },
          })}
          error={errors.name}
        />
        <FormField
          label="Category (optional)"
          id="category"
          list="category-options"
          autoComplete="off"
          registration={register("category", {
            maxLength: { value: 50, message: "Category is too long" },
          })}
          error={errors.category}
        />
        <FormField
          label="Amount"
          id="amount"
          inputMode="decimal"
          autoComplete="off"
          registration={register("amount", {
            required: "Amount is required",
            pattern: {
              value: /^\d{1,8}(\.\d{1,2})?$/,
              message: "Enter an amount like 649 or 649.50",
            },
            validate: (value) =>
              Number(value) > 0 || "Amount must be more than zero",
          })}
          error={errors.amount}
        />
        <FormField
          label="Currency"
          id="currency"
          list="currency-options"
          autoComplete="off"
          registration={register("currency", {
            required: "Currency is required",
            pattern: {
              value: /^[A-Za-z]{3}$/,
              message: "Use a 3-letter code like INR",
            },
          })}
          error={errors.currency}
        />
        <div>
          <label htmlFor="billing_cycle" className="block text-sm font-medium">
            Billed
          </label>
          <select
            id="billing_cycle"
            className="field"
            {...register("billing_cycle")}
          >
            {CYCLES.map((cycle) => (
              <option key={cycle.value} value={cycle.value}>
                {cycle.label}
              </option>
            ))}
          </select>
        </div>
        <FormField
          label="First billed on"
          id="start_date"
          type="date"
          registration={register("start_date", {
            required: "Start date is required",
          })}
          error={errors.start_date}
        />
        <FormField
          label="Last used (optional)"
          id="last_used_date"
          type="date"
          max={todayISO()}
          registration={register("last_used_date")}
          error={errors.last_used_date}
        />
      </div>

      <div className="mt-4">
        <label htmlFor="notes" className="block text-sm font-medium">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          rows={3}
          className="field"
          {...register("notes", {
            maxLength: { value: 1000, message: "Notes are too long" },
          })}
        />
        {errors.notes && (
          <p className="mt-1 text-sm text-stamp">{errors.notes.message}</p>
        )}
      </div>

      {serverError && (
        <p role="alert" className="form-error mt-4">
          {serverError}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          disabled={mutation.isPending}
          className="btn btn-primary"
        >
          {mutation.isPending ? "Saving…" : "Save entry"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-quiet">
          Cancel
        </button>
      </div>

      <datalist id="category-options">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>
      <datalist id="currency-options">
        {COMMON_CURRENCIES.map((code) => (
          <option key={code} value={code} />
        ))}
      </datalist>
    </form>
  );
}