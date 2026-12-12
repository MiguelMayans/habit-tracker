import { Router, type Response } from "express";
import {
  completeSession,
  getTrainingSessions,
  reopenSession,
  TRAINING_SESSIONS,
  TrainingValidationError,
} from "../services/trainingService.js";
import { logger } from "../lib/logger.js";

export const trainingRouter = Router();

/** A session's number, 1..30, or null after answering with a 400. */
function parseSession(raw: string, res: Response): number | null {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > TRAINING_SESSIONS) {
    res.status(400).json({ message: `La sesión debe ser un número del 1 al ${TRAINING_SESSIONS}` });
    return null;
  }
  return n;
}

/** A broken rule is a 400; anything else, a logged 500. */
function fail(res: Response, error: unknown, what: string, message: string) {
  if (error instanceof TrainingValidationError) {
    res.status(400).json({ message: error.message });
    return;
  }
  logger.error({ err: error }, what);
  res.status(500).json({ message });
}

trainingRouter.get("/training", async (_req, res) => {
  try {
    res.json(await getTrainingSessions());
  } catch (error) {
    fail(res, error, "Failed to list training sessions", "Error al cargar el entreno");
  }
});

trainingRouter.post("/training/:session/complete", async (req, res) => {
  const session = parseSession(req.params.session, res);
  if (session === null) return;

  // The title is what the activity will read as in Cuerpo's history.
  const title = req.body?.title;
  if (typeof title !== "string" || title.trim() === "" || title.length > 200) {
    res.status(400).json({ message: "La sesión necesita un título de hasta 200 caracteres" });
    return;
  }

  try {
    res.json(await completeSession(session, title.trim()));
  } catch (error) {
    fail(res, error, "Failed to complete a training session", "Error al marcar la sesión");
  }
});

trainingRouter.post("/training/:session/reopen", async (req, res) => {
  const session = parseSession(req.params.session, res);
  if (session === null) return;

  try {
    res.json(await reopenSession(session));
  } catch (error) {
    fail(res, error, "Failed to reopen a training session", "Error al desmarcar la sesión");
  }
});
