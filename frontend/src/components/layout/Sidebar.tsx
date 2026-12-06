
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileSearch,
  BriefcaseBusiness,
  History,
  Settings,
  FileText,
} from "lucide-react";

const navigation = [
  { name: "Overview", path: "/", icon: LayoutDashboard },
  { name: "Resume Analyzer", path: "/analyzer", icon: FileSearch },
  { name: "Job Description", path: "/job-description", icon: BriefcaseBusiness },
  { name: "Analysis History", path: "/history", icon: History },
];

export default function Sidebar() {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-[#303630] bg-[#171A18] px-5 py-6">
      <div className="mb-12 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C5F36A] text-[#171A18]">
          <FileText size={22} strokeWidth={2.5} />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#F0F1E9]">
            ATS<span className="text-[#C5F36A]">-</span>Lens
          </h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#858D84]">
            Resume Intelligence
          </p>
        </div>
      </div>

      <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#747D73]">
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
                  ? "bg-[#293128] text-[#C5F36A]"
                  : "text-[#A5ADA2] hover:bg-[#222823] hover:text-[#F0F1E9]"
              }`
            }
          >
            <Icon size={18} />
            {name}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto">
        <div className="mb-4 rounded-xl border border-[#343B32] bg-[#202620] p-4">
          <p className="text-xs font-semibold text-[#E7EADF]">
            Improve your resume
          </p>
          <p className="mt-2 text-xs leading-5 text-[#929B90]">
            Understand your resume, Identify your gaps, Improve your opportunities.
          </p>
          <NavLink
            to="/analyzer"
            className="mt-4 inline-block text-xs font-semibold text-[#C5F36A] hover:underline"
          >
            Start analysis →
          </NavLink>
        </div>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
              isActive
                ? "bg-[#293128] text-[#C5F36A]"
                : "text-[#A5ADA2] hover:bg-[#222823]"
            }`
          }
        >
          <Settings size={18} />
          Settings
        </NavLink>

        <div className="mt-5 border-t border-[#303630] pt-5">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#394437] text-sm font-bold text-[#C5F36A]">
              Y
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#E7EADF]">
                Your Workspace
              </p>
              <p className="text-xs text-[#858D84]">Free Plan</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
