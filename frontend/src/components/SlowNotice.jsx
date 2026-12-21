import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export default function SlowNotice({ active, delay = 4000 }) {
  const [slow, setSlow] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!active) {
      setSlow(false);
      return undefined;
    }

    const timer = setTimeout(() => setSlow(true), delay);

    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, delay]);

  if (!active || !slow) return null;

  return (
    <motion.p
      role="status"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.25, ease: "easeOut" }
      }
      className="mt-3 max-w-md text-sm text-pencil"
    >
      The free server is waking up after being idle. The first load can take up
      to a minute.
    </motion.p>
  );
}