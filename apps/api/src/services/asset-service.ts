import type {
  Asset,
  AssetCondition,
  AssetListResponse,
  CreateAssetInput,
  CreateIssueReportInput,
  DashboardSummary,
  DepartmentHealth,
  IssueReport,
  RecentActivity
} from "@asset-monitor/shared";
import { assets, issueReports, notifications, recentActivities } from "../data/demo-data.js";

export interface AssetQuery {
  search?: string;
  condition?: AssetCondition;
  department?: string;
  page?: number;
  pageSize?: number;
}

function withRuntimeIssueCount(asset: Asset): Asset {
  const reportedCount = issueReports.filter((report) => report.assetId === asset.id).length;
  return { ...asset, openIssueCount: asset.openIssueCount + reportedCount };
}

function effectiveAssets(): Asset[] {
  return assets.map(withRuntimeIssueCount);
}

export function getDashboardSummary(): DashboardSummary {
  const now = Date.now();
  const currentAssets = effectiveAssets();

  return {
    total: currentAssets.length,
    healthy: currentAssets.filter((asset) => asset.condition === "healthy").length,
    warning: currentAssets.filter((asset) => asset.condition === "warning").length,
    critical: currentAssets.filter((asset) => asset.condition === "critical").length,
    maintenance: currentAssets.filter((asset) => asset.condition === "maintenance").length,
    maintenanceDue: currentAssets.filter((asset) => new Date(asset.nextMaintenanceDate).getTime() <= now).length,
    openIssues: currentAssets.reduce((sum, asset) => sum + asset.openIssueCount, 0),
    unreadNotifications: notifications.filter((notification) => !notification.read).length
      + issueReports.filter((report) => !report.read).length
  };
}

export function listAssets(query: AssetQuery): AssetListResponse {
  const page = Math.max(query.page ?? 1, 1);
  const pageSize = Math.min(Math.max(query.pageSize ?? 20, 1), 100);
  const search = query.search?.trim().toLowerCase();

  const filtered = effectiveAssets().filter((asset) => {
    const matchesSearch = !search || [asset.id, asset.name, asset.serialNumber, asset.location]
      .some((value) => value.toLowerCase().includes(search));
    const matchesCondition = !query.condition || asset.condition === query.condition;
    const matchesDepartment = !query.department || asset.department === query.department;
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

export function findAsset(assetId: string) {
  const asset = assets.find((item) => item.id === assetId.toUpperCase());
  return asset ? withRuntimeIssueCount(asset) : undefined;
}

export function getDepartments(): string[] {
  return [...new Set(assets.map((asset) => asset.department))].sort();
}

export function getDepartmentHealth(): DepartmentHealth[] {
  return getDepartments().map((department) => {
    const departmentAssets = effectiveAssets().filter((asset) => asset.department === department);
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

export function getRecentActivity(limit = 8): RecentActivity[] {
  const reportActivities = issueReports.map((report): RecentActivity => {
    const asset = findAsset(report.assetId);
    return {
      id: `ACT-${report.id}`,
      assetId: report.assetId,
      assetName: asset?.name ?? report.assetId,
      type: "issue_reported",
      title: report.source === "public_qr" ? "New QR issue report" : "Issue reported by admin",
      description: report.description,
      actor: report.source === "public_qr" ? "QR visitor" : "Organisation admin",
      occurredAt: report.createdAt,
      severity: report.priority === "high" ? "critical" : report.priority === "medium" ? "warning" : "info"
    };
  });
  return [...reportActivities, ...recentActivities]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, Math.min(Math.max(limit, 1), 50));
}

export function createAsset(input: CreateAssetInput): Asset {
  const requiredValues = [input.name, input.category, input.department, input.location, input.serialNumber];
  if (requiredValues.some((value) => typeof value !== "string" || !value.trim())) {
    throw new Error("Name, category, department, location and serial number are required.");
  }

  const serialNumber = input.serialNumber.trim();
  const validConditions: AssetCondition[] = ["healthy", "warning", "critical", "maintenance"];
  const requestedCondition = (input as { condition?: unknown }).condition;
  if (requestedCondition !== undefined && !validConditions.includes(requestedCondition as AssetCondition)) {
    throw new Error("Select a valid system condition.");
  }
  if (assets.some((asset) => asset.serialNumber.toLowerCase() === serialNumber.toLowerCase())) {
    throw new Error("A system with this serial number already exists.");
  }

  const highestNumber = assets.reduce((highest, asset) => {
    const parsed = Number(asset.id.match(/\d+$/)?.[0]);
    return Number.isFinite(parsed) ? Math.max(highest, parsed) : highest;
  }, 0);
  const now = new Date();
  const nextMaintenance = new Date(now);
  nextMaintenance.setDate(nextMaintenance.getDate() + 90);
  const asset: Asset = {
    id: `SYS-${String(highestNumber + 1).padStart(4, "0")}`,
    name: input.name.trim(),
    category: input.category.trim(),
    department: input.department.trim(),
    location: input.location.trim(),
    condition: requestedCondition === undefined ? "healthy" : requestedCondition as AssetCondition,
    serialNumber,
    operatingSystem: input.operatingSystem?.trim() || "Not specified",
    usageHours: 0,
    lastServiceDate: now.toISOString(),
    nextMaintenanceDate: nextMaintenance.toISOString(),
    lastUpdatedAt: now.toISOString(),
    assignedTechnician: input.assignedTechnician?.trim() || "Unassigned",
    openIssueCount: 0,
    maintenanceHistory: [],
    dataSource: "point2"
  };
  assets.unshift(asset);
  return asset;
}

export function getIssueReports(assetId?: string): IssueReport[] {
  const normalizedAssetId = assetId?.trim().toUpperCase();
  return issueReports
    .filter((report) => !normalizedAssetId || report.assetId === normalizedAssetId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createIssueReport(input: CreateIssueReportInput): IssueReport {
  const assetId = input.assetId.trim().toUpperCase();
  if (!findAsset(assetId)) throw new Error("System not found");
  if (!input.description?.trim()) throw new Error("Description is required.");
  if (input.description.trim().length > 600) throw new Error("Description must be 600 characters or fewer.");
  if (!["hardware_fault", "performance", "physical_damage", "other"].includes(input.type)) {
    throw new Error("Select a valid issue type.");
  }
  if (!["low", "medium", "high"].includes(input.priority)) throw new Error("Select a valid priority.");
  if (!["public_qr", "admin"].includes(input.source)) throw new Error("Select a valid report source.");

  const report: IssueReport = {
    id: `ISS-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`.toUpperCase(),
    assetId,
    type: input.type,
    description: input.description.trim(),
    priority: input.priority,
    source: input.source,
    createdAt: new Date().toISOString(),
    read: input.source === "admin"
  };
  issueReports.unshift(report);
  return report;
}
