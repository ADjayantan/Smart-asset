import { Router } from "express";
import type { AssetCondition, CreateAssetInput, CreateIssueReportInput } from "@asset-monitor/shared";
import {
  createAsset,
  createIssueReport,
  findAsset,
  getDepartments,
  getIssueReports,
  listAssets
} from "../services/asset-service.js";

export const assetsRouter = Router();

function parsePositiveInteger(value: unknown, fallback: number) {
  const parsed = typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

assetsRouter.get("/meta/departments", (_request, response) => {
  response.json(getDepartments());
});

assetsRouter.get("/", (request, response) => {
  const condition = typeof request.query.condition === "string"
    ? request.query.condition as AssetCondition
    : undefined;

  response.json(listAssets({
    search: typeof request.query.search === "string" ? request.query.search : undefined,
    condition,
    department: typeof request.query.department === "string" ? request.query.department : undefined,
    page: parsePositiveInteger(request.query.page, 1),
    pageSize: parsePositiveInteger(request.query.pageSize, 20)
  }));
});

assetsRouter.post("/", (request, response) => {
  try {
    response.status(201).json(createAsset(request.body as CreateAssetInput));
  } catch (error) {
    response.status(400).json({ message: error instanceof Error ? error.message : "Could not create system" });
  }
});

assetsRouter.get("/:assetId/issues", (request, response) => {
  if (!findAsset(request.params.assetId)) {
    response.status(404).json({ message: "System not found" });
    return;
  }
  response.json(getIssueReports(request.params.assetId));
});

assetsRouter.post("/:assetId/issues", (request, response) => {
  try {
    const input = request.body as Omit<CreateIssueReportInput, "assetId" | "source">;
    response.status(201).json(createIssueReport({ ...input, assetId: request.params.assetId, source: "admin" }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create issue report";
    response.status(message === "System not found" ? 404 : 400).json({ message });
  }
});

assetsRouter.get("/:assetId", (request, response) => {
  const asset = findAsset(request.params.assetId);
  if (!asset) {
    response.status(404).json({ message: "System not found" });
    return;
  }
  response.json(asset);
});
