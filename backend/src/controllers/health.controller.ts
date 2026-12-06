import { Request, Response } from "express";
import { getAiEngineHealth } from "../services/aiEngine.service";

export const getHealth = async (_req: Request, res: Response): Promise<void> => {
  const aiEngine = await getAiEngineHealth();

  res.status(200).json({
    success: true,
    message: "ATS.Lens backend is running successfully!",
    data: {
      service: "ATS.Lens API",
      status: "healthy",
      aiEngine,
      timestamp: new Date().toISOString(),
    },
  });
};
