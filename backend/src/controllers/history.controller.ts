import type { Request, Response } from "express";
import { getStore } from "../store";

const present = (a: { id: string; filename: string; jobTitle: string; score: number; createdAt: Date }) => ({
  id: a.id,
  filename: a.filename,
  jobTitle: a.jobTitle,
  score: a.score,
  createdAt: a.createdAt.toISOString(),
});

export const listAnalyses = async (req: Request, res: Response) => {
  const items = await getStore().listAnalyses(req.userId as string);
  res.json({ success: true, data: items.map(present) });
};

export const getAnalysis = async (req: Request, res: Response) => {
  const record = await getStore().getAnalysis(req.userId as string, String(req.params.id));
  if (!record) {
    res.status(404).json({ success: false, message: "Analysis not found." });
    return;
  }
  res.json({
    success: true,
    data: { ...present(record), jobDescription: record.jobDescription, data: record.data },
  });
};

export const deleteAnalysis = async (req: Request, res: Response) => {
  const removed = await getStore().deleteAnalysis(req.userId as string, String(req.params.id));
  if (!removed) {
    res.status(404).json({ success: false, message: "Analysis not found." });
    return;
  }
  res.json({ success: true });
};

export const deleteAllAnalyses = async (req: Request, res: Response) => {
  const deleted = await getStore().deleteAllAnalyses(req.userId as string);
  res.json({ success: true, data: { deleted } });
};
