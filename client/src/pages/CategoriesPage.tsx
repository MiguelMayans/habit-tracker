import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getCategories,
  getMissions,
  getRecentActivities,
  getWorks,
  peek,
  type Category,
  type Mission,
  type RecentActivity,
  type Work,
} from "../api/client";
import { dueLabel, missionGroup } from "../lib/missions";
import { useWorkSession } from "../lib/useWorkSession";
import { LeadPoster } from "../components/WorkCards";
import { calculateStreak, dateParts, isToday } from "../lib/dates";
import { daypart, greeting } from "../lib/daypart";
import { XP_BY_INTENSITY } from "../lib/intensity";
import { PlaceStratum } from "../components/PlaceStratum";
import { RhythmStrip } from "../components/RhythmStrip";
import { SkeletonCards } from "../components/SkeletonCards";
import { ErrorPanel } from "../components/ErrorPanel";
import { SoundToggle } from "../components/SoundToggle";
import { ThemeToggle } from "../components/ThemeToggle";
import { WorkArt } from "../components/WorkArt";
import { SKY_BY_DAYPART, orbAtHour } from "../lib/workArt";
import { StaleNotice } from "../components/StaleNotice";
import { useOnReturn } from "../lib/useOnReturn";
import { AutumnLeaves } from "../components/AutumnLeaves";
import { usePlaceTint } from "../lib/placeTint";
import { titleFit } from "../lib/titleFit";

// Enough for a streak of months: a streak breaks the moment a day is missing,
// so fetching more would only serve unrealistically long ones.
const RECENT_LIMIT = 300;

export function CategoriesPage() {
  // Painted from the last answer when there is one: coming back home is
  // instant, and the data refreshes underneath.
  const [categories, setCategories] = useState<Category[]>(
    () => peek<Category[]>("/categories") ?? [],
  );
  const [recent, setRecent] = useState<RecentActivity[]>(
    () => peek<RecentActivity[]>(`/activities?limit=${RECENT_LIMIT}`) ?? [],
  );
  const [loading, setLoading] = useState(() => peek("/categories") === undefined);
  const [error, setError] = useState<string | null>(null);

  // What is in hand right now — the work you were last with, and what is
  // due — sits on the home too. Both are extras: a failure costs only them.
  const [works, setWorks] = useState<Work[]>(() => peek<Work[]>("/works") ?? []);
  const [missions, setMissions] = useState<Mission[]>(
    () => peek<Mission[]>("/missions") ?? [],
  );

  const load = useCallback(() => {
    getWorks().then(setWorks).catch(() => {});
    getMissions().then(setMissions).catch(() => {});
    Promise.all([getCategories(), getRecentActivities({ limit: RECENT_LIMIT })])
      .then(([cats, acts]) => {
        setCategories(cats);
        setRecent(acts);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Back after a while (the app left open overnight): fresh date, greeting
  // and "today".
  useOnReturn(load);

  // Resetting loading/error lives in the event that causes it (the button) and
  // not inside the effect: that way a synchronous setState does not trigger a
  // second cascading render while React is syncing the effect.
  function onRetry() {
    // With something already on screen, retrying keeps it there.
    if (categories.length === 0) setLoading(true);
    setError(null);
    load();
  }

  // The home's colour is the hour's: the same one its sky is painted in.
  usePlaceTint(SKY_BY_DAYPART[daypart(new Date())].colors[5]);

  const session = useWorkSession((w) =>
    setWorks((prev) => prev.map((x) => (x.id === w.id ? w : x))),
  );

  const now = new Date();
  const inPlay = works
    .filter((w) => w.status === "active")
    .sort((a, b) => (b.lastSessionAt ?? b.startedAt ?? "").localeCompare(a.lastSessionAt ?? a.startedAt ?? ""));
  const lead = inPlay[0];
  const due = missions.filter((m) => {
    const group = missionGroup(m);
    return group === "overdue" || group === "today";
  });
  const date = dateParts(now);
  const streak = calculateStreak(recent.map((a) => a.date));
  const fromToday = recent.filter((a) => isToday(a.date));
  const todayXp = fromToday.reduce(
    (sum, a) => sum + XP_BY_INTENSITY[a.intensity],
    0,
  );

  if (loading)
    return (
      <div className="px-5 pt-14 pb-32">
        <div className="skeleton mb-8 h-40" />
        <SkeletonCards n={4} />
      </div>
    );
  if (error && categories.length === 0)
    return (
      <div className="px-5 pt-14 pb-32">
        <ErrorPanel message={error} onRetry={onRetry} />
      </div>
    );

  return (
    <div className="px-5 pb-32">
      <AutumnLeaves />

      {/* The home's head is a place: the same hills under the sky of the
          hour, with the date set on it like a cover line and the greeting
          said to you underneath. */}
      <header className="home-hero">
        <WorkArt
          work={{ title: "home", kind: "book", theme: null }}
          theme={SKY_BY_DAYPART[daypart(now)]}
          orbAt={orbAtHour(now)}
          clouds
          className="poster-art"
        />

        <div className="relative flex items-center justify-between gap-4">
          <p className="brand m-0">Mike&apos;s Life</p>
          <span className="flex gap-2">
            <ThemeToggle />
            <SoundToggle />
          </span>
        </div>

        <div className="relative mt-auto">
          {/* Today is the place you arrive at: its name, large. */}
          <p className="m-0 flex items-end gap-3" aria-label={`${date.weekday}, ${date.day} de ${date.month}`}>
            <span className="figure text-[104px] leading-[0.74]" aria-hidden="true">
              {date.day}
            </span>
            {/* The column takes what the figure leaves, and the weekday fits in it. */}
            <span className="@container grid min-w-0 flex-1 gap-1.5 pb-0.5" aria-hidden="true">
              <span className="title-card title-fit" style={titleFit(date.weekday, 40)}>
                {date.weekday}
              </span>
              <span className="text-[15px] leading-none font-semibold opacity-90">de {date.month}</span>
            </span>
          </p>
          <h1 className="display mt-5 mb-0 text-[26px] leading-[1.1] text-balance">
            {greeting(now)}
          </h1>
        </div>
      </header>

      {error && <StaleNotice message={error} onRetry={onRetry} />}

      <RhythmStrip activities={recent} streak={streak} todayXp={todayXp} />

      {lead && (
        <section className="mt-8">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="display m-0 text-[22px]">Entre manos</h2>
            <Link to="/lair" className="tap-text text-[13px] font-medium text-ink-soft">
              {inPlay.length > 1 ? `y ${inPlay.length - 1} más en el refugio` : "Refugio"}
            </Link>
          </div>
          <LeadPoster work={lead} onSession={() => session.ask(lead)} className="settle" />
        </section>
      )}

      {due.length > 0 && (
        <section className="mt-8">
          <div className="mb-1 flex items-baseline justify-between">
            <h2 className="display m-0 text-[22px]">Para hoy</h2>
            <Link to="/missions" className="tap-text text-[13px] font-medium text-ink-soft">
              Misiones
            </Link>
          </div>
          <ul className="m-0 list-none p-0">
            {due.slice(0, 3).map((m) => (
              <li key={m.id}>
                <Link to="/missions" className="due-line press">
                  <i aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-[16px]">{m.title}</span>
                  {m.dueDate && (
                    <span
                      className={`shrink-0 text-[13px] ${missionGroup(m) === "overdue" ? "font-medium text-warn" : "text-ink-soft"}`}
                    >
                      {dueLabel(m.dueDate)}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          {due.length > 3 && (
            <p className="mt-2 mb-0 text-[13px] text-ink-soft">y {due.length - 3} más</p>
          )}
        </section>
      )}

      {/* Levels as layers of land: five strata, each place's own skyline
          cut into the one above. */}
      <h2 className="display mt-10 mb-1 text-[24px]">Tu vida, a niveles</h2>
      <ul className="strata">
        {categories.map((c, i) => (
          <PlaceStratum key={c.id} category={c} index={i} onLogged={load} />
        ))}
      </ul>

      {session.sheets}
    </div>
  );
}
