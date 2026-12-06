import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { signToken } from "../middleware/auth.middleware";
import { getStore } from "../store";
import { DuplicateEmailError, UserRecord } from "../store/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A real hash so login does the same work whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

const publicUser = (user: UserRecord) => ({ id: user.id, email: user.email, name: user.name });

function readCredentials(body: unknown) {
  const { email, password, name } = (body ?? {}) as Record<string, unknown>;
  return {
    email: typeof email === "string" ? email.trim().toLowerCase() : "",
    password: typeof password === "string" ? password : "",
    name: typeof name === "string" && name.trim() ? name.trim().slice(0, 80) : null,
  };
}

export const register = async (req: Request, res: Response) => {
  const { email, password, name } = readCredentials(req.body);

  if (!EMAIL_RE.test(email) || email.length > 254) {
    res.status(400).json({ success: false, message: "Enter a valid email address." });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ success: false, message: "Password must be 8 to 128 characters." });
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await getStore().createUser({ email, passwordHash, name });
    res.status(201).json({ success: true, data: { token: signToken(user.id), user: publicUser(user) } });
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      res.status(409).json({ success: false, message: "An account with this email already exists." });
      return;
    }
    console.error("Register failed:", error instanceof Error ? error.name : "unknown");
    res.status(500).json({ success: false, message: "Unable to create the account." });
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = readCredentials(req.body);

  try {
    const user = email ? await getStore().findUserByEmail(email) : null;
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      res.status(401).json({ success: false, message: "Incorrect email or password." });
      return;
    }
    res.json({ success: true, data: { token: signToken(user.id), user: publicUser(user) } });
  } catch (error) {
    console.error("Login failed:", error instanceof Error ? error.name : "unknown");
    res.status(500).json({ success: false, message: "Unable to sign in." });
  }
};

export const me = async (req: Request, res: Response) => {
  const user = await getStore().findUserById(req.userId as string);
  if (!user) {
    res.status(401).json({ success: false, message: "Please sign in to continue." });
    return;
  }
  res.json({ success: true, data: { user: publicUser(user) } });
};
