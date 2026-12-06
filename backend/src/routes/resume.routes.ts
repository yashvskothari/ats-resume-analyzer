import { Router } from "express";
import { analyzeResume } from "../controllers/resume.controller";
import { uploadResume, validateResumeSignature } from "../middleware/upload.middleware";

const router = Router();

router.post(
  "/parse",
  uploadResume.single("file"),
  validateResumeSignature,
  analyzeResume
);

export default router;