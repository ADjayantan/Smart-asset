import { Router } from "express";
import { notifications } from "../data/demo-data.js";

export const notificationsRouter = Router();

notificationsRouter.get("/", (_request, response) => {
  response.json([...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

notificationsRouter.patch("/:notificationId/read", (request, response) => {
  const notification = notifications.find((item) => item.id === request.params.notificationId);
  if (!notification) {
    response.status(404).json({ message: "Notification not found" });
    return;
  }
  notification.read = true;
  response.json(notification);
});
