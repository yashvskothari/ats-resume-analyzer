import {
  FileCheck2,
  ChartNoAxesCombined,
  Target,
  BriefcaseBusiness,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import StatsCard from "../components/dashboard/StatsCard";
import RecentAnalyses from "../components/dashboard/RecentAnalyses";
import { useHistory } from "../hooks/useHistory";

export default function Dashboard() {
  const navigate = useNavigate();
  const { entries } = useHistory();

  const count = entries.length;
  const average = count ? Math.round(entries.reduce((n, e) => n + e.score, 0) / count) : 0;
  const best = count ? Math.round(Math.max(...entries.map((e) => e.score))) : 0;
  const roles = new Set(entries.map((e) => e.jobTitle)).size;

  return (
    <div className="mx-auto max-w-375 space-y-8">
      {/* Welcome section */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-text">
            YOUR CAREER WORKSPACE
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">
            Welcome back.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Understand your resume better. Identify skill gaps, evaluate job
            compatibility, and make every application count.
          </p>
        </div>

        <button
          onClick={() => navigate("/analyzer")}
         className="flex items-center justify-center gap-2 rounded-lg bg-[#b82f68] px-5 py-3 text-sm font-semibold !text-white transition hover:bg-[#a3265b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Plus size={17} />
          New Analysis
        </button>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-fg">
            Your activity
          </h2>
          <span className="text-xs text-muted">Based on your saved analyses</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatsCard
            title="Resumes Analyzed"
            value={String(count)}
            description="Total evaluations completed"
            icon={FileCheck2}
          />

          <StatsCard
            title="Average ATS Score"
            value={count ? `${average}%` : "–"}
            description="Across all your analyses"
            icon={Target}
          />

          <StatsCard
            title="Job Descriptions"
            value={String(roles)}
            description="Different roles evaluated"
            icon={BriefcaseBusiness}
          />

          <StatsCard
            title="Best Score"
            value={count ? `${best}%` : "–"}
            description="Your highest ATS score"
            icon={ChartNoAxesCombined}
          />
        </div>
      </section>

      {/* Recent analysis table */}
      <RecentAnalyses />
    </div>
  );
}