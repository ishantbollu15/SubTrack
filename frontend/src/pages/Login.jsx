import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router";

import { getErrorMessage } from "../api/client";
import AuthLayout from "../components/AuthLayout";
import FormField from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import SlowNotice from "../components/SlowNotice";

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
            className="font-medium text-ink underline underline-offset-4"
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
            className="form-error"
          >
            {serverError}
          </p>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary w-full"
        >
          {isSubmitting ? "Logging in…" : "Log in"}
        </button>
        <SlowNotice active={isSubmitting} />
      </form>
    </AuthLayout>
  );
}