import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "./haptics";
import { scheduleBeeps, type Beep } from "./sound";
import type { Plan, Step } from "./trainingTimer";

/**
 * Runs a plan (lib/trainingTimer.ts): which step it is on, how far into it,
 * the beeps, and the screen kept awake.
 *
 * Nothing is counted down: what is kept is the step we set off from, how far
 * we had got and since when, and the rest is worked out from that. So a phone
 * that dozes off for a while comes back to the right second. A step without an
 * end (a stopwatch, an exercise by reps) is where it waits for `next`.
 */
export function useTimeline(plan: Plan, onTick: (key: string) => void, startAt = 0) {
  const [clock, setClock] = useState(() => ({ from: startAt, base: 0, since: Date.now() as number | null }));
  const [now, setNow] = useState(() => Date.now());
  const { steps } = plan;

  /** When each step ends, in seconds from the one we set off from. */
  const ends = useMemo(
    () => steps.map((_, i) => steps.slice(clock.from, i + 1).reduce((sum, s) => sum + s.seconds, 0)),
    [steps, clock.from],
  );

  const at = clock.base + (clock.since === null ? 0 : Math.max(0, now - clock.since) / 1000);
  const found = ends.findIndex((end, i) => i >= clock.from && at < end);
  const over = found === -1;
  const index = over ? steps.length - 1 : found;
  const step: Step = steps[index];
  const into = at - (index > clock.from ? ends[index - 1] : 0);
  const paused = clock.since === null;

  // The hands of the clock.
  useEffect(() => {
    if (paused || over) return;
    const t = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(t);
  }, [paused, over]);

  // The beeps still to come, scheduled again on every start, jump and return
  // to the app (the audio clock stops if the phone froze the page).
  useEffect(() => {
    if (clock.since === null) return;
    const { from, base, since } = clock;
    let silence = () => {};
    const schedule = () => {
      silence();
      const gone = base + (Date.now() - since) / 1000;
      const beeps: Beep[] = [];
      for (let i = from; i < steps.length && steps[i].seconds !== Infinity; i++) {
        const next = steps[i + 1]?.kind;
        for (const left of [3, 2, 1]) beeps.push({ at: ends[i] - left, sound: "tick" });
        const starts = next === "work" || (next === "reps" && steps[i].kind !== "work");
        beeps.push({ at: ends[i], sound: starts ? "go" : "stop" });
      }
      silence = scheduleBeeps(beeps.filter((b) => b.at >= gone).map((b) => ({ ...b, at: b.at - gone })));
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      setNow(Date.now());
      schedule();
    };
    schedule();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      silence();
    };
  }, [clock, steps, ends]);

  // The screen stays on: nobody unlocks a phone in the middle of a plank.
  useEffect(() => {
    if (paused || over || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const ask = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock
        .request("screen")
        .then((l) => {
          if (gone) void l.release();
          else lock = l;
        })
        .catch(() => {}); // Low battery can refuse it; the clock runs anyway.
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, [paused, over]);

  // What is behind us gets ticked off, each step once.
  const passed = over ? steps.length : index;
  const reported = useRef(startAt);
  useEffect(() => {
    if (passed <= reported.current) return;
    for (const s of steps.slice(reported.current, passed)) if (s.ticks) onTick(s.ticks);
    reported.current = passed;
    haptic([60, 60, 60]);
  }, [passed, steps, onTick]);

  /** Sets off from another step, running. */
  function go(to: number) {
    const t = Date.now();
    setNow(t);
    setClock({ from: to, base: 0, since: t });
  }

  function togglePause() {
    const t = Date.now();
    setNow(t);
    setClock((c) =>
      c.since === null ? { ...c, since: t } : { ...c, base: c.base + (t - c.since) / 1000, since: null },
    );
  }

  const open = step.seconds === Infinity;
  return {
    step,
    index,
    into,
    over,
    paused,
    open,
    /** The seconds to show: left, or gone by on a stopwatch. */
    shown: over ? 0 : open ? Math.floor(into) : Math.ceil(step.seconds - into),
    go,
    next: () => go(index + 1),
    togglePause,
  };
}

/** "37", "4:05". */
export function clockText(seconds: number): string {
  return seconds < 60 ? String(seconds) : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
