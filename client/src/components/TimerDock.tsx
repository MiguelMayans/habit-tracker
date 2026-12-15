import { useEffect, useRef } from "react";
import type { Plan } from "../lib/trainingTimer";
import { clockText, useTimeline } from "../lib/useTimeline";

/** Pause, or play when it is paused. */
export function PauseGlyph({ paused }: { paused: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7" aria-hidden="true">
      {paused ? (
        <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7Z" />
      ) : (
        <path d="M7.5 5h2.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM14 5h2.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H14a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
      )}
    </svg>
  );
}

/** How long "¡Hecho!" stays before the bar comes back. */
const FAREWELL_MS = 2600;

/**
 * The training clock, in the bottom bar's place while it runs: the figure
 * huge, to be read from the floor; blue while you work and dark while you
 * rest; and the bar's own sun crossing the horizon from one side to the other
 * as the time goes by. It beeps the last three seconds, and the change
 * (lib/useTimeline.ts).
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
  const { step, index, into, over, paused, open, shown, next: skip, togglePause } = useTimeline(plan, onTick);

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!over) return;
    const t = window.setTimeout(() => close.current(), FAREWELL_MS);
    return () => window.clearTimeout(t);
  }, [over]);

  function stopMeasuring() {
    if (step.ticks) onTick(step.ticks);
    onMeasured?.(step.label, Math.floor(into));
    onClose();
  }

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
            {clockText(shown)}
          </span>
          {!over && (
            <>
              <button type="button" className="timer-main" aria-label={paused ? "Seguir" : "Pausar"} onClick={togglePause}>
                <PauseGlyph paused={paused} />
              </button>
              <button type="button" className="timer-side" onClick={open ? stopMeasuring : skip}>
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
