import type { Asset, DashboardSummary, DepartmentHealth, MaintenanceTask, RecentActivity } from "@asset-monitor/shared";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Icon, type IconName } from "../components/Icon";
import { StatusBadge } from "../components/StatusBadge";

const emptySummary: DashboardSummary = {
  total: 0,
  healthy: 0,
  warning: 0,
  critical: 0,
  maintenance: 0,
  maintenanceDue: 0,
  openIssues: 0,
  unreadNotifications: 0
};

function activityIcon(type: RecentActivity["type"]): IconName {
  if (type.includes("maintenance")) return "maintenance";
  if (type === "issue_reported") return "report";
  if (type === "status_change") return "sync";
  return "edit";
}

function shortDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short" }).format(new Date(value));
}

export function DashboardPage() {
  const [summary, setSummary] = useState(emptySummary);
  const [criticalAssets, setCriticalAssets] = useState<Asset[]>([]);
  const [departments, setDepartments] = useState<DepartmentHealth[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceTask[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const criticalParams = new URLSearchParams({ condition: "critical", page: "1", pageSize: "5" });
    const loadDashboard = () => {
      Promise.all([
        api.getSummary(),
        api.getAssets(criticalParams),
        api.getDepartmentHealth(),
        api.getMaintenance({ status: "overdue", page: 1, pageSize: 4 }),
        api.getMaintenance({ status: "scheduled", page: 1, pageSize: 3 }),
        api.getRecentActivity(6)
      ]).then(([summaryData, criticalData, departmentData, overdueData, scheduledData, activityData]) => {
        setSummary(summaryData);
        setCriticalAssets(criticalData.items);
        setDepartments(departmentData);
        setMaintenance([...overdueData.items, ...scheduledData.items].slice(0, 6));
        setActivities(activityData);
        setError("");
      }).catch((requestError: Error) => setError(requestError.message)).finally(() => setLoading(false));
    };
    loadDashboard();
    window.addEventListener("smart-asset:data-changed", loadDashboard);
    window.addEventListener("storage", loadDashboard);
    window.addEventListener("focus", loadDashboard);
    return () => {
      window.removeEventListener("smart-asset:data-changed", loadDashboard);
      window.removeEventListener("storage", loadDashboard);
      window.removeEventListener("focus", loadDashboard);
    };
  }, []);

  const distribution = useMemo(() => {
    const total = summary.total || 1;
    return [
      { label: "Healthy", value: summary.healthy, width: summary.healthy / total * 100, className: "healthy" },
      { label: "Warning", value: summary.warning, width: summary.warning / total * 100, className: "warning" },
      { label: "Critical", value: summary.critical, width: summary.critical / total * 100, className: "critical" },
      { label: "Maintenance", value: summary.maintenance, width: summary.maintenance / total * 100, className: "maintenance" }
    ];
  }, [summary]);

  const primaryCards = [
    { label: "Total systems", value: summary.total, note: "Across 5 departments", tone: "blue", icon: "systems" as IconName, to: "/systems" },
    { label: "Healthy", value: summary.healthy, note: `${Math.round(summary.healthy / Math.max(summary.total, 1) * 100)}% operating normally`, tone: "green", icon: "check" as IconName, to: "/systems?condition=healthy" },
    { label: "Critical systems", value: summary.critical, note: "Immediate administrator review", tone: "amber", icon: "warning" as IconName, to: "/systems?condition=critical" },
    { label: "Maintenance overdue", value: summary.maintenanceDue, note: "Immediate scheduling required", tone: "red", icon: "calendar" as IconName, to: "/maintenance" }
  ];

  return (
    <div className="dashboard-page">
      <header className="page-heading dashboard-heading">
        <div>
          <span className="section-kicker">Central monitoring</span>
          <h1>System condition overview</h1>
          <p>See what needs attention now, then move directly to the affected system.</p>
        </div>
        <div className="heading-actions">
          <span className="data-freshness"><i /> Demo organisation data</span>
          <Link className="button primary" to="/systems"><Icon name="systems" /> View all systems</Link>
        </div>
      </header>

      {error && <div className="inline-state error"><Icon name="warning" /><div><strong>Dashboard data could not be loaded</strong><span>{error}</span></div></div>}

      <section className="executive-grid" aria-label="System summary">
        {primaryCards.map((card) => (
          <Link className={`executive-card tone-${card.tone}`} key={card.label} to={card.to}>
            <span className="executive-icon"><Icon name={card.icon} /></span>
            <div><span>{card.label}</span><strong>{loading ? "—" : card.value.toLocaleString()}</strong><small>{card.note}</small></div>
            <Icon className="card-arrow" name="chevron" size={16} />
          </Link>
        ))}
      </section>

      <section className="status-strip" aria-label="Additional status metrics">
        <Link to="/systems?condition=warning"><i className="warning" /><span>Warning</span><strong>{summary.warning}</strong></Link>
        <Link to="/systems?condition=critical"><i className="critical" /><span>Critical</span><strong>{summary.critical}</strong></Link>
        <Link to="/systems?condition=maintenance"><i className="maintenance" /><span>In maintenance</span><strong>{summary.maintenance}</strong></Link>
        <Link to="/systems"><i className="issues" /><span>Open issues</span><strong>{summary.openIssues}</strong></Link>
        <Link to="/notifications"><i className="alerts" /><span>Unread alerts</span><strong>{summary.unreadNotifications}</strong></Link>
      </section>

      <div className="dashboard-main-grid">
        <section className="data-panel critical-panel">
          <div className="data-panel-title"><div><span className="section-kicker">Action queue</span><h2>Critical systems</h2><p>Highest-priority systems requiring administrator review.</p></div><Link to="/systems?condition=critical">View all <Icon name="chevron" size={14} /></Link></div>
          <div className="table-scroll">
            <table className="compact-table">
              <thead><tr><th>System</th><th>Location</th><th>Issues</th><th>Condition</th><th aria-label="Open" /></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5}><div className="panel-loading">Loading critical systems…</div></td></tr> : criticalAssets.map((asset) => (
                  <tr key={asset.id}><td><Link className="asset-name" to={`/assets/${asset.id}`}><strong>{asset.name}</strong><small>{asset.id}</small></Link></td><td><span className="cell-stack"><strong>{asset.department}</strong><small>{asset.location}</small></span></td><td><span className="issue-count">{asset.openIssueCount} open</span></td><td><StatusBadge condition={asset.condition} /></td><td><Link className="row-action" to={`/assets/${asset.id}`}><Icon name="chevron" /></Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="data-panel distribution-panel">
          <div className="data-panel-title"><div><span className="section-kicker">Fleet composition</span><h2>Condition distribution</h2></div></div>
          <div className="distribution-total"><strong>{summary.total.toLocaleString()}</strong><span>registered systems</span></div>
          <div className="distribution-bar" aria-label="System condition distribution">{distribution.map((item) => <i className={item.className} key={item.label} style={{ width: `${item.width}%` }} />)}</div>
          <div className="distribution-legend">{distribution.map((item) => <div key={item.label}><i className={item.className} /><span>{item.label}</span><strong>{item.value.toLocaleString()}</strong><small>{Math.round(item.width)}%</small></div>)}</div>
        </section>
      </div>

      <div className="dashboard-secondary-grid">
        <section className="data-panel department-panel">
          <div className="data-panel-title"><div><span className="section-kicker">Organisation health</span><h2>Department comparison</h2></div></div>
          <div className="department-list">
            {departments.map((department) => (
              <article key={department.department}><div className="department-label"><div><strong>{department.department}</strong><small>{department.total} systems · {department.critical} critical</small></div><span>{department.healthScore}%</span></div><div className="health-track"><i style={{ width: `${department.healthScore}%` }} /></div></article>
            ))}
          </div>
        </section>

        <section className="data-panel maintenance-queue-panel">
          <div className="data-panel-title"><div><span className="section-kicker">Service queue</span><h2>Upcoming maintenance</h2></div><Link to="/maintenance">Open schedule <Icon name="chevron" size={14} /></Link></div>
          <div className="maintenance-queue">
            {maintenance.map((task) => <Link className="maintenance-queue-item" key={task.id} to={`/maintenance?assetId=${task.assetId}`}><time className={task.status === "overdue" ? "overdue" : ""}><strong>{shortDate(task.dueDate)}</strong><small>{task.status === "overdue" ? "Overdue" : "Due"}</small></time><div><strong>{task.assetName}</strong><span>{task.title}</span><small>{task.location} · {task.assignedTechnician}</small></div><Icon name="chevron" /></Link>)}
          </div>
        </section>

        <section className="data-panel activity-panel">
          <div className="data-panel-title"><div><span className="section-kicker">Audit trail</span><h2>Recent activity</h2></div></div>
          <div className="activity-list">
            {activities.map((activity) => <Link key={activity.id} to={`/assets/${activity.assetId}`}><span><Icon name={activityIcon(activity.type)} /></span><div><strong>{activity.title}</strong><p>{activity.description}</p><small>{activity.actor} · {new Date(activity.occurredAt).toLocaleString()}</small></div></Link>)}
          </div>
        </section>
      </div>
    </div>
  );
}
