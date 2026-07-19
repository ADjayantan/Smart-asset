export const DEMO_SESSION_KEY = "smart-asset-monitor-session";

export function hasDemoSession() {
  return Boolean(
    window.localStorage.getItem(DEMO_SESSION_KEY)
    || window.sessionStorage.getItem(DEMO_SESSION_KEY)
  );
}

export function clearDemoSession() {
  window.localStorage.removeItem(DEMO_SESSION_KEY);
  window.sessionStorage.removeItem(DEMO_SESSION_KEY);
}
