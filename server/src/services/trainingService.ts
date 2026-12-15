import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { trainingSessions } from "../db/schema.js";
import { getCategoryBySlug } from "../repositories/categoriesRepository.js";
import { getActivityById } from "../repositories/activitiesRepository.js";
import type { Intensity } from "../lib/intensity.js";
import {
  ActivityValidationError,
  deleteActivityIn,
  registerActivityIn,
  type RegisterActivityResult,
  type UndoActivityResult,
} from "./activitiesService.js";

/** How many sessions the programme has (client/src/lib/training.ts). */
export const TRAINING_SESSIONS = 35;

export type TrainingSession = typeof trainingSessions.$inferSelect;

/** A broken rule in the request: the route answers it with a 400. */
export class TrainingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TrainingValidationError";
  }
}

/**
 * What a session is worth, by its stretch of the programme: the first fourteen
 * are a Chispa (getting the body used to it again), the next fourteen an
 * Impulso, the last seven All-Out. The effort grows, and so does what it earns.
 */
export function intensityOf(session: number): Intensity {
  if (session <= 14) return "chispa";
  if (session <= 28) return "impulso";
  return "all_out";
}

export async function getTrainingSessions(): Promise<TrainingSession[]> {
  return db.select().from(trainingSessions).orderBy(trainingSessions.session);
}

/**
 * Ticks a session done and logs it in Cuerpo, at its stretch's intensity, in
 * one transaction: the tick and its XP land together or not at all. Any
 * session can be ticked, in any order: the order is advice, not a lock.
 */
export async function completeSession(
  session: number,
  title: string,
): Promise<{ session: TrainingSession; activity: RegisterActivityResult }> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(trainingSessions)
      .where(eq(trainingSessions.session, session));
    if (existing) throw new TrainingValidationError("Esa sesión ya está hecha");

    const cuerpo = await getCategoryBySlug("cuerpo", tx);
    if (!cuerpo) throw new Error("The Cuerpo category is missing");

    const now = new Date();
    const activity = await registerActivityIn(tx, {
      categoryId: cuerpo.id,
      description: title,
      intensity: intensityOf(session),
      date: now,
    });

    const [row] = await tx
      .insert(trainingSessions)
      .values({ session, activityId: activity.activity.id, doneAt: now })
      .returning();

    return { session: row, activity };
  });
}

/**
 * Unticks a session, undoing its activity: the "undo a log from today"
 * exception in docs/DESIGN.md, bound by the same window. A session done on
 * another day keeps its XP and stays ticked. If its activity was already
 * undone from Cuerpo's history, the session simply reopens.
 */
export async function reopenSession(
  session: number,
): Promise<{ session: number; undo: UndoActivityResult | null }> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(trainingSessions)
      .where(eq(trainingSessions.session, session));
    if (!existing) throw new TrainingValidationError("Esa sesión no está hecha");

    let undo: UndoActivityResult | null = null;
    if (existing.activityId !== null && (await getActivityById(existing.activityId, tx))) {
      try {
        undo = await deleteActivityIn(tx, existing.activityId);
      } catch (error) {
        if (error instanceof ActivityValidationError) {
          throw new TrainingValidationError(
            "Esta sesión se hizo otro día y su XP ya cuenta: ya no se puede desmarcar.",
          );
        }
        throw error;
      }
    }

    await tx.delete(trainingSessions).where(eq(trainingSessions.session, session));
    return { session, undo };
  });
}
