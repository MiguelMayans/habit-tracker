import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getMissions } from "../api/client";
import { MISSIONS_CHANGED, urgentCount } from "../lib/missions";
import { MissionsGlyph } from "./MissionIcons";
import { HomeGlyph, LairGlyph, TrainingGlyph } from "./WorkIcons";
import { vtName } from "../lib/viewTransition";

/**
 * The bar along the bottom, on every screen: the four places — missions,
 * home, refuge and sport — and the wide button to log, the main action.
 * Its top edge is a horizon, and where you are a small sun is rising on it,
 * in the colour of the place; going somewhere else, it slides along the
 * horizon to its new tab. The log button wears the same colour.
 *
 * Before (until 12 Dec 2026): a glass pill floating over the page and a
 * round terracotta button apart from it, the stock look of a generated app.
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

  // A work's own screen is still the Refuge.
  const current = (path: string) =>
    pathname === path || (path !== "/" && pathname.startsWith(`${path}/`))
      ? ("page" as const)
      : undefined;

  const place = ["/missions", "/", "/lair", "/training"].findIndex((path) => current(path));

  // Logging is one job with one button: there the bar steps aside and that
  // button takes its place (LogActivityPage.tsx, `.log-dock`).
  if (pathname === "/log-activity") return null;

  return (
    <nav className="bottom-nav" aria-label="Principal" style={vtName("nav")}>
      <div className="nav-bar">
        {/* The mark of where you are: a sun rising on the bar's horizon. */}
        {place !== -1 && (
          <i className="nav-sun" style={{ "--tab": place } as React.CSSProperties} aria-hidden="true" />
        )}
        <Link to="/missions" className="nav-tab" aria-current={current("/missions")}>
          <span className="relative">
            <MissionsGlyph className="h-[22px] w-[22px]" />
            {urgent > 0 && (
              <span className="nav-badge" aria-label={`${urgent} para hoy`}>
                {urgent}
              </span>
            )}
          </span>
          Misiones
        </Link>

        <Link to="/" className="nav-tab" aria-current={current("/")}>
          <HomeGlyph className="h-[22px] w-[22px]" />
          Inicio
        </Link>

        <Link to="/lair" className="nav-tab" aria-current={current("/lair")}>
          <LairGlyph className="h-[22px] w-[22px]" />
          Refugio
        </Link>

        <Link to="/training" className="nav-tab" aria-current={current("/training")}>
          <TrainingGlyph className="h-[22px] w-[22px]" />
          Deporte
        </Link>

        <Link to={logTarget} className="nav-log" aria-current={current("/log-activity")} aria-label="Registrar">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            className="h-5 w-5"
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
