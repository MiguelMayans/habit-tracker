import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  createActivity,
  deleteActivity,
  getCategories,
  peek,
  getFocusesByCategory,
  updateFocus,
  type Category,
  type Focus,
  type Intensity,
  type RegisterActivityResult,
} from "../api/client";
import { cue } from "../lib/sound";
import { categoryColorVar } from "../lib/categoryColor";
import { usePlaceTint } from "../lib/placeTint";
import { titleFit } from "../lib/titleFit";
import { orderByLineage } from "../lib/focusLineage";
import { INTENSITY_HINT, INTENSITY_LABEL, XP_BY_INTENSITY } from "../lib/intensity";
import { daypart } from "../lib/daypart";
import { SKY_BY_DAYPART, orbAtHour, placeVars } from "../lib/workArt";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ResultModal } from "../components/ResultModal";
import { CategoryIcon } from "../components/CategoryIcon";
import { Collapse } from "../components/Collapse";
import { LevelSun } from "../components/LevelSun";
import { PlaceArt } from "../components/PlaceArt";
import { WorkArt } from "../components/WorkArt";

const INTENSITIES: Intensity[] = ["chispa", "impulso", "all_out"];

/**
 * "Now", in the local format datetime-local expects. Logging is always
 * retroactive (docs/DESIGN.md), so being able to pick a future date would make
 * no sense.
 */
function localNow(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

/** The parameter is only accepted when it is an integer: it comes from the URL. */
function intParam(params: URLSearchParams, name: string): string {
  const value = params.get(name);
  return value !== null && /^\d+$/.test(value) ? value : "";
}

export function LogActivityPage() {
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>(
    () => peek<Category[]>("/categories") ?? [],
  );
  const [focuses, setFocuses] = useState<Focus[]>([]);

  // Incoming context: arriving from a category or a focus, they come already
  // chosen. Read once, on mount.
  const [categoryId, setCategoryId] = useState(() =>
    intParam(searchParams, "category"),
  );
  const [focusId, setFocusId] = useState(() =>
    intParam(searchParams, "focus"),
  );
  const [originCategory] = useState(() =>
    intParam(searchParams, "category"),
  );
  // Arriving from a focus, the category is already decided: changing it would
  // invalidate the focus. It can be unlocked by hand.
  const [categoryLocked, setCategoryLocked] = useState(
    () => intParam(searchParams, "focus") !== "",
  );
  const [description, setDescription] = useState("");
  const [intensity, setIntensity] = useState<Intensity>("chispa");
  const [date, setDate] = useState("");
  const [editingDate, setEditingDate] = useState(false);
  // The note is optional and most logs have none: it waits folded.
  const [noteOpen, setNoteOpen] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  // Calling the focus done. It lives here and not on the home card: from the
  // card what you do is log, and an action that changes the focus itself
  // should not sit a finger away from the intensities.
  const [closingFocus, setClosingFocus] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RegisterActivityResult | null>(null);

  // The dock rides up with the keyboard (the page resizes with it:
  // `interactive-widget` in index.html), so the note being written is kept
  // clear of it, in the middle of what is left of the screen.
  useEffect(() => {
    const keepNoteInView = () => {
      const note = noteRef.current;
      if (note && document.activeElement === note) note.scrollIntoView({ block: "center" });
    };
    window.addEventListener("resize", keepNoteInView);
    return () => window.removeEventListener("resize", keepNoteInView);
  }, []);

  useEffect(() => {
    getCategories()
      .then((cats) => {
        setCategories(cats);
        // The category can come from the URL: if it does not exist, it is
        // dropped here rather than letting the failure surface on submit.
        setCategoryId((current) =>
          current === "" || cats.some((c) => String(c.id) === current)
            ? current
            : "",
        );
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  // Changing category invalidates the chosen focus and the list: cleared in
  // the event itself, not in an effect.
  function onChangeCategory(value: string) {
    setCategoryId(value);
    setFocusId("");
    setFocuses([]);
  }

  function unlockCategory() {
    setCategoryLocked(false);
    setFocusId("");
  }

  // The focuses depend on the chosen category.
  useEffect(() => {
    if (categoryId === "") return;

    // Discard the response if the category changed in the meantime.
    let cancelled = false;

    getFocusesByCategory(Number(categoryId))
      .then((f) => {
        if (cancelled) return;
        setFocuses(f);
        // Same rule as for the category: a focus from the URL that does not
        // exist or is frozen is dropped before it can be submitted.
        setFocusId((current) =>
          current === "" ||
          f.some((x) => String(x.id) === current && !x.frozen)
            ? current
            : "",
        );
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setSending(true);

    try {
      const res = await createActivity({
        categoryId: Number(categoryId),
        focusId: focusId === "" ? undefined : Number(focusId),
        description,
        intensity,
        // With no date, the backend uses the current one.
        date: date === "" ? undefined : new Date(date).toISOString(),
      });

      cue("earn");
      setResult(res);
      setDescription("");
      setNoteOpen(false);
      setDate("");
      setEditingDate(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  /**
   * The real DELETE. On failure it is left to throw: the modal catches the
   * error and shows it in its own dialog, rather than duplicating that
   * handling here.
   */
  async function onUndo() {
    if (!result) return;

    await deleteActivity(result.activity.id);

    // The reverted XP changed the category's level (and the focus's, if there
    // was one): whatever feeds the selects is reloaded so it does not sit
    // there showing a level that is no longer real.
    const cats = await getCategories();
    setCategories(cats);
    if (result.activity.focusId !== null && categoryId !== "") {
      setFocuses(await getFocusesByCategory(Number(categoryId)));
    }
  }

  async function onConfirmCloseFocus() {
    if (focusId === "") return;
    setCloseError(null);
    setClosing(true);

    try {
      await updateFocus(Number(focusId), { frozen: true });
      setClosingFocus(false);
      // A closed focus takes no activity, so it can no longer be selected: it
      // is released, and the list reloads so it shows as closed.
      setFocusId("");
      setFocuses(await getFocusesByCategory(Number(categoryId)));
    } catch (e) {
      setCloseError((e as Error).message);
    } finally {
      setClosing(false);
    }
  }

  const selected = categories.find((c) => String(c.id) === categoryId);
  const selectedFocus = focuses.find((f) => String(f.id) === focusId);
  // The ground takes the colour of the place you are logging in.
  usePlaceTint(selected ? categoryColorVar(selected.slug) : SKY_BY_DAYPART[daypart(new Date())].colors[5]);

  // What this log is about to do, shown before it is sent: the place's sun
  // carries the XP, and its ring closes as far as it would.
  const xp = XP_BY_INTENSITY[intensity];
  const levelsUp =
    selected !== undefined && !selected.atMaxLevel && xp >= selected.xpToNextLevel;
  const after =
    selected === undefined
      ? 0
      : selected.atMaxLevel
        ? 1
        : Math.min(1, (selected.xpIntoLevel + xp) / selected.xpForNextLevel);
  const origin = categories.find((c) => String(c.id) === originCategory);

  return (
    <div
      className="px-5 pb-36"
      style={
        {
          // The screen takes the colour of what you are logging.
          "--accent": selected ? categoryColorVar(selected.slug) : "var(--color-ink)",
          ...(selected ? placeVars(selected.slug) : {}),
        } as React.CSSProperties
      }
    >
      {/* The head is the place you are logging in: pick a category and its
          land comes up; its sun holds what the log is worth and grows with
          the intensity. Before that it is the sky of the hour, as at home. */}
      <header className="place-hero log-hero">
        {selected ? (
          <PlaceArt key={selected.slug} slug={selected.slug} className="art-swap" />
        ) : (
          <WorkArt
            work={{ title: "home", kind: "book", theme: null }}
            theme={SKY_BY_DAYPART[daypart()]}
            orbAt={orbAtHour()}
            className="poster-art"
          />
        )}

        <div className="relative flex items-center justify-between">
          <Link to={origin ? `/categories/${origin.id}` : "/"} className="glass-chip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="-ml-1 h-4 w-4" aria-hidden="true">
              <path d="m15 6-6 6 6 6" />
            </svg>
            {origin ? origin.name : "Inicio"}
          </Link>
        </div>

        <LevelSun
          level={selected?.level ?? 0}
          progress={after}
          label={`+${xp}`}
          size={84}
          still
          className="log-sun mt-2 self-end"
          style={
            {
              visibility: selected ? undefined : "hidden",
              "--grow": intensity === "chispa" ? 0.76 : intensity === "impulso" ? 0.88 : 1,
            } as React.CSSProperties
          }
        />

        <div className="relative mt-auto">
          <p className="poster-kicker" aria-live="polite">
            {selected ? (
              <>
                <CategoryIcon slug={selected.slug} strokeWidth={1.9} className="h-4 w-4" />
                {selected.atMaxLevel
                  ? "Nivel máximo"
                  : levelsUp
                    ? `Con esto subes al nivel ${selected.level + 1}`
                    : `Nivel ${selected.level}: te quedarán ${selected.xpToNextLevel - xp} XP para el ${selected.level + 1}`}
              </>
            ) : (
              "¿Dónde ha sido?"
            )}
          </p>
          {/* Choosing a place is arriving there: its name opens out anew. */}
          <h1
            key={selected?.id ?? "none"}
            className="title-card title-fit m-0 mt-2"
            style={titleFit(selected ? selected.name : "Registrar", 46)}
          >
            {selected ? selected.name : "Registrar"}
          </h1>
        </div>
      </header>

      <form id="log-form" onSubmit={onSubmit} className="grid gap-6">
        {categoryLocked && selected ? (
          // Locked because you came from one of its focuses: changing it
          // would orphan that focus. Shown alone, releasable by hand.
          <div className="flex items-center gap-3.5">
            <span
              className="place-pick-disc"
              style={{ "--accent": categoryColorVar(selected.slug) } as React.CSSProperties}
            >
              <PlaceArt slug={selected.slug} fit="xMidYMid slice" />
              <CategoryIcon slug={selected.slug} strokeWidth={1.9} className="relative h-[22px] w-[22px]" />
            </span>
            <span className="flex-1 text-[17px] font-semibold">{selected.name}</span>
            <button type="button" onClick={unlockCategory} className="link-quiet shrink-0">
              Cambiar
            </button>
          </div>
        ) : (
          <div className="place-picks" role="radiogroup" aria-label="Categoría">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={String(c.id) === categoryId}
                onClick={() => onChangeCategory(String(c.id))}
                className="place-pick"
                style={{ "--accent": categoryColorVar(c.slug) } as React.CSSProperties}
              >
                <span className="place-pick-disc">
                  <PlaceArt slug={c.slug} fit="xMidYMid slice" />
                  <CategoryIcon slug={c.slug} strokeWidth={1.9} className="relative h-[22px] w-[22px]" />
                </span>
                <span className="place-pick-name">{c.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* No category yet, no focus section: a disabled control is only a
            promise of something you cannot use. */}
        {categoryId !== "" && (
          <div>
            <span className="field-label">
              Foco <span className="font-normal text-ink-faint">(opcional)</span>
            </span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Foco">
              <button
                type="button"
                role="radio"
                aria-checked={focusId === ""}
                onClick={() => setFocusId("")}
                className="chip chip-accent"
              >
                Sin foco
              </button>
              {/* Frozen focuses are left out: they take no activity. */}
              {orderByLineage(focuses.filter((f) => !f.frozen)).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={String(f.id) === focusId}
                  onClick={() => setFocusId(String(f.id))}
                  className="chip chip-accent"
                >
                  {f.name}
                </button>
              ))}
            </div>

            {selectedFocus && !selectedFocus.frozen && (
              <button
                type="button"
                onClick={() => {
                  setCloseError(null);
                  setClosingFocus(true);
                }}
                className="link-quiet mt-3 text-[13px]"
              >
                Dar «{selectedFocus.name}» por terminado
              </button>
            )}
          </div>
        )}

        <fieldset className="m-0 border-0 p-0">
          <legend className="field-label">Intensidad</legend>
          <div className="grid grid-cols-3 gap-2.5">
            {INTENSITIES.map((i) => (
              <button
                key={i}
                type="button"
                aria-pressed={intensity === i}
                onClick={() => setIntensity(i)}
                className={`pick grid justify-items-center gap-0.5 rounded-[20px] border px-2 pt-3.5 pb-3 ${
                  intensity === i
                    ? "pick-on border-transparent text-paper"
                    : "border-line bg-paper"
                }`}
              >
                {/* One, two or three sparks: how much it took. */}
                <span className="sparks sparks-lg" aria-hidden="true">
                  {INTENSITIES.slice(0, INTENSITIES.indexOf(i) + 1).map((x) => (
                    <i key={x} />
                  ))}
                </span>
                <span className="text-[16px] font-semibold">{INTENSITY_LABEL[i]}</span>
                <span className={`text-[12.5px] ${intensity === i ? "text-paper/75" : "text-ink-soft"}`}>
                  {INTENSITY_HINT[i]}
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        {/* The two things most logs do not need, one tap away each: a note,
            and a moment other than now. */}
        <div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-expanded={noteOpen}
              onClick={() => {
                setNoteOpen(!noteOpen);
                if (!noteOpen) window.setTimeout(() => noteRef.current?.focus(), 80);
              }}
              className="chip"
              aria-pressed={noteOpen || description !== ""}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <path d="M4.5 19.5 5.6 15 15.8 4.8a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L9 18.4l-4.5 1.1Z" />
              </svg>
              {description !== "" ? "Con nota" : "Añadir nota"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (date === "" && !editingDate) setEditingDate(true);
                else {
                  setDate("");
                  setEditingDate(false);
                }
              }}
              className="chip"
              aria-pressed={date !== "" || editingDate}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <circle cx="12" cy="12" r="8" />
                <path d="M12 7.5V12l3 2" />
              </svg>
              {date === "" && !editingDate ? "Ahora" : "Otro momento"}
            </button>
          </div>

          <Collapse open={noteOpen}>
            <textarea
              ref={noteRef}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Qué hiciste, si te apetece contarlo."
              aria-label="Qué hiciste"
              className="field mt-3"
            />
          </Collapse>

          {(date !== "" || editingDate) && (
            <input
              type="datetime-local"
              value={date}
              max={localNow()}
              autoFocus
              onChange={(e) => setDate(e.target.value)}
              aria-label="Fecha y hora"
              className="field mt-3"
            />
          )}
        </div>

        {error && <p className="m-0 text-[14px] text-warn">{error}</p>}
      </form>

      {/* The one action, where the thumb is: on this screen it takes the
          bottom bar's place (BottomNav.tsx steps aside here). */}
      <div className="log-dock">
        <button
          type="submit"
          form="log-form"
          disabled={sending || categoryId === ""}
          className="btn btn-accent w-full"
        >
          {sending
            ? "Registrando…"
            : categoryId === ""
              ? "Elige una categoría"
              : `Registrar (+${xp} XP)`}
        </button>
      </div>

      {closingFocus && selectedFocus && (
        <ConfirmDialog
          bandTitle="¿Darlo por terminado?"
          titleId="close-focus-title"
          busy={closing}
          error={closeError}
          confirmLabel="Darlo por terminado"
          busyLabel="Cerrando…"
          onConfirm={onConfirmCloseFocus}
          onCancel={() => setClosingFocus(false)}
        >
          <p className="m-0 text-[17px] font-semibold">{selectedFocus.name}</p>
          <p className="mt-3 mb-0 text-[15px] leading-relaxed text-ink-soft">
            Deja de aceptar actividad y pasa a poder tener un foco hijo más
            especializado. La XP que ganaste no se toca, y puedes reabrirlo
            desde su categoría.
          </p>
        </ConfirmDialog>
      )}

      {result && (
        <ResultModal
          result={result}
          category={selected}
          backTo={originCategory}
          onClose={() => setResult(null)}
          onUndo={onUndo}
        />
      )}
    </div>
  );
}
