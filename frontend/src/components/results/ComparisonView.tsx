import { useMemo } from "react";
import Card, { SectionTitle } from "../common/Card";
import { buildSegments } from "../../lib/highlight";
import type { AnalysisData } from "../../types/analysis";

function Highlighted({ segments }: { segments: ReturnType<typeof buildSegments> }) {
  return (
    <>
      {segments.map((seg, i) =>
        seg.kind === "match" ? (
          <mark key={i} className="rounded bg-success/20 px-0.5 text-fg">{seg.text}</mark>
        ) : seg.kind === "missing" ? (
          <mark key={i} className="rounded bg-danger/20 px-0.5 text-fg underline decoration-danger decoration-dotted underline-offset-2">{seg.text}</mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}

/** Job description and resume side by side, with skills/keywords highlighted. */
export default function ComparisonView({
  data,
  jobDescription,
}: {
  data: AnalysisData;
  jobDescription?: string;
}) {
  const resumeText = data.resume.raw_text ?? "";

  const { jd, resume, counts } = useMemo(() => {
    const req = data.skill_matching.required_skills;
    const pref = data.skill_matching.preferred_skills;
    const matched = [
      ...req.matched.map((m) => m.skill),
      ...pref.matched.map((m) => m.skill),
      ...(data.keyword_analysis?.matched ?? []),
    ];
    const missing = [...req.missing, ...pref.missing, ...(data.keyword_analysis?.missing ?? [])];
    const jdSegments = buildSegments(jobDescription ?? "", matched, missing);
    const resumeSegments = buildSegments(resumeText, matched, []);
    return {
      jd: jdSegments,
      resume: resumeSegments,
      counts: {
        found: jdSegments.filter((s) => s.kind === "match").length,
        gaps: jdSegments.filter((s) => s.kind === "missing").length,
      },
    };
  }, [data, jobDescription, resumeText]);

  if (!jobDescription && !resumeText) return null;

  return (
    <Card>
      <SectionTitle
        eyebrow="Side by side"
        title="Resume vs job description"
        hint="Green: skills and key phrases your resume covers. Red: terms the job asks for that your resume never mentions."
      />
      <div className="mb-4 flex flex-wrap gap-4 text-xs text-muted">
        <span><mark className="rounded bg-success/20 px-1 text-fg">covered</mark> {counts.found} mention{counts.found === 1 ? "" : "s"} in the job description</span>
        <span><mark className="rounded bg-danger/20 px-1 text-fg">missing</mark> {counts.gaps} mention{counts.gaps === 1 ? "" : "s"} in the job description</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {[
          { label: "Job description", text: jobDescription, segments: jd },
          { label: "Your resume", text: resumeText, segments: resume },
        ].map(({ label, text, segments }) => (
          <div key={label} className="min-w-0">
            <h3 className="mb-2 text-sm font-medium text-fg">{label}</h3>
            <div
              className="max-h-96 overflow-y-auto whitespace-pre-wrap wrap-break-word rounded-lg border border-border bg-bg p-4 text-sm leading-6 text-text print:max-h-none print:overflow-visible"
              tabIndex={0}
              aria-label={`${label} with highlights`}
            >
              {text ? <Highlighted segments={segments} /> : (
                <span className="text-muted">
                  {label === "Job description"
                    ? "Not available for analyses saved by an older version of ATS-Lens."
                    : "No resume text available."}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
