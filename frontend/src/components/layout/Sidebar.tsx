import { Link, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileSearch,
  BriefcaseBusiness,
  History,
  Settings,
  FileText,
  LogIn,
  LogOut,
  Info,
} from "lucide-react";
import { signOut, useAuth } from "../../auth/authStore";

const navigation = [
  { name: "Overview", path: "/", icon: LayoutDashboard },
  { name: "Resume Analyzer", path: "/analyzer", icon: FileSearch },
  { name: "Job Description", path: "/job-description", icon: BriefcaseBusiness },
  { name: "Analysis History", path: "/history", icon: History },
];

export default function Sidebar() {
  const auth = useAuth();
  const user = auth.user;
  const label = user?.name || user?.email || "Signed in";

  return (
    <aside className="flex min-h-full w-64 shrink-0 flex-col border-r border-border bg-surface px-5 py-6">
      <div className="mb-12 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fg text-bg">
          <FileText size={22} strokeWidth={2.5} />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">
            ATS<span className="text-accent">-</span>Lens
          </h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted">
            Resume Intelligence
          </p>
        </div>
      </div>

      <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
        Workspace
      </p>

      <nav className="flex flex-col gap-1">
        {navigation.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-accent/15 text-accent-strong"
                  : "text-text hover:bg-surface-2/60 hover:text-fg"
              }`
            }
          >
            <Icon size={18} />
            {name}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto pt-8">
        <NavLink
          to="/about"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
              isActive
                ? "bg-accent/15 text-accent-strong"
                : "text-text hover:bg-surface-2/60 hover:text-fg"
            }`
          }
        >
          <Info size={18} />
          About ATS-Lens
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
              isActive
                ? "bg-accent/15 text-accent-strong"
                : "text-text hover:bg-surface-2/60 hover:text-fg"
            }`
          }
        >
          <Settings size={18} />
          Settings
        </NavLink>

        <div className="mt-5 border-t border-border pt-5">
          {auth.status === "signedIn" ? (
            <div className="flex items-center gap-3 px-2">
              {user?.avatarData ? (
                <img src={user.avatarData} alt="Profile" className="h-9 w-9 shrink-0 rounded-full border border-border object-cover" />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-bold uppercase text-fg">{label.charAt(0)}</div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg" title={user?.email}>
                  {label}
                </p>
                <p className="truncate text-xs text-muted">Synced to your account</p>
              </div>
              <button
                type="button"
                aria-label="Sign out"
                title="Sign out"
                onClick={signOut}
                className="rounded-lg p-2 text-text transition hover:bg-surface-2 hover:text-fg"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="px-2">
              <Link
                to="/login"
                className="flex items-center gap-3 rounded-lg px-1 py-1 text-sm font-medium text-fg hover:underline"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-2">
                  <LogIn size={16} />
                </span>
                Sign in
              </Link>
              <p className="mt-2 text-xs leading-5 text-muted">
                Signed out: history is kept only in this browser.
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
