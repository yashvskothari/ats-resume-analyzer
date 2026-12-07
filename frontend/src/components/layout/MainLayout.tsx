import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import Sidebar from "./Sidebar";
import Header from "./Header";

const COLLAPSED_KEY = "ats-lens:sidebar-collapsed";

export default function MainLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSED_KEY) === "true"; } catch { return false; }
  });
  const { pathname } = useLocation();

  useEffect(() => {
    try { localStorage.setItem(COLLAPSED_KEY, String(collapsed)); } catch { /* storage unavailable */ }
  }, [collapsed]);

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="flex min-h-screen bg-bg">
      <div
        className={`no-print hidden shrink-0 overflow-hidden transition-[width] duration-200 ease-in-out lg:block ${collapsed ? "w-0" : "w-64"}`}
        aria-hidden={collapsed}
      >
        {!collapsed && <Sidebar />}
      </div>
      {menuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setMenuOpen(false)} />
          <div className="relative h-full w-64 max-w-[85vw] overflow-y-auto bg-surface shadow-xl">
            <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="absolute right-3 top-4 z-10 rounded-lg p-2 text-text hover:bg-surface-2 hover:text-fg"><X size={18} /></button>
            <Sidebar />
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMenu={() => setMenuOpen(true)} />
        <button
          type="button"
          onClick={() => setCollapsed(v => !v)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`no-print fixed z-30 hidden rounded-lg border border-border bg-surface p-2.5 text-text shadow-lg transition-colors hover:bg-surface-2 hover:text-fg lg:flex ${collapsed ? "bottom-5 left-3" : "bottom-24 left-[13.25rem]"}`}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-7 lg:px-10"><Outlet /></main>
        <footer className="no-print border-t border-border bg-surface px-4 py-4 text-xs text-muted sm:px-8">ATS-Lens · Resume Intelligence Platform</footer>
      </div>
    </div>
  );
}
