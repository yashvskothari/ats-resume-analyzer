import { Link, useLocation } from "react-router-dom";
import { Bell, LogIn, Menu, Moon, Search, Sun, User } from "lucide-react";
import { useAuth } from "../../auth/authStore";
import { useTheme } from "../../hooks/useTheme";

const TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/analyzer": "Resume Analyzer",
  "/job-description": "Job Description",
  "/history": "Analysis History",
  "/settings": "Settings",
  "/login": "Sign in",
};

export default function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation();
  const auth = useAuth();
  const { theme, toggle } = useTheme();
  const title = pathname.startsWith("/results") ? "Analysis Results" : TITLES[pathname] ?? "ATS-Lens";

  return (
    <header className="no-print flex h-19 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open menu"
          onClick={onOpenMenu}
          className="rounded-lg p-2 text-text transition hover:bg-surface-2 hover:text-fg lg:hidden"
        >
          <Menu size={22} />
        </button>
        <div className="min-w-0">
          <p className="text-xs text-muted">Workspace / Overview</p>
          <h2 className="mt-1 truncate text-lg font-semibold text-fg">{title}</h2>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        <div className="hidden items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 md:flex">
          <Search size={16} className="text-muted" />
          <input
            type="text"
            placeholder="Search..."
            className="w-40 bg-transparent text-sm text-fg outline-none placeholder:text-muted"
          />
          <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-text">
            /
          </span>
        </div>

        <button
          type="button"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title={theme === "dark" ? "Light theme" : "Dark theme"}
          onClick={toggle}
          className="rounded-lg p-2 text-text transition hover:bg-surface-2 hover:text-fg"
        >
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="relative hidden text-text transition hover:text-fg sm:block"
        >
          <Bell size={19} />
          <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-accent" />
        </button>

        {auth.status === "signedIn" ? (
          <Link
            to="/settings"
            className="flex items-center gap-2 text-sm text-text transition hover:text-fg"
            title={auth.user?.email}
          >
            <User size={18} />
            <span className="hidden max-w-32 truncate sm:inline">
              {auth.user?.name || auth.user?.email || "Account"}
            </span>
          </Link>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-lg border border-border-strong px-3 py-2 text-sm font-medium text-fg transition hover:bg-surface-2"
          >
            <LogIn size={16} />
            <span className="hidden sm:inline">Sign in</span>
          </Link>
        )}
      </div>
    </header>
  );
}
