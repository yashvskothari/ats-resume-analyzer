import { useSyncExternalStore } from "react";
import { TOKEN_KEY, getErrorMessage } from "../services/api";
import { fetchMe, loginUser, registerUser } from "../services/authService";
import type { AuthUser } from "../types/analysis";

type Status = "loading" | "signedOut" | "signedIn";

interface AuthState {
  status: Status;
  user: AuthUser | null;
}

const listeners = new Set<() => void>();
const hasToken = () => {
  try {
    return !!localStorage.getItem(TOKEN_KEY);
  } catch {
    return false;
  }
};

let state: AuthState = { status: hasToken() ? "loading" : "signedOut", user: null };

function set(next: AuthState) {
  state = next;
  listeners.forEach((l) => l());
}

function saveToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage blocked: session lasts until reload */
  }
}

/** Validate a stored token once at startup. */
if (state.status === "loading") {
  fetchMe()
    .then((user) => set({ status: "signedIn", user }))
    .catch((error) => {
      // Only a rejected token ends the session; an offline backend keeps it.
      const rejected = (error as { response?: { status?: number } })?.response?.status === 401;
      if (rejected) saveToken(null);
      set({ status: rejected ? "signedOut" : "signedIn", user: null });
    });
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useAuth() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

async function finish(result: { token: string; user: AuthUser }) {
  saveToken(result.token);
  set({ status: "signedIn", user: result.user });
}

export async function signIn(email: string, password: string): Promise<string | null> {
  try {
    await finish(await loginUser({ email, password }));
    return null;
  } catch (error) {
    return getErrorMessage(error);
  }
}

export async function signUp(email: string, password: string, name: string): Promise<string | null> {
  try {
    await finish(await registerUser({ email, password, name: name || undefined }));
    return null;
  } catch (error) {
    return getErrorMessage(error);
  }
}

export function signOut() {
  saveToken(null);
  set({ status: "signedOut", user: null });
}

export function updateAuthUser(user: AuthUser) {
  if (state.status === "signedIn") set({ ...state, user });
}
