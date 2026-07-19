import type {
  AppNotification,
  Asset,
  AssetCondition,
  AssetListResponse,
  DashboardSummary,
  DepartmentHealth,
  MaintenanceListResponse,
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceSummary,
  RecentActivity
} from "@asset-monitor/shared";
import { notifications } from "../../api/src/data/demo-data.js";
import {
  findAsset,
  getDashboardSummary,
  getDepartmentHealth,
  getDepartments,
  getRecentActivity,
  listAssets
} from "../../api/src/services/asset-service.js";
import {
  getMaintenanceSummary,
  listMaintenanceTasks
} from "../../api/src/services/maintenance-service.js";

interface MaintenanceQuery {
  search?: string;
  status?: MaintenanceStatus;
  priority?: MaintenancePriority;
  department?: string;
  assetId?: string;
  page?: number;
  pageSize?: number;
}

const maintenanceStatuses: MaintenanceStatus[] = ["scheduled", "in_progress", "overdue", "completed"];
const maintenancePriorities: MaintenancePriority[] = ["low", "medium", "high", "critical"];

function parsePositiveInteger(value: unknown, fallback: number): number {
  const parsed = typeof value === "string" || typeof value === "number" ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export const demoApi = {
  getSummary: async (): Promise<DashboardSummary> => getDashboardSummary(),
  getDepartmentHealth: async (): Promise<DepartmentHealth[]> => getDepartmentHealth(),
  getRecentActivity: async (limit = 8): Promise<RecentActivity[]> => getRecentActivity(limit || 8),
  getDepartments: async (): Promise<string[]> => getDepartments(),
  getAssets: async (params: URLSearchParams): Promise<AssetListResponse> => listAssets({
    search: params.get("search") ?? undefined,
    condition: (params.get("condition") as AssetCondition | null) ?? undefined,
    department: params.get("department") ?? undefined,
    page: parsePositiveInteger(params.get("page"), 1),
    pageSize: parsePositiveInteger(params.get("pageSize"), 20)
  }),
  getAsset: async (assetId: string): Promise<Asset> => {
    const asset = findAsset(assetId);
    if (!asset) throw new Error("System not found");
    return asset;
  },
  getMaintenance: async (query: MaintenanceQuery = {}): Promise<MaintenanceListResponse> => listMaintenanceTasks({
    search: query.search,
    status: maintenanceStatuses.includes(query.status as MaintenanceStatus) ? query.status : undefined,
    priority: maintenancePriorities.includes(query.priority as MaintenancePriority) ? query.priority : undefined,
    department: query.department,
    assetId: query.assetId,
    page: parsePositiveInteger(query.page, 1),
    pageSize: parsePositiveInteger(query.pageSize, 20)
  }),
  getMaintenanceSummary: async (): Promise<MaintenanceSummary> => getMaintenanceSummary(),
  getNotifications: async (): Promise<AppNotification[]> => (
    [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  ),
  markNotificationRead: async (notificationId: string): Promise<AppNotification> => {
    const notification = notifications.find((item) => item.id === notificationId);
    if (!notification) throw new Error("Could not update notification");
    notification.read = true;
    return notification;
  }
};
