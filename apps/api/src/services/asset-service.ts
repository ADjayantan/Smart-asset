import type {
  AssetCondition,
  AssetListResponse,
  DashboardSummary,
  DepartmentHealth,
  RecentActivity
} from "@asset-monitor/shared";
import { assets, notifications, recentActivities } from "../data/demo-data.js";

export interface AssetQuery {
  search?: string;
  condition?: AssetCondition;
  department?: string;
  page?: number;
  pageSize?: number;
}

export function getDashboardSummary(): DashboardSummary {
  const now = Date.now();

  return {
    total: assets.length,
    healthy: assets.filter((asset) => asset.condition === "healthy").length,
    warning: assets.filter((asset) => asset.condition === "warning").length,
    critical: assets.filter((asset) => asset.condition === "critical").length,
    maintenance: assets.filter((asset) => asset.condition === "maintenance").length,
    maintenanceDue: assets.filter((asset) => new Date(asset.nextMaintenanceDate).getTime() <= now).length,
    openIssues: assets.reduce((sum, asset) => sum + asset.openIssueCount, 0),
    unreadNotifications: notifications.filter((notification) => !notification.read).length
  };
}

export function listAssets(query: AssetQuery): AssetListResponse {
  const page = Math.max(query.page ?? 1, 1);
  const pageSize = Math.min(Math.max(query.pageSize ?? 20, 1), 100);
  const search = query.search?.trim().toLowerCase();

  const filtered = assets.filter((asset) => {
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
  return assets.find((asset) => asset.id === assetId.toUpperCase());
}

export function getDepartments(): string[] {
  return [...new Set(assets.map((asset) => asset.department))].sort();
}

export function getDepartmentHealth(): DepartmentHealth[] {
  return getDepartments().map((department) => {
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

export function getRecentActivity(limit = 8): RecentActivity[] {
  return recentActivities.slice(0, Math.min(Math.max(limit, 1), 50));
}
