/**
 * A `fetch` wrapper over the backend API. No fetching library: at this stage
 * the pages use useState/useEffect by hand.
 */

import { getApiKey, LOCKED_EVENT } from "../lib/apiKey";

/**
 * In production Vite injects this at build time (`VITE_API_URL`), where the
 * API is served under the same domain as the client. The local value is the
 * fallback, so `pnpm dev` keeps working with nothing to configure.
 */
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

/**
 * How long a request may go unanswered. Above Netlify's own limit for a
 * function (10 s), so a slow-but-alive response still lands; below the point
 * where a frozen screen makes you think the app has hung.
 */
const REQUEST_TIMEOUT_MS = 15_000;

export type Category = {
  id: number;
  name: string;
  slug: string;
  level: number;
  /** Total XP accumulated over time; for the bar, use `progress` instead. */
  currentXp: number;
  /** XP within the current level. The backend derives it from the curve. */
  xpIntoLevel: number;
  xpForNextLevel: number;
  xpToNextLevel: number;
  /** 0..1 */
  progress: number;
  atMaxLevel: boolean;
  focusCount: number;
  /** ISO string, or null when the category has no activities yet. */
  lastActivityAt: string | null;
};

/** The raw row: what `POST /focuses` returns, with no progress computed. */
export type FocusRow = {
  id: number;
  categoryId: number;
  parentFocusId: number | null;
  name: string;
  level: number;
  /** Total XP accumulated over time; for the bar, use `progress` instead. */
  currentXp: number;
  frozen: boolean;
};

/** Progress within the level, computed on the server from the real curve. */
export type Progress = {
  xpIntoLevel: number;
  xpForNextLevel: number;
  xpToNextLevel: number;
  /** 0..1 */
  progress: number;
  atMaxLevel: boolean;
};

/** What the focus listing of a category returns. */
export type Focus = FocusRow & Progress;

export type Intensity = "chispa" | "impulso" | "all_out";

export type Activity = {
  id: number;
  categoryId: number;
  focusId: number | null;
  description: string;
  intensity: Intensity;
  date: string;
  createdAt: string;
};

/**
 * An activity with the context that only makes sense in a GLOBAL list (one not
 * already filtered by category or focus): which category it belongs to and, if
 * it has a focus, that focus's name and whether it is frozen RIGHT NOW — not
 * how it stood when the activity was logged.
 */
export type RecentActivity = Activity & {
  categorySlug: string;
  focusName: string | null;
  focusFrozen: boolean | null;
};

/** How an entity ended up after taking the XP. */
export type XpOutcome = {
  id: number;
  levelBefore: number;
  levelAfter: number;
  leveledUp: boolean;
  totalXp: number;
  /** In-level progress before and after, 0..1: the bar travels between them. */
  progressBefore: number;
  progressAfter: number;
  xpToNextLevel: number;
  atMaxLevel: boolean;
  /** Only meaningful on a Focus: on a category it is always `false`. */
  frozen: boolean;
};

export type RegisterActivityResult = {
  activity: Activity;
  xpGained: number;
  focus: XpOutcome | null;
  category: XpOutcome;
};

export type UndoActivityResult = {
  activityId: number;
  xpLost: number;
  focus: XpOutcome | null;
  category: XpOutcome;
};

/**
 * The backend returns errors as { message }. They are rethrown as an Error
 * carrying that text, so the pages can show it verbatim.
 */
/**
 * The last answer to every GET, by path. Screens paint from it straight away
 * and refresh underneath, so going back to a screen shows it at once instead
 * of a skeleton — and a screen transition has something real to land on.
 * It lives in memory only: a reload starts clean.
 */
const lastGet = new Map<string, unknown>();

/** What the last GET to `path` returned, if any. */
export function peek<T>(path: string): T | undefined {
  return lastGet.get(path) as T | undefined;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  const headers: Record<string, string> = {};
  if (init?.body) headers["Content-Type"] = "application/json";
  const key = getApiKey();
  if (key) headers["X-Api-Key"] = key;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    // A request nobody answers must end in an error, not in a button stuck
    // on "Guardando…" forever.
    if ((error as Error).name === "TimeoutError") {
      throw new Error(
        "El servidor no ha respondido a tiempo. Prueba otra vez en un momento.",
      );
    }
    // With the service worker the app opens offline, so this is now the
    // normal way to find out there is no connection: say that, plainly.
    // "Is the server running?" only makes sense to whoever is developing.
    if (!navigator.onLine) {
      throw new Error("Sin conexión. Cuando vuelva, dale a reintentar.");
    }
    throw new Error(
      import.meta.env.DEV
        ? `No se puede conectar con el servidor en ${API_URL}. ¿Está arrancado?`
        : "No se puede conectar con el servidor. Prueba otra vez en un momento.",
    );
  }

  // No key, or the wrong one: the app asks for it instead of showing every
  // screen as a list of errors.
  if (response.status === 401) {
    window.dispatchEvent(new Event(LOCKED_EVENT));
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? `Error ${response.status} en ${path}`);
  }

  const data = (await response.json()) as T;
  if (!init?.method || init.method === "GET") lastGet.set(path, data);
  return data;
}

export function getCategories(): Promise<Category[]> {
  return request<Category[]>("/categories");
}

export function getCategory(id: number): Promise<Category> {
  return request<Category>(`/categories/${id}`);
}

/**
 * A category as last seen: its own screen's answer, or failing that its row
 * in the home's list — enough to paint the header while the rest loads.
 */
export function peekCategory(id: number): Category | undefined {
  return (
    peek<Category>(`/categories/${id}`) ??
    peek<Category[]>("/categories")?.find((c) => c.id === id)
  );
}

export function getFocusesByCategory(categoryId: number): Promise<Focus[]> {
  return request<Focus[]>(`/categories/${categoryId}/focuses`);
}

export function createFocus(data: {
  categoryId: number;
  name: string;
  parentFocusId?: number;
}): Promise<FocusRow> {
  return request<FocusRow>("/focuses", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/**
 * What can be edited on a focus by hand. `frozen: true` calls it done — you
 * finished the book, you lost the weight: it stops taking activity and becomes
 * able to spawn a child. A manual close can be reversed; mastery at level 20
 * cannot, and the server rejects the attempt.
 */
export function updateFocus(
  id: number,
  changes: { name?: string; frozen?: boolean },
): Promise<FocusRow> {
  return request<FocusRow>(`/focuses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteFocus(id: number): Promise<{
  /** Activities left without a focus that still count toward the category. */
  activitiesDetached: number;
}> {
  return request(`/focuses/${id}`, { method: "DELETE" });
}

export function createActivity(data: {
  categoryId: number;
  focusId?: number;
  /** Optional: what matters is that it happened, and at what intensity. */
  description?: string;
  intensity: Intensity;
  date?: string;
}): Promise<RegisterActivityResult> {
  return request<RegisterActivityResult>("/activities", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/** Only today's activities can be undone: see the exception in docs/DESIGN.md. */
export function deleteActivity(id: number): Promise<UndoActivityResult> {
  return request<UndoActivityResult>(`/activities/${id}`, {
    method: "DELETE",
  });
}

export function getActivitiesByCategory(
  categoryId: number,
): Promise<Activity[]> {
  return request<Activity[]>(`/categories/${categoryId}/activities`);
}

/**
 * Across all categories, not just one: this feeds the streak, today's summary
 * and the rhythm strip on the home screen.
 */
export function getRecentActivities(params: {
  since?: string;
  limit?: number;
} = {}): Promise<RecentActivity[]> {
  const query = new URLSearchParams();
  if (params.since !== undefined) query.set("since", params.since);
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  const qs = query.toString();

  return request<RecentActivity[]>(`/activities${qs === "" ? "" : `?${qs}`}`);
}

/**
 * An errand or call to get done. `dueDate` is a local calendar day,
 * "YYYY-MM-DD" — see lib/missions.ts.
 */
export type Mission = {
  id: number;
  title: string;
  dueDate: string | null;
  /** With a category, completing it logs a Chispa there. */
  categoryId: number | null;
  /** The activity its completion logged, if any. */
  activityId: number | null;
  completedAt: string | null;
  createdAt: string;
};

export type MissionFields = {
  title?: string;
  dueDate?: string | null;
  categoryId?: number | null;
};

/** Pending missions plus the ones completed in the last week. */
export function getMissions(): Promise<Mission[]> {
  return request<Mission[]>("/missions");
}

export function createMission(
  data: MissionFields & { title: string },
): Promise<Mission> {
  return request<Mission>("/missions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateMission(
  id: number,
  changes: MissionFields,
): Promise<Mission> {
  return request<Mission>(`/missions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function completeMission(id: number): Promise<{
  mission: Mission;
  /** The Chispa it logged, or null for a mission with no category. */
  activity: RegisterActivityResult | null;
}> {
  return request(`/missions/${id}/complete`, { method: "POST" });
}

/**
 * Unticks it, undoing its Chispa if it logged one. Same window as undoing any
 * log: a mission completed on another day keeps its XP and stays ticked.
 */
export function reopenMission(id: number): Promise<{
  mission: Mission;
  undo: UndoActivityResult | null;
}> {
  return request(`/missions/${id}/reopen`, { method: "POST" });
}

export function deleteMission(id: number): Promise<{ id: number }> {
  return request(`/missions/${id}`, { method: "DELETE" });
}

export type WorkKind = "game" | "book" | "series" | "movie" | "anime" | "comic";
export type WorkStatus = "active" | "queued" | "done";

/** A poster's look: six colours and what the scene is made of (lib/workArt.ts). */
export type WorkTheme = {
  colors: string[];
  land: string;
  orb: string;
  stars: boolean;
  /** A silhouette of its own standing in the scene; absent for none. */
  motif?: string;
};

/** A moment worth reaching in a work. They earn no XP: see docs/DESIGN.md. */
export type WorkMilestone = {
  id: string;
  title: string;
  note: string | null;
  /** Its real name, shown only once it is ticked: no spoilers on the way. */
  reveal?: string | null;
  /** ISO instant, or null while still ahead. */
  doneAt: string | null;
};

/** Something in the Lair: in play, queued up or finished. */
export type Work = {
  id: number;
  kind: WorkKind;
  title: string;
  status: WorkStatus;
  /** Free text: "T2 · E5", "pág. 140", "final boss". */
  progress: string | null;
  /** How far through, 0..100, set by hand. Null: not tracked. */
  percent: number | null;
  /** 1..5, set when it is finished. */
  rating: number | null;
  /** One line on how to live it. */
  tagline: string | null;
  /** What can be skipped without guilt. */
  skipNote: string | null;
  /** How its poster is drawn; null derives one from the title (lib/workArt.ts). */
  theme: WorkTheme | null;
  /** Its own milestones, in order. */
  milestones: WorkMilestone[] | null;
  startedAt: string | null;
  finishedAt: string | null;
  lastSessionAt: string | null;
  createdAt: string;
};

export type WorkFields = {
  kind?: WorkKind;
  title?: string;
  status?: WorkStatus;
  progress?: string | null;
  percent?: number | null;
  rating?: number | null;
  tagline?: string | null;
  skipNote?: string | null;
  theme?: WorkTheme | null;
  milestones?: WorkMilestone[] | null;
  /** Only to restore it when a session is undone: logging one sets it. */
  lastSessionAt?: string | null;
};

export function getWorks(): Promise<Work[]> {
  return request<Work[]>("/works");
}

/**
 * Keeps the remembered shelf in step with a change, so the next screen that
 * paints from it (`peek`) already shows it.
 */
function rememberWork(work: Work | null, removedId?: number): void {
  const list = peek<Work[]>("/works");
  if (!list) return;
  const rest = list.filter((w) => w.id !== (work?.id ?? removedId));
  if (!work) {
    lastGet.set("/works", rest);
    return;
  }
  lastGet.set(
    "/works",
    rest.length === list.length ? [...list, work] : list.map((w) => (w.id === work.id ? work : w)),
  );
}

export async function createWork(
  data: WorkFields & { kind: WorkKind; title: string },
): Promise<Work> {
  const work = await request<Work>("/works", {
    method: "POST",
    body: JSON.stringify(data),
  });
  rememberWork(work);
  return work;
}

/** The dates follow the status on the server: only say what state it is in. */
export async function updateWork(id: number, changes: WorkFields): Promise<Work> {
  const work = await request<Work>(`/works/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  rememberWork(work);
  return work;
}

export async function deleteWork(id: number): Promise<{ id: number }> {
  const gone = await request<{ id: number }>(`/works/${id}`, { method: "DELETE" });
  rememberWork(null, id);
  return gone;
}

/** "Today I played / read / watched": an activity in Mente. */
export async function logWorkSession(
  id: number,
  intensity: Intensity,
): Promise<{ work: Work; activity: RegisterActivityResult }> {
  const res = await request<{ work: Work; activity: RegisterActivityResult }>(
    `/works/${id}/session`,
    { method: "POST", body: JSON.stringify({ intensity }) },
  );
  rememberWork(res.work);
  return res;
}

/** A session of the training programme that is done (lib/training.ts). */
export type TrainingDone = {
  session: number;
  activityId: number | null;
  doneAt: string;
};

export function getTraining(): Promise<TrainingDone[]> {
  return request<TrainingDone[]>("/training");
}

/** Ticks a session and logs it in Cuerpo, under `title`. */
export function completeTrainingSession(
  session: number,
  title: string,
): Promise<{ session: TrainingDone; activity: RegisterActivityResult }> {
  return request(`/training/${session}/complete`, {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

/** Unticks it, undoing its activity: only for one done today. */
export function reopenTrainingSession(
  session: number,
): Promise<{ session: number; undo: UndoActivityResult | null }> {
  return request(`/training/${session}/reopen`, { method: "POST" });
}
