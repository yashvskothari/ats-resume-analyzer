import dotenv from "dotenv";

dotenv.config();

const requiredVariables = ["PORT", "CLIENT_URL", "AI_ENGINE_URL", "JWT_SECRET"];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing environment variable: ${variable}`);
  }
}

if ((process.env.JWT_SECRET as string).length < 16) {
  throw new Error("JWT_SECRET must be at least 16 characters long.");
}

export const env = {
  PORT: Number(process.env.PORT),
  CLIENT_URL: process.env.CLIENT_URL!,
  AI_ENGINE_URL: process.env.AI_ENGINE_URL!,
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  // Optional. Without it the API falls back to a non-persistent in-memory
  // store (development / tests only).
  DATABASE_URL: process.env.DATABASE_URL || "",
  NODE_ENV: process.env.NODE_ENV || "development",
};
