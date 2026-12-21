import { Link, useLocation } from "react-router";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  useReducedMotion,
} from "motion/react";
import { useEffect } from "react";

import { formatMoney } from "../utils/format";
import {
  authSequence,
  authFormReveal,
  fadeUp,
} from "../utils/motion";

const SAMPLE_ENTRIES = [
  { name: "Netflix", category: "Entertainment", amount: "649.00" },
  { name: "Spotify", category: "Music", amount: "119.00" },
  { name: "Domain", category: "Billed yearly", amount: "100.00" },
];

function AnimatedTotal() {
  const count = useMotionValue(0);
  const shouldReduceMotion = useReducedMotion();

  const formattedTotal = useTransform(count, (value) =>
    formatMoney(value.toFixed(2))
  );

  useEffect(() => {
    if (shouldReduceMotion) {
      count.set(868);
      return;
    }

    const controls = animate(count, 868, {
      duration: 0.9,
      delay: 1.25,
      ease: [0.22, 1, 0.36, 1],
    });

    return () => controls.stop();
  }, [count, shouldReduceMotion]);

  return (
    <motion.span className="figure font-semibold text-ink">
      {formattedTotal}
    </motion.span>
  );
}

function LedgerPreview() {
  return (
    <motion.div
      variants={fadeUp}
      className="relative mt-10 max-w-lg"
    >
      <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full border border-stamp/20" />

      <div className="relative border border-rule bg-sheet p-6 shadow-[8px_8px_0px_rgba(29,39,72,0.06)]">
        <div className="mb-5 flex items-center justify-between border-b border-rule pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-700">
              November overview
            </p>
            <p className="mt-2 font-display text-lg font-semibold text-ink">
              Recurring payments
            </p>
          </div>

          <span className="text-xs text-slate-700">Per month</span>
        </div>

        {SAMPLE_ENTRIES.map((entry, index) => (
          <motion.div
            key={entry.name}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.65 + index * 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex items-center justify-between border-b border-rule py-4"
          >
            <div className="flex items-center gap-3">
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{
                  duration: 0.3,
                  delay: 0.8 + index * 0.12,
                }}
                className="h-2 w-2 rounded-full bg-stamp"
              />

              <div>
                <p className="text-sm font-medium text-ink">
                  {entry.name}
                </p>
                <p className="mt-1 text-xs text-slate-700">
                  {entry.category}
                </p>
              </div>
            </div>

            <span className="figure text-sm font-medium text-ink">
              ₹{entry.amount}
            </span>
          </motion.div>
        ))}

        <div className="flex items-center justify-between border-b-[3px] border-double border-ink pt-4">
          <span className="font-semibold text-ink">Total</span>
          <AnimatedTotal />
        </div>
      </div>
    </motion.div>
  );
}

export default function AuthLayout({ children }) {
  const location = useLocation();
  const isRegister = location.pathname === "/register";

  return (
    <main className="min-h-screen bg-[#f4f5ef] text-ink min-[900px]:grid min-[900px]:grid-cols-[1.08fr_0.92fr]">
      {/* Left introduction panel */}
      <aside className="relative hidden min-h-screen overflow-hidden border-r border-rule px-10 py-8 min-[900px]:flex min-[900px]:flex-col min-[900px]:justify-between xl:px-16">
        <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(29,39,72,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(29,39,72,0.035)_1px,transparent_1px)] [background-size:42px_42px]" />

        <div className="relative z-10 flex items-center justify-between border-b border-rule pb-6">
          <Link
            to="/"
            className="flex items-center gap-3 font-display text-xl font-bold"
          >
            <img
              src="/favicon.svg"
              alt="SubTrack logo"
              className="h-10 w-10 object-contain"
            />
            SubTrack
          </Link>

          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-700">
            Personal finance
          </span>
        </div>

        <motion.div
          variants={authSequence}
          initial="hidden"
          animate="show"
          className="relative z-10 w-full max-w-lg py-12"
        >
          <motion.p
            variants={fadeUp}
            className="mb-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-stamp"
          >
            <span className="h-px w-7 bg-stamp" />
            A clearer picture
          </motion.p>

          <motion.h2
            variants={authSequence}
            className="max-w-lg font-display text-5xl font-semibold leading-[1.08] tracking-tight text-ink xl:text-6xl"
          >
            <motion.span variants={fadeUp} className="block">
              Keep the small charges
            </motion.span>

            <motion.span variants={fadeUp} className="block">
              from becoming a big
            </motion.span>

            <motion.span variants={fadeUp} className="block">
              surprise.
            </motion.span>
          </motion.h2>

          <motion.p
            variants={fadeUp}
            className="mt-6 max-w-md text-base leading-7 text-slate-700"
          >
            A simple place for the things you pay for every month, every year,
            and almost forgot about.
          </motion.p>

          <LedgerPreview />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.2 }}
          className="relative z-10 max-w-sm text-sm leading-6 text-slate-700"
        >
          See your recurring payments clearly. Make better decisions about
          where your money goes.
        </motion.p>
      </aside>

      {/* Right authentication panel */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 min-[900px]:px-12 xl:px-20">
        <motion.div
          initial="hidden"
          animate="show"
          variants={authFormReveal}
          className="w-full max-w-md"
        >
          <Link
            to="/"
            className="mb-12 flex items-center gap-3 font-display text-xl font-bold min-[900px]:hidden"
          >
            <img
              src="/favicon.svg"
              alt="SubTrack logo"
              className="h-10 w-10 object-contain"
            />
            SubTrack
          </Link>

          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-stamp">
            {isRegister ? "Get started with SubTrack" : "Good to see you"}
          </p>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {isRegister ? "Create your account." : "Sign in to SubTrack."}
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-700">
            {isRegister
              ? "Start keeping track of your recurring payments."
              : "Pick up where you left off."}
          </p>

          {/* Login and Register tabs */}
          <div className="relative mt-9 grid grid-cols-2 border-b border-rule">
            <Link
              to="/login"
              aria-current={!isRegister ? "page" : undefined}
              className={`relative px-1 pb-3 text-sm font-semibold transition-colors duration-200 ${
                !isRegister
                  ? "text-ink"
                  : "text-slate-700 hover:text-ink"
              }`}
            >
              I have an account

              {!isRegister && (
                <motion.span
                  layoutId="auth-tab-indicator"
                  className="absolute inset-x-0 bottom-[-1px] h-0.5 bg-stamp"
                  transition={{
                    type: "spring",
                    stiffness: 350,
                    damping: 30,
                  }}
                />
              )}
            </Link>

            <Link
              to="/register"
              aria-current={isRegister ? "page" : undefined}
              className={`relative px-1 pb-3 text-sm font-semibold transition-colors duration-200 ${
                isRegister
                  ? "text-ink"
                  : "text-slate-700 hover:text-ink"
              }`}
            >
              I'm new here

              {isRegister && (
                <motion.span
                  layoutId="auth-tab-indicator"
                  className="absolute inset-x-0 bottom-[-1px] h-0.5 bg-stamp"
                  transition={{
                    type: "spring",
                    stiffness: 350,
                    damping: 30,
                  }}
                />
              )}
            </Link>
          </div>

          {/* Authentication form */}
          <div className="mt-8">
            {children}
          </div>
        </motion.div>
      </section>
    </main>
  );
}