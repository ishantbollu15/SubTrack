import { motion, useReducedMotion } from "motion/react";

function SkeletonBlock({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-sm bg-rule/50 ${className}`}
    />
  );
}

export default function SubscriptionSkeleton() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-label="Loading subscriptions"
      aria-busy="true"
      className="mt-8 space-y-6"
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
      >
        {/* Filter tabs */}
        <div className="flex gap-6 border-b border-rule pb-3">
          {[1, 2, 3, 4].map((item) => (
            <SkeletonBlock
              key={item}
              className="h-5 w-16"
            />
          ))}
        </div>

        {/* Subscription table */}
        <div className="mt-6 overflow-hidden border border-rule bg-sheet">
          {/* Table header */}
          <div className="grid grid-cols-[1.3fr_1fr_0.8fr_0.8fr] gap-4 border-b-2 border-ink px-4 py-4">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-4 w-16" />
            <SkeletonBlock className="hidden h-4 w-16 md:block" />
            <SkeletonBlock className="h-4 w-16 justify-self-end" />
          </div>

          {/* Table rows */}
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="grid grid-cols-[1.3fr_1fr_0.8fr_0.8fr] items-center gap-4 border-b border-rule px-4 py-5 last:border-b-0"
            >
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-28 max-w-full" />
                <SkeletonBlock className="h-3 w-20 max-w-full" />
              </div>

              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-20" />
                <SkeletonBlock className="h-3 w-14" />
              </div>

              <SkeletonBlock className="hidden h-4 w-20 md:block" />

              <div className="flex justify-end">
                <SkeletonBlock className="h-4 w-16" />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <span className="sr-only">
        Please wait while your subscriptions load.
      </span>
    </div>
  );
}
