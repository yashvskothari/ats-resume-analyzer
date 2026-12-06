
import {
  FileCheck2,
  ChartNoAxesCombined,
  Target,
  BriefcaseBusiness,
  ArrowRight,
  Upload,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import StatsCard from "../components/dashboard/StatsCard";
import RecentAnalyses from "../components/dashboard/RecentAnalyses";

export default function Dashboard() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-[1500px] space-y-8">
      {/* Welcome section */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[#C5F36A]">
            YOUR CAREER WORKSPACE
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#F0F1E9]">
            Welcome back.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#929B90]">
            Understand your resume better. Identify skill gaps, evaluate job
            compatibility, and make every application count.
          </p>
        </div>

        <button
          onClick={() => navigate("/analyzer")}
          className="flex items-center justify-center gap-2 rounded-lg bg-[#C5F36A] px-5 py-3 text-sm font-semibold text-[#171A18] transition hover:bg-[#D5FF83]"
        >
          <Plus size={17} />
          New Analysis
        </button>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#E7EADF]">
            Your activity
          </h2>
          <span className="text-xs text-[#737D72]">Demo data</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatsCard
            title="Resumes Analyzed"
            value="24"
            description="Total evaluations completed"
            icon={FileCheck2}
            trend="+12%"
          />

          <StatsCard
            title="Average ATS Score"
            value="78%"
            description="Across all your analyses"
            icon={Target}
          />

          <StatsCard
            title="Job Descriptions"
            value="18"
            description="Job roles evaluated"
            icon={BriefcaseBusiness}
            trend="+8%"
          />

          <StatsCard
            title="Improvement Rate"
            value="16%"
            description="Average score improvement"
            icon={ChartNoAxesCombined}
          />
        </div>
      </section>

      {/* Quick start */}
      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="relative overflow-hidden rounded-xl border border-[#48513F] bg-[#252D24] p-6 sm:p-8">
          <div className="relative z-10 max-w-lg">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5F36A]">
              Start here
            </span>

            <h2 className="mt-3 text-2xl font-semibold leading-tight text-[#F0F1E9]">
              Is your resume ready for the next opportunity?
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#A5ADA2]">
              Upload your resume, add a job description, and discover how
              closely your profile matches the role.
            </p>

            <button
              onClick={() => navigate("/analyzer")}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#C5F36A] px-4 py-3 text-sm font-semibold text-[#171A18] hover:bg-[#D5FF83]"
            >
              Analyze my resume
              <ArrowRight size={16} />
            </button>
          </div>

          <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full border border-[#68755B]/30" />
          <div className="pointer-events-none absolute -right-3 -top-3 h-44 w-44 rounded-full border border-[#68755B]/30" />
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#343B32] bg-[#1B201C] p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#293128] text-[#C5F36A]">
              <Upload size={19} />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-[#F0F1E9]">
              Prepare your resume
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#929B90]">
              Get your resume parsed into structured information before
              matching it against a job description.
            </p>
          </div>

          <button
            onClick={() => navigate("/analyzer")}
            className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#C5F36A] hover:underline"
          >
            Upload resume <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* Recent analysis table */}
      <RecentAnalyses />
    </div>
  );
}
