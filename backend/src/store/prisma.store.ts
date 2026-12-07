/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  AnalysisRecord,
  AnalysisSummary,
  DuplicateEmailError,
  NewAnalysis,
  Store,
  UserRecord,
  NotificationRecord,
} from "./types";

/**
 * PostgreSQL store backed by Prisma.
 *
 * The client is required lazily so the API still starts (with the in-memory
 * store) on machines where `prisma generate` has not been run.
 * Setup: `npx prisma generate && npx prisma migrate deploy`.
 */
export class PrismaStore implements Store {
  readonly kind = "prisma" as const;
  private prisma: any;

  constructor(databaseUrl: string) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaClient } = require("@prisma/client");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaPg } = require("@prisma/adapter-pg");
    this.prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  }

  async createUser(input: { email: string; passwordHash: string; name: string | null }) {
    try {
      return (await this.prisma.user.create({ data: input })) as UserRecord;
    } catch (error: any) {
      if (error?.code === "P2002") throw new DuplicateEmailError();
      throw error;
    }
  }

  findUserByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } }) as Promise<UserRecord | null>;
  }

  findUserById(id: string) {
    return this.prisma.user.findUnique({ where: { id } }) as Promise<UserRecord | null>;
  }

  updateUser(id: string, input: { name?: string | null; avatarData?: string | null; passwordHash?: string }) {
    return this.prisma.user.update({ where: { id }, data: input }) as Promise<UserRecord>;
  }

  createNotification(input: { userId: string; type: string; title: string; message: string; link?: string | null }) {
    return this.prisma.notification.create({ data: input }) as Promise<NotificationRecord>;
  }

  listNotifications(userId: string) {
    return this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100 }) as Promise<NotificationRecord[]>;
  }

  async markNotificationRead(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: new Date() } });
    return result.count > 0;
  }

  async markAllNotificationsRead(userId: string) {
    const result = await this.prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
    return result.count as number;
  }

  createAnalysis(input: NewAnalysis) {
    return this.prisma.analysis.create({ data: input }) as Promise<AnalysisRecord>;
  }

  listAnalyses(userId: string) {
    return this.prisma.analysis.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, filename: true, jobTitle: true, score: true, createdAt: true },
    }) as Promise<AnalysisSummary[]>;
  }

  getAnalysis(userId: string, id: string) {
    return this.prisma.analysis.findFirst({ where: { id, userId } }) as Promise<AnalysisRecord | null>;
  }

  async deleteAnalysis(userId: string, id: string) {
    const result = await this.prisma.analysis.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  async deleteAllAnalyses(userId: string) {
    const result = await this.prisma.analysis.deleteMany({ where: { userId } });
    return result.count as number;
  }
}
