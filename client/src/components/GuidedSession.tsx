import { useEffect, useRef, useState } from "react";
import { registerDialog } from "../lib/backToClose";
import { videoUrl } from "../lib/training";
import type { Plan, Step } from "../lib/trainingTimer";
import { clockText, useTimeline } from "../lib/useTimeline";
import { PauseGlyph } from "./TimerDock";

/** "6 por lado" is a six to read from afar, and its small print. */
function splitDose(dose: string): { figure?: string; rest: string } {
  const m = dose.match(/^(\d+)(?:\s+(.*))?$/);
  return m ? { figure: m[1], rest: m[2] ?? "veces" } : { rest: dose };
}

/**
 * The whole session, one thing at a time and filling the screen: what is
 * timed runs on its own, what goes by reps waits for "Hecho", and the rests
 * and rounds are counted for you. Along the horizon the sun goes from one side
 * to the other as the session does.
 *
 * It can be left at any moment (the back button too) and taken up again at the
 * same step: the page keeps it (TrainingSessionPage.tsx).
 */
export function GuidedSession({
  plan,
  startAt,
  onTick,
  onStep,
  onNumber,
  onClose,
  finish,
}: {
  plan: Plan;
  startAt: number;
  onTick: (key: string) => void;
  /** The step it is on; null once it is over. */
  onStep: (index: number | null) => void;
  /** A number of the test, to write down. */
  onNumber: (label: string, value: string) => void;
  onClose: () => void;
  /** What to offer at the end. Absent if the session was already logged. */
  finish?: { label: string; run: () => void };
}) {
  const t = useTimeline(plan, onTick, startAt);
  const { step, index, into, over, open, shown, paused } = t;
  const root = useRef<HTMLElement>(null);

  useEffect(() => onStep(over ? null : index), [index, over, onStep]);

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    root.current?.focus();
    return registerDialog(() => close.current());
  }, []);

  const upcoming = plan.steps.slice(index + 1).find((s) => s.kind === "work" || s.kind === "reps");
  // Getting ready or resting, what matters is what comes next.
  const about: Step | undefined = step.kind === "ready" || step.kind === "rest" ? upcoming : step;
  const previous = plan.steps.slice(0, index).findLastIndex((s) => s.kind === "work" || s.kind === "reps");
  const within = open ? 0 : into / step.seconds;
  const run = over ? 1 : (index + within) / plan.steps.length;

  return (
    <section
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Sesión guiada"
      className="guided"
      data-kind={over ? "over" : step.kind}
      data-last={!over && !open && shown <= 3}
      style={{ "--run": run } as React.CSSProperties}
    >
      <div className="guided-sky">
        <div className="guided-top">
          <span className="min-w-0 flex-1 truncate">{over ? "" : step.block}</span>
          <button type="button" className="timer-close" aria-label="Salir de la sesión guiada" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <i className="timer-sun" aria-hidden="true" />
      </div>

      <div className="guided-ground">
        {over ? (
          <>
            <div className="my-auto">
              <h2 className="guided-label">Sesión terminada</h2>
              <p className="mt-3 mb-0 text-[17px] leading-snug font-medium opacity-85">
                {finish ? "Todo hecho. Solo falta apuntarla." : "Todo hecho, otra vez."}
              </p>
            </div>
            {finish && (
              <button type="button" className="guided-done" onClick={finish.run}>
                {finish.label}
              </button>
            )}
            <button type="button" className="guided-quiet mt-2 self-center" onClick={onClose}>
              Volver a la sesión
            </button>
          </>
        ) : (
          <>
            <div aria-live="polite">
              <p className="m-0 min-h-[21px] text-[15px] font-semibold opacity-80">{step.hint}</p>
              <h2 className="guided-label">{step.label}</h2>
              {about && about !== step && <p className="mt-1.5 mb-0 text-[18px] font-bold">Luego: {about.label}</p>}
              {about?.cue && <p className="mt-2 mb-0 text-[16px] leading-snug font-medium opacity-85">{about.cue}</p>}
              {about?.video && (
                <a href={videoUrl(about.video)} target="_blank" rel="noreferrer" className="guided-quiet -ml-3">
                  Ver vídeos
                </a>
              )}
            </div>

            {step.kind === "reps" ? (
              <Reps key={index} step={step} onDone={t.next} onNumber={onNumber} />
            ) : (
              <>
                <p className="guided-figure" role="timer">
                  {clockText(shown)}
                </p>
                <div className="flex items-center justify-center gap-4">
                  <button type="button" className="timer-main guided-pause" aria-label={paused ? "Seguir" : "Pausar"} onClick={t.togglePause}>
                    <PauseGlyph paused={paused} />
                  </button>
                  <button
                    type="button"
                    className="timer-side"
                    onClick={() => {
                      if (open) onNumber(step.label, `${Math.floor(into)} s`);
                      t.next();
                    }}
                  >
                    {open ? "Parar" : "Saltar"}
                  </button>
                </div>
              </>
            )}

            <div className="mt-3 flex min-h-[44px] items-center justify-between gap-3">
              {previous >= 0 ? (
                <button type="button" className="guided-quiet -ml-3 shrink-0" onClick={() => t.go(previous)}>
                  Anterior
                </button>
              ) : (
                <span />
              )}
              {about === step && upcoming && (
                <span className="min-w-0 truncate text-right text-[14px] font-semibold opacity-80">Luego: {upcoming.label}</span>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** By reps: how many, and "Hecho". In the test, the number that came out. */
function Reps({
  step,
  onDone,
  onNumber,
}: {
  step: Step;
  onDone: () => void;
  onNumber: (label: string, value: string) => void;
}) {
  const [value, setValue] = useState("");
  const { figure, rest } = splitDose(step.dose ?? "");
  const { ask } = step;

  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        if (ask && value) onNumber(ask, value);
        onDone();
      }}
    >
      <div className="my-auto py-3">
        {figure && <span className="guided-figure guided-figure-reps">{figure}</span>}
        <p className={`m-0 font-bold ${figure ? "text-center text-[20px]" : "text-[22px] leading-snug"}`}>{rest}</p>
        {ask && (
          <input
            className="guided-input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            autoComplete="off"
            aria-label={`Cuántas: ${ask}`}
            placeholder="0"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
          />
        )}
      </div>
      <button type="submit" className="guided-done">
        {ask ? (value ? "Apuntar y seguir" : "Seguir sin apuntar") : "Hecho"}
      </button>
    </form>
  );
}
