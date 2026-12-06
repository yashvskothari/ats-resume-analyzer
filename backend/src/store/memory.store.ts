import { randomUUID } from "node:crypto";
import {
  AnalysisRecord,
  AnalysisSummary,
  DuplicateEmailError,
  NewAnalysis,
  Store,
  UserRecord,
} from "./types";

/** Non-persistent store used when DATABASE_URL is not configured. */
export class MemoryStore implements Store {
  readonly kind = "memory" as const;
  private users = new Map<string, UserRecord>();
  private analyses = new Map<string, AnalysisRecord>();

  async createUser(input: { email: string; passwordHash: string; name: string | null }) {
    if ([...this.users.values()].some((u) => u.email === input.email)) {
      throw new DuplicateEmailError();
    }
    const user: UserRecord = { id: randomUUID(), createdAt: new Date(), ...input };
    this.users.set(user.id, user);
    return user;
  }

  async findUserByEmail(email: string) {
    return [...this.users.values()].find((u) => u.email === email) ?? null;
  }

  async findUserById(id: string) {
    return this.users.get(id) ?? null;
  }

  async createAnalysis(input: NewAnalysis) {
    const record: AnalysisRecord = { id: randomUUID(), createdAt: new Date(), ...input };
    this.analyses.set(record.id, record);
    return record;
  }

  async listAnalyses(userId: string): Promise<AnalysisSummary[]> {
    return [...this.analyses.values()]
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map(({ id, filename, jobTitle, score, createdAt }) => ({ id, filename, jobTitle, score, createdAt }));
  }

  async getAnalysis(userId: string, id: string) {
    const record = this.analyses.get(id);
    return record && record.userId === userId ? record : null;
  }

  async deleteAnalysis(userId: string, id: string) {
    const record = this.analyses.get(id);
    if (!record || record.userId !== userId) return false;
    return this.analyses.delete(id);
  }

  async deleteAllAnalyses(userId: string) {
    let count = 0;
    for (const [id, record] of this.analyses) {
      if (record.userId === userId) {
        this.analyses.delete(id);
        count += 1;
      }
    }
    return count;
  }
}
