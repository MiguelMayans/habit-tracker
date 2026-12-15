import type { Block, Exercise } from "./training";

/**
 * The session's clock, worked out from the same text that is read on screen:
 * "30 s por pierna" is two counts of thirty with a change in between, "40 s
 * de trabajo, 20 s de descanso. 3 vueltas" is a whole block that runs on its
 * own. Written once (lib/training.ts), so the words and the clock can never
 * disagree.
 */

export type Step = {
  kind: "ready" | "work" | "rest";
  label: string;
  /** The small line under the label: "Vuelta 2 de 3", "Primera pierna". */
  hint?: string;
  /** Infinity is a stopwatch: it counts up until it is stopped. */
  seconds: number;
  /** The exercise this step finishes, to tick it off. */
  ticks?: string;
};

export type Plan = { id: string; steps: Step[] };

/** Time to put the phone down and get into position. */
const READY = 5;

function readSeconds(text: string): number | null {
  const m = text.match(/(\d+) (min|s)\b/);
  return m ? Number(m[1]) * (m[2] === "min" ? 60 : 1) : null;
}

type Timing = { seconds: number; sides?: "pierna" | "lado" };

/** How long an exercise lasts, or null when it goes by reps. */
export function timingOf(ex: Exercise): Timing | null {
  if (ex.dose.startsWith("Lo que aguantes")) return { seconds: Infinity };
  const seconds = readSeconds(ex.dose);
  if (seconds === null) return null;
  const side = ex.dose.match(/por (pierna|lado)/)?.[1] as Timing["sides"];
  return { seconds, sides: side };
}

/** "30 s", "1 min", "2 min 30 s". */
export function spell(seconds: number): string {
  const min = Math.floor(seconds / 60);
  const s = seconds % 60;
  return [min && `${min} min`, s && `${s} s`].filter(Boolean).join(" ");
}

/** What the button of an exercise says. */
export function timerLabel({ seconds, sides }: Timing): string {
  if (seconds === Infinity) return "Cronómetro";
  return sides ? `Empezar 2 × ${spell(seconds)}` : `Empezar ${spell(seconds)}`;
}

export function exercisePlan(ex: Exercise, key: string): Plan | null {
  const t = timingOf(ex);
  if (!t) return null;
  const ready: Step = { kind: "ready", label: "Prepárate", seconds: READY };
  if (!t.sides) {
    return { id: key, steps: [ready, { kind: "work", label: ex.name, seconds: t.seconds, ticks: key }] };
  }
  const [first, second] = t.sides === "pierna" ? ["Primera pierna", "La otra pierna"] : ["Primer lado", "El otro lado"];
  return {
    id: key,
    steps: [
      ready,
      { kind: "work", label: ex.name, hint: first, seconds: t.seconds },
      { kind: "ready", label: `Cambia de ${t.sides}`, seconds: READY },
      { kind: "work", label: ex.name, hint: second, seconds: t.seconds, ticks: key },
    ],
  };
}

/** The pause a block asks for, in seconds. */
export function restOf(block: Block): number | null {
  const m = block.how?.match(/\d+ (min|s) de descanso/);
  return m ? readSeconds(m[0]) : null;
}

export function restPlan(block: Block, id: string): Plan | null {
  const seconds = restOf(block);
  return seconds ? { id, steps: [{ kind: "rest", label: "Descanso", seconds }] } : null;
}

/**
 * A block that goes by the clock from start to end (the intervals): every
 * round chained, with its rests. Null for the rest of them, where there are
 * reps in between and only you know when you have finished.
 */
export function blockPlan(block: Block, id: string, keyOf: (i: number) => string): Plan | null {
  const rounds = Number(block.how?.match(/(\d+) (vueltas|veces)/)?.[1] ?? 1);
  const times = block.items.map(timingOf);
  if (rounds < 2 || !times.every((t) => t && t.seconds !== Infinity && !t.sides)) return null;

  const rest = restOf(block);
  const steps: Step[] = [{ kind: "ready", label: "Prepárate", seconds: READY }];
  for (let r = 1; r <= rounds; r++) {
    block.items.forEach((ex, i) => {
      if (rest && steps.length > 1) steps.push({ kind: "rest", label: "Descanso", seconds: rest });
      steps.push({
        kind: "work",
        label: ex.name,
        hint: `Vuelta ${r} de ${rounds}`,
        seconds: times[i]!.seconds,
        ticks: r === rounds ? keyOf(i) : undefined,
      });
    });
  }
  return { id, steps };
}

export function planSeconds(plan: Plan): number {
  return plan.steps.reduce((sum, s) => sum + s.seconds, 0);
}
