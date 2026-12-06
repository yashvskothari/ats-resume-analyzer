import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Info,
  Printer,
  TriangleAlert,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card, { Chip, SectionTitle } from "../components/common/Card";
import { scoreLabel, scoreTone } from "../components/common/score";
import Button from "../components/common/Button";
import { useAnalysis } from "../hooks/useHistory";
import ComparisonView from "../components/results/ComparisonView";
import { ExperienceSection, KeywordSection, SemanticSection } from "../components/results/Insights";
import type { Recommendation } from "../types/analysis";

const COMPONENT_LABELS: Record<string, string> = {
  technical_skills: "Technical skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  certifications_keywords: "Keywords",
  semantic_similarity: "Semantic match",
};

const TONE_COLOR = {
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
} as const;

function ScoreRing({ score }: { score: number }) {
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const tone = scoreTone(score) as keyof typeof TONE_COLOR;

  return (
    <div className="relative h-44 w-44 shrink-0">
      <svg viewBox="0 0 150 150" className="-rotate-90">
        <circle cx="75" cy="75" r={radius} fill="none" stroke="var(--color-surface-2)" strokeWidth="12" />
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke={TONE_COLOR[tone]}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold text-fg">{Math.round(score)}%</span>
        <span className="text-[11px] uppercase tracking-widest text-muted">ATS score</span>
      </div>
    </div>
  );
}

const alertStyle = {
  high: { cls: "border-danger/40 bg-danger/10", icon: CircleAlert, color: "text-danger" },
  medium: { cls: "border-warning/40 bg-warning/10", icon: TriangleAlert, color: "text-warning" },
  low: { cls: "border-info/40 bg-info/10", icon: Info, color: "text-info" },
} as const;

function RecommendationItem({ item }: { item: Recommendation }) {
  const { cls, icon: Icon, color } = alertStyle[item.priority];
  return (
    <li className={`flex gap-3 rounded-lg border p-4 ${cls}`}>
      <Icon size={18} className={`mt-0.5 shrink-0 ${color}`} />
      <div className="min-w-0">
        <p className={`text-sm font-semibold ${color}`}>{item.title}</p>
        <p className="mt-1 text-sm text-text">{item.message}</p>
        <p className="mt-2 text-xs leading-5 text-muted">{item.action}</p>
      </div>
    </li>
  );
}

export default function AnalysisResults() {
  const { id } = useParams();
  const { entry, loading } = useAnalysis(id);

  if (loading) {
    return <Card className="mx-auto max-w-xl text-center text-sm text-muted">Loading analysis...</Card>;
  }

  if (!entry) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <h1 className="text-xl font-semibold text-fg">Analysis not found</h1>
        <p className="mt-2 text-sm text-muted">
          It may have been deleted, or it was saved in another browser. Sign in to open analyses saved to your account.
        </p>
        <Link to="/analyzer" className="mt-5 inline-block">
          <Button>Run a new analysis</Button>
        </Link>
      </Card>
    );
  }

  const { data } = entry;
  const score = data.score.ats_score;
  const required = data.skill_matching.required_skills;
  const preferred = data.skill_matching.preferred_skills;
  const exp = data.experience_matching;

  const breakdown = Object.entries(data.score.components).map(([key, c]) => ({
    name: COMPONENT_LABELS[key] ?? key,
    score: c.score,
    weight: c.weight,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link to="/history" className="no-print inline-flex items-center gap-1.5 text-xs text-muted hover:text-fg">
            <ArrowLeft size={14} /> Back to history
          </Link>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-fg">{entry.jobTitle}</h1>
          <p className="mt-1 text-sm text-muted">
            {entry.filename} · {new Date(entry.createdAt).toLocaleString()}
          </p>
        </div>
        <Button variant="outline" className="no-print" onClick={() => window.print()}>
          <Printer size={16} /> Export PDF
        </Button>
      </div>

      {/* Score overview */}
      <Card className="print-avoid-break flex flex-col items-center gap-8 md:flex-row">
        <ScoreRing score={score} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={scoreTone(score)}>{scoreLabel(score)}</Chip>
            <Chip tone={data.score.score_type === "complete" ? "success" : "neutral"}>
              {data.score.score_type === "complete" ? "Complete score" : "Provisional score"}
            </Chip>
          </div>
          <p className="mt-3 text-sm leading-6 text-text">
            Your resume covers {required.matched_count} of {required.total} required skills
            {preferred.total > 0 && ` and ${preferred.matched_count} of ${preferred.total} preferred skills`}.
            The score is a transparent weighted average of the components below, so you can see exactly what
            drives it.
          </p>
          {data.score.excluded_components.length > 0 && (
            <p className="mt-2 text-xs text-muted">
              Not assessed (nothing to compare in the job description):{" "}
              {data.score.excluded_components.map((c) => COMPONENT_LABELS[c] ?? c).join(", ")}.
            </p>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Breakdown chart */}
        <Card>
          <SectionTitle eyebrow="Explainability" title="Score breakdown" hint="Component score (0–100); weight shown in the tooltip" />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid stroke="var(--color-border)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} stroke="var(--color-muted)" fontSize={11} />
                <YAxis type="category" dataKey="name" width={100} stroke="var(--color-muted)" fontSize={11} />
                <Tooltip
                  cursor={{ fill: "var(--color-surface-2)" }}
                  contentStyle={{
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    color: "#fff",
                  }}
                  formatter={(value, _n, item) => [`${value}% (weight ${item.payload.weight})`, "Score"]}
                />
                <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={18}>
                  {breakdown.map((b) => (
                    <Cell key={b.name} fill={TONE_COLOR[scoreTone(b.score) as keyof typeof TONE_COLOR]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Experience + education */}
        <Card>
          <SectionTitle eyebrow="Requirements" title="Experience & education" />
          <div className="space-y-4 text-sm">
            <div className="rounded-lg border border-border bg-bg p-4">
              <div className="flex items-center justify-between">
                <span className="text-muted">Experience</span>
                <Chip
                  tone={
                    exp.status === "meets_requirement" ? "success"
                    : exp.status === "below_requirement" ? "danger"
                    : "neutral"
                  }
                >
                  {exp.status.replace(/_/g, " ")}
                </Chip>
              </div>
              <p className="mt-2 text-text">{exp.message}</p>
              <p className="mt-1 text-xs text-muted">
                Required: {exp.required_years ?? "not stated"} · Found: {exp.detected_years ?? "not stated"}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-bg p-4">
              <span className="text-muted">Education requirements</span>
              {data.job_analysis.education_requirements.length ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-text">
                  {data.job_analysis.education_requirements.map((e) => <li key={e}>{e}</li>)}
                </ul>
              ) : (
                <p className="mt-2 text-text">None detected in the job description.</p>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Skills */}
      <Card>
        <SectionTitle eyebrow="Skill match" title="Required & preferred skills" />
        <div className="grid gap-6 md:grid-cols-2">
          {[
            { label: "Required", group: required },
            { label: "Preferred", group: preferred },
          ].map(({ label, group }) => (
            <div key={label}>
              <div className="mb-3 flex items-center justify-between text-sm">
                <span className="font-medium text-fg">{label}</span>
                <span className="text-muted">{group.coverage_percentage}% coverage</span>
              </div>
              <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-accent" style={{ width: `${group.coverage_percentage}%` }} />
              </div>
              <div className="flex flex-wrap gap-2">
                {group.matched.map((m) => (
                  <Chip key={m.skill} tone="success">
                    <CheckCircle2 size={12} className="mr-1" /> {m.skill}
                  </Chip>
                ))}
                {group.missing.map((m) => (
                  <Chip key={m} tone="danger">{m}</Chip>
                ))}
                {group.total === 0 && <p className="text-xs text-muted">No {label.toLowerCase()} skills detected.</p>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <KeywordSection keywords={data.keyword_analysis} />

      <SemanticSection semantic={data.semantic_analysis} />

      <ExperienceSection
        entries={data.resume.experience_entries}
        totalYears={data.resume.total_experience_years}
      />

      {/* Recommendations */}
      <Card>
        <SectionTitle
          eyebrow="Next steps"
          title="Recommendations"
          hint={`${data.recommendations.high_priority_count} high · ${data.recommendations.medium_priority_count} medium · ${data.recommendations.low_priority_count} low priority`}
        />
        {data.recommendations.recommendations.length ? (
          <ul className="space-y-3">
            {data.recommendations.recommendations.map((r, i) => (
              <RecommendationItem key={`${r.title}-${i}`} item={r} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No gaps detected. Nice work.</p>
        )}
      </Card>

      <ComparisonView data={data} jobDescription={entry.jobDescription} />

      {/* Parsed resume */}
      <Card>
        <SectionTitle eyebrow="Parsed resume" title="What the ATS extracted" />
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          {[
            ["Name", data.resume.name],
            ["Email", data.resume.email],
            ["Phone", data.resume.phone],
          ].map(([k, v]) => (
            <div key={k as string}>
              <dt className="text-xs uppercase tracking-wider text-muted">{k}</dt>
              <dd className="mt-1 text-fg">{v || "Not detected"}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {data.resume.skills.map((s) => <Chip key={s}>{s}</Chip>)}
          {data.resume.skills.length === 0 && <p className="text-xs text-muted">No skills section detected.</p>}
        </div>
        {!!data.resume.additional_skills?.length && (
          <div className="mt-5">
            <p className="text-xs uppercase tracking-wider text-muted">
              Other items listed in your skills section
            </p>
            <p className="mt-1 text-xs text-muted">Not in our skill taxonomy, so they are not scored.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.resume.additional_skills.map((s) => <Chip key={s}>{s}</Chip>)}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
