import type { Block, Exercise, Session } from "./training";

/**
 * The session's clock, worked out from the same text that is read on screen:
 * "30 s por pierna" is two counts of thirty with a change in between, "40 s
 * de trabajo, 20 s de descanso. 3 vueltas" is a whole block that runs on its
 * own. Written once (lib/training.ts), so the words and the clock can never
 * disagree.
 */

export type Step = {
  /** `reps` goes by count: it lasts until you say it is done. */
  kind: "ready" | "work" | "rest" | "reps";
  label: string;
  /** The small line under the label: "Vuelta 2 de 3", "Primera pierna". */
  hint?: string;
  /** Infinity waits for you: a stopwatch, or an exercise by reps. */
  seconds: number;
  /** The exercise this step finishes, to tick it off. */
  ticks?: string;
  /** For the guided session, which has room for them. */
  block?: string;
  dose?: string;
  cue?: string;
  video?: string;
  /** The test: a number to write down under this name. */
  ask?: string;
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

const roundsOf = (block: Block) => Number(block.how?.match(/(\d+) (vueltas|veces)/)?.[1] ?? 1);

/** Intervals: every exercise by the clock, so the block runs on its own. */
function isChained(block: Block): boolean {
  const times = block.items.map(timingOf);
  return roundsOf(block) > 1 && times.every((t) => t && t.seconds !== Infinity && !t.sides);
}

/** One exercise, by time or by reps. */
function exerciseSteps(ex: Exercise, key: string): Step[] {
  const timed = exercisePlan(ex, key)?.steps;
  const steps = timed ?? [{ kind: "reps" as const, label: ex.name, dose: ex.dose, seconds: Infinity, ticks: key }];
  return steps.map((s) => ({ ...s, cue: ex.cue, video: ex.video }));
}

/** Up to the top and back: 1 and 2, 2 and 4… */
function ladderSteps(block: Block, top: number, keyOf: (i: number) => string): Step[] {
  const rungs = Array.from({ length: top * 2 - 1 }, (_, i) => top - Math.abs(top - 1 - i));
  return rungs.flatMap((n, r) =>
    block.items.map((ex, i) => ({
      kind: "reps" as const,
      label: ex.name,
      hint: `Escalón ${r + 1} de ${rungs.length}`,
      dose: String(n * (i + 1)),
      cue: ex.cue,
      video: ex.video,
      seconds: Infinity,
      ticks: r === rungs.length - 1 ? keyOf(i) : undefined,
    })),
  );
}

/**
 * A whole block, round after round. Intervals rest between exercises (or not
 * at all) and roll into the next; the rest of them pause between rounds and
 * give you time to get into position before anything timed.
 */
function blockSteps(block: Block, keyOf: (i: number) => string): Step[] {
  if (block.ladder) return ladderSteps(block, block.ladder, keyOf);
  const rounds = roundsOf(block);
  const chained = isChained(block);
  const seconds = restOf(block);
  const steps: Step[] = [];

  for (let r = 1; r <= rounds; r++) {
    block.items.forEach((ex, i) => {
      if (seconds && steps.length > 0 && (chained || i === 0)) steps.push({ kind: "rest", label: "Descanso", seconds });
      const before = steps[steps.length - 1];
      for (const [k, s] of exerciseSteps(ex, keyOf(i)).entries()) {
        // Already resting, or rolling: no need to get ready.
        if (k === 0 && s.kind === "ready" && before && (chained || before.kind === "rest")) continue;
        const round = rounds > 1 ? `Vuelta ${r} de ${rounds}` : undefined;
        steps.push({
          ...s,
          hint: s.kind === "ready" ? undefined : round && s.hint ? `${round}, ${s.hint.toLowerCase()}` : (round ?? s.hint),
          ticks: r === rounds ? s.ticks : undefined,
        });
      }
    });
  }
  return steps;
}

/**
 * The intervals, on their own clock from start to end. Null for the other
 * blocks, where there are reps in between.
 */
export function blockPlan(block: Block, id: string, keyOf: (i: number) => string): Plan | null {
  return isChained(block) ? { id, steps: blockSteps(block, keyOf) } : null;
}

/** The whole session, one thing at a time (GuidedSession.tsx). */
export function sessionPlan(session: Session): Plan {
  const steps = session.blocks.flatMap((block, b) =>
    blockSteps(block, (i) => `${b}-${i}`).flatMap((s): Step[] => {
      const step = { ...s, block: block.title };
      // The test is for its numbers. The stopwatch writes its own down; after
      // a timed count, or on the reps themselves, it asks.
      if (!session.test || block.title !== "La prueba" || (s.kind !== "work" && s.kind !== "reps")) return [step];
      if (s.kind === "reps") return [{ ...step, ask: s.label }];
      if (s.seconds === Infinity) return [step];
      return [step, { kind: "reps", label: s.label, block: block.title, dose: "¿Cuántas han salido?", seconds: Infinity, ask: s.label }];
    }),
  );
  return { id: "session", steps };
}

export function planSeconds(plan: Plan): number {
  return plan.steps.reduce((sum, s) => sum + s.seconds, 0);
}
