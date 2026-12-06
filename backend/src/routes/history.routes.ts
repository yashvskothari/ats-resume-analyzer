import { Router } from "express";
import {
  deleteAllAnalyses,
  deleteAnalysis,
  getAnalysis,
  listAnalyses,
} from "../controllers/history.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuth);
router.get("/", listAnalyses);
router.delete("/", deleteAllAnalyses);
router.get("/:id", getAnalysis);
router.delete("/:id", deleteAnalysis);

export default router;
