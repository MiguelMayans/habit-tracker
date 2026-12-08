import { Link } from "react-router-dom";
import type { Intensity } from "../api/client";
import { INTENSITY_LABEL, XP_BY_INTENSITY } from "../lib/intensity";

/** The three intensities, in the order they cost. */
const INTENSITIES: Intensity[] = ["chispa", "impulso", "all_out"];

/**
 * The three intensities as three things to press: one tap logs. Each carries
 * its sparks (one, two, three), its name and what it is worth, in the colour
 * of the place it belongs to (`--accent`).
 */
export function QuickIntensities({
  categoryId,
  focusId,
  busy,
  onPick,
}: {
  categoryId: number;
  /** With one, the way to the full form is offered underneath. */
  focusId?: number;
  busy: boolean;
  onPick: (intensity: Intensity) => void;
}) {
  return (
    <div className="pt-1 pb-2">
      <div className="grid grid-cols-3 gap-2">
        {INTENSITIES.map((i, n) => (
          <button
            key={i}
            type="button"
            disabled={busy}
            onClick={() => onPick(i)}
            className="quick-int"
          >
            <span className="sparks" aria-hidden="true">
              {INTENSITIES.slice(0, n + 1).map((x) => (
                <i key={x} />
              ))}
            </span>
            <span className="text-[14px] font-semibold">{INTENSITY_LABEL[i]}</span>
            <span className="text-[12px] opacity-70">+{XP_BY_INTENSITY[i]} XP</span>
          </button>
        ))}
      </div>

      {focusId !== undefined && (
        <Link
          to={`/log-activity?category=${categoryId}&focus=${focusId}`}
          className="link-quiet mt-3 inline-block text-[13px]"
        >
          Con nota u otra fecha
        </Link>
      )}
    </div>
  );
}
