export const DEMO_SESSION_KEY = "smart-asset-monitor-session";
const ADMIN_RETURN_TO_KEY = "smart-asset-admin-return-to";

interface DemoSession {
  email: string;
  signedInAt: string;
}

function hasValidSession(storage: Storage) {
  try {
    const raw = storage.getItem(DEMO_SESSION_KEY);
    if (!raw) return false;
    const value = JSON.parse(raw) as Partial<DemoSession>;
    const valid = typeof value.email === "string"
      && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)
      && typeof value.signedInAt === "string"
      && Number.isFinite(new Date(value.signedInAt).getTime());
    if (!valid) storage.removeItem(DEMO_SESSION_KEY);
    return valid;
  } catch {
    try { storage.removeItem(DEMO_SESSION_KEY); } catch { /* storage is unavailable */ }
    return false;
  }
}

export function hasDemoSession() {
  return hasValidSession(window.localStorage) || hasValidSession(window.sessionStorage);
}

export function clearDemoSession() {
  try { window.localStorage.removeItem(DEMO_SESSION_KEY); } catch { /* storage is unavailable */ }
  try { window.sessionStorage.removeItem(DEMO_SESSION_KEY); } catch { /* storage is unavailable */ }
  clearPendingAdminReturnTo();
}

const allowedAdminPaths = [
  /^\/$/,
  /^\/systems\/?$/,
  /^\/assets\/[A-Za-z0-9_-]{1,80}\/?$/,
  /^\/maintenance\/?$/,
  /^\/notifications\/?$/,
  /^\/alerts\/?$/,
  /^\/qr-tags\/?$/
];

export function safeAdminReturnTo(value: unknown): string {
  if (
    typeof value !== "string"
    || value.length > 4096
    || !value.startsWith("/")
    || value.startsWith("//")
    || value.includes("\\")
    || /[\u0000-\u001f\u007f]/.test(value)
  ) return "/";

  try {
    const base = "https://smart-asset.invalid";
    const url = new URL(value, base);
    if (url.origin !== base || !allowedAdminPaths.some((pattern) => pattern.test(url.pathname))) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

export function rememberAdminReturnTo(value: unknown) {
  const returnTo = safeAdminReturnTo(value);
  try { window.sessionStorage.setItem(ADMIN_RETURN_TO_KEY, returnTo); } catch { /* storage is unavailable */ }
  return returnTo;
}

export function getPendingAdminReturnTo(): string {
  try { return safeAdminReturnTo(window.sessionStorage.getItem(ADMIN_RETURN_TO_KEY)); } catch { return "/"; }
}

export function clearPendingAdminReturnTo() {
  try { window.sessionStorage.removeItem(ADMIN_RETURN_TO_KEY); } catch { /* storage is unavailable */ }
}
