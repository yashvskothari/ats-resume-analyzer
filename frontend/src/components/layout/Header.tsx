import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, LogIn, Menu, Moon, Search, Sun, User, CheckCheck, FileText, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../../auth/authStore";
import { useTheme } from "../../hooks/useTheme";
import { fetchNotifications, markAllNotificationsRead, markNotificationRead, type NotificationItem } from "../../services/notificationService";

const TITLES: Record<string, string> = {
  "/": "Dashboard", "/analyzer": "Resume Analyzer", "/job-description": "Job Description",
  "/history": "Analysis History", "/settings": "Settings", "/about": "About ATS-Lens", "/login": "Sign in",
};

export default function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const title = pathname.startsWith("/results") ? "Analysis Results" : TITLES[pathname] ?? "ATS-Lens";
  const unread = items.filter(n => !n.read).length;

  useEffect(() => {
    if (auth.status !== "signedIn") { setItems([]); return; }
    const load = () => fetchNotifications().then(setItems).catch(() => setError("Unable to load notifications."));
    setLoading(true); setError("");
    load().finally(() => setLoading(false));
    const timer = window.setInterval(load, 60_000);
    window.addEventListener("focus", load);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", load); };
  }, [auth.status]);

  useEffect(() => {
    if (!open || auth.status !== "signedIn") return;
    setLoading(true); setError("");
    fetchNotifications().then(setItems).catch(() => setError("Unable to load notifications.")).finally(() => setLoading(false));
  }, [open, auth.status]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const openNotification = async (item: NotificationItem) => {
    if (!item.read) {
      try { await markNotificationRead(item.id); setItems(prev => prev.map(n => n.id === item.id ? { ...n, read: true } : n)); } catch { /* keep panel usable */ }
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  const markAll = async () => {
    try { await markAllNotificationsRead(); setItems(prev => prev.map(n => ({ ...n, read: true }))); } catch { setError("Unable to update notifications."); }
  };

  const iconFor = (type: string) => type === "analysis" ? <FileText size={16}/> : type === "security" ? <ShieldCheck size={16}/> : <UserRound size={16}/>;

  return (
    <header className="no-print flex h-19 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" aria-label="Open menu" onClick={onOpenMenu} className="rounded-lg p-2 text-text transition hover:bg-surface-2 hover:text-fg lg:hidden"><Menu size={22} /></button>
        <div className="min-w-0">
          <p className="text-xs text-muted">Workspace / Overview</p>
          <h2 className="mt-1 truncate text-lg font-semibold text-fg">{title}</h2>
        </div>
      </div>
      <div className="flex items-center gap-3 sm:gap-5">
        <div className="hidden items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 md:flex">
          <Search size={16} className="text-muted" />
          <input type="text" placeholder="Search..." className="w-40 bg-transparent text-sm text-fg outline-none placeholder:text-muted" />
          <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-text">/</span>
        </div>
        <button type="button" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} title={theme === "dark" ? "Light theme" : "Dark theme"} onClick={toggle} className="rounded-lg p-2 text-text transition hover:bg-surface-2 hover:text-fg">
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        {auth.status === "signedIn" && (
          <div className="relative" ref={panelRef}>
            <button type="button" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen(v => !v)} className="relative rounded-lg p-2 text-text transition hover:bg-surface-2 hover:text-fg">
              <Bell size={19} />
              {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
            </button>
            {open && (
              <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div><h3 className="text-sm font-semibold text-fg">Notifications</h3><p className="text-xs text-muted">{unread} unread</p></div>
                  <button type="button" onClick={markAll} disabled={!unread} className="flex items-center gap-1 text-xs font-medium text-accent-strong disabled:opacity-40"><CheckCheck size={14}/> Mark all read</button>
                </div>
                <div className="max-h-[min(420px,65vh)] overflow-y-auto">
                  {loading ? <p className="p-5 text-center text-sm text-muted">Loading notifications...</p>
                    : error ? <p className="p-5 text-center text-sm text-danger">{error}</p>
                    : items.length === 0 ? <div className="p-7 text-center"><Bell size={22} className="mx-auto text-muted"/><p className="mt-2 text-sm font-medium text-fg">You're all caught up</p><p className="mt-1 text-xs text-muted">Important account updates will appear here.</p></div>
                    : items.map(item => (
                      <button key={item.id} type="button" onClick={() => void openNotification(item)} className={`flex w-full gap-3 border-b border-border px-4 py-3 text-left transition hover:bg-surface-2 ${item.read ? "opacity-75" : "bg-accent/5"}`}>
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-accent-strong">{iconFor(item.type)}</span>
                        <span className="min-w-0 flex-1"><span className="flex items-center gap-2 text-sm font-medium text-fg">{item.title}{!item.read && <span className="h-1.5 w-1.5 rounded-full bg-accent"/>}</span><span className="mt-1 block text-xs leading-5 text-muted">{item.message}</span><span className="mt-1 block text-[10px] text-muted">{new Date(item.createdAt).toLocaleString()}</span></span>
                      </button>
                    ))}
                </div>
                <div className="border-t border-border px-4 py-2 text-right"><Link to="/settings" onClick={() => setOpen(false)} className="text-xs text-accent-strong hover:underline">Account settings</Link></div>
              </div>
            )}
          </div>
        )}

        {auth.status === "signedIn" ? (
          <Link to="/settings" className="flex items-center gap-2 text-sm text-text transition hover:text-fg" title={auth.user?.email}>
            {auth.user?.avatarData ? <img src={auth.user.avatarData} alt="Profile" className="h-8 w-8 rounded-full border border-border object-cover"/> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2"><User size={17}/></span>}
            <span className="hidden max-w-32 truncate sm:inline">{auth.user?.name || auth.user?.email || "Account"}</span>
          </Link>
        ) : (
          <Link to="/login" className="flex items-center gap-2 rounded-lg border border-border-strong px-3 py-2 text-sm font-medium text-fg transition hover:bg-surface-2"><LogIn size={16}/><span className="hidden sm:inline">Sign in</span></Link>
        )}
      </div>
    </header>
  );
}
