import { Router } from "express";
import { config } from "../config.js";
import { prisma } from "../db.js";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  let database: "up" | "down" = "up";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "down";
  }
  res.status(database === "up" ? 200 : 503).json({
    status: database === "up" ? "ok" : "degraded",
    database,
    // Redis and the background queue arrive with the menu import, after the first slice.
    queue: "not used in the first slice",
    uptimeSeconds: Math.round(process.uptime()),
    version: config.version,
  });
});
