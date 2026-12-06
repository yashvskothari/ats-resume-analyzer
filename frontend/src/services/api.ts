import axios, { AxiosError } from "axios";

export const API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export const TOKEN_KEY = "ats-lens:token";

export const api = axios.create({
  baseURL: API_URL,
  timeout: 90_000,
});

// Attach the JWT (if any) to every request.
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {
    /* storage blocked: continue anonymously */
  }
  return config;
});

/** Turn any axios failure into a user-readable message. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<{ message?: string }>;
    if (!err.response) {
      return "Unable to reach the backend. Make sure the Node.js and Python servers are running.";
    }
    return err.response.data?.message || "The request failed. Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
