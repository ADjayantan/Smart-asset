import { useEffect, useState, type FormEvent } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { clearDemoSession } from "../session";
import { Icon, type IconName } from "./Icon";

const navigation: Array<{ to: string; label: string; icon: IconName; end?: boolean }> = [
  { to: "/", label: "Overview", icon: "overview", end: true },
  { to: "/systems", label: "Systems", icon: "systems" },
  { to: "/maintenance", label: "Maintenance", icon: "maintenance" },
  { to: "/notifications", label: "Alerts", icon: "alerts" },
  { to: "/qr-tags", label: "QR Tags", icon: "qr" }
];

export function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const refreshUnreadCount = () => {
      api.getSummary().then((summary) => setUnreadCount(summary.unreadNotifications)).catch(() => undefined);
    };
    refreshUnreadCount();
    window.addEventListener("smart-asset:notifications-updated", refreshUnreadCount);
    window.addEventListener("smart-asset:data-changed", refreshUnreadCount);
    window.addEventListener("storage", refreshUnreadCount);
    window.addEventListener("focus", refreshUnreadCount);
    return () => {
      window.removeEventListener("smart-asset:notifications-updated", refreshUnreadCount);
      window.removeEventListener("smart-asset:data-changed", refreshUnreadCount);
      window.removeEventListener("storage", refreshUnreadCount);
      window.removeEventListener("focus", refreshUnreadCount);
    };
  }, [location.pathname]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const value = globalSearch.trim();
    navigate(value ? `/systems?search=${encodeURIComponent(value)}` : "/systems");
  }

  return (
    <div className="app-shell">
      <button
        aria-label="Close navigation"
        className={`nav-scrim ${mobileNavOpen ? "is-visible" : ""}`}
        onClick={() => setMobileNavOpen(false)}
      />

      <aside className={`sidebar ${mobileNavOpen ? "is-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark"><Icon name="systems" size={20} /></span>
          <div className="brand-copy">
            <strong>Smart Asset</strong>
            <small>Monitor</small>
          </div>
          <button className="sidebar-close icon-button" aria-label="Close menu" onClick={() => setMobileNavOpen(false)}>
            <Icon name="close" />
          </button>
        </div>

        <p className="nav-label">Workspace</p>
        <nav className="primary-nav" aria-label="Primary navigation">
          {navigation.map((item) => (
            <NavLink className={({ isActive }) => isActive ? "active" : ""} end={item.end} key={item.to} to={item.to}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.icon === "alerts" && unreadCount > 0 && <b>{unreadCount}</b>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-lower">
          <a href="#settings" onClick={(event) => event.preventDefault()}><Icon name="settings" /><span>Settings</span></a>
          <NavLink to="/login" onClick={clearDemoSession}><Icon name="logout" /><span>Log out</span></NavLink>
          <div className="admin-profile">
            <span className="avatar">AK</span>
            <div><strong>Admin Kumar</strong><small><i /> Organisation admin</small></div>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}>
            <Icon name="menu" />
          </button>
          <form className="global-search" onSubmit={submitSearch}>
            <Icon name="search" />
            <input
              aria-label="Global system search"
              onChange={(event) => setGlobalSearch(event.target.value)}
              placeholder="Search system ID, name or location"
              value={globalSearch}
            />
          </form>
          <div className="topbar-actions">
            <span className="sync-state"><Icon name="sync" size={15} /><span>Demo data ready</span></span>
            <NavLink aria-label={`${unreadCount} unread alerts`} className="alert-button icon-button" to="/notifications">
              <Icon name="alerts" />
              {unreadCount > 0 && <i />}
            </NavLink>
            <span className="topbar-avatar">AK</span>
          </div>
        </header>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
