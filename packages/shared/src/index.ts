export type AssetCondition = "healthy" | "warning" | "critical" | "maintenance";

export interface MaintenanceRecord {
  id: string;
  date: string;
  action: string;
  technician: string;
  notes: string;
}

export interface Asset {
  id: string;
  name: string;
  category: string;
  department: string;
  location: string;
  condition: AssetCondition;
  serialNumber: string;
  operatingSystem: string;
  usageHours: number;
  lastServiceDate: string;
  nextMaintenanceDate: string;
  lastUpdatedAt: string;
  assignedTechnician: string;
  openIssueCount: number;
  maintenanceHistory: MaintenanceRecord[];
  dataSource?: "point2" | "browser_demo";
}

export interface CreateAssetInput {
  name: string;
  category: string;
  department: string;
  location: string;
  serialNumber: string;
  operatingSystem?: string;
  condition?: AssetCondition;
  assignedTechnician?: string;
}

export type IssueType = "hardware_fault" | "performance" | "physical_damage" | "other";

export type IssuePriority = "low" | "medium" | "high";

export type IssueSource = "public_qr" | "admin";

export interface IssueReport {
  id: string;
  assetId: string;
  type: IssueType;
  description: string;
  priority: IssuePriority;
  source: IssueSource;
  createdAt: string;
  read: boolean;
}

export interface CreateIssueReportInput {
  assetId: string;
  type: IssueType;
  description: string;
  priority: IssuePriority;
  source: IssueSource;
}

export type NotificationSeverity = "info" | "warning" | "critical";

export interface AppNotification {
  id: string;
  assetId: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  createdAt: string;
  read: boolean;
}

export interface DashboardSummary {
  total: number;
  healthy: number;
  warning: number;
  critical: number;
  maintenance: number;
  maintenanceDue: number;
  openIssues: number;
  unreadNotifications: number;
}

export interface AssetListResponse {
  items: Asset[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export type MaintenanceStatus = "scheduled" | "in_progress" | "overdue" | "completed";

export type MaintenancePriority = "low" | "medium" | "high" | "critical";

export type MaintenanceType = "preventive" | "corrective" | "inspection" | "upgrade";

export interface MaintenanceTask {
  id: string;
  assetId: string;
  assetName: string;
  category: string;
  department: string;
  location: string;
  title: string;
  description: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  assignedTechnician: string;
  scheduledFor: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface MaintenanceListResponse {
  items: MaintenanceTask[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface MaintenanceSummary {
  total: number;
  scheduled: number;
  inProgress: number;
  overdue: number;
  completed: number;
  dueThisWeek: number;
}

export type ActivityType =
  | "status_change"
  | "maintenance_scheduled"
  | "maintenance_completed"
  | "issue_reported"
  | "asset_updated";

export interface RecentActivity {
  id: string;
  assetId: string;
  assetName: string;
  type: ActivityType;
  title: string;
  description: string;
  actor: string;
  occurredAt: string;
  severity: NotificationSeverity;
}

export interface DepartmentHealth {
  department: string;
  total: number;
  healthy: number;
  warning: number;
  critical: number;
  maintenance: number;
  healthScore: number;
}
