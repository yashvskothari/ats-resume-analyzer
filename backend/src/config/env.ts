import dotenv from "dotenv";

dotenv.config();

const requiredVariables = ["PORT", "CLIENT_URL", "AI_ENGINE_URL"];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing environment variable: ${variable}`);
  }
}

export const env = {
  PORT: Number(process.env.PORT),
  CLIENT_URL: process.env.CLIENT_URL!,
  AI_ENGINE_URL: process.env.AI_ENGINE_URL!,
  NODE_ENV: process.env.NODE_ENV || "development",
};