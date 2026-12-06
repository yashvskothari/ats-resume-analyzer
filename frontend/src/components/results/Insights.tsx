import { CheckCircle2, XCircle } from "lucide-react";
import Card, { Chip, SectionTitle } from "../common/Card";
import { scoreTone } from "../common/score";
import type {
  ExperienceEntry,
  KeywordAnalysis,
  SemanticAlignment,
  SemanticAnalysis,
} from "../../types/analysis";

const BAR = { success: "bg-success", warning: "bg-warning", danger: "bg-danger" } as const;

function AlignmentList({ title, items }: { title: string; items: SemanticAlignment[] }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-3 text-sm font-medium text-fg">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-muted">Nothing to show.</p>
      ) : (
        <ul className="space-y-3">
          {items.slice(0, 5).map((a, i) => (
            <li key={`${a.requirement}-${i}`} className="print-avoid-break rounded-lg border border-border bg-bg p-3">
              <p className="text-sm text-fg">{a.requirement}</p>
              <p className="mt-2 text-xs leading-5 text-muted">
                Closest resume line: <span className="text-text">{a.best_match}</span>
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <div className={`h-full rounded-full ${BAR[scoreTone(a.score)]}`} style={{ width: `${Math.max(2, a.score)}%` }} />
                </div>
                <span className="w-10 text-right text-xs font-medium text-text">{Math.round(a.score)}%</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SemanticSection({ semantic }: { semantic: SemanticAnalysis | null | undefined }) {
  if (!semantic) {
    return (
      <Card>
        <SectionTitle eyebrow="Semantic match" title="How well your resume supports each requirement" />
        <p className="text-sm text-muted">Not available: the resume or job description had too little text to compare.</p>
      </Card>
    );
  }
  return (
    <Card>
      <SectionTitle
        eyebrow="Semantic match"
        title="How well your resume supports each requirement"
        hint="Every requirement line in the job description is compared with every line of your resume; the closest line is shown."
      />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Chip tone={scoreTone(semantic.semantic_score)}>Semantic score {Math.round(semantic.semantic_score)}%</Chip>
        <Chip>{semantic.backend === "transformer" ? "Sentence-Transformers" : "TF-IDF similarity"}</Chip>
        <Chip>{semantic.lines_compared.job} job lines · {semantic.lines_compared.resume} resume lines</Chip>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <AlignmentList title="Best aligned requirements" items={semantic.best_aligned} />
        <AlignmentList title="Weakest aligned requirements" items={semantic.weakest_aligned} />
      </div>
    </Card>
  );
}

export function KeywordSection({ keywords }: { keywords: KeywordAnalysis | null | undefined }) {
  if (!keywords) return null;
  return (
    <Card>
      <SectionTitle
        eyebrow="Keywords"
        title="Key phrases from the job description"
        hint={`${keywords.matched.length} of ${keywords.phrases.length} phrases found in your resume`}
      />
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent" style={{ width: `${keywords.coverage_percentage}%` }} />
      </div>
      <p className="mb-4 text-xs text-muted">{keywords.coverage_percentage}% coverage</p>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-medium text-fg">Matched</h3>
          <div className="flex flex-wrap gap-2">
            {keywords.matched.map((k) => (
              <Chip key={k} tone="success"><CheckCircle2 size={12} className="mr-1" /> {k}</Chip>
            ))}
            {keywords.matched.length === 0 && <p className="text-xs text-muted">None matched.</p>}
          </div>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-medium text-fg">Missing</h3>
          <div className="flex flex-wrap gap-2">
            {keywords.missing.map((k) => (
              <Chip key={k} tone="danger"><XCircle size={12} className="mr-1" /> {k}</Chip>
            ))}
            {keywords.missing.length === 0 && <p className="text-xs text-muted">Nothing missing.</p>}
          </div>
        </div>
      </div>
    </Card>
  );
}

function formatYears(years: number | null | undefined) {
  if (years == null) return "not detected";
  return `${years} ${years === 1 ? "year" : "years"}`;
}

export function ExperienceSection({
  entries,
  totalYears,
}: {
  entries: ExperienceEntry[] | undefined;
  totalYears: number | null | undefined;
}) {
  const list = entries ?? [];
  return (
    <Card>
      <SectionTitle
        eyebrow="Work history"
        title="Experience found in your resume"
        hint="Total is calculated from the dates; overlapping roles are only counted once."
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <Chip tone="accent">Total experience: {formatYears(totalYears)}</Chip>
        <Chip>{list.length} {list.length === 1 ? "role" : "roles"} detected</Chip>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-muted">No dated roles were detected. Use a clear “Role, Company — Mon YYYY – Mon YYYY” format.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((e, i) => (
            <li key={`${e.title}-${e.company}-${i}`} className="print-avoid-break rounded-lg border border-border bg-bg p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-fg">
                  {e.title || "Role not detected"}
                  {e.company && <span className="font-normal text-text"> · {e.company}</span>}
                </p>
                <p className="text-xs text-muted">
                  {[e.start_date, e.end_date].filter(Boolean).join(" – ") || "Dates not detected"}
                  {e.duration_months != null && ` · ${e.duration_months} mo`}
                </p>
              </div>
              {e.bullets.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text">
                  {e.bullets.slice(0, 4).map((b, j) => <li key={j}>{b}</li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
