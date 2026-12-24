import type { AuthenticatedRequestHandler } from "../utils/jwt";
import {
  getNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationStatusValue,
} from "./db.utils";

export const getNotifications: AuthenticatedRequestHandler = async (req, res) => {
  try {
    const user = res.locals.user;
    const rawStatus = req.query.status;
    const status: NotificationStatusValue | undefined =
      rawStatus === "unread" || rawStatus === "read" ? rawStatus : undefined;

    const notifications = await getNotificationsForUser(user.userId, status);
    return res.status(200).json({ message: "ok", data: notifications });
  } catch (error) {
    console.log("Error : ", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const markNotificationAsRead: AuthenticatedRequestHandler = async (
  req,
  res
) => {
  try {
    const user = res.locals.user;
    const notificationId = Number(req.params.id);
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      return res.status(400).json({ error: "Invalid notification id" });
    }

    await markNotificationRead(notificationId, user.userId);
    return res.status(200).json({ message: "ok" });
  } catch (error) {
    console.log("Error : ", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const markAllNotificationsAsRead: AuthenticatedRequestHandler = async (
  _req,
  res
) => {
  try {
    const user = res.locals.user;
    await markAllNotificationsRead(user.userId);
    return res.status(200).json({ message: "ok" });
  } catch (error) {
    console.log("Error : ", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};
