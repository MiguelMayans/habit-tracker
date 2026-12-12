import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteWork,
  getCategories,
  getWorks,
  peek,
  updateWork,
  type Work,
  type WorkFields,
  type WorkKind,
  type WorkMilestone,
} from "../api/client";
import { shortRelativeDate, sinceLastActivity } from "../lib/dates";
import { haptic } from "../lib/haptics";
import { cue } from "../lib/sound";
import { showToast } from "../lib/toast";
import { useOnReturn } from "../lib/useOnReturn";
import { useWorkSession } from "../lib/useWorkSession";
import { useCountUp } from "../lib/useCountUp";
import { vtName } from "../lib/viewTransition";
import { accentOf, themeOf } from "../lib/workArt";
import { usePlaceTint } from "../lib/placeTint";
import {
  journey,
  KIND_LABEL,
  milestoneId,
  sessionLabel,
  type parseMilestones,
} from "../lib/works";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ErrorPanel } from "../components/ErrorPanel";
import { FinishDialog } from "../components/FinishDialog";
import { MilestoneSheet, PasteTrailSheet } from "../components/MilestoneSheets";
import { Rating } from "../components/Rating";
import { StaleNotice } from "../components/StaleNotice";
import { WorkArt } from "../components/WorkArt";
import { Trail } from "../components/WorkCards";
import { WorkKindIcon } from "../components/WorkIcons";
import { WorkSheet } from "../components/WorkSheet";

/** How many stops of the way ahead are in sight: the next one and two more. */
const AHEAD = 3;

/**
 * A work's own screen: its scene across the top, the line it is lived by,
 * and its trail — the milestones written for it, which are moments worth
 * reaching and not a checklist to complete (docs/DESIGN.md). Ticking one
 * earns nothing: XP still comes only from the time spent with it.
 */
/** "hace 3 días", "hoy", or "el 7 nov": how a finish date reads after "Terminado". */
function finishedWhen(iso: string): string {
  const when = shortRelativeDate(iso).toLowerCase();
  return /^\d/.test(when) ? `el ${when}` : when;
}

export function WorkPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();

  const [work, setWork] = useState<Work | null>(
    () => peek<Work[]>("/works")?.find((w) => w.id === id) ?? null,
  );
  const [loaded, setLoaded] = useState(false);
  usePlaceTint(work ? accentOf(themeOf(work)) : undefined);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getCategories().catch(() => {});
    getWorks()
      .then((ws) => {
        setWork(ws.find((w) => w.id === id) ?? null);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoaded(true));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useOnReturn(load);

  const session = useWorkSession(setWork);
  // The figure counts up to where you are, and on from there with each tick.
  const shownPercent = useCountUp(work ? (journey(work).percent ?? 0) : 0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** One change to the work, with the screen answering before the server. */
  async function change(changes: WorkFields, optimistic?: Work): Promise<boolean> {
    if (!work) return false;
    const before = work;
    setActionError(null);
    if (optimistic) setWork(optimistic);
    else setBusy(true);
    try {
      setWork(await updateWork(before.id, changes));
      return true;
    } catch (err) {
      if (optimistic) setWork(before);
      setActionError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const saveTrail = (milestones: WorkMilestone[], extra: WorkFields = {}) =>
    change(
      { milestones, ...extra },
      work ? { ...work, milestones: milestones.length ? milestones : null } : undefined,
    );

  // The way ahead stays folded: the next few stops and no more, so the trail
  // never tells you what is coming before you get there (docs/DESIGN.md).
  const [showAll, setShowAll] = useState(false);
  // The stop a tick has just uncovered, so it can arrive (index.css).
  const [fresh, setFresh] = useState<string | null>(null);
  // The stop whose real name a tick has just unveiled.
  const [unveiled, setUnveiled] = useState<string | null>(null);

  function toggle(m: WorkMilestone) {
    if (!work?.milestones) return;
    const ticking = m.doneAt === null;
    if (ticking) cue("done");
    else haptic(6);
    setUnveiled(ticking && m.reveal ? m.id : null);
    const waiting = work.milestones.filter((x) => x.doneAt === null);
    setFresh(ticking && !showAll ? (waiting[AHEAD]?.id ?? null) : null);
    saveTrail(
      work.milestones.map((x) =>
        x.id === m.id ? { ...x, doneAt: ticking ? new Date().toISOString() : null } : x,
      ),
    );
  }

  // The sheets: `undefined` is closed, `null` is a new milestone.
  const [editing, setEditing] = useState<WorkMilestone | null | undefined>(undefined);
  const [pasting, setPasting] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [toDelete, setToDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function onSaveMilestone(fields: { title: string; note: string | null }) {
    if (!work) return;
    const list = work.milestones ?? [];
    const next = editing
      ? list.map((x) => (x.id === editing.id ? { ...x, ...fields } : x))
      : [...list, { id: milestoneId(), ...fields, doneAt: null }];
    setEditing(undefined);
    await saveTrail(next);
  }

  function move(m: WorkMilestone, by: -1 | 1) {
    const list = [...(work?.milestones ?? [])];
    const from = list.findIndex((x) => x.id === m.id);
    const to = from + by;
    if (from === -1 || to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to], list[from]];
    saveTrail(list);
  }

  async function onPaste(parsed: ReturnType<typeof parseMilestones>) {
    if (!work) return;
    setPasting(false);
    await saveTrail([...(work.milestones ?? []), ...parsed.milestones], {
      // Only fills what is empty: a pasted list never overwrites your words.
      ...(parsed.tagline && !work.tagline ? { tagline: parsed.tagline } : {}),
      ...(parsed.skipNote && !work.skipNote ? { skipNote: parsed.skipNote } : {}),
    });
  }

  async function onSaveSheet(fields: WorkFields & { kind: WorkKind; title: string }) {
    if (await change(fields)) setSheet(false);
  }

  async function onFinish(rating: number | null) {
    setFinishing(false);
    if (await change({ status: "done", rating })) {
      cue("done");
      showToast({
        message: "A Terminados",
        action: {
          label: "Deshacer",
          run: async () => {
            setWork(await updateWork(id, { status: "active", rating: null }));
          },
        },
      });
    }
  }

  async function onConfirmDelete() {
    setDeleting(true);
    setActionError(null);
    try {
      await deleteWork(id);
      navigate("/lair", { replace: true });
    } catch (err) {
      setActionError((err as Error).message);
      setDeleting(false);
    }
  }

  if (!work) {
    return (
      <div className="px-5 pt-16 pb-32">
        {!loaded ? (
          <div className="skeleton h-[300px]" />
        ) : error ? (
          <ErrorPanel message={error} onRetry={load} />
        ) : (
          <>
            <h1 className="display m-0 text-[30px]">Esto ya no está en el refugio</h1>
            <Link to="/lair" className="btn mt-8">
              Volver al refugio
            </Link>
          </>
        )}
      </div>
    );
  }

  const theme = themeOf(work);
  const j = journey(work);
  const list = work.milestones ?? [];
  const editingIndex = editing ? list.findIndex((x) => x.id === editing.id) : -1;
  // What is still ahead; past the next few, it waits out of sight. Folding a
  // single stop would only add a tap, so one over the limit shows whole.
  const ahead = list.filter((m) => m.doneAt === null);
  const hidden =
    !showAll && ahead.length > AHEAD + 1
      ? new Set(ahead.slice(AHEAD).map((m) => m.id))
      : null;
  const shown = hidden ? list.filter((m) => !hidden.has(m.id)) : list;
  const folded = hidden?.size ?? 0;
  const status =
    work.status === "done"
      ? `Terminado${work.finishedAt ? ` ${finishedWhen(work.finishedAt)}` : ""}`
      : work.status === "queued"
        ? "Para después"
        : work.lastSessionAt
          ? `Última vez: ${sinceLastActivity(work.lastSessionAt).text.toLowerCase()}`
          : "Aún sin sesiones";

  return (
    <div className="work-page" style={{ "--work-accent": accentOf(theme) } as React.CSSProperties}>
      <header className="work-hero">
        <WorkArt work={work} className="poster-art" style={vtName(`work-art-${work.id}`)} />

        <div className="relative flex items-center justify-between">
          <Link to="/lair" className="glass-chip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="-ml-1 h-4 w-4" aria-hidden="true">
              <path d="m15 6-6 6 6 6" />
            </svg>
            Refugio
          </Link>
          <button type="button" onClick={() => setSheet(true)} className="glass-chip">
            Editar
          </button>
        </div>

        <div className="relative mt-auto">
          <p className="poster-kicker">
            <WorkKindIcon kind={work.kind} className="h-4 w-4" />
            <span>{KIND_LABEL[work.kind].one}</span>
            <span className="opacity-75">{status}</span>
          </p>
          {/* Long titles open out less wide, so they still fit in two lines. */}
          <h1
            className="title-card m-0 mt-2 text-[40px] text-balance"
            style={{ "--stretch": work.title.length > 16 ? "92%" : "112%" } as React.CSSProperties}
          >
            {work.title}
          </h1>
          {work.tagline && (
            <p className="mt-2.5 mb-0 text-[16px] leading-snug font-medium opacity-90">
              {work.tagline}
            </p>
          )}
          {j.percent !== null && (
            <div className="mt-5 flex items-end gap-3.5">
              {/* How much of the way is behind, as the one big figure. */}
              <p className="hero-pct" aria-label={`${j.percent} por ciento completado`}>
                {shownPercent}
                <small>%</small>
              </p>
              <div className="min-w-0 flex-1 pb-[3px]">
                <p className="m-0 mb-2 text-[13px] font-semibold tabular-nums opacity-90">
                  {j.total > 0
                    ? `${j.done} de ${j.total} ${j.total === 1 ? "hito" : "hitos"}`
                    : "completado"}
                </p>
                <Trail work={work} />
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="px-5 pt-5 pb-32">
        {error && <StaleNotice message={error} onRetry={load} />}

        {work.status === "active" && (
          <div className="flex gap-2.5">
            <button type="button" onClick={() => session.ask(work)} className="btn flex-1">
              {sessionLabel(work.kind)}
            </button>
            <button type="button" onClick={() => setFinishing(true)} disabled={busy} className="btn btn-soft">
              Terminado
            </button>
          </div>
        )}
        {work.status === "queued" && (
          <button
            type="button"
            onClick={() => change({ status: "active" })}
            disabled={busy}
            className="btn w-full"
          >
            Empezar
          </button>
        )}
        {work.status === "done" && (
          <div className="flex items-center justify-between gap-3">
            <Rating
              value={work.rating}
              size={16}
              onChange={(rating) => change({ rating }, { ...work, rating })}
            />
            <button
              type="button"
              onClick={() => change({ status: "active" })}
              disabled={busy}
              className="chip"
            >
              Retomar
            </button>
          </div>
        )}

        {actionError && <p className="mt-4 mb-0 text-[14px] text-warn">{actionError}</p>}

        <section className="mt-9">
          <h2 className="display m-0 flex items-baseline gap-2 text-[24px]">
            Su camino
            {j.total > 0 && (
              <span className="font-sans text-[14px] font-normal text-ink-faint">
                {j.done} de {j.total}
              </span>
            )}
          </h2>

          {list.length === 0 ? (
            <p className="mt-2 mb-0 text-[15px] leading-relaxed text-ink-soft">
              Aún no tiene hitos. Escríbele los suyos: los momentos que quieres
              vivir aquí, no una lista para completarlo todo.
            </p>
          ) : (
            <ol className="trail-list mt-4">
              {shown.map((m) => {
                const done = m.doneAt !== null;
                const next = j.next?.id === m.id;
                return (
                  <li
                    key={m.id}
                    className="trail-stop"
                    data-done={done}
                    data-next={next}
                    data-fresh={m.id === fresh}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={m.title}
                      onClick={() => toggle(m)}
                      className="mission-check"
                      data-tinted="true"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                        <path className="tick" pathLength={1} d="m5.5 12.5 4 4 9-10" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(m)}
                      className="min-w-0 flex-1 pb-5 text-left"
                    >
                      {next && <span className="trail-next">Siguiente</span>}
                      {/* Ticked, it takes its real name; ahead, only a mark
                          says that it keeps one. */}
                      {done && m.reveal ? (
                        <span key="real" className="trail-title" data-unveil={m.id === unveiled}>
                          {m.reveal}
                        </span>
                      ) : (
                        <span className="trail-title">
                          {m.title}
                          {m.reveal && (
                            <span className="trail-sealed" aria-label="Guarda su nombre de verdad">
                              {" "}✦
                            </span>
                          )}
                        </span>
                      )}
                      {m.note && <span className="trail-note">{m.note}</span>}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          {folded > 0 && (
            <button type="button" onClick={() => setShowAll(true)} className="trail-more">
              <i aria-hidden="true">
                <b />
              </i>
              <span>
                Y {folded} más por delante. <u>Ver todo el camino</u>
              </span>
            </button>
          )}
          {showAll && ahead.length > AHEAD + 1 && (
            <button type="button" onClick={() => setShowAll(false)} className="trail-more">
              <i aria-hidden="true">
                <b />
              </i>
              <u>Guardar lo que queda</u>
            </button>
          )}

          {shown.some((m) => m.reveal && m.doneAt === null) && (
            <p className="mt-1 mb-3 text-[13px] text-ink-faint">
              <span className="trail-sealed">✦</span> Su nombre de verdad aparece al marcarlo.
            </p>
          )}

          {j.total > 0 && j.done === j.total && work.status === "active" && (
            <p className="mt-1 mb-4 text-[15px] text-ink-soft">
              Camino completo.{" "}
              <button type="button" onClick={() => setFinishing(true)} className="link-quiet text-[15px]">
                ¿Lo das por terminado?
              </button>
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditing(null)} className="chip">
              + Añadir hito
            </button>
            <button type="button" onClick={() => setPasting(true)} className="chip">
              Escribir varios
            </button>
          </div>
        </section>

        {work.skipNote && (
          <section className="skip-note mt-9">
            <h2 className="m-0 text-[13px] font-semibold text-ink-soft">Sin culpa</h2>
            <p className="mt-2 mb-0 text-[16px] leading-snug text-ink-soft">
              {work.skipNote}
            </p>
          </section>
        )}

        {work.progress && work.status !== "done" && (
          <p className="mt-8 mb-0 text-[14px] text-ink-soft">Vas por: {work.progress}</p>
        )}
      </div>

      {editing !== undefined && (
        <MilestoneSheet
          milestone={editing}
          busy={busy}
          error={null}
          onSave={onSaveMilestone}
          onMove={
            editing
              ? {
                  up: editingIndex > 0 ? () => move(editing, -1) : undefined,
                  down: editingIndex < list.length - 1 ? () => move(editing, 1) : undefined,
                }
              : undefined
          }
          onDelete={
            editing
              ? () => {
                  setEditing(undefined);
                  saveTrail(list.filter((x) => x.id !== editing.id));
                }
              : undefined
          }
          onCancel={() => setEditing(undefined)}
        />
      )}

      {pasting && (
        <PasteTrailSheet
          work={work}
          busy={busy}
          error={null}
          onSave={onPaste}
          onCancel={() => setPasting(false)}
        />
      )}

      {sheet && !toDelete && (
        <WorkSheet
          work={work}
          busy={busy}
          error={actionError}
          onSave={onSaveSheet}
          onDelete={() => setToDelete(true)}
          onCancel={() => setSheet(false)}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          bandTitle="¿Quitar del refugio?"
          titleId="delete-work-title"
          busy={deleting}
          error={actionError}
          confirmLabel="Borrar"
          busyLabel="Borrando…"
          onConfirm={onConfirmDelete}
          onCancel={() => setToDelete(false)}
        >
          <p className="m-0 text-[17px] font-semibold">{work.title}</p>
          <p className="mt-3 mb-0 text-[15px] leading-relaxed text-ink-soft">
            Las sesiones que registraste se quedan en Mente: eso ya pasó.
          </p>
        </ConfirmDialog>
      )}

      {finishing && (
        <FinishDialog work={work} onConfirm={onFinish} onCancel={() => setFinishing(false)} />
      )}

      {session.sheets}
    </div>
  );
}
