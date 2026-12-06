import { Router } from "express";
import {
  analyzeFull,
  analyzeJob,
  matchResumeToJob,
} from "../controllers/analysis.controller";
import { optionalAuth } from "../middleware/auth.middleware";
import { uploadResume, validateResumeSignature } from "../middleware/upload.middleware";

const router = Router();

router.post("/analyze", optionalAuth, uploadResume.single("file"), validateResumeSignature, analyzeFull);
router.post("/job/analyze", analyzeJob);
router.post("/match", matchResumeToJob);

export default router;
