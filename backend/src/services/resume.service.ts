import { env } from "../config/env";

export const parseResume = async (
  file: Express.Multer.File
) => {
  const formData = new FormData();

  const resumeBlob = new Blob(
    [new Uint8Array(file.buffer)],
    { type: file.mimetype }
  );

  // FastAPI expects the uploaded file under the field name "file".
  formData.append("file", resumeBlob, file.originalname);

  const response = await fetch(
    `${env.AI_ENGINE_URL}/api/v1/resume/parse`,
    {
      method: "POST",
      body: formData,
    }
  );

  const responseText = await response.text();

  let result: unknown;

  try {
    result = JSON.parse(responseText);
  } catch {
    result = { message: responseText };
  }

  if (!response.ok) {
    throw new Error(
      `AI Engine Error (${response.status}): ${responseText}`
    );
  }

  return result;
};