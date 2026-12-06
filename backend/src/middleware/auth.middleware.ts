import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

declare module "express-serve-static-core" {
  interface Request {
    userId?: string;
  }
}

function readToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  return header.slice(7).trim() || null;
}

function verify(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function signToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

/** Rejects the request unless it carries a valid bearer token. */
export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  const token = readToken(req);
  const userId = token ? verify(token) : null;
  if (!userId) {
    res.status(401).json({ success: false, message: "Please sign in to continue." });
    return;
  }
  req.userId = userId;
  next();
};

/** Attaches req.userId when a valid token is present; never rejects. */
export const optionalAuth = (req: Request, _res: Response, next: NextFunction): void => {
  const token = readToken(req);
  const userId = token ? verify(token) : null;
  if (userId) req.userId = userId;
  next();
};
