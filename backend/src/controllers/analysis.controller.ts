import { Request, Response } from "express";
import {
  AiEngineError,
  analyzeJobDescription,
  analyzeResumeAgainstJob,
  matchResume,
} from "../services/aiEngine.service";
import { getStore } from "../store";

const MAX_JD_LENGTH = 20_000;

function validJobDescription(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_JD_LENGTH) return null;
  return trimmed;
}

function guessJobTitle(jd: string): string {
  const first = jd.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return first.length > 0 && first.length <= 70 ? first : "Untitled role";
}

function fail(res: Response, error: unknown, fallback: string): void {
  if (error instanceof AiEngineError) {
    // Pass client mistakes through; hide upstream failures behind 502.
    const status = error.status >= 400 && error.status < 500 ? error.status : 502;
    res.status(error.status === 503 ? 503 : status).json({
      success: false,
      message: error.message,
    });
    return;
  }

  // Never log resume content, only the error type.
  console.error(fallback, error instanceof Error ? error.name : "unknown");
  res.status(500).json({ success: false, message: fallback });
}

/** POST /api/v1/analyze  (multipart: file + jobDescription) */
export const analyzeFull = async (req: Request, res: Response) => {
  const jobDescription = validJobDescription(req.body?.jobDescription);

  if (!req.file) {
    res.status(400).json({ success: false, message: "Please upload a resume file." });
    return;
  }
  if (!jobDescription) {
    res.status(400).json({
      success: false,
      message: `Provide a job description (max ${MAX_JD_LENGTH} characters).`,
    });
    return;
  }

  try {
    const result = await analyzeResumeAgainstJob(req.file, jobDescription);

    // Signed-in users get the analysis saved server-side. A storage failure
    // must not lose the result: the client then keeps it in local history.
    let analysisId: string | null = null;
    const userId = req.userId;
    if (userId) {
      try {
        const saved = await getStore().createAnalysis({
          userId,
          filename: req.file.originalname,
          jobTitle: guessJobTitle(jobDescription),
          jobDescription,
          score: Number(result.data?.score?.ats_score ?? 0),
          data: result.data,
        });
        analysisId = saved.id;
        try {
          const score = Number(result.data?.score?.ats_score ?? 0);
          await getStore().createNotification({
            userId,
            type: "analysis",
            title: "Resume analysis complete",
            message: `Your resume "${req.file.originalname}" was analyzed with an ATS score of ${score}%.`,
            link: `/results/${saved.id}`,
          });
        } catch (notificationError) {
          console.error("Creating analysis notification failed:", notificationError instanceof Error ? notificationError.name : "unknown");
        }
      } catch (error) {
        console.error("Saving analysis failed:", error instanceof Error ? error.name : "unknown");
      }
    }

    res.status(200).json({
      success: true,
      message: "Analysis complete.",
      data: result.data,
      filename: result.filename,
      analysisId,
    });
  } catch (error) {
    fail(res, error, "Unable to analyze the resume.");
  }
};

/** POST /api/v1/job/analyze  (json: { jobDescription }) */
export const analyzeJob = async (req: Request, res: Response) => {
  const jobDescription = validJobDescription(req.body?.jobDescription);

  if (!jobDescription) {
    res.status(400).json({
      success: false,
      message: `Provide a job description (max ${MAX_JD_LENGTH} characters).`,
    });
    return;
  }

  try {
    const result = await analyzeJobDescription(jobDescription);
    res.status(200).json({ success: true, data: result.data });
  } catch (error) {
    fail(res, error, "Unable to analyze the job description.");
  }
};

/** POST /api/v1/match  (json: { resumeData, jobDescription }) */
export const matchResumeToJob = async (req: Request, res: Response) => {
  const jobDescription = validJobDescription(req.body?.jobDescription);
  const resumeData = req.body?.resumeData;

  if (!jobDescription || typeof resumeData !== "object" || resumeData === null) {
    res.status(400).json({
      success: false,
      message: "Both resumeData and jobDescription are required.",
    });
    return;
  }

  try {
    const result = await matchResume(resumeData, jobDescription);
    res.status(200).json({ success: true, data: result.data });
  } catch (error) {
    fail(res, error, "Unable to match the resume.");
  }
};
