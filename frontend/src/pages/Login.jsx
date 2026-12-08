import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router";

import { getErrorMessage } from "../api/client";
import AuthLayout from "../components/AuthLayout";
import FormField from "../components/FormField";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const redirectTo = location.state?.from?.pathname ?? "/";
  if (user) return <Navigate to={redirectTo} replace />;

  const onSubmit = async ({ email, password }) => {
    setServerError("");
    try {
      await login(email, password);
    } catch (error) {
      setServerError(getErrorMessage(error, "Login failed"));
    }
  };

  return (
    <AuthLayout
      title="Log in"
      subtitle="Welcome back. Enter your details to continue."
      footer={
        <>
          New to SubTrack?{" "}
          <Link
            to="/register"
            className="font-medium text-blue-600 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          registration={register("email", { required: "Email is required" })}
          error={errors.email}
        />
        <FormField
          label="Password"
          id="password"
          type="password"
          autoComplete="current-password"
          registration={register("password", {
            required: "Password is required",
          })}
          error={errors.password}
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
          {isSubmitting ? "Logging in…" : "Log in"}
        </button>
      </form>
    </AuthLayout>
  );
}