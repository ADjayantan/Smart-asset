import { Router } from "express";
import type { AssetCondition } from "@asset-monitor/shared";
import { findAsset, getDepartments, listAssets } from "../services/asset-service.js";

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

assetsRouter.get("/:assetId", (request, response) => {
  const asset = findAsset(request.params.assetId);
  if (!asset) {
    response.status(404).json({ message: "System not found" });
    return;
  }
  response.json(asset);
});
