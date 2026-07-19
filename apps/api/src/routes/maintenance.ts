import { Router } from "express";
import type { MaintenancePriority, MaintenanceStatus } from "@asset-monitor/shared";
import {
  findMaintenanceTask,
  getMaintenanceSummary,
  listMaintenanceTasks
} from "../services/maintenance-service.js";

export const maintenanceRouter = Router();

const maintenanceStatuses: MaintenanceStatus[] = ["scheduled", "in_progress", "overdue", "completed"];
const maintenancePriorities: MaintenancePriority[] = ["low", "medium", "high", "critical"];

function parsePositiveInteger(value: unknown, fallback: number) {
  const parsed = typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

function parseStatus(value: unknown): MaintenanceStatus | undefined {
  return typeof value === "string" && maintenanceStatuses.includes(value as MaintenanceStatus)
    ? value as MaintenanceStatus
    : undefined;
}

function parsePriority(value: unknown): MaintenancePriority | undefined {
  return typeof value === "string" && maintenancePriorities.includes(value as MaintenancePriority)
    ? value as MaintenancePriority
    : undefined;
}

maintenanceRouter.get("/summary", (_request, response) => {
  response.json(getMaintenanceSummary());
});

maintenanceRouter.get("/", (request, response) => {
  response.json(listMaintenanceTasks({
    search: typeof request.query.search === "string" ? request.query.search : undefined,
    status: parseStatus(request.query.status),
    priority: parsePriority(request.query.priority),
    department: typeof request.query.department === "string" ? request.query.department : undefined,
    assetId: typeof request.query.assetId === "string" ? request.query.assetId : undefined,
    page: parsePositiveInteger(request.query.page, 1),
    pageSize: parsePositiveInteger(request.query.pageSize, 20)
  }));
});

maintenanceRouter.get("/:taskId", (request, response) => {
  const task = findMaintenanceTask(request.params.taskId);
  if (!task) {
    response.status(404).json({ message: "Maintenance task not found" });
    return;
  }
  response.json(task);
});
