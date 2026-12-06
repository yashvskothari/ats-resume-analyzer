import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      PORT: "5055",
      CLIENT_URL: "http://localhost:5173",
      AI_ENGINE_URL: "http://127.0.0.1:9",
      JWT_SECRET: "test-secret-test-secret-123456",
      DATABASE_URL: "",
    },
  },
});
