import type { Work, WorkKind, WorkTheme } from "../api/client";
import type { Daypart } from "./daypart";

/**
 * What a work's poster is made of. Every work in the Refuge gets its own
 * scene — a sky, something in it and a land under it, in six colours — so a
 * shelf reads as six different places and not six cards of the same colour.
 * Drawn in code (WorkArt.tsx): no cover art, no network, nothing to break.
 */

export type Land =
  | "peaks"
  | "pines"
  | "city"
  | "rooftops"
  | "waves"
  | "dunes"
  | "hills"
  | "grid"
  | "clouds"
  | "void";

export type Orb = "sun" | "moon" | "eclipse" | "planet" | "none";

export const LANDS: { land: Land; label: string }[] = [
  { land: "peaks", label: "Montañas" },
  { land: "pines", label: "Bosque" },
  { land: "city", label: "Ciudad" },
  { land: "rooftops", label: "Tejados y puerto" },
  { land: "waves", label: "Mar" },
  { land: "dunes", label: "Dunas" },
  { land: "hills", label: "Colinas" },
  { land: "grid", label: "Rejilla" },
  { land: "clouds", label: "Mar de nubes" },
  { land: "void", label: "Vacío" },
];

export const ORBS: { orb: Orb; label: string }[] = [
  { orb: "sun", label: "Sol" },
  { orb: "moon", label: "Luna" },
  { orb: "eclipse", label: "Eclipse" },
  { orb: "planet", label: "Planeta" },
  { orb: "none", label: "Nada" },
];

/** The silhouette that makes a scene one work's own. */
export const MOTIFS: { motif: string; label: string }[] = [
  { motif: "none", label: "Nada" },
  { motif: "sword", label: "Espadón" },
  { motif: "katana", label: "Katanas" },
  { motif: "castle", label: "Castillo" },
  { motif: "tower", label: "Torre" },
  { motif: "domes", label: "Cúpulas" },
  { motif: "cactus", label: "Cactus" },
  { motif: "factory", label: "Fábrica" },
  { motif: "ufo", label: "Ovni" },
  { motif: "rocket", label: "Nave" },
  { motif: "apple", label: "Manzana" },
  { motif: "gems", label: "Gemas" },
  { motif: "longship", label: "Drakkar" },
  { motif: "comet", label: "Cometa" },
  { motif: "diver", label: "Buzo" },
  { motif: "disco", label: "Bola de discoteca" },
  { motif: "sphere", label: "Esfera rota" },
  { motif: "dice", label: "Dado de veinte" },
  { motif: "cabin", label: "Cabaña" },
];

/**
 * Six colours, in this order: sky top, sky bottom, far land, near land, the
 * light (the orb, the stars, lit windows) and an accent that reads on paper,
 * for the work's own screen.
 */
export const PALETTES: { name: string; label: string; colors: string[] }[] = [
  { name: "forest", label: "Bosque frío", colors: ["#1f2a33", "#5b7078", "#2f4a45", "#16262a", "#e9dcc0", "#3f6a5c"] },
  { name: "blood", label: "Rojo y negro", colors: ["#170b0d", "#8f1d24", "#3a0f14", "#0d0607", "#f3e3d0", "#a3262d"] },
  { name: "dusk", label: "Atardecer", colors: ["#3a2a52", "#d98a5f", "#6b3f5e", "#2a1c3a", "#fbe3b8", "#b0573c"] },
  { name: "space", label: "Espacio", colors: ["#0d1226", "#27345c", "#1a2244", "#0a0d1c", "#f4e7c4", "#3c4f8a"] },
  { name: "ink", label: "Tinta", colors: ["#4a4338", "#a39680", "#62594a", "#1e1a16", "#c8442f", "#6b5f4c"] },
  { name: "eclipse", label: "Eclipse", colors: ["#0b0a10", "#3a1420", "#1f0d14", "#060508", "#e8462f", "#8c2f2a"] },
  { name: "sea", label: "Mar", colors: ["#12324a", "#4f8a94", "#1f5566", "#0c2233", "#f6e6bf", "#2f6f7c"] },
  { name: "desert", label: "Desierto", colors: ["#6a3a2a", "#e0a35c", "#a8603a", "#4a2418", "#fff0c8", "#b07c2c"] },
  { name: "neon", label: "Neón", colors: ["#120f2a", "#4a1f6b", "#241447", "#0a0818", "#5fe0d0", "#6a3fa0"] },
  { name: "gold", label: "Oro viejo", colors: ["#2a2114", "#a8823a", "#5c4520", "#1a140b", "#f6e2a8", "#9a7424"] },
  { name: "moss", label: "Musgo", colors: ["#1c2a1e", "#6f8a5a", "#35502f", "#101a12", "#efe6b8", "#567a5c"] },
  { name: "plum", label: "Ciruela", colors: ["#221a2e", "#7d5a85", "#4a3358", "#140f1c", "#f0d9e6", "#7d5a85"] },
  { name: "steel", label: "Acero", colors: ["#1b2026", "#5a6672", "#343d47", "#0f1216", "#dfe6ea", "#4d5a66"] },
];

/** A small, stable hash of a string: the seed of everything drawn. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A seeded random source (mulberry32): the same title, the same picture. */
export function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where a kind tends to happen, for works nobody has dressed yet. */
const KIND_LANDS: Record<WorkKind, Land[]> = {
  game: ["peaks", "pines", "grid", "city"],
  book: ["hills", "dunes", "waves", "void"],
  series: ["city", "waves", "hills"],
  movie: ["city", "dunes", "waves"],
  anime: ["city", "hills", "peaks"],
  comic: ["peaks", "hills", "pines"],
};

/**
 * The look of a work: the one written for it, or one derived from its title
 * — stable, and different from its neighbours — until somebody does.
 */
export function themeOf(work: Pick<Work, "title" | "kind" | "theme">): WorkTheme {
  if (work.theme) return work.theme;

  const random = rng(hash(work.title.toLowerCase()));
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const land = pick(KIND_LANDS[work.kind]);
  return {
    colors: pick(PALETTES).colors,
    land,
    orb: land === "void" ? "planet" : pick<Orb>(["sun", "moon", "moon", "sun", "none"]),
    stars: random() > 0.4,
  };
}

/** The accent that reads on paper: the work's colour on its own screen. */
export const accentOf = (theme: WorkTheme) => theme.colors[5];

/**
 * The home's own scene: the same hills at every hour, under the sky of the
 * moment — a cool dawn warming up, a clear afternoon, a burning dusk, a
 * night of stars. The home is a place too, drawn in the Refuge's language.
 */
export const SKY_BY_DAYPART: Record<Daypart, WorkTheme> = {
  morning: { colors: ["#5b82a8", "#f3bd8e", "#bd7a5c", "#4c2f2a", "#fff1cf", "#c2553a"], land: "hills", orb: "sun", stars: false },
  afternoon: { colors: ["#2c6c9c", "#ecd08e", "#5c8c68", "#213f36", "#fff6d8", "#2f8f6f"], land: "hills", orb: "sun", stars: false },
  evening: { colors: ["#2b2152", "#e57b4c", "#6c3562", "#1f1535", "#ffd9a0", "#7a4fa3"], land: "hills", orb: "sun", stars: true },
  night: { colors: ["#070b1c", "#1d2a50", "#141c38", "#060814", "#eef0ff", "#3c4f8a"], land: "hills", orb: "moon", stars: true },
};

/**
 * The five categories are places too: each poster on the home is its own
 * land in its own colour, with the level set in its sun. That sun is drawn
 * on top by whoever shows the place (LevelSun.tsx), so the scene has none.
 */
const PLACES: Record<string, WorkTheme> = {
  cuerpo: { colors: ["#a83e2a", "#e2733f", "#8a3223", "#431813", "#ffe6b8", "#c8553a"], land: "peaks", orb: "none", stars: false },
  mente: { colors: ["#2f2260", "#7d55ad", "#4a3183", "#1e1340", "#efe4ff", "#7a4fa3"], land: "pines", orb: "none", stars: true },
  corazon: { colors: ["#a3355b", "#e2707f", "#8a2b50", "#44142c", "#ffe0d2", "#c2476b"], land: "waves", orb: "none", stars: false },
  disciplina: { colors: ["#b56f12", "#e8a93c", "#96560f", "#4a2909", "#fff0c4", "#cf8a1f"], land: "dunes", orb: "none", stars: false },
  ingenio: { colors: ["#17604f", "#3fa47e", "#1a5446", "#0a2823", "#e2ffe9", "#2f8f6f"], land: "city", orb: "none", stars: true },
  missions: { colors: ["#8f3a2e", "#dd7a4a", "#7a3128", "#3a1512", "#ffe6b8", "#c8553a"], land: "dunes", orb: "none", stars: false },
  // Training: a morning in the hills, sky blue going gold, with its sun up —
  // the one colour no category has, so going out to move feels like going
  // somewhere else.
  training: { colors: ["#3a7fc0", "#ffcf96", "#4d86ad", "#173b5c", "#fff4d6", "#2a7fb8"], land: "hills", orb: "sun", stars: false },
  // The Refuge: a cabin in the woods at night, its window lit. The one place
  // with a moon of its own, since no level is written in its sky.
  refuge: { colors: ["#1b1a40", "#5a4690", "#352c6a", "#131129", "#ffd9a0", "#7a4fa3"], land: "pines", orb: "moon", stars: true, motif: "cabin" },
};

export function placeOf(slug: string): WorkTheme {
  return PLACES[slug] ?? PLACES.cuerpo;
}

/** The band's own light and shade, for the orb that holds the level. */
export function placeVars(slug: string): Record<string, string> {
  const [, , , near, light] = placeOf(slug).colors;
  return { "--orb": light, "--orb-ink": near };
}

/**
 * Where the home's sun (or moon) is right now, in the 400×300 scene: it
 * comes up on the left, is highest halfway and goes down on the right, so
 * the head of the app is never quite the same twice in a day.
 */
export function orbAtHour(d = new Date()): { x: number; y: number } {
  const h = d.getHours() + d.getMinutes() / 60;
  const day = h >= 6 && h < 20;
  const t = day ? (h - 6) / 14 : ((h + 24 - 20) % 24) / 10;
  return {
    x: Math.round(150 + t * 190),
    y: Math.round(150 - Math.sin(Math.PI * t) * 86),
  };
}
