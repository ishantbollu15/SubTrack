import { LayoutDashboard, List, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router";

import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Overview", end: true, icon: LayoutDashboard },
  { to: "/subscriptions", label: "Subscriptions", icon: List },
];

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col px-5 py-6">
      <Link to="/" className="flex items-center gap-3" onClick={onNavigate}>
        <span className="flex size-9 items-center justify-center rounded-sm border-2 border-ink bg-marigold font-display text-lg font-bold">
          S
        </span>
        <span className="font-display text-2xl font-bold">SubTrack</span>
      </Link>
      <nav className="mt-10 flex-1 space-y-1" aria-label="Primary">
        {NAV_ITEMS.map(({ to, label, end, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-sm px-3 py-2.5 text-[15px] font-medium ${
                isActive
                  ? "bg-ink text-sheet"
                  : "text-pencil hover:bg-sheet hover:text-ink"
              }`
            }
            onClick={onNavigate}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-rule pt-5">
        <p className="truncate text-sm font-semibold">{user.name}</p>
        <p className="mt-0.5 truncate text-xs text-pencil">{user.email}</p>
        <button
          onClick={logout}
          className="mt-4 flex items-center gap-2 text-sm font-medium text-ink hover:text-stamp"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-rule bg-paper md:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-rule bg-paper/95 px-5 py-3 backdrop-blur md:hidden">
        <span className="font-display text-xl font-bold">SubTrack</span>
        <button
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
          className="rounded-sm p-1.5 hover:bg-sheet"
        >
          <Menu size={22} />
        </button>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-ink/40"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-64 border-r-[3px] border-double border-stamp bg-paper">
            <button
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
              className="absolute right-3 top-3 rounded-sm p-1.5 hover:bg-sheet"
            >
              <X size={20} />
            </button>
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <main className="md:pl-60">
        <div className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-12 xl:px-14">
          <Outlet />
        </div>
      </main>
    </div>
  );
}