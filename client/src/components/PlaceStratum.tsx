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
import { placeOf, placeVars, type Land } from "../lib/workArt";
import { CategoryIcon } from "./CategoryIcon";
import { DialogFrame } from "./DialogFrame";
import { LevelNumber } from "./LevelNumber";
import { LevelSun } from "./LevelSun";
import { PlaceHead } from "./PlaceHead";
import { QuickIntensities } from "./QuickIntensities";
import { ResultModal } from "./ResultModal";

type Quick = ReturnType<typeof useQuickLog>;

/**
 * Each place's skyline, cut along the top of its stratum (400 × 34). No
 * valley goes below y = 26: deeper, the page would show through under the
 * band above (`.stratum + .stratum` overlaps by 24 of the edge's 30 px).
 */
const EDGES: Partial<Record<Land, string>> = {
  peaks: "M0 34V20L26 9L44 18L70 3L96 17L118 10L146 24L176 6L204 19L226 12L256 25L286 5L316 18L342 11L372 23L400 8V34Z",
  pines: `M0 34V26${Array.from({ length: 25 }, (_, i) => {
    const x = i * 16;
    const h = 12 + ((i * 7) % 5) * 4;
    return `L${x + 8} ${26 - h + 8}L${x + 16} 26`;
  }).join("")}V34Z`,
  waves: "M0 34V18Q25 6 50 18T100 18T150 18T200 18T250 18T300 18T350 18T400 18V34Z",
  dunes: "M0 34V22C50 6 110 4 160 20C200 32 250 4 310 10C350 14 380 24 400 18V34Z",
  city: "M0 34V22H18V12H34V18H50V6H62V16H80V10H96V20H112V4H124V14H142V22H160V9H176V17H194V12H210V24H226V7H240V15H258V20H272V3H284V13H302V19H318V10H332V16H350V6H364V21H380V12H400V34Z",
};

/**
 * A category on the home, as a layer of land: "your life, in levels" read
 * literally. Five strata, one under the other, each in its place's colour and
 * cut along the top by its own skyline — mountains, pines, waves, dunes, a
 * city — so together they are one landscape. The level is written in its
 * sun; the whole stratum opens the place (and grows into its head on the way)
 * and its "+" logs there without leaving the home.
 *
 * Before (8 Dec 2026) these were five posters in a grid of rounded cards:
 * the same box five times, which is the look of any generated app.
 */
export function PlaceStratum({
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
      className="stratum settle"
      style={
        {
          "--accent": categoryColorVar(c.slug),
          "--delay": `${0.1 + index * 0.08}s`,
          ...placeVars(c.slug),
        } as React.CSSProperties
      }
    >
      <svg className="stratum-edge" viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true">
        <path d={EDGES[placeOf(c.slug).land as Land] ?? EDGES.waves} />
      </svg>
      <div className="stratum-body" style={vtName(`place-art-${c.id}`)}>
        <Link
          to={`/categories/${c.id}`}
          className="absolute inset-0 z-[1]"
          aria-label={`${c.name}, nivel ${c.level}`}
        />
        <div className="relative min-w-0 flex-1">
          <h3 className="stratum-name m-0">{c.name}</h3>
          <p className="stratum-meta">
            <CategoryIcon slug={c.slug} strokeWidth={2} className="h-[15px] w-[15px] shrink-0" />
            <span className={last.cold ? "font-bold" : undefined}>{last.text}</span>
            <span className="opacity-75">
              {c.atMaxLevel ? "nivel máximo" : `faltan ${c.xpToNextLevel} XP`}
            </span>
          </p>
        </div>
        <LevelSun level={c.level} progress={c.progress} size={48} className="relative" style={vtName(`cat-sun-${c.id}`)} />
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
