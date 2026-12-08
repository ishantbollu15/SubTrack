import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate } from "react-router";

import { getErrorMessage } from "../api/client";
import AuthLayout from "../components/AuthLayout";
import FormField from "../components/FormField";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { user, register: signUp } = useAuth();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm();

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async ({ name, email, password }) => {
    setServerError("");
    try {
      await signUp(name, email, password);
    } catch (error) {
      setServerError(getErrorMessage(error, "Registration failed"));
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start tracking your subscriptions."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-blue-600 hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField
          label="Name"
          id="name"
          autoComplete="name"
          registration={register("name", {
            required: "Name is required",
            maxLength: { value: 100, message: "Name is too long" },
          })}
          error={errors.name}
        />
        <FormField
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          registration={register("email", {
            required: "Email is required",
            pattern: {
              value: /^\S+@\S+\.\S+$/,
              message: "Enter a valid email address",
            },
          })}
          error={errors.email}
        />
        <FormField
          label="Password"
          id="password"
          type="password"
          autoComplete="new-password"
          registration={register("password", {
            required: "Password is required",
            minLength: {
              value: 8,
              message: "Password must be at least 8 characters",
            },
            maxLength: { value: 128, message: "Password is too long" },
          })}
          error={errors.password}
        />
        <FormField
          label="Confirm password"
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          registration={register("confirmPassword", {
            required: "Please confirm your password",
            validate: (value) =>
              value === getValues("password") || "Passwords do not match",
          })}
          error={errors.confirmPassword}
        />
        {serverError && (
          <p
            role="alert"
            className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {serverError}
          </p>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}