import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { Chip } from "../common/Card";
import { scoreLabel, scoreTone } from "../common/score";
import { useHistory } from "../../hooks/useHistory";

export default function RecentAnalyses() {
  const { entries } = useHistory();
  const recent = entries.slice(0, 5);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-5 py-5">
        <div>
          <h3 className="font-semibold text-fg">Recent analyses</h3>
          <p className="mt-1 text-xs text-muted">Your latest resume evaluations</p>
        </div>
        <Link to="/history" className="text-xs font-medium text-accent-strong hover:underline">
          View all →
        </Link>
      </div>

      {recent.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">
          No analyses yet. Use “New Analysis” to run your first one.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-162.5 text-left">
            <thead className="bg-bg text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Resume</th>
                <th className="px-5 py-3 font-medium">Job Role</th>
                <th className="px-5 py-3 font-medium">ATS Score</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recent.map((e) => (
                <tr key={e.id} className="transition-colors hover:bg-surface-2">
                  <td className="px-5 py-4">
                    <Link to={`/results/${e.id}`} className="flex items-center gap-3">
                      <div className="rounded-lg bg-surface-2 p-2 text-text"><FileText size={17} /></div>
                      <span className="text-sm font-medium text-fg">{e.filename}</span>
                    </Link>
                  </td>
                  <td className="px-5 py-4 text-sm text-text">{e.jobTitle}</td>
                  <td className="px-5 py-4 text-sm font-semibold text-fg">{Math.round(e.score)}%</td>
                  <td className="px-5 py-4"><Chip tone={scoreTone(e.score)}>{scoreLabel(e.score)}</Chip></td>
                  <td className="px-5 py-4 text-xs text-muted">{new Date(e.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
