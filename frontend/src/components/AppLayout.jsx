import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { motion } from "motion/react";
import { EASE } from "../utils/motion";

import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/subscriptions", label: "Subscriptions" },
  { to: "/notifications", label: "Notifications" },
];

function navClass({ isActive }) {
  return `flex min-h-11 items-center text-[15px] font-medium ${isActive
    ? "text-ink underline decoration-2 underline-offset-4"
    : "text-pencil hover:text-ink"
    }`;
}

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col px-6 py-6">
      <p className="font-display text-2xl font-bold">SubTrack</p>

      <nav
        aria-label="Primary navigation"
        className="mt-8 flex-1"
      >
        {NAV_ITEMS.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={navClass}
            onClick={onNavigate}
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <div>
        <p className="truncate text-sm font-semibold">
          {user.name}
        </p>

        <p className="truncate text-sm text-pencil">
          {user.email}
        </p>

        <button
          type="button"
          onClick={logout}
          className="mt-2 min-h-11 text-sm font-medium text-ink underline underline-offset-4 hover:decoration-2"
        >
          Log out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-56 border-r-[3px] border-double border-stamp md:block">
        <SidebarContent />
      </aside>

      {/* Mobile header */}
      <header className="flex items-center justify-between border-b border-rule px-5 py-2 md:hidden">
        <span className="font-display text-xl font-bold">
          SubTrack
        </span>

        <button
          type="button"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen(true)}
          className="flex size-11 items-center justify-center rounded-sm hover:bg-sheet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Menu size={22} aria-hidden="true" />
        </button>
      </header>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 h-full w-full bg-ink/40"
          />

          <aside
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="absolute inset-y-0 left-0 w-64 border-r-[3px] border-double border-stamp bg-paper"
          >
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMenuOpen(false)}
              className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-sm hover:bg-sheet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <X size={20} aria-hidden="true" />
            </button>

            <SidebarContent
              onNavigate={() => setMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="md:pl-56">
        <div className="max-w-5xl px-5 py-8 md:px-12 md:py-14">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>
    </div>
  );
}