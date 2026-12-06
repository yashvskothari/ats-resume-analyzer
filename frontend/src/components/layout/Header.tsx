
import { Bell, Search, ChevronDown } from "lucide-react";

export default function Header() {
  return (
    <header className="flex h-[76px] items-center justify-between border-b border-[#303630] bg-[#171A18] px-8">
      <div>
        <p className="text-xs text-[#858D84]">Workspace / Overview</p>
        <h2 className="mt-1 text-lg font-semibold text-[#F0F1E9]">
          Dashboard
        </h2>
      </div>

      <div className="flex items-center gap-5">
        <div className="hidden items-center gap-2 rounded-lg border border-[#343B32] bg-[#202520] px-3 py-2 md:flex">
          <Search size={16} className="text-[#858D84]" />
          <input
            type="text"
            placeholder="Search..."
            className="w-40 bg-transparent text-sm text-[#F0F1E9] outline-none placeholder:text-[#737D72]"
          />
          <span className="rounded border border-[#41483F] px-1.5 py-0.5 text-[10px] text-[#858D84]">
            /
          </span>
        </div>

        <button
          type="button"
          aria-label="Notifications"
          className="relative text-[#A5ADA2] transition hover:text-[#C5F36A]"
        >
          <Bell size={19} />
          <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#C5F36A]" />
        </button>

        <button
          type="button"
          className="flex items-center gap-2 text-sm text-[#A5ADA2]"
        >
          <span className="hidden sm:inline">My Account</span>
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  );
}
