import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTraining, type TrainingDone } from "../api/client";
import { PlaceArt } from "../components/PlaceArt";
import { ErrorPanel } from "../components/ErrorPanel";
import { SkeletonCards } from "../components/SkeletonCards";
import { XP_BY_INTENSITY } from "../lib/intensity";
import { usePlaceTint } from "../lib/placeTint";
import { titleFit } from "../lib/titleFit";
import { useOnReturn } from "../lib/useOnReturn";
import { SESSIONS, STRETCHES, TOTAL_SESSIONS, intensityOf, stretchOf } from "../lib/training";

const ACCENT = "#2a7fb8";

/** One, two or three sparks, as everywhere an intensity is shown. */
export function Sparks({ n }: { n: number }) {
  const count = intensityOf(n) === "chispa" ? 1 : intensityOf(n) === "impulso" ? 2 : 3;
  return (
    <span className="sparks m-0" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

/**
 * Sport: the programme to get back into moving (lib/training.ts). Its head
 * is a morning in the hills; under it, how far along you are, the next
 * session as the one big thing to do, and the five stretches with their
 * sessions, in order — numbered, because they are a sequence. Any session
 * can be opened and done; the order is advice.
 */
export function TrainingPage() {
  usePlaceTint(ACCENT);
  const [done, setDone] = useState<TrainingDone[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getTraining()
      .then((d) => {
        setDone(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useOnReturn(load);

  const doneSet = new Set((done ?? []).map((d) => d.session));
  const count = doneSet.size;
  const next = SESSIONS.find((s) => !doneSet.has(s.n)) ?? null;

  return (
    <div className="px-5 pb-32" style={{ "--accent": ACCENT } as React.CSSProperties}>
      <header className="place-hero place-hero-short">
        <PlaceArt slug="training" alive className="art-right art-right-far" />
        <div className="relative mt-auto pt-14">
          <h1 className="title-card title-fit m-0" style={titleFit("Deporte", 56)}>
            Deporte
          </h1>
          <p className="mt-2 mb-0 max-w-[30ch] text-[15px] leading-snug opacity-90">
            Treinta y cinco sesiones para volver a moverte y ponerte fuerte. Tres a la semana es un ritmo estupendo; si un día no, otro.
          </p>
        </div>
      </header>

      {error && !done && <ErrorPanel message={error} onRetry={load} />}
      {!done && !error && <SkeletonCards />}

      {done && (
        <>
          {/* How far along: one segment per session, lit as they are done. */}
          <section className="settle" aria-label="Progreso">
            <p className="m-0 flex items-end gap-3">
              <span className="figure text-[64px] leading-[0.8]">{count}</span>
              <span className="pb-1 text-[15px] font-semibold text-ink-soft">
                de {TOTAL_SESSIONS} sesiones
                {count > 0 && count < TOTAL_SESSIONS && `, tramo ${stretchOf(next?.n ?? TOTAL_SESSIONS).name}`}
              </span>
            </p>
            <div className="train-meter mt-4" aria-hidden="true">
              {SESSIONS.map((s) => (
                <i key={s.n} data-done={doneSet.has(s.n)} />
              ))}
            </div>
          </section>

          {next ? (
            <Link to={`/training/${next.n}`} className="train-next press settle" style={{ "--delay": "0.08s" } as React.CSSProperties}>
              <PlaceArt slug="training" className="opacity-60" />
              <span className="relative block text-[13px] font-bold opacity-80">
                {count === 0 ? "Para empezar" : "Te toca"}
              </span>
              <span className="relative mt-1 flex items-baseline gap-3">
                <span className="figure text-[44px] leading-[0.85]">{next.n}</span>
                <span className="display text-[24px] leading-tight text-balance">{next.title}</span>
              </span>
              <span className="relative mt-2 block text-[14.5px] leading-snug opacity-90">{next.why}</span>
              <span className="relative mt-4 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[13px] font-semibold">
                  <Sparks n={next.n} />
                  {next.minutes} min, +{XP_BY_INTENSITY[intensityOf(next.n)]} XP
                </span>
                <span className="glass-chip">Empezar</span>
              </span>
            </Link>
          ) : (
            <section className="train-next settle">
              <PlaceArt slug="training" className="opacity-60" />
              <span className="display relative block text-[26px]">Programa completo</span>
              <span className="relative mt-2 block text-[15px] opacity-90">
                Treinta y cinco sesiones. Para seguir ganando fuerza, repite el tramo Fuerza con más peso.
              </span>
            </section>
          )}

          {STRETCHES.map((st, i) => {
            const sessions = SESSIONS.filter((s) => s.n >= st.from && s.n <= st.to);
            const stDone = sessions.filter((s) => doneSet.has(s.n)).length;
            return (
              <section key={st.name} className="mt-10 settle" style={{ "--delay": `${0.12 + i * 0.05}s` } as React.CSSProperties}>
                <h2 className="display m-0 flex items-baseline justify-between gap-3 text-[24px]">
                  {st.name}
                  <span className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">
                    {stDone === sessions.length ? "hecho" : `${stDone} de ${sessions.length}`}
                  </span>
                </h2>
                <p className="mt-1 mb-2 text-[14px] leading-snug text-ink-soft">{st.promise}</p>
                <ul className="m-0 list-none p-0">
                  {sessions.map((s) => {
                    const isDone = doneSet.has(s.n);
                    return (
                      <li key={s.n}>
                        <Link to={`/training/${s.n}`} className="train-line press" data-done={isDone} data-next={next?.n === s.n}>
                          <span className="train-mark" aria-hidden="true">
                            {isDone ? (
                              <svg viewBox="0 0 24 24" className="h-5 w-5">
                                <path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            ) : (
                              s.n
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[16.5px] font-semibold">{s.title}</span>
                            <span className="mt-0.5 flex items-center gap-2 text-[13px] text-ink-soft">
                              <Sparks n={s.n} />
                              {s.minutes} min{s.test ? ", con prueba" : ""}
                            </span>
                          </span>
                          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden="true">
                            <path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          <p className="mt-10 mb-0 text-[13px] leading-snug text-ink-faint">
            Si algo duele (no cansa: duele), para y cámbialo por la versión más fácil. Cada ejercicio tiene su vídeo de cómo se hace.
          </p>
        </>
      )}
    </div>
  );
}
