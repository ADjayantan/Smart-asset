import { Router } from "express";
import {
  getDashboardSummary,
  getDepartmentHealth,
  getRecentActivity
} from "../services/asset-service.js";

export const dashboardRouter = Router();

dashboardRouter.get("/summary", (_request, response) => {
  response.json(getDashboardSummary());
});

dashboardRouter.get("/departments", (_request, response) => {
  response.json(getDepartmentHealth());
});

dashboardRouter.get("/activity", (request, response) => {
  response.json(getRecentActivity(Number(request.query.limit) || 8));
});
