import type { AppNotification, NotificationSeverity } from "@asset-monitor/shared";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

type SeverityFilter = "all" | NotificationSeverity;
type ReadFilter = "all" | "unread" | "read";

function formatNotificationDate(dateValue: string) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("all");
  const [readFilter, setReadFilter] = useState<ReadFilter>("all");
  const [markingIds, setMarkingIds] = useState<Set<string>>(() => new Set());
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  async function loadNotifications() {
    setIsLoading(true);
    setLoadError("");
    try {
      setNotifications(await api.getNotifications());
    } catch (requestError) {
      setLoadError(requestError instanceof Error ? requestError.message : "Could not load notifications.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadNotifications();
    const refresh = () => void loadNotifications();
    window.addEventListener("smart-asset:data-changed", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("smart-asset:data-changed", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  async function markRead(notification: AppNotification) {
    if (notification.read || markingIds.has(notification.id) || isMarkingAll) return;
    setActionError("");
    setMarkingIds((current) => new Set(current).add(notification.id));

    try {
      await api.markNotificationRead(notification.id);
      setNotifications((items) => items.map((item) => (
        item.id === notification.id ? { ...item, read: true } : item
      )));
      window.dispatchEvent(new Event("smart-asset:notifications-updated"));
    } catch (requestError) {
      setActionError(requestError instanceof Error ? requestError.message : "Could not mark the notification as read.");
    } finally {
      setMarkingIds((current) => {
        const next = new Set(current);
        next.delete(notification.id);
        return next;
      });
    }
  }

  async function markAllRead() {
    const unreadItems = notifications.filter((notification) => !notification.read);
    if (unreadItems.length === 0 || isMarkingAll) return;

    setActionError("");
    setIsMarkingAll(true);
    const results = await Promise.allSettled(
      unreadItems.map((notification) => api.markNotificationRead(notification.id))
    );
    const updatedIds = new Set(
      unreadItems
        .filter((_, index) => results[index].status === "fulfilled")
        .map((notification) => notification.id)
    );
    const failureCount = results.length - updatedIds.size;

    setNotifications((items) => items.map((item) => (
      updatedIds.has(item.id) ? { ...item, read: true } : item
    )));
    if (updatedIds.size > 0) window.dispatchEvent(new Event("smart-asset:notifications-updated"));
    if (failureCount > 0) {
      setActionError(`${failureCount} notification${failureCount === 1 ? "" : "s"} could not be updated. Try again.`);
    }
    setIsMarkingAll(false);
  }

  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const criticalCount = notifications.filter((notification) => notification.severity === "critical").length;

  const filteredNotifications = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return notifications.filter((notification) => {
      const matchesSeverity = severityFilter === "all" || notification.severity === severityFilter;
      const matchesReadState = readFilter === "all"
        || (readFilter === "read" ? notification.read : !notification.read);
      const matchesSearch = !normalizedQuery || [notification.title, notification.message, notification.assetId]
        .some((value) => value.toLowerCase().includes(normalizedQuery));
      return matchesSeverity && matchesReadState && matchesSearch;
    });
  }, [notifications, readFilter, searchQuery, severityFilter]);

  const hasActiveFilters = searchQuery.trim() !== "" || severityFilter !== "all" || readFilter !== "all";

  function clearFilters() {
    setSearchQuery("");
    setSeverityFilter("all");
    setReadFilter("all");
  }

  return (
    <div className="notifications-page">
      <header className="page-header notifications-page-header">
        <div>
          <p className="eyebrow">Automated alerts</p>
          <h1>Notification centre</h1>
          <p>Review maintenance warnings and system events that need attention.</p>
        </div>
        <button
          className="notifications-mark-all-button"
          type="button"
          disabled={isLoading || isMarkingAll || unreadCount === 0}
          onClick={() => void markAllRead()}
        >
          {isMarkingAll ? "Updating..." : "Mark all as read"}
        </button>
      </header>

      <section className="notification-summary" aria-label="Notification summary">
        <article className="notification-summary-card">
          <span>Total alerts</span><strong>{notifications.length}</strong>
        </article>
        <article className="notification-summary-card notification-summary-unread">
          <span>Unread</span><strong>{unreadCount}</strong>
        </article>
        <article className="notification-summary-card notification-summary-critical">
          <span>Critical</span><strong>{criticalCount}</strong>
        </article>
      </section>

      <section className="notifications-panel panel" aria-labelledby="notifications-list-heading">
        <div className="notifications-toolbar">
          <div>
            <h2 id="notifications-list-heading">All notifications</h2>
            <p>{filteredNotifications.length} of {notifications.length} shown</p>
          </div>

          <div className="notification-filters" role="search">
            <label className="notification-search-field">
              <span className="visually-hidden">Search notifications</span>
              <input
                type="search"
                value={searchQuery}
                placeholder="Search by alert or system ID"
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </label>
            <label>
              <span className="visually-hidden">Filter by severity</span>
              <select
                value={severityFilter}
                aria-label="Filter by severity"
                onChange={(event) => setSeverityFilter(event.target.value as SeverityFilter)}
              >
                <option value="all">All severities</option>
                <option value="critical">Critical</option>
                <option value="warning">Warning</option>
                <option value="info">Information</option>
              </select>
            </label>
            <label>
              <span className="visually-hidden">Filter by read state</span>
              <select
                value={readFilter}
                aria-label="Filter by read state"
                onChange={(event) => setReadFilter(event.target.value as ReadFilter)}
              >
                <option value="all">All states</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </select>
            </label>
          </div>
        </div>

        {actionError && (
          <div className="error-banner notification-action-error" role="alert">
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError("")}>Dismiss</button>
          </div>
        )}

        {isLoading ? (
          <div className="notifications-state" role="status">
            <span className="loading-spinner" aria-hidden="true" />
            <h3>Loading notifications</h3>
            <p>Getting the latest system events.</p>
          </div>
        ) : loadError ? (
          <div className="notifications-state notifications-error-state" role="alert">
            <span className="state-icon" aria-hidden="true">!</span>
            <h3>Notifications could not be loaded</h3>
            <p>{loadError}</p>
            <button type="button" onClick={() => void loadNotifications()}>Try again</button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="notifications-state">
            <span className="state-icon state-icon-success" aria-hidden="true">✓</span>
            <h3>No notifications yet</h3>
            <p>New maintenance alerts and system events will appear here.</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="notifications-state">
            <span className="state-icon" aria-hidden="true">⌕</span>
            <h3>No matching notifications</h3>
            <p>Try changing your search or filters.</p>
            {hasActiveFilters && <button type="button" onClick={clearFilters}>Clear filters</button>}
          </div>
        ) : (
          <div className="notification-list">
            {filteredNotifications.map((notification) => {
              const isUpdating = markingIds.has(notification.id);
              return (
                <article
                  className={`notification-card severity-${notification.severity} ${notification.read ? "is-read" : "is-unread"}`}
                  key={notification.id}
                >
                  <span className="notification-icon" aria-hidden="true">
                    {notification.severity === "info" ? "i" : "!"}
                  </span>
                  <div className="notification-content">
                    <div className="notification-meta">
                      <span className={`notification-severity-label severity-label-${notification.severity}`}>
                        {notification.severity === "info" ? "Information" : notification.severity}
                      </span>
                      {!notification.read && <span className="notification-unread-label">Unread</span>}
                      <time dateTime={notification.createdAt}>{formatNotificationDate(notification.createdAt)}</time>
                    </div>
                    <h3>{notification.title}</h3>
                    <p>{notification.message}</p>
                    <Link className="notification-asset-link" to={`/assets/${encodeURIComponent(notification.assetId)}`}>
                      View system {notification.assetId} <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                  <div className="notification-actions">
                    {notification.read ? (
                      <span className="notification-read-status">Read</span>
                    ) : (
                      <button
                        type="button"
                        disabled={isUpdating || isMarkingAll}
                        onClick={() => void markRead(notification)}
                      >
                        {isUpdating ? "Updating..." : "Mark as read"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
