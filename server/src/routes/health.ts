import { Router } from "express";
import { db } from "../db/index.js";
import { categories } from "../db/schema.js";
import { logger } from "../lib/logger.js";

export const healthRouter = Router();

healthRouter.get("/health", async (req, res) => {
  try {
    const result = await db.select().from(categories);
    res.json({
      status: "ok",
      database: "connected",
      categoriesCount: result.length,
    });
  } catch (error) {
    // The detail goes to the log: this route is open to anyone.
    logger.error({ err: error }, "Health check failed");
    res.status(500).json({
      status: "error",
      database: "disconnected",
    });
  }
});
