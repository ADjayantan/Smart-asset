import type {
  AppNotification,
  Asset,
  AssetListResponse,
  CreateAssetInput,
  CreateIssueReportInput,
  DashboardSummary,
  DepartmentHealth,
  IssueReport,
  MaintenanceListResponse,
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceSummary,
  RecentActivity
} from "@asset-monitor/shared";
import { demoApi } from "./demo-api";

interface MaintenanceQuery {
  search?: string;
  status?: MaintenanceStatus;
  priority?: MaintenancePriority;
  department?: string;
  assetId?: string;
  page?: number;
  pageSize?: number;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers
    }
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || "Request failed");
  }
  return response.json() as Promise<T>;
}

function getJson<T>(path: string): Promise<T> {
  return requestJson<T>(path);
}

const serverApi = {
  getSummary: () => getJson<DashboardSummary>("/api/dashboard/summary"),
  getDepartmentHealth: () => getJson<DepartmentHealth[]>("/api/dashboard/departments"),
  getRecentActivity: (limit = 8) => getJson<RecentActivity[]>(`/api/dashboard/activity?limit=${limit}`),
  getDepartments: () => getJson<string[]>("/api/assets/meta/departments"),
  getAssets: (params: URLSearchParams) => getJson<AssetListResponse>(`/api/assets?${params}`),
  getAsset: (assetId: string) => getJson<Asset>(`/api/assets/${encodeURIComponent(assetId)}`),
  createAsset: (input: CreateAssetInput) => requestJson<Asset>("/api/assets", {
    method: "POST",
    body: JSON.stringify(input)
  }),
  getIssueReports: (assetId?: string) => getJson<IssueReport[]>(
    assetId ? `/api/assets/${encodeURIComponent(assetId)}/issues` : "/api/issues"
  ),
  createIssueReport: (input: CreateIssueReportInput) => requestJson<IssueReport>(
    input.source === "public_qr"
      ? `/api/public/assets/${encodeURIComponent(input.assetId)}/issues`
      : `/api/assets/${encodeURIComponent(input.assetId)}/issues`,
    {
      method: "POST",
      body: JSON.stringify({ type: input.type, description: input.description, priority: input.priority })
    }
  ),
  getMaintenance: (query: MaintenanceQuery = {}) => {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.status) params.set("status", query.status);
    if (query.priority) params.set("priority", query.priority);
    if (query.department) params.set("department", query.department);
    if (query.assetId) params.set("assetId", query.assetId);
    if (query.page) params.set("page", String(query.page));
    if (query.pageSize) params.set("pageSize", String(query.pageSize));
    return getJson<MaintenanceListResponse>(`/api/maintenance?${params}`);
  },
  getMaintenanceSummary: () => getJson<MaintenanceSummary>("/api/maintenance/summary"),
  getNotifications: () => getJson<AppNotification[]>("/api/notifications"),
  markNotificationRead: async (notificationId: string) => {
    const response = await fetch(`/api/notifications/${encodeURIComponent(notificationId)}/read`, { method: "PATCH" });
    if (!response.ok) throw new Error("Could not update notification");
    return response.json() as Promise<AppNotification>;
  }
};

export const api: typeof serverApi = import.meta.env.VITE_STATIC_DEMO === "true"
  ? demoApi
  : serverApi;
