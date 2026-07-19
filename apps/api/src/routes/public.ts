import type { CreateIssueReportInput } from "@asset-monitor/shared";
import { Router } from "express";
import { createIssueReport } from "../services/asset-service.js";

export const publicRouter = Router();

publicRouter.post("/assets/:assetId/issues", (request, response) => {
  try {
    const input = request.body as Omit<CreateIssueReportInput, "assetId" | "source">;
    response.status(201).json(createIssueReport({
      ...input,
      assetId: request.params.assetId,
      source: "public_qr"
    }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create issue report";
    response.status(message === "System not found" ? 404 : 400).json({ message });
  }
});
