import { Router } from "express";
import { analyzeResume } from "../controllers/resume.controller";
import { uploadResume } from "../middleware/upload.middleware";

const router = Router();

router.post(
  "/parse",
  uploadResume.single("file"),
  analyzeResume
);

export default router;