import type {
  MaintenanceListResponse,
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceTask
} from "@asset-monitor/shared";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";

type MaintenanceView = "all" | "due_soon" | MaintenanceStatus;

interface MaintenanceDraft {
  scheduledFor: string;
  assignedTechnician: string;
  notes: string;
}

const emptyResult: MaintenanceListResponse = {
  items: [],
  page: 1,
  pageSize: 15,
  total: 0,
  totalPages: 1
};

const views: Array<{ value: MaintenanceView; label: string }> = [
  { value: "all", label: "All work" },
  { value: "overdue", label: "Overdue" },
  { value: "due_soon", label: "Due soon" },
  { value: "scheduled", label: "Scheduled" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" }
];

function humanize(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string, includeTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return new Intl.DateTimeFormat(undefined, includeTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" }).format(date);
}

function toDateTimeLocal(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function isDueSoon(task: MaintenanceTask) {
  if (task.status === "completed" || task.status === "overdue") return false;
  const dueAt = new Date(task.dueDate).getTime();
  const now = Date.now();
  const sevenDays = 7 * 24 * 60 * 60 * 1_000;
  return dueAt >= now && dueAt <= now + sevenDays;
}

export function MaintenancePage() {
  const [urlParams] = useSearchParams();
  const [result, setResult] = useState<MaintenanceListResponse>(emptyResult);
  const [departments, setDepartments] = useState<string[]>([]);
  const [view, setView] = useState<MaintenanceView>("all");
  const [priority, setPriority] = useState<MaintenancePriority | "">("");
  const [department, setDepartment] = useState("");
  const [search, setSearch] = useState(() => urlParams.get("assetId") ?? "");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, MaintenanceDraft>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setSearch(urlParams.get("assetId") ?? "");
    setPage(1);
  }, [urlParams]);

  const request = useMemo(() => ({
    search: search.trim() || undefined,
    status: view === "due_soon" ? "scheduled" as const : view !== "all" ? view : undefined,
    priority: priority || undefined,
    department: department || undefined,
    page: view === "due_soon" ? 1 : page,
    pageSize: view === "due_soon" ? 100 : 15
  }), [department, page, priority, search, view]);

  useEffect(() => {
    api.getDepartments().then(setDepartments).catch(() => undefined);
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const loadMaintenance = async (): Promise<MaintenanceListResponse> => {
        if (view !== "due_soon") return api.getMaintenance(request);

        const dueTasks: MaintenanceTask[] = [];
        let nextPage = 1;
        let totalPages = 1;
        const dueCutoff = Date.now() + 7 * 24 * 60 * 60 * 1_000;

        do {
          const batch: MaintenanceListResponse = await api.getMaintenance({
            ...request,
            status: "scheduled",
            page: nextPage,
            pageSize: 100
          });
          dueTasks.push(...batch.items.filter(isDueSoon));
          totalPages = batch.totalPages;
          nextPage += 1;

          const lastDueAt = new Date(batch.items.at(-1)?.dueDate ?? 0).getTime();
          if (!batch.items.length || lastDueAt > dueCutoff) break;
        } while (nextPage <= totalPages);

        return {
          items: dueTasks,
          page: 1,
          pageSize: Math.max(dueTasks.length, 1),
          total: dueTasks.length,
          totalPages: 1
        };
      };

      loadMaintenance()
        .then((data: MaintenanceListResponse) => {
          if (cancelled) return;
          setResult(data);
          setSelectedId((current) => {
            if (data.items.some((task) => task.id === current)) return current;
            return data.items[0]?.id ?? "";
          });
        })
        .catch((requestError: Error) => { if (!cancelled) setError(requestError.message); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [request]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4_000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const visibleTasks = useMemo(
    () => view === "due_soon" ? result.items.filter(isDueSoon) : result.items,
    [result.items, view]
  );

  const selectedTask = visibleTasks.find((task) => task.id === selectedId) ?? visibleTasks[0];
  const selectedDraft = selectedTask
    ? drafts[selectedTask.id] ?? {
      scheduledFor: toDateTimeLocal(selectedTask.scheduledFor),
      assignedTechnician: selectedTask.assignedTechnician,
      notes: ""
    }
    : undefined;

  function changeView(nextView: MaintenanceView) {
    setView(nextView);
    setPage(1);
  }

  function updateDraft(field: keyof MaintenanceDraft, value: string) {
    if (!selectedTask || !selectedDraft) return;
    setDrafts((current) => ({
      ...current,
      [selectedTask.id]: { ...selectedDraft, [field]: value }
    }));
  }

  function saveLocalDraft() {
    if (!selectedTask || !selectedDraft) return;
    setDrafts((current) => ({ ...current, [selectedTask.id]: selectedDraft }));
    setNotice("Draft saved in this browser. A maintenance update endpoint is required to publish it.");
  }

  return (
    <div className="maintenance-page">
      <header className="page-header maintenance-page__header">
        <div>
          <p className="eyebrow">Service operations</p>
          <h1>Maintenance schedule</h1>
          <p>Prioritise overdue work, review upcoming service and prepare technician assignments.</p>
        </div>
        <div className="maintenance-page__header-actions">
          <span className="maintenance-page__result-count">
            {(view === "due_soon" ? visibleTasks.length : result.total).toLocaleString()} tasks
          </span>
        </div>
      </header>

      {error && <div className="error-banner" role="alert">{error}</div>}
      {notice && <div className="maintenance-page__notice" role="status">{notice}</div>}

      <nav className="maintenance-tabs" aria-label="Maintenance views">
        {views.map((item) => (
          <button
            className={view === item.value ? "maintenance-tabs__button is-active" : "maintenance-tabs__button"}
            key={item.value}
            onClick={() => changeView(item.value)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </nav>

      <section className="maintenance-filter-bar" aria-label="Maintenance filters">
        <label className="maintenance-filter-bar__search">
          <span className="sr-only">Search maintenance tasks</span>
          <input
            placeholder="Search system, task or technician"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
          />
        </label>
        <label>
          <span className="sr-only">Filter by priority</span>
          <select
            value={priority}
            onChange={(event) => { setPriority(event.target.value as MaintenancePriority | ""); setPage(1); }}
          >
            <option value="">All priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by department</span>
          <select
            value={department}
            onChange={(event) => { setDepartment(event.target.value); setPage(1); }}
          >
            <option value="">All departments</option>
            {departments.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </section>

      <div className="maintenance-workspace">
        <section className="panel maintenance-list-panel" aria-label="Maintenance task list">
          <div className="maintenance-list-panel__heading">
            <div>
              <h2>{views.find((item) => item.value === view)?.label}</h2>
              <p>
                {view === "due_soon"
                  ? "Scheduled tasks due within the next seven days"
                  : `${result.total.toLocaleString()} matching tasks`}
              </p>
            </div>
          </div>

          <div className="maintenance-task-list">
            {loading ? (
              <div className="maintenance-task-list__empty">Loading maintenance work...</div>
            ) : visibleTasks.length === 0 ? (
              <div className="maintenance-task-list__empty">
                <h3>No maintenance tasks found</h3>
                <p>Try another status, priority or search term.</p>
              </div>
            ) : visibleTasks.map((task) => (
              <button
                className={selectedTask?.id === task.id ? "maintenance-task-row is-selected" : "maintenance-task-row"}
                key={task.id}
                onClick={() => setSelectedId(task.id)}
                type="button"
              >
                <span className="maintenance-task-row__date">
                  <small>Due</small>
                  <strong>{new Date(task.dueDate).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}</strong>
                </span>
                <span className="maintenance-task-row__main">
                  <strong>{task.title}</strong>
                  <small>{task.assetName} · {task.assetId}</small>
                  <small>{task.department} · {task.location}</small>
                </span>
                <span className="maintenance-task-row__meta">
                  <span className={`maintenance-status maintenance-status--${task.status}`}>{humanize(task.status)}</span>
                  <span className={`maintenance-priority maintenance-priority--${task.priority}`}>{humanize(task.priority)}</span>
                  <small>{task.assignedTechnician || "Unassigned"}</small>
                </span>
              </button>
            ))}
          </div>

          {view !== "due_soon" && (
            <div className="pagination maintenance-list-panel__pagination">
              <button disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} type="button">Previous</button>
              <span>Page {result.page} of {result.totalPages}</span>
              <button disabled={page >= result.totalPages || loading} onClick={() => setPage((value) => value + 1)} type="button">Next</button>
            </div>
          )}
        </section>

        <aside className="panel maintenance-detail-panel">
          {!selectedTask || !selectedDraft ? (
            <div className="maintenance-detail-panel__empty">
              <h2>Select a maintenance task</h2>
              <p>Task information and scheduling controls will appear here.</p>
            </div>
          ) : (
            <>
              <div className="maintenance-detail-panel__heading">
                <div>
                  <p className="eyebrow">{humanize(selectedTask.type)} maintenance</p>
                  <h2>{selectedTask.title}</h2>
                  <Link to={`/assets/${selectedTask.assetId}`}>{selectedTask.assetName} · {selectedTask.assetId}</Link>
                </div>
                <span className={`maintenance-status maintenance-status--${selectedTask.status}`}>
                  {humanize(selectedTask.status)}
                </span>
              </div>

              <dl className="maintenance-detail-panel__facts">
                <div><dt>Due date</dt><dd>{formatDate(selectedTask.dueDate)}</dd></div>
                <div><dt>Scheduled</dt><dd>{formatDate(selectedTask.scheduledFor, true)}</dd></div>
                <div><dt>Priority</dt><dd>{humanize(selectedTask.priority)}</dd></div>
                <div><dt>Location</dt><dd>{selectedTask.location}</dd></div>
              </dl>

              <div className="maintenance-detail-panel__description">
                <h3>Work description</h3>
                <p>{selectedTask.description}</p>
              </div>

              <form className="maintenance-schedule-form" onSubmit={(event) => { event.preventDefault(); saveLocalDraft(); }}>
                <div className="maintenance-schedule-form__heading">
                  <h3>Scheduling draft</h3>
                  <p>Prepare changes before the publishing endpoint is connected.</p>
                </div>
                <label>
                  Scheduled date and time
                  <input
                    type="datetime-local"
                    value={selectedDraft.scheduledFor}
                    onChange={(event) => updateDraft("scheduledFor", event.target.value)}
                  />
                </label>
                <label>
                  Assigned technician
                  <input
                    placeholder="Technician name"
                    value={selectedDraft.assignedTechnician}
                    onChange={(event) => updateDraft("assignedTechnician", event.target.value)}
                  />
                </label>
                <label>
                  Internal notes
                  <textarea
                    placeholder="Add access notes, required parts or preparation details"
                    rows={4}
                    value={selectedDraft.notes}
                    onChange={(event) => updateDraft("notes", event.target.value)}
                  />
                </label>
                <button className="primary-button maintenance-schedule-form__submit" type="submit">Save local draft</button>
              </form>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
