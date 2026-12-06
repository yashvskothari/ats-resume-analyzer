import { env } from "../config/env";

export class AiEngineError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 60_000;

async function request(path: string, init: RequestInit): Promise<any> {
  let response: Response;

  try {
    response = await fetch(`${env.AI_ENGINE_URL}${path}`, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AiEngineError(
      "The AI engine is unreachable. Make sure the Python service is running.",
      503
    );
  }

  const text = await response.text();
  let body: any;

  try {
    body = JSON.parse(text);
  } catch {
    body = { detail: text };
  }

  if (!response.ok) {
    // FastAPI reports errors as { detail: "..." }
    const detail =
      typeof body?.detail === "string"
        ? body.detail
        : "The AI engine rejected the request.";
    throw new AiEngineError(detail, response.status);
  }

  return body;
}

const jsonPost = (path: string, payload: unknown) =>
  request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const analyzeJobDescription = (jobDescription: string) =>
  jsonPost("/api/v1/job/analyze", { job_description: jobDescription });

export const matchResume = (
  resumeData: unknown,
  jobDescription: string
) =>
  jsonPost("/api/v1/match", {
    resume_data: resumeData,
    job_description: jobDescription,
  });

export const analyzeResumeAgainstJob = (
  file: Express.Multer.File,
  jobDescription: string
) => {
  const formData = new FormData();

  formData.append(
    "file",
    new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
    file.originalname
  );
  formData.append("job_description", jobDescription);

  return request("/api/v1/analyze", { method: "POST", body: formData });
};

export const getAiEngineHealth = async () => {
  try {
    await request("/api/v1/health", { method: "GET" });
    return "healthy";
  } catch {
    return "unreachable";
  }
};
