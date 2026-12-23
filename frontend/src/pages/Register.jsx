import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate } from "react-router";
import { motion } from "motion/react";

import { getErrorMessage } from "../api/client";
import AuthLayout from "../components/AuthLayout";
import FormField from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import SlowNotice from "../components/SlowNotice";
import PasswordStrength from "../components/PasswordStrength";
import AuthSubmitButton from "../components/AuthSubmitButton";
import { authSequence, fadeUp } from "../utils/motion";

export default function Register() {
  const { user, register: signUp } = useAuth();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();

  const passwordValue = watch("password", "");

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
            className="font-medium text-ink underline underline-offset-4"
          >
            Log in
          </Link>
        </>
      }
    >
      <motion.form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
        initial="hidden"
        animate="show"
        variants={authSequence}
      >
        <motion.div variants={fadeUp}>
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
        </motion.div>

        <motion.div variants={fadeUp}>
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
        </motion.div>

        <motion.div variants={fadeUp}>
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
        </motion.div>

        <motion.div variants={fadeUp}>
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
        </motion.div>

        <motion.div variants={fadeUp}>
          <PasswordStrength password={passwordValue} />
        </motion.div>

        {serverError && (
          <motion.div variants={fadeUp}>
            <p role="alert" className="form-error">
              {serverError}
            </p>
          </motion.div>
        )}

        <motion.div variants={fadeUp}>
          <AuthSubmitButton
            isLoading={isSubmitting}
            loadingText="Creating account..."
          >
            Create account
          </AuthSubmitButton>
        </motion.div>

        <motion.div variants={fadeUp}>
          <SlowNotice active={isSubmitting} />
        </motion.div>
      </motion.form>
    </AuthLayout>
  );
}