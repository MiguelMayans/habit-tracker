import type { Work, WorkKind, WorkMilestone } from "../api/client";

/** In the order the filter chips show them. */
export const WORK_KINDS: WorkKind[] = [
  "game", "book", "series", "movie", "anime", "comic",
];

/**
 * Each kind's colour in the Refuge, drawn from the same earthy family as the
 * categories plus two of their own — a burgundy for games and a petrol blue
 * for films — so a shelf of mixed things reads at a glance.
 */
export const KIND_COLOR: Record<WorkKind, string> = {
  game: "#8c3a44",
  book: "var(--color-disciplina)",
  series: "var(--color-corazon)",
  movie: "#3f6a72",
  anime: "var(--color-mente)",
  comic: "var(--color-ingenio)",
};

/**
 * How each kind is named on screen: singular for a work, plural for a
 * filter. `comic` reads "Manga": that is what ends up on the shelf.
 */
export const KIND_LABEL: Record<WorkKind, { one: string; many: string }> = {
  game: { one: "Videojuego", many: "Juegos" },
  book: { one: "Libro", many: "Libros" },
  series: { one: "Serie", many: "Series" },
  movie: { one: "Película", many: "Pelis" },
  anime: { one: "Anime", many: "Anime" },
  comic: { one: "Manga", many: "Manga" },
};

/** What a session is called, by kind: "today I played / read / watched", short enough for a poster. */
export const SESSION_VERB: Record<WorkKind, string> = {
  game: "Jugué",
  book: "Leí",
  series: "Vi",
  movie: "Vi",
  anime: "Vi",
  comic: "Leí",
};

/** An example for the progress field, so it is clear it is free text. */
export const PROGRESS_HINT: Record<WorkKind, string> = {
  game: "jefe final, 60 %",
  book: "pág. 140",
  series: "T2 · E5",
  movie: "a mitad",
  anime: "E12",
  comic: "tomo 4",
};

/** The session button's full line: "Jugué hoy". */
export const sessionLabel = (kind: WorkKind) => `${SESSION_VERB[kind]} hoy`;

/** The verb in the infinitive, for a sentence: "Voy a jugar…". */
const KIND_INFINITIVE: Record<WorkKind, string> = {
  game: "jugar",
  book: "leer",
  series: "ver",
  movie: "ver",
  anime: "ver",
  comic: "leer",
};

/**
 * Where a work stands on its own trail: how many milestones are behind, and
 * which one comes next. A work without milestones has no journey, and falls
 * back on its percentage.
 */
export function journey(work: Pick<Work, "milestones" | "percent">): {
  total: number;
  done: number;
  next: WorkMilestone | null;
  /** 0..1, from the milestones when there are any, else from the percent. */
  ratio: number | null;
  /** The same as a whole figure, 0..100: how much of the way is behind. */
  percent: number | null;
} {
  const list = work.milestones ?? [];
  if (list.length === 0) {
    return {
      total: 0,
      done: 0,
      next: null,
      ratio: work.percent === null ? null : work.percent / 100,
      percent: work.percent,
    };
  }
  const done = list.filter((m) => m.doneAt !== null).length;
  return {
    total: list.length,
    done,
    next: list.find((m) => m.doneAt === null) ?? null,
    ratio: done / list.length,
    percent: Math.round((done / list.length) * 100),
  };
}

/** An id for a new milestone: unique within its work is all it has to be. */
export const milestoneId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Reads a pasted list into milestones: one per line, "Title — note", with or
 * without bullets and numbers; after ">>", what the milestone unveils once
 * it is ticked. A line "Frase: …" is the tagline and one
 * "Saltar: …" is what can be skipped: the shape the request below asks for,
 * so an answer from any assistant pastes straight in.
 */
export function parseMilestones(text: string): {
  milestones: WorkMilestone[];
  tagline: string | null;
  skipNote: string | null;
} {
  const milestones: WorkMilestone[] = [];
  let tagline: string | null = null;
  let skipNote: string | null = null;

  for (const raw of text.split("\n")) {
    const line = raw
      .trim()
      .replace(/^([-*•·]|\d+[.)])\s*/, "")
      .replace(/\*\*/g, "")
      .trim();
    if (line === "") continue;

    const labelled = line.match(/^(frase|saltar)\s*:\s*(.+)$/i);
    if (labelled) {
      const value = labelled[2].replace(/^[«"“]|[»"”]$/g, "").trim();
      if (labelled[1].toLowerCase() === "frase") tagline = value.slice(0, 140);
      else skipNote = value.slice(0, 400);
      continue;
    }

    const [open, hidden = ""] = line.split(/\s*>>\s*/);
    const cut = open.search(/\s[—–-]\s/);
    const title = (cut === -1 ? open : open.slice(0, cut)).trim();
    const note = cut === -1 ? "" : open.slice(cut + 3).trim();
    if (title === "") continue;
    milestones.push({
      id: milestoneId(),
      title: title.slice(0, 140),
      note: note === "" ? null : note.slice(0, 300),
      ...(hidden.trim() === "" ? {} : { reveal: hidden.trim().slice(0, 140) }),
      doneAt: null,
    });
  }

  return { milestones, tagline, skipNote };
}

/**
 * The request to hand to an assistant so it writes this work's trail: the
 * milestones are tailored, and somebody has to do the tailoring each time.
 */
export function milestonesRequest(work: Pick<Work, "title" | "kind">): string {
  return [
    `Voy a ${KIND_INFINITIVE[work.kind]} «${work.title}» (${KIND_LABEL[work.kind].one.toLowerCase()}).`,
    "No quiero completarlo al 100 %: quiero disfrutarlo, con presencia y sin prisa.",
    "Dame sus hitos en orden, los que pida la obra (seis para algo corto, hasta veinte para algo muy largo): el camino principal y algún capricho que de verdad valga la pena.",
    "Sin destripes, y esto es lo más importante: no nombres personajes, lugares, jefes ni giros que aún no conozco, ni de qué va lo que viene. Divide por tramos neutros (capítulos, tomos, episodios, meses, «la mitad») y cuéntame cómo disfrutarlo, no qué pasa.",
    "Que todos se puedan marcar: nada de «si te apetece» o «si surge» (eso va en la nota o en «Saltar»), y que el último sea un cierre —despedirme, pensarlo un minuto, decidir si sigo—, no otra cosa que consumir. Títulos cortos, de menos de 45 caracteres; el detalle, en la nota.",
    "Responde solo con estas líneas, sin numerar ni comentar:",
    "Frase: cómo vivirlo, en pocas palabras",
    "Título del hito — una nota corta de por qué o cómo >> su nombre de verdad (una línea por hito)",
    "Lo que va tras «>>» es opcional y es el único sitio donde puedes nombrar lo que pasa: la app lo guarda oculto y solo me lo enseña cuando marco el hito.",
    "Saltar: lo que puedo saltarme sin culpa",
  ].join("\n");
}
