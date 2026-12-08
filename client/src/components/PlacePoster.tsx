import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  getFocusesByCategory,
  type Category,
  type Focus,
  type Intensity,
} from "../api/client";
import { categoryColorVar } from "../lib/categoryColor";
import { sinceLastActivity } from "../lib/dates";
import { orderByLineage } from "../lib/focusLineage";
import { useQuickLog } from "../lib/useQuickLog";
import { vtName } from "../lib/viewTransition";
import { placeVars } from "../lib/workArt";
import { CategoryIcon } from "./CategoryIcon";
import { DialogFrame } from "./DialogFrame";
import { LevelNumber } from "./LevelNumber";
import { LevelSun } from "./LevelSun";
import { PlaceArt } from "./PlaceArt";
import { PlaceHead } from "./PlaceHead";
import { QuickIntensities } from "./QuickIntensities";
import { ResultModal } from "./ResultModal";

type Quick = ReturnType<typeof useQuickLog>;

/**
 * A category on the home: a poster of its own place — mountains, a forest
 * at night, the sea, dunes, a lit city — with the level written in its sun
 * and the ring around the sun closing towards the next one. The whole
 * poster opens the place; its "+" logs there without leaving the home.
 *
 * It replaces the five bands with a fold of focuses under each: five strips
 * of the same shape read as a list, and the land in them was a sliver.
 */
export function PlacePoster({
  category: c,
  index,
  onLogged,
}: {
  category: Category;
  index: number;
  /** Refreshes the home's data after logging from the poster. */
  onLogged: () => void;
}) {
  const [logging, setLogging] = useState(false);
  const quick = useQuickLog({ categoryId: c.id, onAfterChange: onLogged });
  const last = sinceLastActivity(c.lastActivityAt);

  return (
    <li
      className="poster place settle"
      style={
        {
          "--accent": categoryColorVar(c.slug),
          "--delay": `${index * 0.06}s`,
          ...placeVars(c.slug),
        } as React.CSSProperties
      }
    >
      <PlaceArt slug={c.slug} style={vtName(`place-art-${c.id}`)} />
      <Link
        to={`/categories/${c.id}`}
        className="absolute inset-0 z-[1]"
        aria-label={`${c.name}, nivel ${c.level}`}
      />

      <div className="relative flex items-start justify-between">
        <span className="place-icon">
          <CategoryIcon slug={c.slug} strokeWidth={1.8} className="h-[18px] w-[18px]" />
        </span>
        <LevelSun level={c.level} progress={c.progress} style={vtName(`cat-sun-${c.id}`)} />
      </div>

      <div className="relative mt-auto flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="display place-name m-0">{c.name}</h3>
          <p className="mt-1.5 mb-0 text-[12.5px] leading-[1.35] opacity-90">
            <span className={last.cold ? "font-semibold" : undefined}>{last.text}</span>
            <span className="block opacity-80">
              {c.atMaxLevel ? "nivel máximo" : `faltan ${c.xpToNextLevel} XP`}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLogging(true)}
          className="place-add z-[2]"
          aria-label={`Registrar en ${c.name}`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="h-[18px] w-[18px]" aria-hidden="true">
            <path d="M12 5.5v13M5.5 12h13" />
          </svg>
        </button>
      </div>

      {logging &&
        createPortal(
          <QuickLogSheet category={c} quick={quick} onClose={() => setLogging(false)} />,
          document.body,
        )}

      {/* Only appears when the log raised a level: see useQuickLog. */}
      {quick.result &&
        createPortal(
          <ResultModal
            result={quick.result}
            category={c}
            onClose={quick.dismissResult}
            onUndo={quick.undo}
          />,
          document.body,
        )}
    </li>
  );
}

/**
 * Logging in a place from the home: its focuses, each with the three
 * intensities already in view, and a row for what belongs to no focus. One
 * tap on an intensity logs and closes; the toast underneath offers to undo.
 */
function QuickLogSheet({
  category: c,
  quick,
  onClose,
}: {
  category: Category;
  quick: Quick;
  onClose: () => void;
}) {
  const [focuses, setFocuses] = useState<Focus[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getFocusesByCategory(c.id)
      // Frozen focuses (mastered or called done) take no activity.
      .then((f) => !cancelled && setFocuses(orderByLineage(f).filter((x) => !x.frozen)))
      .catch((e: Error) => !cancelled && setFailed(e.message));
    return () => {
      cancelled = true;
    };
  }, [c.id]);

  async function pick(focusId: number | null, intensity: Intensity) {
    if (await quick.log(focusId, intensity)) onClose();
  }

  return (
    <DialogFrame
      titleId="quick-log-title"
      title={`Registrar en ${c.name}`}
      onCancel={onClose}
      head={
        <PlaceHead category={c} titleId="quick-log-title" title={c.name} line="¿Qué has hecho? Un toque y queda apuntado.">
          <LevelSun level={c.level} progress={c.progress} size={46} />
        </PlaceHead>
      }
    >
      <div style={{ "--accent": categoryColorVar(c.slug) } as React.CSSProperties}>
        {quick.error && <p className="mt-0 mb-3 text-[14px] text-warn">{quick.error}</p>}
        {failed && <p className="mt-0 mb-3 text-[14px] text-warn">{failed}</p>}

        <ul className="quick-rows">
          {focuses === null && !failed && (
            <li aria-label="Cargando focos">
              <div className="skeleton h-[74px] rounded-2xl" />
            </li>
          )}
          {focuses?.map((f) => (
            <li key={f.id}>
              <p className="m-0 flex items-baseline gap-2">
                <span className="truncate text-[16px] font-semibold">{f.name}</span>
                <LevelNumber value={f.level} className="ml-auto shrink-0" />
              </p>
              <QuickIntensities
                categoryId={c.id}
                busy={quick.busy}
                onPick={(intensity) => pick(f.id, intensity)}
              />
            </li>
          ))}
          <li>
            <p className="m-0 flex items-baseline gap-2">
              <span className="text-[16px] font-semibold">Sin foco</span>
              <span className="ml-auto text-[13px] text-ink-soft">cuenta para {c.name}</span>
            </p>
            <QuickIntensities
              categoryId={c.id}
              busy={quick.busy}
              onPick={(intensity) => pick(null, intensity)}
            />
          </li>
        </ul>

        <p className="mt-3 mb-0 flex justify-between gap-4">
          <Link to={`/log-activity?category=${c.id}`} className="link-quiet">
            Con nota u otra fecha
          </Link>
          <Link to={`/categories/${c.id}`} className="link-quiet">
            Ver {c.name}
          </Link>
        </p>
      </div>
    </DialogFrame>
  );
}
