import { api } from "./api";
import type { HistoryEntry, HistorySummary } from "../types/analysis";

export async function fetchRemoteHistory(): Promise<HistorySummary[]> {
  const { data } = await api.get("/api/v1/analyses");
  return data.data;
}

export async function fetchRemoteAnalysis(id: string): Promise<HistoryEntry> {
  const { data } = await api.get(`/api/v1/analyses/${encodeURIComponent(id)}`);
  return data.data;
}

export async function deleteRemoteAnalysis(id: string): Promise<void> {
  await api.delete(`/api/v1/analyses/${encodeURIComponent(id)}`);
}

export async function clearRemoteHistory(): Promise<void> {
  await api.delete("/api/v1/analyses");
}
