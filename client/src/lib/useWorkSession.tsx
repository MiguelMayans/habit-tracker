import { useState, type ReactNode } from "react";
import {
  deleteActivity,
  logWorkSession,
  peek,
  updateWork,
  type Category,
  type Intensity,
  type RegisterActivityResult,
  type Work,
} from "../api/client";
import { DialogFrame } from "../components/DialogFrame";
import { QuickIntensities } from "../components/QuickIntensities";
import { ResultModal } from "../components/ResultModal";
import { cue } from "./sound";
import { showToast } from "./toast";
import { sessionLabel } from "./works";

/**
 * "Today I played / read / watched", the same from anywhere a work shows up —
 * the Refuge, the work's own screen, the home. `ask(work)` raises a small
 * sheet with the three intensities; picking one logs the session in Mente
 * (docs/DESIGN.md), offers to undo it, and shows the result sheet only when
 * it raised a level. Render `sheets` once in the screen.
 */
export function useWorkSession(onChange: (work: Work) => void): {
  ask: (work: Work) => void;
  sheets: ReactNode;
} {
  const [asking, setAsking] = useState<Work | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RegisterActivityResult | null>(null);

  async function pick(intensity: Intensity) {
    if (!asking) return;
    const work = asking;
    setError(null);
    setBusy(true);
    try {
      const res = await logWorkSession(work.id, intensity);
      cue("earn");
      onChange(res.work);
      setAsking(null);
      if (res.activity.category.leveledUp) {
        setResult(res.activity);
      } else {
        const { lastSessionAt } = work;
        showToast({
          message: `+${res.activity.xpGained} XP en Mente`,
          action: {
            label: "Deshacer",
            run: async () => {
              await deleteActivity(res.activity.activity.id);
              onChange(await updateWork(work.id, { lastSessionAt }));
            },
          },
        });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const mente = peek<Category[]>("/categories")?.find((c) => c.slug === "mente");

  const sheets = (
    <>
      {asking && (
        <DialogFrame
          titleId="session-title"
          title={sessionLabel(asking.kind)}
          onCancel={() => setAsking(null)}
        >
          <p className="-mt-3 mb-4 text-[15px] text-ink-soft">
            {asking.title}. ¿Cómo ha sido el rato?
          </p>
          <QuickIntensities categoryId={0} busy={busy} onPick={pick} />
          {error && <p className="mt-3 mb-0 text-[14px] text-warn">{error}</p>}
        </DialogFrame>
      )}
      {result && (
        <ResultModal
          result={result}
          category={mente}
          onClose={() => setResult(null)}
          onUndo={async () => {
            await deleteActivity(result.activity.id);
          }}
        />
      )}
    </>
  );

  return {
    ask: (work) => {
      setError(null);
      setAsking(work);
    },
    sheets,
  };
}
