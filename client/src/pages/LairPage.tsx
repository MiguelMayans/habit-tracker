import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createWork,
  getCategories,
  getWorks,
  peek,
  updateWork,
  type Work,
  type WorkFields,
  type WorkKind,
} from "../api/client";
import { withViewTransition } from "../lib/viewTransition";
import { KIND_LABEL, WORK_KINDS } from "../lib/works";
import { useWorkSession } from "../lib/useWorkSession";
import {
  LeadPoster,
  QueuedWorkRow,
  SmallPoster,
  TrophyTile,
} from "../components/WorkCards";
import { WorkSheet } from "../components/WorkSheet";
import { WorkKindIcon } from "../components/WorkIcons";
import { SkeletonCards } from "../components/SkeletonCards";
import { ErrorPanel } from "../components/ErrorPanel";
import { StaleNotice } from "../components/StaleNotice";
import { useOnReturn } from "../lib/useOnReturn";
import { SectionTitle } from "../components/Layout";
import { PlaceArt } from "../components/PlaceArt";
import { usePlaceTint } from "../lib/placeTint";
import { titleFit } from "../lib/titleFit";

const MENTE = "var(--color-mente)";
const FILTER_KEY = "lair:filter";

/** Newest first; null (never) last. */
const desc = (a: string | null, b: string | null) =>
  a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? 1 : -1;

/**
 * The Refuge: the games, books, series, films, anime and manga you have
 * going, the ones waiting their turn, and a wall of the finished. Every work
 * is its own place — its scene, its line, its trail (lib/workArt.ts) — and
 * opens onto its own screen (WorkPage). Sessions are Mente's XP: conscious
 * leisure (docs/DESIGN.md).
 */
export function LairPage() {
  const navigate = useNavigate();

  // Painted from the last answer when there is one, refreshed underneath.
  const [works, setWorks] = useState<Work[]>(() => peek<Work[]>("/works") ?? []);
  usePlaceTint(MENTE);
  const [loading, setLoading] = useState(() => peek("/works") === undefined);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    // The categories only feed the level-up sheet: fetched, not waited for.
    getCategories().catch(() => {});
    getWorks()
      .then((ws) => {
        setWorks(ws);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useOnReturn(load);

  function onRetry() {
    // With something already on screen, retrying keeps it there.
    if (works.length === 0) setLoading(true);
    setError(null);
    load();
  }

  const replace = (w: Work) =>
    setWorks((prev) => prev.map((x) => (x.id === w.id ? w : x)));

  const session = useWorkSession(replace);

  // Kept for the visit: coming back from a work, the shelf is the one you left.
  const [filter, setFilterState] = useState<WorkKind | null>(() => {
    try {
      const kept = sessionStorage.getItem(FILTER_KEY) as WorkKind | null;
      return kept && WORK_KINDS.includes(kept) ? kept : null;
    } catch {
      return null;
    }
  });
  const setFilter = (kind: WorkKind | null) => {
    setFilterState(kind);
    try {
      if (kind) sessionStorage.setItem(FILTER_KEY, kind);
      else sessionStorage.removeItem(FILTER_KEY);
    } catch {
      // Without storage the shelf simply resets.
    }
  };
  const [rowError, setRowError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<number | null>(null);

  async function onStart(w: Work) {
    setRowError(null);
    setStartingId(w.id);
    try {
      const started = await updateWork(w.id, { status: "active" });
      withViewTransition(() => replace(started));
    } catch (err) {
      setRowError((err as Error).message);
    } finally {
      setStartingId(null);
    }
  }

  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function onAdd(fields: WorkFields & { kind: WorkKind; title: string }) {
    setSaveError(null);
    setSaving(true);
    try {
      const w = await createWork(fields);
      setAdding(false);
      // Straight to its screen: that is where its trail gets written.
      navigate(`/lair/${w.id}`);
    } catch (err) {
      setSaveError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (loading)
    return (
      <div className="px-5 pt-16 pb-32">
        <SkeletonCards n={3} height="190px" />
      </div>
    );
  if (error && works.length === 0)
    return (
      <div className="px-5 pt-16 pb-32">
        <ErrorPanel message={error} onRetry={onRetry} />
      </div>
    );

  const shown = filter ? works.filter((w) => w.kind === filter) : works;
  const active = shown
    .filter((w) => w.status === "active")
    .sort(
      (a, b) =>
        desc(a.lastSessionAt, b.lastSessionAt) || desc(a.startedAt, b.startedAt),
    );
  const [lead, ...others] = active;
  const queued = shown
    .filter((w) => w.status === "queued")
    .sort((a, b) => WORK_KINDS.indexOf(a.kind) - WORK_KINDS.indexOf(b.kind));
  const done = shown
    .filter((w) => w.status === "done")
    .sort((a, b) => desc(a.finishedAt, b.finishedAt));
  const kindsInUse = new Set(works.map((w) => w.kind));

  return (
    <div
      className="px-5 pb-32"
      style={{ "--accent": MENTE } as React.CSSProperties}
    >
      {/* The Refuge is a place too: a cabin in the woods at night, its
          window lit. */}
      <header className="place-hero place-hero-short">
        <PlaceArt slug="refuge" alive className="art-right" orbAt={{ x: 118, y: 148 }} />
        <div className="relative flex justify-end">
          <button
            type="button"
            onClick={() => {
              setSaveError(null);
              setAdding(true);
            }}
            className="glass-chip"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="-ml-0.5 h-4 w-4" aria-hidden="true">
              <path d="M12 5.5v13M5.5 12h13" />
            </svg>
            Añadir
          </button>
        </div>
        <div className="relative mt-auto pt-14">
          <h1 className="title-card title-fit m-0" style={titleFit("Refugio", 56)}>
            Refugio
          </h1>
          <p className="mt-2 mb-0 text-[14px] opacity-90">
            Lo que juegas, lees y ves. Sin prisa.
          </p>
        </div>
      </header>

      {/* Filtering by kind only once there is more than one to tell apart. */}
      {kindsInUse.size > 1 && (
        <div className="settle mb-6 flex flex-wrap gap-1.5">
          <button
            type="button"
            className="chip chip-sm"
            aria-pressed={filter === null}
            onClick={() => setFilter(null)}
          >
            Todo
          </button>
          {WORK_KINDS.filter((k) => kindsInUse.has(k)).map((k) => (
            <button
              key={k}
              type="button"
              className="chip chip-sm"
              aria-pressed={filter === k}
              onClick={() => setFilter(filter === k ? null : k)}
            >
              <WorkKindIcon kind={k} className="h-4 w-4" />
              {KIND_LABEL[k].many}
            </button>
          ))}
        </div>
      )}

      {error && <StaleNotice message={error} onRetry={onRetry} />}
      {rowError && <p className="mt-0 mb-6 text-[14px] text-warn">{rowError}</p>}

      {works.length === 0 && (
        <div className="settle py-8 text-center">
          <p className="display m-0 text-[22px]">Tu refugio está vacío</p>
          <p className="mt-1.5 mb-5 text-[15px] text-ink-soft">
            Añade lo que estés jugando, leyendo o viendo.
          </p>
          <button type="button" onClick={() => setAdding(true)} className="btn btn-soft">
            Añadir algo
          </button>
        </div>
      )}

      {lead && (
        <section className="mb-9">
          <SectionTitle count={active.length} className="mb-4">
            En curso
          </SectionTitle>
          <LeadPoster work={lead} onSession={() => session.ask(lead)} className="settle" />
          {others.length > 0 && (
            <ul className="poster-grid mt-3">
              {others.map((w) => (
                <SmallPoster key={w.id} work={w} onSession={() => session.ask(w)} />
              ))}
            </ul>
          )}
        </section>
      )}

      {queued.length > 0 && (
        <section className="mb-9">
          <SectionTitle count={queued.length} className="mb-2">
            Para después
          </SectionTitle>
          <ul className="m-0 list-none p-0">
            {queued.map((w) => (
              <QueuedWorkRow
                key={w.id}
                work={w}
                busy={startingId === w.id}
                onStart={() => onStart(w)}
              />
            ))}
          </ul>
        </section>
      )}

      {done.length > 0 && (
        <section>
          <SectionTitle count={done.length} className="mb-4">
            Terminados
          </SectionTitle>
          <ul className="tile-wall">
            {done.map((w) => (
              <TrophyTile key={w.id} work={w} />
            ))}
          </ul>
        </section>
      )}

      {adding && (
        <WorkSheet
          work={null}
          initialKind={filter ?? undefined}
          busy={saving}
          error={saveError}
          onSave={onAdd}
          onCancel={() => setAdding(false)}
        />
      )}

      {session.sheets}
    </div>
  );
}
