import { api } from "./api";
import type { AnalysisData, JobAnalysis } from "../types/analysis";

export interface AnalyzeResult {
  data: AnalysisData;
  /** Set when the backend saved the analysis to the signed-in user's account. */
  analysisId: string | null;
}

/** Resume + job description -> full ATS analysis. */
export async function analyzeResume(
  file: File,
  jobDescription: string
): Promise<AnalyzeResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("jobDescription", jobDescription);

  const { data } = await api.post("/api/v1/analyze", form);
  return { data: data.data as AnalysisData, analysisId: data.analysisId ?? null };
}

/** Analyze a job description on its own. */
export async function analyzeJob(jobDescription: string): Promise<JobAnalysis> {
  const { data } = await api.post("/api/v1/job/analyze", { jobDescription });
  return data.data as JobAnalysis;
}

export async function checkHealth(): Promise<{
  status: string;
  aiEngine: string;
}> {
  const { data } = await api.get("/api/health");
  return data.data;
}
