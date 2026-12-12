import { Link } from "react-router-dom";
import type { Work } from "../api/client";
import { sinceLastActivity } from "../lib/dates";
import { journey, KIND_LABEL, sessionLabel } from "../lib/works";
import { vtName } from "../lib/viewTransition";
import { WorkArt } from "./WorkArt";
import { WorkKindIcon } from "./WorkIcons";

/** The link that makes a whole poster tappable, under its own buttons. */
function PosterLink({ work }: { work: Work }) {
  return (
    <Link
      to={`/lair/${work.id}`}
      className="absolute inset-0 z-[1]"
      aria-label={`Abrir ${work.title}`}
    />
  );
}

/** The poster's picture; named, so it travels to the work's own screen. */
function PosterArt({ work }: { work: Work }) {
  return (
    <WorkArt work={work} className="poster-art" style={vtName(`work-art-${work.id}`)} />
  );
}

/**
 * How far along, as a line of segments: one per milestone when the work has
 * its trail, or a single bar for the percentage when it does not.
 */
export function Trail({ work, className = "" }: { work: Work; className?: string }) {
  const list = work.milestones ?? [];
  if (list.length > 0) {
    return (
      <span className={`trail ${className}`} aria-hidden="true">
        {list.map((m, i) => (
          <i
            key={m.id}
            data-done={m.doneAt !== null}
            style={{ "--i": i } as React.CSSProperties}
          />
        ))}
      </span>
    );
  }
  if (work.percent === null) return null;
  return (
    <span className={`trail ${className}`} aria-hidden="true">
      <i className="trail-bar">
        <b style={{ width: `${work.percent}%` }} />
      </i>
    </span>
  );
}

/** "3 de 11", or nothing: the count, where the work has a trail to count. */
function progressText(work: Work): string | null {
  const j = journey(work);
  return j.total > 0 ? `${j.done} de ${j.total}` : null;
}

/**
 * How much of the way is behind, as one figure in the poster's corner:
 * Miguel asked to see the percentage his milestones add up to, not only the
 * count. A work with nothing measured shows nothing.
 */
function Percent({ work }: { work: Work }) {
  const { percent } = journey(work);
  if (percent === null) return null;
  return (
    <b className="poster-pct" aria-label={`${percent} por ciento`}>
      {percent}
      <small>%</small>
    </b>
  );
}

function SessionButton({
  work,
  onSession,
  className = "",
}: {
  work: Work;
  onSession: () => void;
  className?: string;
}) {
  return (
    <button type="button" onClick={onSession} className={`glass-chip z-[2] ${className}`}>
      {sessionLabel(work.kind)}
    </button>
  );
}

/**
 * The work you were last with, wide: its scene, its line, and what comes
 * next on its trail. The whole poster opens it; the chip logs a session.
 */
export function LeadPoster({
  work: w,
  onSession,
  className = "",
}: {
  work: Work;
  onSession: () => void;
  className?: string;
}) {
  const j = journey(w);
  const last = w.lastSessionAt
    ? sinceLastActivity(w.lastSessionAt).text.toLowerCase()
    : "sin empezar";

  return (
    <article className={`poster poster-lead ${className}`}>
      <PosterArt work={w} />
      <PosterLink work={w} />

      <p className="poster-kicker">
        <WorkKindIcon kind={w.kind} className="h-4 w-4" />
        <span>{KIND_LABEL[w.kind].one}</span>
        <span className="opacity-75">{last}</span>
        <Percent work={w} />
      </p>

      <div className="relative mt-auto">
        <h3 className="display m-0 text-[27px] leading-[1.05] text-balance">{w.title}</h3>
        {w.tagline && (
          <p className="mt-1.5 mb-0 text-[14.5px] leading-snug font-medium opacity-90">
            {w.tagline}
          </p>
        )}

        <div className="mt-3.5 flex items-end gap-3">
          <div className="min-w-0 flex-1">
            {j.next ? (
              <p className="m-0 mb-2 text-[13px] leading-snug">
                <span className="block text-[11.5px] font-bold opacity-70">Siguiente</span>
                <span className="font-semibold">{j.next.title}</span>
              </p>
            ) : j.total > 0 ? (
              <p className="m-0 mb-2 text-[13px] font-semibold">Camino completo</p>
            ) : (
              w.progress && <p className="m-0 mb-2 text-[13px] opacity-85">{w.progress}</p>
            )}
            <Trail work={w} />
          </div>
          <SessionButton work={w} onSession={onSession} className="relative shrink-0" />
        </div>
      </div>
    </article>
  );
}

/** The other things in play: tall, two to a row. */
export function SmallPoster({ work: w, onSession }: { work: Work; onSession: () => void }) {
  const j = journey(w);
  const text = progressText(w);

  return (
    <li className="poster poster-small">
      <PosterArt work={w} />
      <PosterLink work={w} />

      <p className="poster-kicker">
        <WorkKindIcon kind={w.kind} className="h-4 w-4 shrink-0" />
        <span className="min-w-0 truncate">{KIND_LABEL[w.kind].one}</span>
        <Percent work={w} />
      </p>

      <div className="relative mt-auto">
        <h3 className="display m-0 line-clamp-3 text-[19px] leading-[1.08]">{w.title}</h3>
        <p className="mt-1 mb-2 line-clamp-2 min-h-[2.5em] text-[12px] leading-tight opacity-80">
          {j.next?.title ?? w.progress ?? w.tagline ?? ""}
        </p>
        <Trail work={w} />
        {/* On a narrow phone half a row cannot hold both: the button drops
            to its own line, still at the right. */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <span className="text-[12px] font-semibold whitespace-nowrap tabular-nums opacity-85">{text}</span>
          <SessionButton work={w} onSession={onSession} className="relative ml-auto" />
        </div>
      </div>
    </li>
  );
}

/**
 * Something waiting its turn: a line with a small window onto its scene,
 * and the one action it has.
 */
export function QueuedWorkRow({
  work: w,
  busy,
  onStart,
}: {
  work: Work;
  busy: boolean;
  onStart: () => void;
}) {
  const count = w.milestones?.length ?? 0;
  return (
    <li className="queue-line">
      <Link to={`/lair/${w.id}`} className="press flex min-w-0 flex-1 items-center gap-3.5">
        <span className="queue-thumb">
          <WorkArt work={w} alive={false} className="h-full w-full" style={vtName(`work-art-${w.id}`)} />
        </span>
        <span className="min-w-0">
          <span className="display line-clamp-2 text-[18px] leading-tight">{w.title}</span>
          <span className="mt-0.5 block truncate text-[13px] text-ink-soft">
            {KIND_LABEL[w.kind].one}
            {count > 0 && `, ${count} hitos`}
          </span>
        </span>
      </Link>
      <button type="button" onClick={onStart} disabled={busy} className="chip shrink-0">
        Empezar
      </button>
    </li>
  );
}

/** A finished work on the wall: its scene, small, with the title and rating. */
export function TrophyTile({ work: w }: { work: Work }) {
  return (
    <li>
      <Link
        to={`/lair/${w.id}`}
        className="poster tile"
        aria-label={`${w.title}${w.rating ? `, ${w.rating} de 5` : ""}`}
      >
        <PosterArt work={w} />
        <span className="display relative mt-auto line-clamp-3 text-[14px] leading-[1.1]">
          {w.title}
        </span>
        {w.rating !== null && (
          <span className="relative mt-1.5 flex gap-[3px]" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <i
                key={i}
                className={`block h-1.5 w-1.5 rounded-full ${i < w.rating! ? "bg-paper" : "bg-paper/30"}`}
              />
            ))}
          </span>
        )}
      </Link>
    </li>
  );
}
