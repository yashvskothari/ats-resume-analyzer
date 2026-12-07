import type { Request, Response } from "express";
import { getStore } from "../store";

export const listNotifications = async (req: Request, res: Response) => {
  const items = await getStore().listNotifications(req.userId as string);
  res.json({ success: true, data: items.map(n => ({
    id: n.id, type: n.type, title: n.title, message: n.message, link: n.link,
    read: Boolean(n.readAt), createdAt: n.createdAt.toISOString(),
  })) });
};

export const markNotificationRead = async (req: Request, res: Response) => {
  const updated = await getStore().markNotificationRead(req.userId as string, String(req.params.id));
  if (!updated) {
    // A notification may already be read; confirm that it belongs to this user.
    const items = await getStore().listNotifications(req.userId as string);
    if (!items.some(n => n.id === String(req.params.id))) {
      res.status(404).json({ success: false, message: "Notification not found." }); return;
    }
  }
  res.json({ success: true });
};

export const markAllNotificationsRead = async (req: Request, res: Response) => {
  const updated = await getStore().markAllNotificationsRead(req.userId as string);
  res.json({ success: true, data: { updated } });
};
