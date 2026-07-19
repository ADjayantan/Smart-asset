import type {
  Asset,
  CreateAssetInput,
  CreateIssueReportInput,
  IssueReport
} from "@asset-monitor/shared";

const CUSTOM_ASSETS_KEY = "smart-asset-custom-assets:v1";
const ISSUE_REPORTS_KEY = "smart-asset-issue-reports:v1";
const LEGACY_ISSUE_QUEUE_KEY = "smart-asset-issue-queue";

interface LegacyQueuedIssue {
  id?: string;
  assetId?: string;
  notes?: string;
  createdAt?: string;
}

function readList<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown;
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, items: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    throw new Error("Browser storage is unavailable. Allow site storage and try again.");
  }
}

function announceDataChange() {
  window.dispatchEvent(new Event("smart-asset:data-changed"));
  window.dispatchEvent(new Event("smart-asset:notifications-updated"));
}

function uniqueId(prefix: string) {
  const randomPart = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${randomPart}`.toUpperCase();
}

function migrateLegacyIssueQueue(reports: IssueReport[]): IssueReport[] {
  const legacy = readList<LegacyQueuedIssue>(LEGACY_ISSUE_QUEUE_KEY);
  if (legacy.length === 0) return reports;

  const knownIds = new Set(reports.map((report) => report.id));
  const migrated = legacy.flatMap((issue, index): IssueReport[] => {
    const assetId = issue.assetId?.trim().toUpperCase();
    const description = issue.notes?.trim();
    if (!assetId || !description) return [];

    const id = issue.id?.trim() || `LEGACY-${index}-${assetId}`;
    if (knownIds.has(id)) return [];
    knownIds.add(id);
    return [{
      id,
      assetId,
      type: "other",
      description,
      priority: "medium",
      source: "public_qr",
      createdAt: issue.createdAt || new Date().toISOString(),
      read: false
    }];
  });

  if (migrated.length > 0) writeList(ISSUE_REPORTS_KEY, [...reports, ...migrated]);
  window.localStorage.removeItem(LEGACY_ISSUE_QUEUE_KEY);
  return [...reports, ...migrated];
}

export function getStoredAssets(): Asset[] {
  return readList<Asset>(CUSTOM_ASSETS_KEY).map((asset) => ({ ...asset, dataSource: "browser_demo" }));
}

export function createStoredAsset(input: CreateAssetInput, baseAssets: Asset[]): Asset {
  const customAssets = getStoredAssets();
  const allAssets = [...baseAssets, ...customAssets];
  const normalizedSerial = input.serialNumber.trim().toLowerCase();

  if (allAssets.some((asset) => asset.serialNumber.trim().toLowerCase() === normalizedSerial)) {
    throw new Error("A system with this serial number already exists.");
  }

  const highestNumber = allAssets.reduce((highest, asset) => {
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
    condition: input.condition ?? "healthy",
    serialNumber: input.serialNumber.trim(),
    operatingSystem: input.operatingSystem?.trim() || "Not specified",
    usageHours: 0,
    lastServiceDate: now.toISOString(),
    nextMaintenanceDate: nextMaintenance.toISOString(),
    lastUpdatedAt: now.toISOString(),
    assignedTechnician: input.assignedTechnician?.trim() || "Unassigned",
    openIssueCount: 0,
    maintenanceHistory: [],
    dataSource: "browser_demo"
  };

  writeList(CUSTOM_ASSETS_KEY, [...customAssets, asset]);
  announceDataChange();
  return asset;
}

export function getStoredIssueReports(assetId?: string): IssueReport[] {
  const reports = migrateLegacyIssueQueue(readList<IssueReport>(ISSUE_REPORTS_KEY));
  const normalizedAssetId = assetId?.trim().toUpperCase();
  return reports
    .filter((report) => !normalizedAssetId || report.assetId.toUpperCase() === normalizedAssetId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createStoredIssueReport(input: CreateIssueReportInput): IssueReport {
  const description = input.description.trim();
  if (!description) throw new Error("Describe the issue before submitting.");

  const report: IssueReport = {
    id: uniqueId("ISS"),
    assetId: input.assetId.trim().toUpperCase(),
    type: input.type,
    description,
    priority: input.priority,
    source: input.source,
    createdAt: new Date().toISOString(),
    read: input.source === "admin"
  };
  const reports = getStoredIssueReports();
  writeList(ISSUE_REPORTS_KEY, [...reports, report]);
  announceDataChange();
  return report;
}

export function markStoredIssueReportRead(reportId: string): IssueReport | undefined {
  const reports = getStoredIssueReports();
  const report = reports.find((item) => item.id === reportId);
  if (!report) return undefined;

  report.read = true;
  writeList(ISSUE_REPORTS_KEY, reports);
  announceDataChange();
  return report;
}
