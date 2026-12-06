import { Link } from "react-router-dom";
import { FileText, History as HistoryIcon, Trash2 } from "lucide-react";
import Card, { Chip } from "../components/common/Card";
import { scoreLabel, scoreTone } from "../components/common/score";
import Button from "../components/common/Button";
import { useHistory } from "../hooks/useHistory";

export default function History() {
  const { entries, remove, clear, source, loading, offline } = useHistory();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Saved evaluations</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">Analysis History</h1>
          <p className="mt-2 text-sm text-muted">
            {source === "server"
              ? "Saved to your account. Open one to see the full breakdown."
              : "Stored in this browser. Sign in to keep them on your account. Open one to see the full breakdown."}
          </p>
          {offline && (
            <p className="mt-2 text-xs text-warning">
              Could not reach the server, so this list shows the analyses kept in this browser.
            </p>
          )}
        </div>
        {entries.length > 0 && (
          <Button
            variant="danger"
            onClick={() => window.confirm("Delete all saved analyses?") && void clear()}
          >
            <Trash2 size={15} /> Clear all
          </Button>
        )}
      </section>

      {loading ? (
        <Card className="py-14 text-center text-sm text-muted">Loading your analyses...</Card>
      ) : entries.length === 0 ? (
        <Card className="py-14 text-center">
          <HistoryIcon size={28} className="mx-auto text-muted" />
          <p className="mt-4 text-sm text-text">No analyses yet.</p>
          <Link to="/analyzer" className="mt-4 inline-block"><Button>Analyze a resume</Button></Link>
        </Card>
      ) : (
        <ul className="space-y-3">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 transition hover:border-border-strong">
              <div className="rounded-lg bg-surface-2 p-2.5 text-text"><FileText size={18} /></div>
              <Link to={`/results/${e.id}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">{e.jobTitle}</p>
                <p className="mt-0.5 truncate text-xs text-muted">{e.filename} · {new Date(e.createdAt).toLocaleDateString()}</p>
              </Link>
              <span className="text-sm font-semibold text-fg">{Math.round(e.score)}%</span>
              <span className="hidden sm:block"><Chip tone={scoreTone(e.score)}>{scoreLabel(e.score)}</Chip></span>
              <button
                aria-label={`Delete ${e.filename}`}
                onClick={() => void remove(e.id)}
                className="rounded p-1.5 text-muted transition hover:bg-surface-2 hover:text-danger"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
