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
import { CategoryCard } from "../components/CategoryCard";
import { RhythmStrip } from "../components/RhythmStrip";
import { SkeletonCards } from "../components/SkeletonCards";
import { ErrorPanel } from "../components/ErrorPanel";
import { SoundToggle } from "../components/SoundToggle";
import { ThemeToggle } from "../components/ThemeToggle";
import { WorkArt } from "../components/WorkArt";
import { SKY_BY_DAYPART } from "../lib/workArt";
import { StaleNotice } from "../components/StaleNotice";
import { useOnReturn } from "../lib/useOnReturn";
import { AutumnLeaves } from "../components/AutumnLeaves";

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
          className="poster-art"
        />

        <div className="relative flex items-center justify-between gap-4">
          <p className="display m-0 text-[17px] tracking-wide italic opacity-90">
            Mike&apos;s Life
          </p>
          <span className="flex gap-2">
            <ThemeToggle />
            <SoundToggle />
          </span>
        </div>

        <div className="relative mt-auto">
          <p className="m-0 flex items-center gap-3.5" aria-label={`${date.weekday}, ${date.day} de ${date.month}`}>
            <span className="display text-[68px] leading-[0.8] font-normal" aria-hidden="true">
              {date.day}
            </span>
            <span className="grid gap-1 border-l border-paper/40 pl-3.5" aria-hidden="true">
              <span className="text-[12px] font-semibold tracking-[0.22em] uppercase">
                {date.weekday}
              </span>
              <span className="display text-[17px] leading-none italic opacity-85">
                {date.month}
              </span>
            </span>
          </p>
          <h1 className="display mt-5 mb-0 text-[31px] leading-[1.1] text-balance">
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

      <h2 className="display mt-9 mb-3 text-[22px]">Tu vida, a niveles</h2>
      <ul className="m-0 grid list-none gap-2.5 p-0">
        {categories.map((c, i) => (
          <CategoryCard key={c.id} category={c} index={i} onLogged={load} />
        ))}
      </ul>

      {session.sheets}
    </div>
  );
}
