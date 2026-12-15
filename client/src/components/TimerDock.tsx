import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../lib/haptics";
import { scheduleBeeps, type Beep } from "../lib/sound";
import type { Plan } from "../lib/trainingTimer";

/** How long "¡Hecho!" stays before the bar comes back. */
const FAREWELL_MS = 2600;

/**
 * The training clock, in the bottom bar's place while it runs: the figure
 * huge, to be read from the floor; blue while you work and dark while you
 * rest; and the bar's own sun crossing the horizon from one side to the other
 * as the time goes by. It beeps the last three seconds, and the change.
 *
 * Nothing is counted down: what is kept is how far into the plan we are and
 * since when, and everything on screen is worked out from that. So a phone
 * that dozes off for a while comes back to the right second.
 */
export function TimerDock({
  plan,
  onTick,
  onClose,
  onMeasured,
}: {
  plan: Plan;
  /** An exercise has been completed. */
  onTick: (key: string) => void;
  onClose: () => void;
  /** A stopwatch was stopped at this many seconds. */
  onMeasured?: (label: string, seconds: number) => void;
}) {
  const [clock, setClock] = useState(() => ({ base: 0, since: Date.now() as number | null }));
  const [now, setNow] = useState(() => Date.now());

  /** When each step ends, in seconds from the start of the plan. */
  const ends = useMemo(
    () => plan.steps.map((_, i) => plan.steps.slice(0, i + 1).reduce((sum, s) => sum + s.seconds, 0)),
    [plan],
  );
  const total = ends[ends.length - 1];

  const at = clock.base + (clock.since === null ? 0 : Math.max(0, now - clock.since) / 1000);
  const over = at >= total;
  const index = over ? plan.steps.length - 1 : ends.findIndex((end) => at < end);
  const step = plan.steps[index];
  const into = at - (index > 0 ? ends[index - 1] : 0);
  const open = step.seconds === Infinity;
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
    const { base, since } = clock;
    let silence = () => {};
    const schedule = () => {
      silence();
      const from = base + (Date.now() - since) / 1000;
      const beeps: Beep[] = [];
      plan.steps.forEach((s, i) => {
        if (s.seconds === Infinity) return;
        const next = plan.steps[i + 1];
        for (const left of [3, 2, 1]) beeps.push({ at: ends[i] - left, sound: "tick" });
        beeps.push({ at: ends[i], sound: !next ? "end" : next.kind === "work" ? "go" : "stop" });
      });
      silence = scheduleBeeps(beeps.filter((b) => b.at >= from).map((b) => ({ ...b, at: b.at - from })));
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
  }, [clock, plan, ends]);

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
  const passed = over ? plan.steps.length : index;
  const reported = useRef(0);
  useEffect(() => {
    if (passed <= reported.current) return;
    for (const s of plan.steps.slice(reported.current, passed)) if (s.ticks) onTick(s.ticks);
    reported.current = passed;
    haptic([60, 60, 60]);
  }, [passed, plan, onTick]);

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!over) return;
    const t = window.setTimeout(() => close.current(), FAREWELL_MS);
    return () => window.clearTimeout(t);
  }, [over]);

  function jump(base: number) {
    const t = Date.now();
    setNow(t);
    setClock((c) => ({ base, since: c.since === null ? null : t }));
  }

  function togglePause() {
    const t = Date.now();
    setNow(t);
    setClock((c) =>
      c.since === null ? { base: c.base, since: t } : { base: c.base + (t - c.since) / 1000, since: null },
    );
  }

  function stopMeasuring() {
    if (step.ticks) onTick(step.ticks);
    onMeasured?.(step.label, Math.floor(into));
    onClose();
  }

  const shown = over ? 0 : open ? Math.floor(into) : Math.ceil(step.seconds - into);
  // A stopwatch has no end to walk towards: its sun laps once a minute.
  const progress = over ? 1 : open ? (into % 60) / 60 : into / step.seconds;
  const next = plan.steps.slice(index + 1).find((s) => s.kind === "work");

  return (
    <section
      className="timer-dock"
      data-kind={over ? "over" : step.kind}
      data-last={!over && !open && shown <= 3}
      aria-label="Temporizador"
      style={{ "--run": progress } as React.CSSProperties}
    >
      <div className="timer-sky" aria-hidden="true">
        <i className="timer-sun" />
      </div>
      <div className="timer-body">
        <div className="flex items-start gap-3">
          <p className="m-0 min-w-0 flex-1" aria-live="assertive">
            <b className="timer-label">{over ? "¡Hecho!" : step.label}</b>
            {/* Kept even when empty, so the buttons never move under the thumb. */}
            {plan.steps.some((s) => s.hint) && (
              <span className="block min-h-[21px] text-[14px] font-semibold opacity-80">{!over && step.hint}</span>
            )}
          </p>
          <button type="button" className="timer-close" aria-label="Cerrar el temporizador" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="mt-1 flex items-center gap-3">
          <span className="timer-figure flex-1" role="timer">
            {shown < 60 ? shown : `${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, "0")}`}
          </span>
          {!over && (
            <>
              <button type="button" className="timer-main" aria-label={paused ? "Seguir" : "Pausar"} onClick={togglePause}>
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7" aria-hidden="true">
                  {paused ? (
                    <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7Z" />
                  ) : (
                    <path d="M7.5 5h2.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM14 5h2.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H14a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
                  )}
                </svg>
              </button>
              <button type="button" className="timer-side" onClick={open ? stopMeasuring : () => jump(ends[index])}>
                {open ? "Parar" : "Saltar"}
              </button>
            </>
          )}
        </div>

        {plan.steps.filter((s) => s.kind === "work").length > 1 && (
          <p className="m-0 mt-1 min-h-[21px] truncate text-[14px] font-semibold opacity-80">{!over && next && `Luego: ${next.label}`}</p>
        )}
      </div>
    </section>
  );
}
