import { motion, useReducedMotion } from "motion/react";

function SkeletonBlock({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-sm bg-rule/50 ${className}`}
    />
  );
}

export default function DashboardSkeleton() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      aria-busy="true"
      className="space-y-10"
    >
      <motion.div
        animate={
          shouldReduceMotion
            ? {}
            : { opacity: [0.65, 1, 0.65] }
        }
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
        }
        className="space-y-8"
      >
        {/* Dashboard heading */}
        <div className="space-y-3">
          <SkeletonBlock className="h-5 w-28" />
          <SkeletonBlock className="h-8 w-full max-w-2xl md:h-10" />
          <SkeletonBlock className="h-8 w-4/5 max-w-xl md:h-10" />
        </div>

        {/* Double underline */}
        <div className="max-w-2xl space-y-1">
          <SkeletonBlock className="h-[2px] w-full" />
          <SkeletonBlock className="h-px w-full" />
        </div>

        {/* Category insight */}
        <SkeletonBlock className="h-4 w-64 max-w-full" />

        {/* Category table */}
        <div className="mt-8 border border-rule bg-sheet">
          <div className="flex justify-between border-b border-rule px-4 py-4">
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-4 w-20" />
          </div>

          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="flex items-center justify-between gap-4 border-b border-rule px-4 py-5 last:border-b-0"
            >
              <SkeletonBlock className="h-4 w-32 max-w-[45%]" />
              <SkeletonBlock className="h-4 w-20" />
            </div>
          ))}
        </div>
      </motion.div>

      <span className="sr-only">Please wait while your totals load.</span>
    </div>
  );
}