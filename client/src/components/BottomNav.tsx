import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getMissions } from "../api/client";
import { MISSIONS_CHANGED, urgentCount } from "../lib/missions";
import { MissionsGlyph } from "./MissionIcons";
import { HomeGlyph, LairGlyph, TrainingGlyph } from "./WorkIcons";
import { vtName } from "../lib/viewTransition";

/**
 * How far the land goes to each side of the sun: past any phone by far, and
 * on a big monitor, its whole width.
 */
const REACH = Math.max(1200, window.screen.width);
const WIDTH = REACH * 2;

/**
 * The land along the bar's top edge, centred on the sun: it dips where the
 * sun comes up and swells into a hill on each side of it. Drawn far wider
 * than the screen, because it moves along with the sun.
 */
function ridge(base: number, hill: number, away: number, spread: number, roll: number) {
  const points: string[] = [];
  for (let x = 0; x <= WIDTH; x += 6) {
    const d = Math.abs(x - REACH);
    const y = base - hill * Math.exp(-(((d - away) / spread) ** 2)) + roll * Math.sin((x - REACH + 1200) / 43);
    points.push(`${x} ${y.toFixed(1)}`);
  }
  return `M0 70L${points.join("L")}L${WIDTH} 70Z`;
}

const FAR = ridge(26, 15, 58, 34, 2.5);
const NEAR = ridge(33, 6, 40, 24, 1.5);

/**
 * The bar along the bottom, on every screen: the four places — missions,
 * home, refuge and sport — and the wide button to log, the main action.
 *
 * It is a strip of land in the colour of the place you are in, and where you
 * are the sun comes up between two hills with the icon inside it (at night,
 * the moon). Going somewhere else, the sun rolls to its new tab and the land
 * goes with it, the far hills a little behind the near ones.
 *
 * Before: a glass pill with a round button apart (until 12 Dec 2026), and a
 * flat paper bar with half a sun on its edge (until 15 Dec).
 *
 * Logging carries context along: from inside a category, the form opens with
 * it already chosen.
 */
export function BottomNav() {
  const { pathname } = useLocation();
  const [urgent, setUrgent] = useState(0);

  // Refreshed on every screen change: tick off a mission and come back, and
  // the badge has to have caught up. It is one small request, and a failure
  // costs only the badge.
  useEffect(() => {
    let cancelled = false;
    getMissions()
      .then((missions) => {
        if (!cancelled) setUrgent(urgentCount(missions));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // A tick on the missions screen updates the badge at once.
  useEffect(() => {
    const onChange = (e: Event) => setUrgent((e as CustomEvent<number>).detail);
    window.addEventListener(MISSIONS_CHANGED, onChange);
    return () => window.removeEventListener(MISSIONS_CHANGED, onChange);
  }, []);

  const inCategory = pathname.match(/^\/categories\/(\d+)$/);
  const logTarget = inCategory
    ? `/log-activity?category=${inCategory[1]}`
    : "/log-activity";

  // A work's own screen is still the Refuge, and a category's is the home.
  const current = (path: string) =>
    pathname === path
      ? ("page" as const)
      : pathname.startsWith(path === "/" ? "/categories/" : `${path}/`)
        ? ("true" as const)
        : undefined;

  const place = ["/missions", "/", "/lair", "/training"].findIndex((path) => current(path));

  // Logging is one job with one button: there the bar steps aside and that
  // button takes its place (LogActivityPage.tsx, `.log-dock`).
  if (pathname === "/log-activity") return null;

  return (
    <nav className="bottom-nav" aria-label="Principal" style={vtName("nav")}>
      <div className="nav-bar" style={{ "--tab": Math.max(place, 0), "--reach": `${REACH}px` } as React.CSSProperties}>
        <span className="nav-track nav-track-far" aria-hidden="true">
          <svg className="nav-ridge nav-far" viewBox={`0 0 ${WIDTH} 70`}>
            <path d={FAR} />
          </svg>
        </span>
        {place !== -1 && (
          <span className="nav-track nav-track-sun" aria-hidden="true">
            <i className="nav-sun" />
          </span>
        )}
        <span className="nav-track" aria-hidden="true">
          <svg className="nav-ridge" viewBox={`0 0 ${WIDTH} 70`}>
            <path d={NEAR} />
          </svg>
        </span>
        <Link to="/missions" className="nav-tab" aria-current={current("/missions")}>
          <span className="nav-icon">
            <MissionsGlyph className="h-[22px] w-[22px]" />
            {urgent > 0 && (
              <span className="nav-badge" aria-label={`${urgent} para hoy`}>
                {urgent}
              </span>
            )}
          </span>
          <span className="nav-name">Misiones</span>
        </Link>

        <Link to="/" className="nav-tab" aria-current={current("/")}>
          <span className="nav-icon">
            <HomeGlyph className="h-[22px] w-[22px]" />
          </span>
          <span className="nav-name">Inicio</span>
        </Link>

        <Link to="/lair" className="nav-tab" aria-current={current("/lair")}>
          <span className="nav-icon">
            <LairGlyph className="h-[22px] w-[22px]" />
          </span>
          <span className="nav-name">Refugio</span>
        </Link>

        <Link to="/training" className="nav-tab" aria-current={current("/training")}>
          <span className="nav-icon">
            <TrainingGlyph className="h-[22px] w-[22px]" />
          </span>
          <span className="nav-name">Deporte</span>
        </Link>

        <Link to={logTarget} className="nav-log" aria-current={current("/log-activity")} aria-label="Registrar">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            className="h-[18px] w-[18px]"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="nav-log-label" aria-hidden="true">Registrar</span>
        </Link>
      </div>
    </nav>
  );
}
