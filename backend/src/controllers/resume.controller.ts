import { Request, Response } from "express";
import { parseResume } from "../services/resume.service";

export const analyzeResume = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Please upload a resume file.",
      });
      return;
    }

    const result = await parseResume(req.file);

    res.status(200).json({
      success: true,
      message: "Resume parsed successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Resume parsing error:", error);

    res.status(502).json({
      success: false,
      message: "Unable to process the resume through the AI engine.",
      error:
        error instanceof Error
          ? error.message
          : "Unknown error occurred.",
    });
  }
};