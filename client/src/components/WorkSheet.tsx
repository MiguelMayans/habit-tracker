import { useState } from "react";
import type {
  Work,
  WorkFields,
  WorkKind,
  WorkStatus,
  WorkTheme,
} from "../api/client";
import { KIND_COLOR, KIND_LABEL, PROGRESS_HINT, WORK_KINDS } from "../lib/works";
import { LANDS, MOTIFS, ORBS, PALETTES, themeOf } from "../lib/workArt";
import { DialogFrame } from "./DialogFrame";
import { Rating } from "./Rating";
import { WorkArt } from "./WorkArt";
import { WorkKindIcon } from "./WorkIcons";

const STATUSES: { status: WorkStatus; label: string }[] = [
  { status: "active", label: "En curso" },
  { status: "queued", label: "Para después" },
  { status: "done", label: "Terminado" },
];

/**
 * Adding to the Refuge, or editing something already in it. Adding asks for
 * the least — kind, title, where it stands — and lands on the work's screen.
 * Editing adds what makes it its own: the line it is lived by, what can be
 * skipped, and the look of its poster, previewed as you choose.
 */
export function WorkSheet({
  work,
  initialKind,
  busy,
  error,
  onSave,
  onDelete,
  onCancel,
}: {
  /** Null to add a new one. */
  work: Work | null;
  /** For a new one: the kind the filter was on, so it starts there. */
  initialKind?: WorkKind;
  busy: boolean;
  error: string | null;
  onSave: (fields: WorkFields & { kind: WorkKind; title: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<WorkKind>(work?.kind ?? initialKind ?? "game");
  const [title, setTitle] = useState(work?.title ?? "");
  const [status, setStatus] = useState<WorkStatus>(work?.status ?? "active");
  const [progress, setProgress] = useState(work?.progress ?? "");
  const [percent, setPercent] = useState<number | null>(work?.percent ?? null);
  const [rating, setRating] = useState<number | null>(work?.rating ?? null);
  const [tagline, setTagline] = useState(work?.tagline ?? "");
  const [skipNote, setSkipNote] = useState(work?.skipNote ?? "");
  // Null until a choice is made: an untouched look stays derived.
  const [theme, setTheme] = useState<WorkTheme | null>(work?.theme ?? null);

  const shownTheme = theme ?? themeOf({ title, kind, theme: null });
  const change = (part: Partial<WorkTheme>) => setTheme({ ...shownTheme, ...part });
  const hasTrail = (work?.milestones?.length ?? 0) > 0;

  return (
    <DialogFrame
      titleId="work-sheet-title"
      title={work ? "Editar" : "Añadir al refugio"}
      onCancel={onCancel}
    >
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            kind,
            title,
            status,
            ...(work
              ? {
                  progress,
                  percent,
                  tagline,
                  skipNote,
                  theme,
                  rating: status === "done" ? rating : null,
                }
              : {}),
          });
        }}
      >
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo">
          {WORK_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              className="kind-pick"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              style={{ "--accent": KIND_COLOR[k] } as React.CSSProperties}
            >
              <WorkKindIcon kind={k} className="h-6 w-6" />
              {KIND_LABEL[k].many}
            </button>
          ))}
        </div>

        <input
          className="field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título"
          aria-label="Título"
          maxLength={200}
          autoFocus={!work}
        />

        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Estado">
          {STATUSES.map((s) => (
            <button
              key={s.status}
              type="button"
              role="radio"
              className="chip"
              aria-checked={status === s.status}
              onClick={() => setStatus(s.status)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {!work && (
          <p className="m-0 text-[13px] leading-relaxed text-ink-soft">
            Al añadirlo se abre su pantalla: ahí le pones sus hitos y su aspecto.
          </p>
        )}

        {work && status === "done" && (
          <div className="flex items-center gap-3">
            <span className="text-[14px] text-ink-soft">Nota</span>
            <Rating value={rating} onChange={setRating} size={14} />
          </div>
        )}

        {work && (
          <>
            <label>
              <span className="field-label">Cómo quieres vivirlo</span>
              <input
                className="field"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Una frase: sin prisa, por la historia…"
                maxLength={140}
              />
            </label>

            <label>
              <span className="field-label">Puedes saltarte</span>
              <textarea
                className="field"
                value={skipNote}
                onChange={(e) => setSkipNote(e.target.value)}
                placeholder="Lo que no hace falta para disfrutarlo"
                maxLength={400}
              />
            </label>

            {status !== "done" && (
              <input
                className="field"
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                placeholder={`Por dónde vas (opcional): ${PROGRESS_HINT[kind]}`}
                aria-label="Progreso"
                maxLength={80}
              />
            )}

            {/* With a trail the milestones measure it; the percentage is for
                works that have none. */}
            {status !== "done" && !hasTrail && (
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="field-label m-0">Cuánto llevas</span>
                  <span className="text-[14px] font-semibold tabular-nums">
                    {percent === null ? (
                      <span className="font-normal text-ink-faint">sin marcar</span>
                    ) : (
                      <>
                        {percent} %
                        <button
                          type="button"
                          onClick={() => setPercent(null)}
                          className="link-quiet ml-3 text-[13px]"
                        >
                          Quitar
                        </button>
                      </>
                    )}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={percent ?? 0}
                  onChange={(e) => setPercent(Number(e.target.value))}
                  aria-label="Porcentaje"
                  className="range"
                  style={{ "--value": `${percent ?? 0}%` } as React.CSSProperties}
                />
              </div>
            )}

            <div>
              <span className="field-label">Su póster</span>
              <div className="relative mb-3 h-[120px] overflow-hidden rounded-2xl">
                <WorkArt
                  work={{ title, kind, theme: null }}
                  theme={shownTheme}
                  className="absolute inset-0 h-full w-full"
                />
              </div>

              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Paleta">
                {PALETTES.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    role="radio"
                    aria-checked={shownTheme.colors.join() === p.colors.join()}
                    aria-label={p.label}
                    title={p.label}
                    onClick={() => change({ colors: p.colors })}
                    className="swatch"
                    style={{
                      background: `linear-gradient(160deg, ${p.colors[0]} 20%, ${p.colors[1]} 70%, ${p.colors[4]})`,
                    }}
                  />
                ))}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Paisaje">
                {LANDS.map((l) => (
                  <button
                    key={l.land}
                    type="button"
                    role="radio"
                    className="chip chip-sm"
                    aria-checked={shownTheme.land === l.land}
                    onClick={() => change({ land: l.land })}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Cielo">
                {ORBS.map((o) => (
                  <button
                    key={o.orb}
                    type="button"
                    role="radio"
                    className="chip chip-sm"
                    aria-checked={shownTheme.orb === o.orb}
                    onClick={() => change({ orb: o.orb })}
                  >
                    {o.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="chip chip-sm"
                  aria-pressed={shownTheme.stars}
                  onClick={() => change({ stars: !shownTheme.stars })}
                >
                  Estrellas
                </button>
              </div>

              {/* The one detail that makes the scene this work's own. */}
              <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Motivo">
                {MOTIFS.map((m) => (
                  <button
                    key={m.motif}
                    type="button"
                    role="radio"
                    className="chip chip-sm"
                    aria-checked={(shownTheme.motif ?? "none") === m.motif}
                    onClick={() => change({ motif: m.motif })}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {error && <p className="m-0 text-[14px] text-warn">{error}</p>}

        <div className="mt-2 grid gap-3">
          <button
            type="submit"
            disabled={busy || title.trim() === ""}
            className="btn w-full"
          >
            {busy ? "Guardando…" : work ? "Guardar" : "Añadir"}
          </button>

          {onDelete && (
            <button type="button" onClick={onDelete} className="btn btn-danger w-full">
              Borrar
            </button>
          )}

          <button
            type="button"
            onClick={onCancel}
            className="link-quiet mt-1 justify-self-center"
          >
            Cancelar
          </button>
        </div>
      </form>
    </DialogFrame>
  );
}
