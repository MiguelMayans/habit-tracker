import { Router, type Response } from "express";
import {
  createWork,
  deleteWork,
  getWorks,
  logSession,
  updateWork,
  WorkValidationError,
  type EditableWork,
} from "../services/worksService.js";
import type { WorkMilestone, WorkTheme } from "../db/schema.js";
import { WORK_KINDS, WORK_STATUSES } from "../repositories/worksRepository.js";
import { INTENSITIES, isIntensity } from "../lib/intensity.js";
import { logger } from "../lib/logger.js";

export const worksRouter = Router();

const TITLE_MAX = 200;
const PROGRESS_MAX = 80;
const TAGLINE_MAX = 140;
const SKIP_NOTE_MAX = 400;
const MILESTONES_MAX = 60;
const MILESTONE_TITLE_MAX = 140;
const MILESTONE_NOTE_MAX = 300;
const THEME_COLORS = 6;

/** An optional line of text: trimmed, and empty means "none", like null. */
function parseText(
  value: unknown,
  name: string,
  max: number,
): { value: string | null } | string {
  if (value !== null && typeof value !== "string") {
    return `${name} debe ser un texto, o null`;
  }
  const text = value?.trim() ?? "";
  if (text.length > max) return `${name} no puede pasar de ${max} caracteres`;
  return { value: text === "" ? null : text };
}

/** The poster's look. Only its shape is checked: what it means is the client's. */
function parseTheme(value: unknown): { value: WorkTheme | null } | string {
  if (value === null) return { value: null };
  const t = value as Partial<WorkTheme> | undefined;
  const word = (v: unknown) => typeof v === "string" && /^[a-z]{1,16}$/.test(v);
  if (
    typeof t !== "object" ||
    !Array.isArray(t.colors) ||
    t.colors.length !== THEME_COLORS ||
    !t.colors.every((c) => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c)) ||
    !word(t.land) ||
    !word(t.orb) ||
    typeof t.stars !== "boolean" ||
    (t.motif !== undefined && !word(t.motif))
  ) {
    return "theme no tiene la forma esperada";
  }
  return {
    value: {
      colors: t.colors,
      land: t.land!,
      orb: t.orb!,
      stars: t.stars,
      ...(t.motif !== undefined ? { motif: t.motif } : {}),
    },
  };
}

function parseMilestones(value: unknown): { value: WorkMilestone[] | null } | string {
  if (value === null) return { value: null };
  if (!Array.isArray(value)) return "milestones debe ser una lista, o null";
  if (value.length > MILESTONES_MAX) {
    return `Una obra no puede tener más de ${MILESTONES_MAX} hitos`;
  }

  const out: WorkMilestone[] = [];
  const seen = new Set<string>();
  for (const raw of value as Record<string, unknown>[]) {
    if (typeof raw !== "object" || raw === null) return "Cada hito debe ser un objeto";
    const { id, doneAt } = raw;
    if (typeof id !== "string" || !/^[\w-]{1,40}$/.test(id) || seen.has(id)) {
      return "Cada hito necesita un id propio";
    }
    seen.add(id);

    const title = parseText(raw.title, "El hito", MILESTONE_TITLE_MAX);
    if (typeof title === "string") return title;
    if (title.value === null) return "Un hito necesita un título";
    const note = parseText(raw.note ?? null, "La nota del hito", MILESTONE_NOTE_MAX);
    if (typeof note === "string") return note;

    const reveal = parseText(raw.reveal ?? null, "Lo que desvela el hito", MILESTONE_TITLE_MAX);
    if (typeof reveal === "string") return reveal;

    if (doneAt !== null && doneAt !== undefined) {
      if (typeof doneAt !== "string" || Number.isNaN(new Date(doneAt).getTime())) {
        return "doneAt debe ser una fecha válida, o null";
      }
    }
    out.push({
      id,
      title: title.value,
      note: note.value,
      ...(reveal.value === null ? {} : { reveal: reveal.value }),
      doneAt: typeof doneAt === "string" ? new Date(doneAt).toISOString() : null,
    });
  }
  // An empty trail is no trail.
  return { value: out.length === 0 ? null : out };
}

/**
 * Validates the editable fields. Each one may be absent (left as it is);
 * `progress` and `rating` may also be `null`, which clears them. Returns the
 * clean values, or an error message for a 400.
 */
function parseFields(body: Record<string, unknown>): EditableWork | string {
  const out: EditableWork = {};

  if (body.kind !== undefined) {
    if (!WORK_KINDS.includes(body.kind as never)) {
      return `kind debe ser uno de: ${WORK_KINDS.join(", ")}`;
    }
    out.kind = body.kind as EditableWork["kind"];
  }

  if (body.status !== undefined) {
    if (!WORK_STATUSES.includes(body.status as never)) {
      return `status debe ser uno de: ${WORK_STATUSES.join(", ")}`;
    }
    out.status = body.status as EditableWork["status"];
  }

  if (body.title !== undefined) {
    if (typeof body.title !== "string") return "title debe ser un texto";
    const title = body.title.trim();
    if (title === "") return "La obra necesita un título";
    if (title.length > TITLE_MAX) {
      return `El título no puede pasar de ${TITLE_MAX} caracteres`;
    }
    out.title = title;
  }

  if (body.progress !== undefined) {
    if (body.progress !== null && typeof body.progress !== "string") {
      return "progress debe ser un texto, o null";
    }
    const progress = body.progress?.trim() ?? "";
    if (progress.length > PROGRESS_MAX) {
      return `El progreso no puede pasar de ${PROGRESS_MAX} caracteres`;
    }
    // Empty means "no progress noted", the same as null.
    out.progress = progress === "" ? null : progress;
  }

  if (body.percent !== undefined) {
    const v = body.percent;
    if (v !== null && !(Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100)) {
      return "percent debe ser un entero de 0 a 100, o null";
    }
    out.percent = v as number | null;
  }

  if (body.tagline !== undefined) {
    const r = parseText(body.tagline, "La frase", TAGLINE_MAX);
    if (typeof r === "string") return r;
    out.tagline = r.value;
  }

  if (body.skipNote !== undefined) {
    const r = parseText(body.skipNote, "Lo que te puedes saltar", SKIP_NOTE_MAX);
    if (typeof r === "string") return r;
    out.skipNote = r.value;
  }

  if (body.theme !== undefined) {
    const r = parseTheme(body.theme);
    if (typeof r === "string") return r;
    out.theme = r.value;
  }

  if (body.milestones !== undefined) {
    const r = parseMilestones(body.milestones);
    if (typeof r === "string") return r;
    out.milestones = r.value;
  }

  // Only to restore it when a session is undone: logging one sets it.
  if (body.lastSessionAt !== undefined) {
    if (body.lastSessionAt === null) {
      out.lastSessionAt = null;
    } else {
      const when = new Date(body.lastSessionAt as string);
      if (Number.isNaN(when.getTime())) {
        return "lastSessionAt debe ser una fecha válida, o null";
      }
      out.lastSessionAt = when;
    }
  }

  if (body.rating !== undefined) {
    const r = body.rating;
    if (r !== null && !(Number.isInteger(r) && (r as number) >= 1 && (r as number) <= 5)) {
      return "rating debe ser un entero de 1 a 5, o null";
    }
    out.rating = r as number | null;
  }

  return out;
}

function parseId(raw: string, res: Response): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: "El id debe ser un número entero" });
    return null;
  }
  return id;
}

/** A broken business rule is a 400; anything else, a logged 500. */
function fail(res: Response, error: unknown, what: string, message: string) {
  if (error instanceof WorkValidationError) {
    res.status(400).json({ message: error.message });
    return;
  }
  logger.error({ err: error }, what);
  res.status(500).json({ message });
}

worksRouter.get("/works", async (_req, res) => {
  try {
    res.json(await getWorks());
  } catch (error) {
    fail(res, error, "Failed to list works", "Error al listar el refugio");
  }
});

worksRouter.post("/works", async (req, res) => {
  const fields = parseFields(req.body ?? {});
  if (typeof fields === "string") {
    res.status(400).json({ message: fields });
    return;
  }
  if (!fields.title || !fields.kind) {
    res.status(400).json({ message: "La obra necesita título y tipo" });
    return;
  }

  try {
    const work = await createWork({
      ...fields,
      kind: fields.kind,
      title: fields.title,
      // Adding something is, most of the time, adding what you have going.
      status: fields.status ?? "active",
    });
    res.status(201).json(work);
  } catch (error) {
    fail(res, error, "Failed to create the work", "Error al añadir la obra");
  }
});

worksRouter.patch("/works/:id", async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) return;

  const fields = parseFields(req.body ?? {});
  if (typeof fields === "string") {
    res.status(400).json({ message: fields });
    return;
  }

  try {
    res.json(await updateWork(id, fields));
  } catch (error) {
    fail(res, error, "Failed to update the work", "Error al editar la obra");
  }
});

worksRouter.post("/works/:id/session", async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) return;

  const { intensity } = req.body ?? {};
  if (!isIntensity(intensity)) {
    res.status(400).json({
      message: `intensity es obligatoria y debe ser una de: ${INTENSITIES.join(", ")}`,
    });
    return;
  }

  try {
    res.status(201).json(await logSession(id, intensity));
  } catch (error) {
    fail(res, error, "Failed to log the session", "Error al registrar la sesión");
  }
});

worksRouter.delete("/works/:id", async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) return;

  try {
    await deleteWork(id);
    // A body rather than a 204: the client reads every response as JSON.
    res.json({ id });
  } catch (error) {
    fail(res, error, "Failed to delete the work", "Error al borrar la obra");
  }
});
