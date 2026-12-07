import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { signToken } from "../middleware/auth.middleware";
import { getStore } from "../store";
import { DuplicateEmailError, UserRecord } from "../store/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A real hash so login does the same work whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

const publicUser = (user: UserRecord) => ({ id: user.id, email: user.email, name: user.name, avatarData: user.avatarData ?? null });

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
    try {
      await getStore().createNotification({ userId: user.id, type: "account", title: "Welcome to ATS-Lens", message: "Your account is ready. You can now save and revisit your resume analyses.", link: "/settings" });
    } catch { /* account creation should not depend on notification delivery */ }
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
    try {
      await getStore().createNotification({ userId: user.id, type: "security", title: "New sign-in", message: "Your ATS-Lens account was signed in successfully.", link: "/settings" });
    } catch { /* sign-in should not depend on notification delivery */ }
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


export const updateProfile = async (req: Request, res: Response) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : undefined;
  const avatarData = req.body?.avatarData;
  if (name === undefined && avatarData === undefined) {
    res.status(400).json({ success: false, message: "Provide a name or profile picture." });
    return;
  }
  if (avatarData !== undefined && avatarData !== null &&
      (typeof avatarData !== "string" || !/^data:image\/(png|jpeg|webp);base64,/.test(avatarData) || avatarData.length > 1_500_000)) {
    res.status(400).json({ success: false, message: "Use a PNG, JPG or WEBP image under 1 MB." });
    return;
  }
  try {
    const user = await getStore().updateUser(req.userId as string, {
      ...(name !== undefined ? { name: name || null } : {}),
      ...(avatarData !== undefined ? { avatarData } : {}),
    });
    try {
      await getStore().createNotification({ userId: user.id, type: "profile", title: "Profile updated", message: "Your account profile was updated.", link: "/settings" });
    } catch { /* profile update should not depend on notification delivery */ }
    res.json({ success: true, data: { user: publicUser(user) } });
  } catch {
    res.status(500).json({ success: false, message: "Unable to update your profile." });
  }
};

export const changePassword = async (req: Request, res: Response) => {
  const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
  const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
  if (newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ success: false, message: "New password must be 8 to 128 characters." });
    return;
  }
  try {
    const store = getStore();
    const user = await store.findUserById(req.userId as string);
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      res.status(400).json({ success: false, message: "Current password is incorrect." });
      return;
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await store.updateUser(user.id, { passwordHash });
    try {
      await store.createNotification({ userId: user.id, type: "security", title: "Password changed", message: "Your account password was changed successfully.", link: "/settings" });
    } catch { /* password update should not depend on notification delivery */ }
    res.json({ success: true, message: "Password updated successfully." });
  } catch {
    res.status(500).json({ success: false, message: "Unable to change your password." });
  }
};
