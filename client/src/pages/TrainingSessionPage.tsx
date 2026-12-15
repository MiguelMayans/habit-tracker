import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  completeTrainingSession,
  getCategories,
  getTraining,
  reopenTrainingSession,
  type Category,
  type RegisterActivityResult,
  type TrainingDone,
} from "../api/client";
import { PlaceArt } from "../components/PlaceArt";
import { ResultModal } from "../components/ResultModal";
import { ErrorPanel } from "../components/ErrorPanel";
import { GuidedSession } from "../components/GuidedSession";
import { TimerDock } from "../components/TimerDock";
import { SkeletonCards } from "../components/SkeletonCards";
import { isToday, shortRelativeDate } from "../lib/dates";
import { XP_BY_INTENSITY } from "../lib/intensity";
import { usePlaceTint } from "../lib/placeTint";
import { cue } from "../lib/sound";
import { showToast } from "../lib/toast";
import { SESSIONS, TOTAL_SESSIONS, gearOf, intensityOf, stretchOf, videoUrl } from "../lib/training";
import { blockPlan, exercisePlan, planSeconds, restPlan, sessionPlan, spell, timerLabel, timingOf, type Plan } from "../lib/trainingTimer";
import { Sparks } from "./TrainingPage";

const ACCENT = "#2a7fb8";

/** The test's numbers, kept on this phone: the last session shows the first's. */
const TEST_KEY = (n: number) => `training-test-${n}`;

/**
 * A session half done, kept on this phone until it is logged: what is ticked
 * off and the step the guided one was on. Leaving to change the music, or
 * Android closing the app, must not cost you your place. It counts exercises
 * and steps by position: when the programme is rewritten, the number in the
 * key goes up, so an old place never lands on another exercise.
 */
const PROGRESS_KEY = (n: number) => `training-progress-v2-${n}`;

function readProgress(n: number): { ticked: string[]; step: number | null } {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY(n)) ?? "");
    return { ticked: saved.ticked ?? [], step: saved.step ?? null };
  } catch {
    return { ticked: [], step: null };
  }
}

function ClockGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 9.5v4l2.5 1.5M9.5 2.5h5" />
    </svg>
  );
}

/**
 * One session of the programme: what it is for, and its blocks as lists of
 * exercises — each with its dose, the one cue that matters and a link to see
 * it done. "Empezar sesión" takes you through all of it (GuidedSession.tsx).
 * Ticking exercises off as you go stays on this phone (it is a help, not a
 * record); whatever goes by time has its clock (TimerDock.tsx),
 * which ticks it off by itself; what counts is "La he hecho" at the foot, which logs
 * the session in Cuerpo.
 */
export function TrainingSessionPage() {
  const n = Number(useParams().n);
  // Each session with its own state: going on to the next starts clean.
  return <SessionScreen key={n} n={n} />;
}

function SessionScreen({ n }: { n: number }) {
  usePlaceTint(ACCENT);
  const session = SESSIONS.find((s) => s.n === n);

  const [done, setDone] = useState<TrainingDone[] | null>(null);
  const [cuerpo, setCuerpo] = useState<Category | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [result, setResult] = useState<RegisterActivityResult | null>(null);
  const [ticked, setTicked] = useState<Set<string>>(() => new Set(readProgress(n).ticked));
  /** Where the guided session was left, if it was. */
  const [step, setStep] = useState<number | null>(() => readProgress(n).step);
  const [guided, setGuided] = useState<{ startAt: number } | null>(null);
  const plan = useMemo(() => (session ? sessionPlan(session) : null), [session]);
  const [notes, setNotes] = useState(() => localStorage.getItem(TEST_KEY(n)) ?? "");

  /** The clock running, if any. `run` tells one start from the next. */
  const [timer, setTimer] = useState<{ plan: Plan; run: number } | null>(null);
  const start = (plan: Plan) => setTimer((t) => ({ plan, run: (t?.run ?? 0) + 1 }));
  const tickOff = useCallback((key: string) => setTicked((prev) => new Set(prev).add(key)), []);

  const load = useCallback(() => {
    Promise.all([getTraining(), getCategories()])
      .then(([d, cats]) => {
        setDone(d);
        setCuerpo(cats.find((c) => c.slug === "cuerpo"));
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const logged = done?.some((d) => d.session === n) ?? false;
  useEffect(() => {
    try {
      if (logged || (ticked.size === 0 && step === null)) localStorage.removeItem(PROGRESS_KEY(n));
      else localStorage.setItem(PROGRESS_KEY(n), JSON.stringify({ ticked: [...ticked], step }));
    } catch {
      // Without storage it lasts as long as the screen. Fine.
    }
  }, [n, logged, ticked, step]);

  if (!session || !plan) {
    return (
      <div className="px-5 pt-16 pb-32">
        <h1 className="display m-0 text-[34px]">No hay sesión {String(n)}</h1>
        <Link to="/training" className="mt-4 inline-block font-semibold underline">
          Volver al programa
        </Link>
      </div>
    );
  }

  const mine = done?.find((d) => d.session === n) ?? null;
  const xp = XP_BY_INTENSITY[intensityOf(n)];
  const stretch = stretchOf(n);
  const gear = gearOf(session);
  const firstTest = n === TOTAL_SESSIONS ? localStorage.getItem(TEST_KEY(1)) : null;
  const title = `Sesión ${n}: ${session.title}`;

  async function complete() {
    setBusy(true);
    setActionError(null);
    try {
      const res = await completeTrainingSession(n, title);
      cue("done");
      setDone((prev) => [...(prev ?? []), res.session]);
      if (res.activity.category.leveledUp) {
        setResult(res.activity);
      } else {
        showToast({
          message: `Sesión hecha, +${res.activity.xpGained} XP en Cuerpo`,
          action: { label: "Deshacer", run: reopen },
        });
      }
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function reopen() {
    await reopenTrainingSession(n);
    setDone((prev) => (prev ?? []).filter((d) => d.session !== n));
  }

  function saveNotes(text: string) {
    setNotes(text);
    localStorage.setItem(TEST_KEY(n), text);
  }

  /** A number of the test, on its own line; measured again, it replaces it. */
  function noteNumber(label: string, value: string) {
    if (!session?.test) return;
    const others = notes.split("\n").filter((l) => l.trim() && !l.startsWith(`${label}: `));
    saveNotes([...others, `${label}: ${value}`].join("\n"));
  }

  function startGuided(from: number) {
    setTimer(null);
    // Back into something timed: with its five seconds to get ready.
    const ready = from > 0 && plan?.steps[from].kind === "work" && plan.steps[from - 1].kind === "ready";
    setGuided({ startAt: ready ? from - 1 : from });
  }

  const toggle = (key: string) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <div className={`px-5 ${timer ? "pb-72" : "pb-32"}`} style={{ "--accent": ACCENT } as React.CSSProperties}>
      <header className="place-hero place-hero-short">
        <PlaceArt slug="training" alive className="art-right art-right-far" />
        <div className="relative flex">
          <Link to="/training" className="glass-chip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="-ml-1 h-4 w-4" aria-hidden="true">
              <path d="m15 6-6 6 6 6" />
            </svg>
            Deporte
          </Link>
        </div>
        <div className="relative mt-auto pt-10">
          <p className="m-0 flex flex-wrap gap-x-2.5 text-[13px] font-semibold">
            <span>
              Sesión {n} de {TOTAL_SESSIONS}
            </span>
            <span className="opacity-75">{stretch.name}</span>
          </p>
          <h1 className="title-card m-0 mt-2 text-[38px] text-balance" style={{ "--stretch": session.title.length > 18 ? "92%" : "110%" } as React.CSSProperties}>
            {session.title}
          </h1>
          <p className="mt-2.5 mb-0 text-[15.5px] leading-snug font-medium opacity-90">{session.why}</p>
          <p className="mt-3 mb-0 flex items-center gap-2 text-[13px] font-semibold">
            <span className="text-[var(--orb,#fff4d6)]">
              <Sparks n={n} />
            </span>
            {session.minutes} min, +{xp} XP en Cuerpo
          </p>
        </div>
      </header>

      {error && !done && <ErrorPanel message={error} onRetry={load} />}
      {!done && !error && <SkeletonCards n={3} />}

      {done && (
        <>
          <div className="mb-8">
            <button type="button" className="btn btn-accent w-full" style={{ minHeight: 56, fontSize: 17 }} onClick={() => startGuided(step ?? 0)}>
              {step ? "Seguir por donde ibas" : mine ? "Repetir la sesión" : "Empezar sesión"}
            </button>
            {(!!step || ticked.size > 0) && !mine && (
              <button
                type="button"
                className="mt-1 min-h-[44px] w-full text-[14px] font-semibold text-ink-soft underline"
                onClick={() => {
                  setStep(null);
                  setTicked(new Set());
                }}
              >
                Borrar lo hecho y empezar de cero
              </button>
            )}
          </div>

          {gear.length > 0 && (
            <div className="mb-8">
              <p className="m-0 text-[16px] font-semibold">Ten a mano: {gear.join(" y ")}</p>
              {gear.includes("mancuernas") && (
                <p className="mt-1 mb-0 text-[14px] leading-snug text-ink-soft">
                  {session.mount ?? "Las mancuernas, como las dejaste: hoy no hay que tocar los discos."}
                </p>
              )}
            </div>
          )}

          {session.blocks.map((block, bi) => {
            const whole = blockPlan(block, `block-${bi}`, (i) => `${bi}-${i}`);
            const rest = whole ? null : restPlan(block, `rest-${bi}`);
            return (
            <section key={block.title + bi} className="mb-8 settle" style={{ "--delay": `${bi * 0.06}s` } as React.CSSProperties}>
              <h2 className="display m-0 text-[22px]">{block.title}</h2>
              {block.how && <p className="mt-1 mb-0 text-[14px] font-semibold text-[var(--accent)]">{block.how}</p>}
              {whole && (
                <button type="button" className="btn btn-accent mt-3 w-full" onClick={() => start(whole)}>
                  <ClockGlyph />
                  Empezar todo, {Math.round(planSeconds(whole) / 60)} min
                </button>
              )}
              <ul className="m-0 mt-2 list-none p-0">
                {block.items.map((ex, i) => {
                  const key = `${bi}-${i}`;
                  const on = ticked.has(key);
                  const timing = timingOf(ex);
                  const plan = exercisePlan(ex, key);
                  return (
                    <li key={key} className="ex-line" data-on={on}>
                      <button type="button" className="ex-check" aria-pressed={on} aria-label={`${ex.name}: ${on ? "hecho" : "marcar"}`} onClick={() => toggle(key)}>
                        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                          <path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="m-0 flex flex-wrap items-baseline gap-x-2">
                          <span className="text-[16.5px] font-semibold">{ex.name}</span>
                          <span className="text-[14px] font-bold text-[var(--accent)]">{ex.dose}</span>
                        </p>
                        <p className="mt-0.5 mb-0 text-[14px] leading-snug text-ink-soft">{ex.cue}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                        {timing && plan && (
                          <button type="button" className="ex-timer" data-running={timer?.plan.id === key} aria-label={`${timerLabel(timing)}: ${ex.name}`} onClick={() => start(plan)}>
                            <ClockGlyph />
                            {timerLabel(timing)}
                          </button>
                        )}
                        <a href={videoUrl(ex.video)} target="_blank" rel="noreferrer" className="ex-video" aria-label={`Ver vídeos: ${ex.name}`}>
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
                            <path d="M8 5.5v13l10.5-6.5Z" fill="currentColor" />
                          </svg>
                          Ver vídeos
                        </a>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {rest && (
                <button type="button" className="ex-timer mt-3" data-running={timer?.plan.id === rest.id} onClick={() => start(rest)}>
                  <ClockGlyph />
                  Descansar {spell(rest.steps[0].seconds)}
                </button>
              )}
            </section>
            );
          })}

          {session.test && (
            <section className="mb-8">
              <h2 className="display m-0 text-[22px]">Tus números</h2>
              {firstTest && (
                <p className="mt-1 mb-0 text-[14px] leading-snug text-ink-soft">
                  El primer día: <b className="text-ink">{firstTest}</b>
                </p>
              )}
              <textarea
                className="card mt-3 w-full resize-none p-3.5 text-[16px] leading-snug focus:outline-none"
                rows={3}
                placeholder="Flexiones, sentadillas en 1 min, segundos de plancha…"
                value={notes}
                onChange={(e) => {
                  saveNotes(e.target.value);
                }}
              />
              <p className="mt-1 mb-0 text-[12.5px] text-ink-faint">Se guardan en este dispositivo.</p>
            </section>
          )}

          {mine ? (
            <div className="train-done">
              <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
                <path d="m5.5 12.5 4 4 9-10" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="flex-1">
                <b className="block text-[16px]">Hecha {shortRelativeDate(mine.doneAt).toLowerCase().replace(/^(\d)/, "el $1")}</b>
                {n < TOTAL_SESSIONS && (
                  <Link to={`/training/${n + 1}`} className="text-[14px] font-semibold underline">
                    Siguiente: {SESSIONS[n].title}
                  </Link>
                )}
              </span>
              {isToday(mine.doneAt) && (
                <button
                  type="button"
                  className="chip shrink-0"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await reopen();
                    } catch (e) {
                      setActionError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Desmarcar
                </button>
              )}
            </div>
          ) : (
            <button type="button" className="btn btn-accent w-full" style={{ minHeight: 56, fontSize: 17 }} disabled={busy} onClick={complete}>
              {busy ? "Guardando…" : `La he hecho (+${xp} XP)`}
            </button>
          )}
          {actionError && <p className="mt-2 mb-0 text-[14px] text-warn">{actionError}</p>}
        </>
      )}

      {timer && (
        <TimerDock
          key={timer.run}
          plan={timer.plan}
          onTick={tickOff}
          onClose={() => setTimer(null)}
          // The test's plank: its seconds go straight to "Tus números".
          onMeasured={(label, seconds) => noteNumber(label, `${seconds} s`)}
        />
      )}

      {guided && (
        <GuidedSession
          plan={plan}
          startAt={guided.startAt}
          onTick={tickOff}
          onStep={setStep}
          onNumber={noteNumber}
          onClose={() => setGuided(null)}
          finish={
            mine
              ? undefined
              : {
                  label: `La he hecho (+${xp} XP)`,
                  run: () => {
                    setGuided(null);
                    void complete();
                  },
                }
          }
        />
      )}

      {result && (
        <ResultModal
          result={result}
          category={cuerpo}
          onClose={() => setResult(null)}
          onUndo={reopen}
        />
      )}
    </div>
  );
}
