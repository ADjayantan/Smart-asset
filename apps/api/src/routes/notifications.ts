import { Router } from "express";
import type { AppNotification, IssueReport } from "@asset-monitor/shared";
import { issueReports, notifications } from "../data/demo-data.js";
import { findAsset } from "../services/asset-service.js";

export const notificationsRouter = Router();

function reportNotification(report: IssueReport): AppNotification {
  const asset = findAsset(report.assetId);
  return {
    id: `REPORT:${report.id}`,
    assetId: report.assetId,
    title: report.source === "public_qr" ? "New QR issue report" : "Issue reported by admin",
    message: `${asset?.name ?? report.assetId}: ${report.description}`,
    severity: report.priority === "high" ? "critical" : report.priority === "medium" ? "warning" : "info",
    createdAt: report.createdAt,
    read: report.read
  };
}

notificationsRouter.get("/", (_request, response) => {
  response.json([...issueReports.map(reportNotification), ...notifications]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

notificationsRouter.patch("/:notificationId/read", (request, response) => {
  if (request.params.notificationId.startsWith("REPORT:")) {
    const report = issueReports.find((item) => item.id === request.params.notificationId.slice("REPORT:".length));
    if (!report) {
      response.status(404).json({ message: "Notification not found" });
      return;
    }
    report.read = true;
    response.json(reportNotification(report));
    return;
  }
  const notification = notifications.find((item) => item.id === request.params.notificationId);
  if (!notification) {
    response.status(404).json({ message: "Notification not found" });
    return;
  }
  notification.read = true;
  response.json(notification);
});
