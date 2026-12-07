export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  name: string | null;
  avatarData?: string | null;
  createdAt: Date;
}

export interface AnalysisRecord {
  id: string;
  userId: string;
  filename: string;
  jobTitle: string;
  jobDescription: string;
  score: number;
  data: unknown;
  createdAt: Date;
}

export type AnalysisSummary = Omit<AnalysisRecord, "data" | "jobDescription" | "userId">;

export interface NewAnalysis {
  userId: string;
  filename: string;
  jobTitle: string;
  jobDescription: string;
  score: number;
  data: unknown;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface Store {
  readonly kind: "memory" | "prisma";
  createUser(input: { email: string; passwordHash: string; name: string | null }): Promise<UserRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  updateUser(id: string, input: { name?: string | null; avatarData?: string | null; passwordHash?: string }): Promise<UserRecord>;
  createNotification(input: { userId: string; type: string; title: string; message: string; link?: string | null }): Promise<NotificationRecord>;
  listNotifications(userId: string): Promise<NotificationRecord[]>;
  markNotificationRead(userId: string, id: string): Promise<boolean>;
  markAllNotificationsRead(userId: string): Promise<number>;
  createAnalysis(input: NewAnalysis): Promise<AnalysisRecord>;
  listAnalyses(userId: string): Promise<AnalysisSummary[]>;
  getAnalysis(userId: string, id: string): Promise<AnalysisRecord | null>;
  deleteAnalysis(userId: string, id: string): Promise<boolean>;
  deleteAllAnalyses(userId: string): Promise<number>;
}

/** Thrown when an email address is already registered. */
export class DuplicateEmailError extends Error {}
