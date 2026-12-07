import { ArrowRight, BrainCircuit, FileSearch, Lightbulb, Target } from "lucide-react";
import { Link } from "react-router-dom";
import Card from "../components/common/Card";

const features = [
  {
    icon: FileSearch,
    title: "Understand your resume",
    description: "Extract useful details from PDF and DOCX resumes, including skills, education, experience and projects.",
  },
  {
    icon: Target,
    title: "Compare it with a role",
    description: "See how your resume aligns with a specific job description, from relevant skills to important keywords.",
  },
  {
    icon: BrainCircuit,
    title: "Get a clearer picture",
    description: "Explore an explainable matching score, skill gaps and the areas that may deserve more attention.",
  },
  {
    icon: Lightbulb,
    title: "Know what to improve",
    description: "Use practical suggestions to make your experience and strengths easier for a recruiter to recognise.",
  },
];

export default function About() {
  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <section className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">A little about the project</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">A clearer way to understand your resume.</h1>
        <p className="mt-5 text-base leading-8 text-text">
          Looking for a job is already a lot of work. Figuring out whether your resume is speaking the same
          language as a job description shouldn't have to be guesswork. That's the idea behind ATS-Lens.
        </p>
        <p className="mt-4 text-base leading-8 text-text">
          ATS-Lens helps you look at your resume in the context of a role you're interested in. Add a resume,
          paste a job description, and get a breakdown of how the two line up — including relevant skills,
          experience, projects, education and keywords.
        </p>
      </section>

      <section>
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-fg">More than just a score</h2>
          <p className="mt-3 leading-7 text-muted">
            A single number can be useful, but it rarely tells the whole story. ATS-Lens also highlights
            matching skills, possible gaps and areas where your resume could be clearer or more relevant.
            The goal is to give you useful context, not to make career decisions for you.
          </p>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, description }) => (
            <Card key={title}>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Icon size={20} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-fg">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
            </Card>
          ))}
        </div>
      </section>

      <Card>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">How it works</p>
        <h2 className="mt-2 text-xl font-semibold text-fg">A few different tools, working together.</h2>
        <p className="mt-3 leading-7 text-muted">
          Under the hood, the project brings together resume parsing, rule-based matching, natural language
          processing, text-similarity techniques and AI-assisted analysis. The matching score is designed to
          be transparent, with separate factors contributing to the result rather than relying on an unexplained
          black box.
        </p>
      </Card>

      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-2xl font-semibold tracking-tight text-fg">Built to make things clearer, not more complicated.</h2>
        <p className="mt-3 max-w-3xl leading-7 text-muted">
          ATS-Lens is an independent project that grew out of an interest in software development and the
          practical ways technology can help with everyday challenges. It is a tool to help you review and
          improve your resume — not a promise of a job, an official ATS certification, or a substitute for
          your own judgement.
        </p>
        <Link
          to="/analyzer"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-fg px-5 py-3 text-sm font-semibold text-bg transition hover:opacity-90"
        >
          Try the resume analyzer <ArrowRight size={16} />
        </Link>
      </section>

      <p className="pb-2 text-center text-sm font-medium text-muted">
        Understand your resume. Identify your gaps. Improve your opportunities.
      </p>
    </div>
  );
}
