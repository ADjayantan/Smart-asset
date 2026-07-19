import type {
  AppNotification,
  Asset,
  AssetCondition,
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
import {
  assets as baseAssets,
  notifications as baseNotifications,
  recentActivities as baseActivities
} from "../../api/src/data/demo-data.js";
import {
  getMaintenanceSummary,
  listMaintenanceTasks
} from "../../api/src/services/maintenance-service.js";
import {
  createStoredAsset,
  createStoredIssueReport,
  getStoredAssets,
  getStoredIssueReports,
  markStoredIssueReportRead
} from "./demo-storage";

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

function issueTypeLabel(report: IssueReport) {
  const labels: Record<IssueReport["type"], string> = {
    hardware_fault: "Hardware fault",
    performance: "Performance issue",
    physical_damage: "Physical damage",
    other: "Reported issue"
  };
  return labels[report.type];
}

function allAssets(): Asset[] {
  const reports = getStoredIssueReports();
  const issueCounts = reports.reduce((counts, report) => {
    counts.set(report.assetId, (counts.get(report.assetId) ?? 0) + 1);
    return counts;
  }, new Map<string, number>());

  return [...getStoredAssets(), ...baseAssets].map((asset) => ({
    ...asset,
    openIssueCount: asset.openIssueCount + (issueCounts.get(asset.id) ?? 0)
  }));
}

function listDemoAssets(params: URLSearchParams): AssetListResponse {
  const page = parsePositiveInteger(params.get("page"), 1);
  const pageSize = Math.min(parsePositiveInteger(params.get("pageSize"), 20), 100);
  const search = params.get("search")?.trim().toLowerCase();
  const condition = params.get("condition") as AssetCondition | null;
  const department = params.get("department")?.trim();
  const filtered = allAssets().filter((asset) => {
    const matchesSearch = !search || [asset.id, asset.name, asset.serialNumber, asset.location, asset.department]
      .some((value) => value.toLowerCase().includes(search));
    const matchesCondition = !condition || asset.condition === condition;
    const matchesDepartment = !department || asset.department === department;
    return matchesSearch && matchesCondition && matchesDepartment;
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

function getDemoSummary(): DashboardSummary {
  const assets = allAssets();
  const reports = getStoredIssueReports();
  const now = Date.now();
  return {
    total: assets.length,
    healthy: assets.filter((asset) => asset.condition === "healthy").length,
    warning: assets.filter((asset) => asset.condition === "warning").length,
    critical: assets.filter((asset) => asset.condition === "critical").length,
    maintenance: assets.filter((asset) => asset.condition === "maintenance").length,
    maintenanceDue: assets.filter((asset) => new Date(asset.nextMaintenanceDate).getTime() <= now).length,
    openIssues: assets.reduce((sum, asset) => sum + asset.openIssueCount, 0),
    unreadNotifications: baseNotifications.filter((notification) => !notification.read).length
      + reports.filter((report) => !report.read).length
  };
}

function getDemoDepartmentHealth(): DepartmentHealth[] {
  const assets = allAssets();
  return [...new Set(assets.map((asset) => asset.department))].sort().map((department) => {
    const departmentAssets = assets.filter((asset) => asset.department === department);
    const healthy = departmentAssets.filter((asset) => asset.condition === "healthy").length;
    const warning = departmentAssets.filter((asset) => asset.condition === "warning").length;
    const critical = departmentAssets.filter((asset) => asset.condition === "critical").length;
    const maintenance = departmentAssets.filter((asset) => asset.condition === "maintenance").length;
    const total = departmentAssets.length;
    const weightedHealth = healthy + warning * 0.65 + maintenance * 0.5 + critical * 0.2;
    return {
      department,
      total,
      healthy,
      warning,
      critical,
      maintenance,
      healthScore: total === 0 ? 0 : Math.round((weightedHealth / total) * 100)
    };
  }).sort((a, b) => b.healthScore - a.healthScore || a.department.localeCompare(b.department));
}

function reportNotification(report: IssueReport): AppNotification {
  const asset = allAssets().find((item) => item.id === report.assetId);
  return {
    id: `REPORT:${report.id}`,
    assetId: report.assetId,
    title: `QR report: ${issueTypeLabel(report)}`,
    message: `${asset?.name ?? report.assetId}: ${report.description}`,
    severity: report.priority === "high" ? "critical" : report.priority === "medium" ? "warning" : "info",
    createdAt: report.createdAt,
    read: report.read
  };
}

export const demoApi = {
  getSummary: async (): Promise<DashboardSummary> => getDemoSummary(),
  getDepartmentHealth: async (): Promise<DepartmentHealth[]> => getDemoDepartmentHealth(),
  getRecentActivity: async (limit = 8): Promise<RecentActivity[]> => {
    const reportActivities = getStoredIssueReports().map((report): RecentActivity => ({
      id: `ACT-${report.id}`,
      assetId: report.assetId,
      assetName: allAssets().find((asset) => asset.id === report.assetId)?.name ?? report.assetId,
      type: "issue_reported",
      title: report.source === "public_qr" ? "New QR issue report" : "Issue reported by admin",
      description: `${issueTypeLabel(report)} · ${report.description}`,
      actor: report.source === "public_qr" ? "QR visitor" : "Organisation admin",
      occurredAt: report.createdAt,
      severity: report.priority === "high" ? "critical" : report.priority === "medium" ? "warning" : "info"
    }));
    return [...reportActivities, ...baseActivities]
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
      .slice(0, Math.min(Math.max(limit || 8, 1), 50));
  },
  getDepartments: async (): Promise<string[]> => [...new Set(allAssets().map((asset) => asset.department))].sort(),
  getAssets: async (params: URLSearchParams): Promise<AssetListResponse> => listDemoAssets(params),
  getAsset: async (assetId: string): Promise<Asset> => {
    const asset = allAssets().find((item) => item.id === assetId.trim().toUpperCase());
    if (!asset) throw new Error("System not found");
    return asset;
  },
  createAsset: async (input: CreateAssetInput): Promise<Asset> => createStoredAsset(input, baseAssets),
  getIssueReports: async (assetId?: string): Promise<IssueReport[]> => getStoredIssueReports(assetId),
  createIssueReport: async (input: CreateIssueReportInput): Promise<IssueReport> => {
    const exists = allAssets().some((asset) => asset.id === input.assetId.trim().toUpperCase());
    if (!exists) throw new Error("System not found");
    return createStoredIssueReport(input);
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
    [...getStoredIssueReports().map(reportNotification), ...baseNotifications]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  ),
  markNotificationRead: async (notificationId: string): Promise<AppNotification> => {
    if (notificationId.startsWith("REPORT:")) {
      const report = markStoredIssueReportRead(notificationId.slice("REPORT:".length));
      if (!report) throw new Error("Could not update notification");
      return reportNotification(report);
    }
    const notification = baseNotifications.find((item) => item.id === notificationId);
    if (!notification) throw new Error("Could not update notification");
    notification.read = true;
    return notification;
  }
};
