import { useState } from "react";
import { AlertCircle, LoaderCircle, Search } from "lucide-react";
import Card, { Chip, SectionTitle } from "../components/common/Card";
import Button from "../components/common/Button";
import { analyzeJob } from "../services/resumeService";
import { getErrorMessage } from "../services/api";
import type { JobAnalysis } from "../types/analysis";

export default function JobDescription() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<JobAnalysis | null>(null);

  const run = async () => {
    setError("");
    setResult(null);
    if (!text.trim()) return setError("Paste a job description first.");
    try {
      setLoading(true);
      setResult(await analyzeJob(text));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Job intelligence</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">Job Description Analyzer</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          See which skills a role really asks for, before you tailor your resume. Skills are split into required
          and preferred, with experience and education requirements pulled out.
        </p>
      </section>

      <Card>
        <label htmlFor="jd" className="text-sm font-medium text-fg">Job description</label>
        <textarea
          id="jd"
          rows={10}
          value={text}
          disabled={loading}
          onChange={(e) => { setText(e.target.value); setError(""); }}
          placeholder="Paste the full job description here..."
          className="mt-3 w-full resize-y rounded-lg border border-border bg-bg px-4 py-3 text-sm leading-6 text-fg outline-none placeholder:text-muted focus:border-fg"
        />
        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <Button onClick={run} disabled={loading}>
            {loading ? <LoaderCircle size={16} className="animate-spin" /> : <Search size={16} />}
            {loading ? "Analyzing..." : "Analyze job"}
          </Button>
        </div>
      </Card>

      {result && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <SectionTitle title="Required skills" hint={result.inferred_required_skills?.length ? "Includes skills listed without a label" : undefined} />
            <div className="flex flex-wrap gap-2">
              {result.required_skills.map((s) => <Chip key={s} tone="accent">{s}</Chip>)}
              {!result.required_skills.length && <p className="text-xs text-muted">None detected.</p>}
            </div>
          </Card>
          <Card>
            <SectionTitle title="Preferred skills" />
            <div className="flex flex-wrap gap-2">
              {result.preferred_skills.map((s) => <Chip key={s}>{s}</Chip>)}
              {!result.preferred_skills.length && <p className="text-xs text-muted">None detected.</p>}
            </div>
          </Card>
          <Card>
            <SectionTitle title="Experience & education" />
            <p className="text-sm text-text">
              Minimum experience:{" "}
              <span className="font-semibold text-fg">
                {result.minimum_years_experience != null ? `${result.minimum_years_experience} years` : "not stated"}
              </span>
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-text">
              {result.education_requirements.map((e) => <li key={e}>{e}</li>)}
            </ul>
          </Card>
          <Card>
            <SectionTitle title="Responsibilities" />
            <ul className="list-disc space-y-1 pl-5 text-sm text-text">
              {result.responsibilities.map((r) => <li key={r}>{r}</li>)}
              {!result.responsibilities.length && <li className="list-none text-xs text-muted">None detected.</li>}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
