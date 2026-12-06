import { env } from "../config/env";
import { MemoryStore } from "./memory.store";
import { PrismaStore } from "./prisma.store";
import type { Store } from "./types";

let current: Store | null = null;

export function getStore(): Store {
  if (current) return current;

  if (env.DATABASE_URL) {
    try {
      current = new PrismaStore(env.DATABASE_URL);
      console.log("Store: PostgreSQL (Prisma)");
      return current;
    } catch (error) {
      console.error(
        "Prisma client unavailable (run `npx prisma generate`); using in-memory store.",
        error instanceof Error ? error.name : "unknown"
      );
    }
  } else {
    console.warn("DATABASE_URL not set: using non-persistent in-memory store.");
  }

  current = new MemoryStore();
  return current;
}

/** Tests and tooling can swap the store. */
export function setStore(store: Store): void {
  current = store;
}
