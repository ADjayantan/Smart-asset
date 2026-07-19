import cors from "cors";
import express from "express";
import { assetsRouter } from "./routes/assets.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { maintenanceRouter } from "./routes/maintenance.js";
import { notificationsRouter } from "./routes/notifications.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(cors({ origin: process.env.WEB_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", service: "smart-asset-monitor-api" });
});

app.use("/api/dashboard", dashboardRouter);
app.use("/api/assets", assetsRouter);
app.use("/api/maintenance", maintenanceRouter);
app.use("/api/notifications", notificationsRouter);

app.use((_request, response) => {
  response.status(404).json({ message: "Route not found" });
});

app.listen(port, () => {
  console.log(`Asset Monitor API running at http://localhost:${port}/api`);
});
