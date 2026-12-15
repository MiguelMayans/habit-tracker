import express from "express";
import cors from "cors";
import { pinoHttp } from "pino-http";
import { logger } from "./lib/logger.js";
import { allowedOrigin } from "./lib/origins.js";
import { requireApiKey } from "./middleware/requireApiKey.js";
import { healthRouter } from "./routes/health.js";
import { categoriesRouter } from "./routes/categories.js";
import { focusesRouter } from "./routes/focuses.js";
import { activitiesRouter } from "./routes/activities.js";
import { missionsRouter } from "./routes/missions.js";
import { worksRouter } from "./routes/works.js";
import { trainingRouter } from "./routes/training.js";

/**
 * The Express app, not listening on any port.
 *
 * It is kept apart from the startup because it has two lives: locally
 * `index.ts` brings it up with `listen`, and in production the Netlify
 * function wraps it, where there is no port to open — the platform listens.
 */
export const app = express();
app.disable("x-powered-by");

app.use(pinoHttp({ logger }));

// In production the client and the API share a domain, so there is no CORS to
// resolve. This is for development, where Vite serves on :5173 and the server
// on :3000, and the browser treats them as different origins. Only pages served
// from this same computer are let in (lib/origins.ts), not any website.
app.use(cors({ origin: allowedOrigin }));

app.use(express.json());
// /health stays open: it is how you check a deploy, and it reveals nothing
// beyond whether the database answers.
app.use(healthRouter);
app.use(requireApiKey);
app.use(categoriesRouter);
app.use(focusesRouter);
app.use(activitiesRouter);
app.use(missionsRouter);
app.use(worksRouter);
app.use(trainingRouter);
