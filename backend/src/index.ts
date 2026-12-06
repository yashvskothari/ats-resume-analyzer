import express from "express";
import cors from "cors";

import { env } from "./config/env";
import healthRoutes from "./routes/health.routes";
import resumeRoutes from "./routes/resume.routes";

const app = express();

// Middleware
app.use(
  cors({
    origin: env.CLIENT_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use("/api/health", healthRoutes);
app.use("/api/v1/resume", resumeRoutes);

// Root route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to ATS.Lens API",
  });
});

// Start server
app.listen(env.PORT, () => {
  console.log("--------------------------------------");
  console.log("       ATS.Lens Backend Started       ");
  console.log("--------------------------------------");
  console.log(`Server: http://localhost:${env.PORT}`);
  console.log(`Health: http://localhost:${env.PORT}/api/health`);
  console.log(`Resume: http://localhost:${env.PORT}/api/v1/resume/parse`);
  console.log(`Environment: ${env.NODE_ENV}`);
  console.log("--------------------------------------");
});