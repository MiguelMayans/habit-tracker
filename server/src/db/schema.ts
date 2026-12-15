import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  level: integer("level").notNull().default(1),
  currentXp: integer("current_xp").notNull().default(0),
});

export const focuses = sqliteTable("focuses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id),
  parentFocusId: integer("parent_focus_id").references(
    (): AnySQLiteColumn => focuses.id,
  ),
  name: text("name").notNull(),
  level: integer("level").notNull().default(1),
  currentXp: integer("current_xp").notNull().default(0),
  frozen: integer("frozen", { mode: "boolean" }).notNull().default(false),
});

export const activities = sqliteTable("activities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id),
  focusId: integer("focus_id").references(() => focuses.id),
  description: text("description").notNull(),
  intensity: text("intensity", {
    enum: ["chispa", "impulso", "all_out"],
  }).notNull(),
  date: integer("date", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

/**
 * The missions: errands and calls to get done ("call the plumber", "book the
 * ITV"), apart from the activities, which are logged after the fact.
 *
 * - `dueDate` is a local calendar day, "YYYY-MM-DD", and not a timestamp:
 *   "due today" has to mean the user's today, and only the browser knows their
 *   time zone. Stored as a day, it means the same thing everywhere.
 * - With a `categoryId`, completing it logs a Chispa in that category
 *   (docs/DESIGN.md). Without one it is just a list item and earns nothing.
 * - `activityId` is the activity that completion logged, so reopening can undo
 *   it. Deliberately NOT a foreign key: Turso enforces them, and the activity
 *   can still be undone from the category's history — a constraint would block
 *   that undo for as long as the mission existed.
 */
export const missions = sqliteTable("missions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  dueDate: text("due_date"),
  categoryId: integer("category_id").references(() => categories.id),
  activityId: integer("activity_id"),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

/**
 * The Lair (Guarida): the games, books, series, films, anime and comics in
 * play, queued up or finished.
 *
 * - `kind` and `status` are stored in English: they are codes, not copy.
 * - `progress` is free text ("T2 · E5", "pág. 140", "final boss"): every kind
 *   measures progress differently, and a structured field per kind would be a
 *   form nobody fills in. `percent` is the one number that fits them all, set
 *   by hand, for the dots on the card.
 * - A session on a work logs an activity in Mente (docs/DESIGN.md: Mente is
 *   conscious leisure). `lastSessionAt` remembers the last one, for ordering
 *   and the "last session" line; the XP lives in the activity, as always.
 * - `tagline`, `skipNote`, `theme` and `milestones` are what makes each work
 *   its own: written per work, by hand. The last two are JSON in a text
 *   column — a personal shelf is always read and written whole.
 */
/** A poster's look: six colours and what the scene is made of. */
export type WorkTheme = {
  /** Sky top, sky bottom, far land, near land, light, accent on paper. */
  colors: string[];
  land: string;
  orb: string;
  stars: boolean;
  /** A silhouette of its own standing in the scene; absent for none. */
  motif?: string;
};

/**
 * A moment worth reaching in a work, written for whoever is living it — not a
 * completion checklist. `doneAt` is an ISO instant, or null while ahead.
 */
export type WorkMilestone = {
  id: string;
  title: string;
  note: string | null;
  /**
   * Its real name, kept back until it is ticked: the title can then stay
   * free of spoilers ("Segundo Palacio") and still become a memory.
   */
  reveal?: string | null;
  doneAt: string | null;
};

export const works = sqliteTable("works", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", {
    enum: ["game", "book", "series", "movie", "anime", "comic"],
  }).notNull(),
  title: text("title").notNull(),
  status: text("status", { enum: ["active", "queued", "done"] }).notNull(),
  progress: text("progress"),
  /** How far through it is, 0..100, set by hand. Null: not tracked. */
  percent: integer("percent"),
  rating: integer("rating"),
  /** One line on how to live it ("Sin prisa por el Continente"). */
  tagline: text("tagline"),
  /** What can be skipped without guilt: the opposite of a 100 % checklist. */
  skipNote: text("skip_note"),
  /** How its poster is drawn (client/src/lib/workArt.ts). Null: derived. */
  theme: text("theme", { mode: "json" }).$type<WorkTheme>(),
  /** Its own milestones, in order. They earn no XP (docs/DESIGN.md). */
  milestones: text("milestones", { mode: "json" }).$type<WorkMilestone[]>(),
  startedAt: integer("started_at", { mode: "timestamp" }),
  finishedAt: integer("finished_at", { mode: "timestamp" }),
  lastSessionAt: integer("last_session_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

/**
 * The training programme (client/src/lib/training.ts): thirty-five sessions to get
 * back into moving, written by hand in the client. A row means that session
 * is done; there is no row for one still ahead.
 *
 * - `session` is its number, 1..30: the programme is fixed and in order.
 * - Completing a session logs an activity in Cuerpo (docs/DESIGN.md);
 *   `activityId` is that activity, so unticking it the same day can undo it.
 *   Not a foreign key, for the same reason as `missions.activityId`.
 */
export const trainingSessions = sqliteTable("training_sessions", {
  session: integer("session").primaryKey(),
  activityId: integer("activity_id"),
  doneAt: integer("done_at", { mode: "timestamp" }).notNull(),
});
