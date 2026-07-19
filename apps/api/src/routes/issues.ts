import { Router } from "express";
import { getIssueReports } from "../services/asset-service.js";

export const issuesRouter = Router();

issuesRouter.get("/", (_request, response) => {
  response.json(getIssueReports());
});
