import { Router } from "express";
import { verifyAuthToken } from "../utils/jwt";
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../controllers/notification";

const notificationRouter = Router();

notificationRouter.get("/", verifyAuthToken, getNotifications);
notificationRouter.patch("/read-all", verifyAuthToken, markAllNotificationsAsRead);
notificationRouter.patch("/:id/read", verifyAuthToken, markNotificationAsRead);

export default notificationRouter;
