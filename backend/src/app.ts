import express, { NextFunction, Request, Response } from "express";
import multer from "multer";
import cors from "cors";

import { env } from "./config/env";
import healthRoutes from "./routes/health.routes";
import resumeRoutes from "./routes/resume.routes";
import analysisRoutes from "./routes/analysis.routes";
import authRoutes from "./routes/auth.routes";
import historyRoutes from "./routes/history.routes";
import notificationRoutes from "./routes/notification.routes";
import rateLimit from "express-rate-limit";

export const app = express();

// Middleware
app.use(
  cors({
    origin: env.CLIENT_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use("/api/health", healthRoutes);
app.use("/api/v1/resume", resumeRoutes);
app.use(
  "/api/v1/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.NODE_ENV === "test",
    message: { success: false, message: "Too many attempts. Try again later." },
  }),
  authRoutes
);
app.use("/api/v1/analyses", historyRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1", analysisRoutes);

// Root route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to ATS.Lens API",
  });
});

// Upload / generic error handler (multer limits, file type filter)
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "File size must not exceed 10 MB."
        : error.message;
    res.status(400).json({ success: false, message });
    return;
  }

  if (error instanceof Error && /resume files are allowed/.test(error.message)) {
    res.status(400).json({ success: false, message: error.message });
    return;
  }

  console.error("Unhandled error:", error instanceof Error ? error.name : "unknown");
  res.status(500).json({ success: false, message: "Internal server error." });
});

export default app;
