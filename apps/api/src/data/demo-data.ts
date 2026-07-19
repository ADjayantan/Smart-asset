import type {
  AppNotification,
  Asset,
  AssetCondition,
  IssueReport,
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceTask,
  MaintenanceType,
  RecentActivity
} from "@asset-monitor/shared";

const departments = ["Computer Science", "Electronics", "Mechanical", "Library", "Administration"];
const locations = ["Lab A", "Lab B", "Lab C", "Server Room", "Office Floor"];
const categories = ["Desktop", "Laptop", "Server", "Printer", "Network Device"];
const technicians = ["Arun Kumar", "Divya S", "Karthik R", "Nisha P"];

function conditionFor(index: number): AssetCondition {
  if (index % 29 === 0) return "critical";
  if (index % 17 === 0) return "maintenance";
  if (index % 7 === 0) return "warning";
  return "healthy";
}

function isoDaysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

export const assets: Asset[] = Array.from({ length: 1500 }, (_, offset) => {
  const index = offset + 1;
  const id = `SYS-${String(index).padStart(4, "0")}`;
  const condition = conditionFor(index);
  const serviceAge = 10 + (index % 160);
  const maintenanceIn = condition === "critical" ? -(index % 12) : 5 + (index % 90);

  return {
    id,
    name: `${categories[index % categories.length]} ${String(index).padStart(4, "0")}`,
    category: categories[index % categories.length],
    department: departments[index % departments.length],
    location: locations[(index * 3) % locations.length],
    condition,
    serialNumber: `SN-${20260000 + index}`,
    operatingSystem: index % 5 === 2 ? "Ubuntu 24.04 LTS" : "Windows 11 Education",
    usageHours: 300 + ((index * 47) % 6200),
    lastServiceDate: isoDaysFromNow(-serviceAge),
    nextMaintenanceDate: isoDaysFromNow(maintenanceIn),
    lastUpdatedAt: isoDaysFromNow(-(index % 14)),
    assignedTechnician: technicians[index % technicians.length],
    openIssueCount: condition === "critical" ? 2 : condition === "warning" ? 1 : 0,
    maintenanceHistory: [
      {
        id: `${id}-M1`,
        date: isoDaysFromNow(-serviceAge),
        action: "Preventive inspection and cleaning",
        technician: technicians[index % technicians.length],
        notes: "System health verified and service checklist completed."
      },
      {
        id: `${id}-M2`,
        date: isoDaysFromNow(-(serviceAge + 120)),
        action: "Hardware diagnostics",
        technician: technicians[(index + 1) % technicians.length],
        notes: "Memory, storage and power supply diagnostics completed."
      }
    ]
  };
});

/**
 * Runtime issue records for the local API demo. A production deployment should
 * replace this in-memory collection with the Point 2 database/repository.
 */
export const issueReports: IssueReport[] = [];

export const notifications: AppNotification[] = assets
  .filter((asset) => asset.condition === "critical" || asset.condition === "warning")
  .slice(0, 18)
  .map((asset, index) => ({
    id: `NOT-${String(index + 1).padStart(3, "0")}`,
    assetId: asset.id,
    title: asset.condition === "critical" ? "Critical system requires attention" : "System health warning",
    message: `${asset.name} in ${asset.location} has ${asset.openIssueCount} open issue(s).`,
    severity: asset.condition === "critical" ? "critical" : "warning",
    createdAt: isoDaysFromNow(-(index % 6)),
    read: index > 7
  }));

function maintenanceStatusFor(asset: Asset, index: number): MaintenanceStatus {
  if (asset.condition === "critical") return index % 4 === 0 ? "in_progress" : "overdue";
  if (asset.condition === "maintenance") return "in_progress";
  if (asset.condition === "warning") return index % 5 === 0 ? "overdue" : "scheduled";
  return index % 2 === 0 ? "completed" : "scheduled";
}

function maintenanceTypeFor(asset: Asset): MaintenanceType {
  if (asset.condition === "critical") return "corrective";
  if (asset.condition === "maintenance") return "preventive";
  if (asset.condition === "warning") return "inspection";
  return "upgrade";
}

function maintenancePriorityFor(asset: Asset, status: MaintenanceStatus): MaintenancePriority {
  if (asset.condition === "critical") return "critical";
  if (status === "overdue" || asset.condition === "warning") return "high";
  if (asset.condition === "maintenance") return "medium";
  return "low";
}

function maintenanceTitle(type: MaintenanceType): string {
  const titles: Record<MaintenanceType, string> = {
    corrective: "Resolve reported hardware fault",
    preventive: "Scheduled preventive service",
    inspection: "System health inspection",
    upgrade: "Operating system and security update"
  };
  return titles[type];
}

/**
 * Stable, realistic demo tasks generated from asset attributes. Every task keeps
 * the asset identity and ownership fields needed by the maintenance table, so
 * the API does not need to perform an additional join for list views.
 */
export const maintenanceTasks: MaintenanceTask[] = assets
  .filter((asset, offset) => asset.condition !== "healthy" || (offset + 1) % 13 === 0)
  .map((asset, offset) => {
    const assetIndex = Number(asset.id.slice(4));
    const status = maintenanceStatusFor(asset, assetIndex);
    const type = maintenanceTypeFor(asset);
    const completedDaysAgo = 2 + (assetIndex % 35);
    const dueInDays = status === "overdue"
      ? -(1 + (assetIndex % 14))
      : status === "in_progress"
        ? 1 + (assetIndex % 5)
        : status === "scheduled"
          ? 3 + (assetIndex % 28)
          : -completedDaysAgo;
    const scheduledInDays = status === "completed"
      ? -(completedDaysAgo + 2)
      : dueInDays - (status === "scheduled" ? 2 : 3);
    const completedAt = status === "completed" ? isoDaysFromNow(-completedDaysAgo) : undefined;

    return {
      id: `MT-${String(offset + 1).padStart(4, "0")}`,
      assetId: asset.id,
      assetName: asset.name,
      category: asset.category,
      department: asset.department,
      location: asset.location,
      title: maintenanceTitle(type),
      description: type === "corrective"
        ? `Diagnose and resolve ${asset.openIssueCount} open issue(s) before returning the system to service.`
        : `Complete the ${type} checklist and record diagnostics for ${asset.name}.`,
      type,
      status,
      priority: maintenancePriorityFor(asset, status),
      assignedTechnician: asset.assignedTechnician,
      scheduledFor: isoDaysFromNow(scheduledInDays),
      dueDate: isoDaysFromNow(dueInDays),
      createdAt: isoDaysFromNow(-(18 + (assetIndex % 30))),
      updatedAt: completedAt ?? isoDaysFromNow(-(assetIndex % 4)),
      ...(completedAt ? { completedAt } : {})
    };
  });

export const recentActivities: RecentActivity[] = [
  ...maintenanceTasks.slice(0, 10).map((task, index): RecentActivity => {
    const completed = task.status === "completed";
    const started = task.status === "in_progress";
    return {
      id: `ACT-M-${String(index + 1).padStart(3, "0")}`,
      assetId: task.assetId,
      assetName: task.assetName,
      type: completed ? "maintenance_completed" : started ? "status_change" : "maintenance_scheduled",
      title: completed ? "Maintenance completed" : started ? "Maintenance started" : "Maintenance scheduled",
      description: `${task.title} · ${task.location}`,
      actor: task.assignedTechnician,
      occurredAt: isoDaysFromNow(-(index % 5)),
      severity: task.priority === "critical" ? "critical" : task.priority === "high" ? "warning" : "info"
    };
  }),
  ...notifications.slice(0, 6).map((notification, index): RecentActivity => {
    const asset = assets.find((item) => item.id === notification.assetId);
    return {
      id: `ACT-I-${String(index + 1).padStart(3, "0")}`,
      assetId: notification.assetId,
      assetName: asset?.name ?? notification.assetId,
      type: "issue_reported",
      title: "New issue reported",
      description: notification.message,
      actor: "System monitor",
      occurredAt: isoDaysFromNow(-(index % 4)),
      severity: notification.severity
    };
  })
].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
