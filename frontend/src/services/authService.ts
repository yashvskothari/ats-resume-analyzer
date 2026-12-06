import { api } from "./api";
import type { AuthUser } from "../types/analysis";

interface AuthResponse {
  token: string;
  user: AuthUser;
}

export async function registerUser(input: {
  email: string;
  password: string;
  name?: string;
}): Promise<AuthResponse> {
  const { data } = await api.post("/api/v1/auth/register", input);
  return data.data;
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const { data } = await api.post("/api/v1/auth/login", input);
  return data.data;
}

export async function fetchMe(): Promise<AuthUser> {
  const { data } = await api.get("/api/v1/auth/me");
  return data.data.user;
}
