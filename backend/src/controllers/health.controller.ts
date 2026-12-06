import { Request, Response } from "express";

export const getHealth = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: "ATS.Lens backend is running successfully!",
    data: {
      service: "ATS.Lens API",
      status: "healthy",
      timestamp: new Date().toISOString(),
    },
  });
};