import { randomUUID } from "node:crypto";
import {
  AnalysisRecord,
  AnalysisSummary,
  DuplicateEmailError,
  NewAnalysis,
  Store,
  UserRecord,
  NotificationRecord,
} from "./types";

/** Non-persistent store used when DATABASE_URL is not configured. */
export class MemoryStore implements Store {
  readonly kind = "memory" as const;
  private users = new Map<string, UserRecord>();
  private analyses = new Map<string, AnalysisRecord>();
  private notifications = new Map<string, NotificationRecord>();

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

  async updateUser(id: string, input: { name?: string | null; avatarData?: string | null; passwordHash?: string }) {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    const updated = { ...user, ...input };
    this.users.set(id, updated);
    return updated;
  }

  async createNotification(input: { userId: string; type: string; title: string; message: string; link?: string | null }) {
    const record: NotificationRecord = { id: randomUUID(), ...input, link: input.link ?? null, readAt: null, createdAt: new Date() };
    this.notifications.set(record.id, record);
    return record;
  }

  async listNotifications(userId: string) {
    return [...this.notifications.values()].filter(n => n.userId === userId).sort((a,b) => b.createdAt.getTime()-a.createdAt.getTime()).slice(0,100);
  }

  async markNotificationRead(userId: string, id: string) {
    const n = this.notifications.get(id);
    if (!n || n.userId !== userId) return false;
    this.notifications.set(id, { ...n, readAt: n.readAt ?? new Date() });
    return true;
  }

  async markAllNotificationsRead(userId: string) {
    let count = 0;
    for (const [id,n] of this.notifications) if (n.userId === userId && !n.readAt) {
      this.notifications.set(id, { ...n, readAt: new Date() }); count++;
    }
    return count;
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
