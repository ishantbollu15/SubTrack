import { motion, useReducedMotion } from "motion/react";

const rules = [
  {
    label: "At least 8 characters",
    test: (password) => password.length >= 8,
  },
  {
    label: "At least one uppercase letter",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    label: "At least one lowercase letter",
    test: (password) => /[a-z]/.test(password),
  },
  {
    label: "At least one number",
    test: (password) => /[0-9]/.test(password),
  },
  {
    label: "At least one special character",
    test: (password) => /[^A-Za-z0-9]/.test(password),
  },
  {
    label: "Maximum 128 characters",
    test: (password) => password.length <= 128,
  },
];

export default function PasswordStrength({ password = "" }) {
  const shouldReduceMotion = useReducedMotion();

  if (!password) return null;

  const passedCount = rules.filter((rule) => rule.test(password)).length;
  const isTooLong = password.length > 128;

  const strength = isTooLong
    ? "Invalid"
    : passedCount <= 2
      ? "Weak"
      : passedCount <= 4
        ? "Medium"
        : "Strong";

  const strengthColor = isTooLong
    ? "bg-red-500"
    : strength === "Weak"
      ? "bg-red-500"
      : strength === "Medium"
        ? "bg-amber-500"
        : "bg-emerald-600";

  const textColor = isTooLong
    ? "text-red-600"
    : strength === "Weak"
      ? "text-red-600"
      : strength === "Medium"
        ? "text-amber-700"
        : "text-emerald-700";

  const progress = isTooLong
    ? 100
    : (passedCount / rules.length) * 100;

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-3 space-y-3"
    >
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-ink">
          Password strength
        </span>

        <motion.span
          key={strength}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`font-semibold ${textColor}`}
        >
          {strength}
        </motion.span>
      </div>

      {/* Animated strength bar */}
      <div
        className="h-2 overflow-hidden rounded-full bg-gray-200"
        role="progressbar"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={6}
        aria-valuenow={passedCount}
      >
        <motion.div
          className={`h-full rounded-full ${strengthColor}`}
          animate={{ width: `${progress}%` }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : {
                  duration: 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }
          }
        />
      </div>

      {/* Animated password requirements */}
      <ul className="space-y-1.5 text-sm">
        {rules.map((rule) => {
          const passed = rule.test(password);

          return (
            <motion.li
              key={rule.label}
              layout
              className={`flex items-center gap-2 ${
                passed ? "text-emerald-700" : "text-slate-600"
              }`}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.2 }
              }
            >
              <motion.span
                key={passed ? "passed" : "pending"}
                initial={
                  shouldReduceMotion
                    ? false
                    : { scale: 0.7, opacity: 0.5 }
                }
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex w-4 justify-center font-semibold"
              >
                {passed ? "✓" : "○"}
              </motion.span>

              {rule.label}
            </motion.li>
          );
        })}
      </ul>
    </motion.div>
  );
}