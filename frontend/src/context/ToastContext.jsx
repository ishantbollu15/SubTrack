import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";

const ToastContext = createContext(null);

function ToastItem({ toast, onDismiss }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      layout={!shouldReduceMotion}
      initial={
        shouldReduceMotion
          ? false
          : { opacity: 0, y: -12, scale: 0.96 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        shouldReduceMotion
          ? { opacity: 0 }
          : { opacity: 0, x: 20 }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.2, ease: "easeOut" }
      }
      role={toast.type === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 border bg-sheet px-4 py-3 shadow-lg ${
        toast.type === "error"
          ? "border-stamp"
          : "border-rule"
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 font-bold ${
          toast.type === "error"
            ? "text-stamp"
            : "text-emerald-700"
        }`}
      >
        {toast.type === "error" ? "!" : "✓"}
      </span>

      <p className="flex-1 text-sm font-medium text-ink">
        {toast.message}
      </p>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="text-pencil hover:text-ink"
      >
        ×
      </button>
    </motion.div>
  );
}

function ToastViewport({ toasts, dismiss }) {
  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onDismiss={dismiss} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) =>
      current.filter((toast) => toast.id !== id)
    );
  }, []);

  const notify = useCallback((message, type = "success") => {
    const id = ++nextId.current;

    setToasts((current) => [
      ...current.slice(-3),
      { id, message, type },
    ]);

    setTimeout(() => {
      setToasts((current) =>
        current.filter((toast) => toast.id !== id)
      );
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <ToastViewport toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }

  return context;
}