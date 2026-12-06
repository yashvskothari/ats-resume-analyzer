
import { FileText, MoreHorizontal } from "lucide-react";

const analyses = [
  {
    name: "Frontend_Developer_Resume.pdf",
    role: "Frontend Developer",
    score: 86,
    date: "Today, 10:42 AM",
    status: "Strong Match",
  },
  {
    name: "Software_Engineer_CV.pdf",
    role: "Software Engineer",
    score: 72,
    date: "Yesterday",
    status: "Good Match",
  },
  {
    name: "Data_Analyst_Resume.pdf",
    role: "Data Analyst",
    score: 54,
    date: "Dec 02, 2026",
    status: "Needs Improvement",
  },
];

export default function RecentAnalyses() {
  return (
    <div className="overflow-hidden rounded-xl border border-[#343B32] bg-[#1B201C]">
      <div className="flex items-center justify-between border-b border-[#343B32] px-5 py-5">
        <div>
          <h3 className="font-semibold text-[#F0F1E9]">Recent analyses</h3>
          <p className="mt-1 text-xs text-[#858D84]">
            Your latest resume evaluations
          </p>
        </div>

        <button className="text-xs font-medium text-[#C5F36A] hover:underline">
          View all →
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left">
          <thead className="bg-[#202520] text-[11px] uppercase tracking-wider text-[#858D84]">
            <tr>
              <th className="px-5 py-3 font-medium">Resume</th>
              <th className="px-5 py-3 font-medium">Job Role</th>
              <th className="px-5 py-3 font-medium">ATS Score</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#303630]">
            {analyses.map((analysis) => (
              <tr
                key={analysis.name}
                className="transition-colors hover:bg-[#222823]"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-[#293128] p-2 text-[#C5F36A]">
                      <FileText size={17} />
                    </div>
                    <span className="text-sm font-medium text-[#E7EADF]">
                      {analysis.name}
                    </span>
                  </div>
                </td>

                <td className="px-5 py-4 text-sm text-[#A5ADA2]">
                  {analysis.role}
                </td>

                <td className="px-5 py-4">
                  <span className="text-sm font-semibold text-[#F0F1E9]">
                    {analysis.score}%
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium ${
                      analysis.score >= 80
                        ? "bg-[#303D29] text-[#C5F36A]"
                        : analysis.score >= 60
                          ? "bg-[#39372A] text-[#E5C477]"
                          : "bg-[#402D29] text-[#E5A08A]"
                    }`}
                  >
                    {analysis.status}
                  </span>
                </td>

                <td className="px-5 py-4 text-xs text-[#858D84]">
                  {analysis.date}
                </td>

                <td className="px-5 py-4 text-[#858D84]">
                  <button aria-label={`More options for ${analysis.name}`}>
                    <MoreHorizontal size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
