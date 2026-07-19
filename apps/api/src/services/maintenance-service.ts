import type {
  MaintenanceListResponse,
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceSummary
} from "@asset-monitor/shared";
import { maintenanceTasks } from "../data/demo-data.js";

export interface MaintenanceQuery {
  search?: string;
  status?: MaintenanceStatus;
  priority?: MaintenancePriority;
  department?: string;
  assetId?: string;
  page?: number;
  pageSize?: number;
}

export function listMaintenanceTasks(query: MaintenanceQuery): MaintenanceListResponse {
  const page = Math.max(query.page ?? 1, 1);
  const pageSize = Math.min(Math.max(query.pageSize ?? 20, 1), 100);
  const search = query.search?.trim().toLowerCase();
  const assetId = query.assetId?.trim().toUpperCase();

  const filtered = maintenanceTasks.filter((task) => {
    const matchesSearch = !search || [
      task.id,
      task.assetId,
      task.assetName,
      task.title,
      task.location,
      task.assignedTechnician
    ].some((value) => value.toLowerCase().includes(search));
    const matchesStatus = !query.status || task.status === query.status;
    const matchesPriority = !query.priority || task.priority === query.priority;
    const matchesDepartment = !query.department || task.department === query.department;
    const matchesAsset = !assetId || task.assetId === assetId;
    return matchesSearch && matchesStatus && matchesPriority && matchesDepartment && matchesAsset;
  });

  filtered.sort((a, b) => {
    const statusRank: Record<MaintenanceStatus, number> = {
      overdue: 0,
      in_progress: 1,
      scheduled: 2,
      completed: 3
    };
    return statusRank[a.status] - statusRank[b.status] || a.dueDate.localeCompare(b.dueDate);
  });

  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize),
    page,
    pageSize,
    total: filtered.length,
    totalPages: Math.max(Math.ceil(filtered.length / pageSize), 1)
  };
}

export function findMaintenanceTask(taskId: string) {
  return maintenanceTasks.find((task) => task.id === taskId.toUpperCase());
}

export function getMaintenanceSummary(): MaintenanceSummary {
  const now = Date.now();
  const endOfWeek = now + 7 * 24 * 60 * 60 * 1000;

  return {
    total: maintenanceTasks.length,
    scheduled: maintenanceTasks.filter((task) => task.status === "scheduled").length,
    inProgress: maintenanceTasks.filter((task) => task.status === "in_progress").length,
    overdue: maintenanceTasks.filter((task) => task.status === "overdue").length,
    completed: maintenanceTasks.filter((task) => task.status === "completed").length,
    dueThisWeek: maintenanceTasks.filter((task) => {
      const due = new Date(task.dueDate).getTime();
      return task.status !== "completed" && due >= now && due <= endOfWeek;
    }).length
  };
}
