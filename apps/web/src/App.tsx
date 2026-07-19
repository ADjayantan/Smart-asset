import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { AssetDetailPage } from "./pages/AssetDetailPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { MaintenancePage } from "./pages/MaintenancePage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { PublicAssetPage } from "./pages/PublicAssetPage";
import { QRTagsPage } from "./pages/QRTagsPage";
import { SystemsPage } from "./pages/SystemsPage";
import { hasDemoSession } from "./session";

function AdminShellRoute() {
  return hasDemoSession() ? <AppShell /> : <Navigate to="/login" replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="scan/:assetId" element={<PublicAssetPage />} />
      <Route element={<AdminShellRoute />}>
        <Route index element={<DashboardPage />} />
        <Route path="systems" element={<SystemsPage />} />
        <Route path="assets/:assetId" element={<AssetDetailPage />} />
        <Route path="maintenance" element={<MaintenancePage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="alerts" element={<Navigate to="/notifications" replace />} />
        <Route path="qr-tags" element={<QRTagsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
