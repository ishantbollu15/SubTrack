import { motion, useReducedMotion } from "motion/react";

export default function AuthSubmitButton({
  children,
  loadingText,
  isLoading = false,
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.button
      type="submit"
      disabled={isLoading}
      whileHover={
        shouldReduceMotion || isLoading
          ? undefined
          : { y: -2, boxShadow: "0 5px 12px rgba(29,39,72,0.15)" }
      }
      whileTap={
        shouldReduceMotion || isLoading
          ? undefined
          : { scale: 0.98 }
      }
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isLoading && (
        <motion.span
          aria-hidden="true"
          className="inline-block h-4 w-4 rounded-full border-2 border-current border-r-transparent"
          animate={shouldReduceMotion ? {} : { rotate: 360 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 0.8, repeat: Infinity, ease: "linear" }
          }
        />
      )}

      <span>{isLoading ? loadingText : children}</span>
    </motion.button>
  );
}