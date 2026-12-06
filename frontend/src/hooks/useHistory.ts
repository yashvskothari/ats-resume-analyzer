import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { AnalysisData, HistoryEntry, HistorySummary } from "../types/analysis";
import { useAuth } from "../auth/authStore";
import {
  clearRemoteHistory,
  deleteRemoteAnalysis,
  fetchRemoteAnalysis,
  fetchRemoteHistory,
} from "../services/historyService";

/* ------------------------------------------------------------------ *
 * Local history (browser). Used when signed out, and as the offline
 * fallback when the server cannot be reached or could not save.
 * ------------------------------------------------------------------ */

const KEY = "ats-lens:history";
const MAX_ENTRIES = 50;
const listeners = new Set<() => void>();
let cache: string | null = null;
let parsed: HistoryEntry[] = [];

function read(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY) ?? "[]";
    if (raw !== cache) {
      cache = raw;
      parsed = JSON.parse(raw) as HistoryEntry[];
    }
  } catch {
    parsed = [];
  }
  return parsed;
}

function write(entries: HistoryEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    /* storage full or blocked: keep working without persistence */
  }
  listeners.forEach((l) => l());
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};

/** Derive a short title from the first line of a job description. */
export function guessJobTitle(jd: string): string {
  const first = jd.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return first.length > 0 && first.length <= 70 ? first : "Untitled role";
}

export function saveAnalysis(
  filename: string,
  jobDescription: string,
  data: AnalysisData
): HistoryEntry {
  const entry: HistoryEntry = {
    id: crypto.randomUUID(),
    filename,
    jobTitle: guessJobTitle(jobDescription),
    createdAt: new Date().toISOString(),
    score: data.score.ats_score,
    data,
    jobDescription,
  };
  write([entry, ...read()]);
  return entry;
}

/* ------------------------------------------------------------------ *
 * Server history (signed-in users).
 * ------------------------------------------------------------------ */

type RemoteStatus = "idle" | "loading" | "ready" | "error";
interface RemoteState {
  status: RemoteStatus;
  entries: HistorySummary[];
}

const remoteListeners = new Set<() => void>();
let remote: RemoteState = { status: "idle", entries: [] };

function setRemote(next: RemoteState) {
  remote = next;
  remoteListeners.forEach((l) => l());
}

const subscribeRemote = (cb: () => void) => {
  remoteListeners.add(cb);
  return () => {
    remoteListeners.delete(cb);
  };
};

export async function refreshRemoteHistory(): Promise<void> {
  setRemote({ ...remote, status: "loading" });
  try {
    setRemote({ status: "ready", entries: await fetchRemoteHistory() });
  } catch {
    setRemote({ status: "error", entries: remote.entries });
  }
}

export function resetRemoteHistory() {
  setRemote({ status: "idle", entries: [] });
}

/* ------------------------------------------------------------------ *
 * Hooks
 * ------------------------------------------------------------------ */

export function useHistory() {
  const auth = useAuth();
  const signedIn = auth.status === "signedIn";
  const local = useSyncExternalStore(subscribe, read, () => []);
  const server = useSyncExternalStore(subscribeRemote, () => remote, () => remote);

  useEffect(() => {
    if (signedIn && server.status === "idle") void refreshRemoteHistory();
    if (!signedIn && server.status !== "idle") resetRemoteHistory();
  }, [signedIn, server.status]);

  // Signed in and the server answered: show the account's analyses.
  // Otherwise (signed out, still loading, or unreachable) use local history.
  const useServer = signedIn && server.status === "ready";
  const entries: HistorySummary[] = useServer ? server.entries : local;

  const remove = useCallback(
    async (id: string) => {
      if (useServer) {
        await deleteRemoteAnalysis(id);
        await refreshRemoteHistory();
      } else {
        write(read().filter((e) => e.id !== id));
      }
    },
    [useServer]
  );

  const clear = useCallback(async () => {
    if (useServer) {
      await clearRemoteHistory();
      await refreshRemoteHistory();
    } else {
      write([]);
    }
  }, [useServer]);

  return {
    entries,
    remove,
    clear,
    source: (useServer ? "server" : "local") as "server" | "local",
    loading: signedIn && (server.status === "idle" || server.status === "loading"),
    /** Signed in, but the server could not be reached: showing browser history. */
    offline: signedIn && server.status === "error",
  };
}

/** Load one full analysis: browser copy first, then the server. */
export function useAnalysis(id: string | undefined) {
  const auth = useAuth();
  const local = useSyncExternalStore(subscribe, read, () => []);
  const localEntry = local.find((e) => e.id === id);
  const [fetched, setFetched] = useState<{ id: string; entry: HistoryEntry | null } | null>(null);

  const needsFetch = !localEntry && !!id && auth.status === "signedIn";

  useEffect(() => {
    if (!needsFetch || !id) return;
    let cancelled = false;
    fetchRemoteAnalysis(id)
      .then((entry) => !cancelled && setFetched({ id, entry }))
      .catch(() => !cancelled && setFetched({ id, entry: null }));
    return () => {
      cancelled = true;
    };
  }, [needsFetch, id]);

  if (localEntry) return { entry: localEntry, loading: false };
  if (auth.status === "loading") return { entry: null, loading: true };
  if (needsFetch && fetched?.id !== id) return { entry: null, loading: true };
  return { entry: fetched && fetched.id === id ? fetched.entry : null, loading: false };
}
