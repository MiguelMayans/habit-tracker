import { useState } from "react";
import type { RecentActivity } from "../api/client";
import { dayKey, shortRelativeDate } from "../lib/dates";
import { XP_BY_INTENSITY } from "../lib/intensity";
import { useCountUp } from "../lib/useCountUp";

const DAYS = 30;

/**
 * How tall a day stands, 0 to 4, from the XP earned in it. The thresholds
 * come from what the intensities cost (10 / 20 / 35): under 20 is a single
 * gesture, 70 or more is a full day.
 */
function level(xp: number): number {
  if (xp === 0) return 0;
  if (xp < 20) return 1;
  if (xp < 40) return 2;
  if (xp < 70) return 3;
  return 4;
}

/** Honey at growing strength on the dark card, like lamps lit along a street. */
const FILL = [
  "rgb(251 248 242 / 0.16)",
  "rgb(242 200 120 / 0.5)",
  "rgb(242 200 120 / 0.7)",
  "rgb(242 200 120 / 0.88)",
  "#f6cf86",
];
const HEIGHT = [4, 10, 17, 24, 32];

/**
 * Today at a glance: what today is worth, the streak, and the last 30 days
 * as a row of bars, taller the more a day held: the month's rhythm in one
 * look. Tapping a day says what happened in it, under the row.
 *
 * Days are bucketed here and not on the server: which calendar day a
 * timestamp belongs to depends on the time zone, which only the browser knows.
 */
export function RhythmStrip({
  activities,
  streak,
  todayXp,
}: {
  activities: RecentActivity[];
  streak: number;
  todayXp: number;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const shownXp = useCountUp(todayXp);
  const shownStreak = useCountUp(streak);

  const xpByDay = new Map<string, number>();
  const countByDay = new Map<string, number>();
  for (const a of activities) {
    const key = dayKey(new Date(a.date));
    xpByDay.set(key, (xpByDay.get(key) ?? 0) + XP_BY_INTENSITY[a.intensity]);
    countByDay.set(key, (countByDay.get(key) ?? 0) + 1);
  }

  const cursor = new Date();
  cursor.setDate(cursor.getDate() - (DAYS - 1));

  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(cursor);
    cursor.setDate(cursor.getDate() + 1);
    const key = dayKey(date);
    return {
      key,
      xp: xpByDay.get(key) ?? 0,
      count: countByDay.get(key) ?? 0,
      date,
      isToday: i === DAYS - 1,
    };
  });

  const open = days.find((d) => d.key === selected);
  const caption = open
    ? `${shortRelativeDate(open.date.toISOString())} · ${
        open.count === 0
          ? "sin actividad"
          : `${open.count} ${open.count === 1 ? "actividad" : "actividades"}, +${open.xp} XP`
      }`
    : "";

  return (
    <section className="card-ink relative z-[2] -mt-11 mb-2 px-5 pt-4 pb-4">
      {/* The light of the hour, caught in the dark card's corner. */}
      <div
        className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full opacity-25 blur-2xl"
        style={{ background: "var(--glow)" }}
        aria-hidden="true"
      />

      <div className="relative flex items-end justify-between gap-4">
        <p className="m-0">
          <span className="display block text-[14px] leading-none text-paper/65 italic">Hoy</span>
          <span className="display mt-1.5 block text-[30px] leading-none">
            {todayXp > 0 ? (
              <>
                +{shownXp}
                <small className="ml-1 font-sans text-[13px] font-semibold text-paper/65">XP</small>
              </>
            ) : (
              "aún nada"
            )}
          </span>
        </p>
        {streak > 0 && (
          <p className="m-0 flex items-end gap-1.5 text-[12.5px] leading-none text-paper/65">
            <svg viewBox="0 0 24 24" className="flame h-6 w-6 text-[#f6cf86]" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12.6 2.5c.4 3-1.6 4.6-3 6.3C8 10.6 7 12.2 7 14.6A5 5 0 0 0 12 19.5a5 5 0 0 0 5-5c0-2.2-1-3.6-1.8-4.6-.3 1.3-1 2.1-1.9 2.4.6-3.6-.2-6.6-.7-9.8Z"
              />
            </svg>
            <b className="display text-[30px] leading-[0.8] font-medium text-paper">
              {shownStreak}
            </b>
            <span className="pb-px">{streak === 1 ? "día seguido" : "días seguidos"}</span>
          </p>
        )}
      </div>

      <ul className="rhythm" aria-label="Últimos 30 días">
        {days.map((d, i) => {
          const label = `${shortRelativeDate(d.date.toISOString())}: ${d.xp} XP`;
          const lv = level(d.xp);
          return (
            <li key={d.key}>
              <button
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={d.key === selected}
                onClick={() => setSelected(d.key === selected ? null : d.key)}
                className="day-bar"
                // Today is marked even while empty: it is the day you can
                // still change.
                data-today={d.isToday}
                data-empty={lv === 0}
              >
                <i
                  style={
                    {
                      height: HEIGHT[lv],
                      background: FILL[lv],
                      "--i": i,
                    } as React.CSSProperties
                  }
                />
              </button>
            </li>
          );
        })}
      </ul>
      {/* What a tapped day holds, only when you ask. */}
      {open && (
        <p aria-live="polite" className="relative mt-2.5 mb-0 text-[12px] text-paper/70">
          {caption}
        </p>
      )}
    </section>
  );
}
