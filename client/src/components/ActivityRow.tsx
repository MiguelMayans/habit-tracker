import type { Activity } from "../api/client";
import { isToday, shortRelativeDate } from "../lib/dates";
import { INTENSITY_LABEL, XP_BY_INTENSITY } from "../lib/intensity";
import { useLongPress } from "../lib/useLongPress";

const SPARKS = { chispa: 1, impulso: 2, all_out: 3 } as const;

/**
 * A history row, shared between the category detail and the full history.
 * The long press only arms for an activity from today: the server would
 * refuse to undo anything older, so the gesture is not offered at all.
 */
export function ActivityRow({
  activity,
  focusName,
  showDate = true,
  onHold,
}: {
  activity: Activity;
  /** The focus name, or `null` when the activity had none. */
  focusName: string | null;
  /** Off where the rows are already grouped under a day heading. */
  showDate?: boolean;
  onHold: () => void;
}) {
  const canUndo = isToday(activity.date);
  const press = useLongPress(onHold);

  // The description is optional and most logs have none: without it the row
  // leads with the focus, or failing that the intensity.
  const title =
    activity.description !== ""
      ? activity.description
      : (focusName ?? INTENSITY_LABEL[activity.intensity]);
  // The intensity goes in the detail line unless it is already the title.
  const titleIsIntensity = activity.description === "" && focusName === null;
  const lead = [
    activity.description !== "" ? focusName : null,
    titleIsIntensity ? null : INTENSITY_LABEL[activity.intensity],
  ].filter((part): part is string => Boolean(part));
  const date = showDate ? shortRelativeDate(activity.date) : null;
  // After a comma the date reads in lower case: "Impulso, hace 3 días".
  const detail = [...lead, date && (lead.length > 0 ? date.toLowerCase() : date)]
    .filter(Boolean)
    .join(", ");

  return (
    <li className={canUndo ? "long-pressable" : undefined} {...(canUndo ? press : undefined)}>
      {/* How much it took, as its sparks: one, two or three. */}
      <span className="sparks sparks-col" aria-hidden="true">
        {Array.from({ length: SPARKS[activity.intensity] }, (_, i) => (
          <i key={i} />
        ))}
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-[16px] font-medium">{title}</p>
        {detail !== "" && <p className="mt-0.5 mb-0 text-[13px] text-ink-soft">{detail}</p>}
      </div>
      <span className="display xp-figure shrink-0 text-[19px] leading-none">
        +{XP_BY_INTENSITY[activity.intensity]}
      </span>
    </li>
  );
}
