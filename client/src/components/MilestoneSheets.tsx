import { useState } from "react";
import type { Work, WorkMilestone } from "../api/client";
import { milestonesRequest, parseMilestones } from "../lib/works";
import { DialogFrame } from "./DialogFrame";

/**
 * One milestone, new or existing: what it is and, optionally, a line on why
 * or how. Moving and deleting live here too, out of the trail's way.
 */
export function MilestoneSheet({
  milestone,
  busy,
  error,
  onSave,
  onMove,
  onDelete,
  onCancel,
}: {
  /** Null to add a new one. */
  milestone: WorkMilestone | null;
  busy: boolean;
  error: string | null;
  onSave: (fields: { title: string; note: string | null; reveal: string | null }) => void;
  /** Absent at that end of the trail. */
  onMove?: { up?: () => void; down?: () => void };
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(milestone?.title ?? "");
  const [note, setNote] = useState(milestone?.note ?? "");
  const [reveal, setReveal] = useState(milestone?.reveal ?? "");
  // Editing one that is still ahead must not give away what it keeps: the
  // field stays shut until you ask for it.
  const [sealed, setSealed] = useState(
    Boolean(milestone && milestone.doneAt === null && milestone.reveal),
  );

  return (
    <DialogFrame
      titleId="milestone-title"
      title={milestone ? "Editar hito" : "Nuevo hito"}
      onCancel={onCancel}
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            title: title.trim(),
            note: note.trim() === "" ? null : note.trim(),
            reveal: reveal.trim() === "" ? null : reveal.trim(),
          });
        }}
      >
        <input
          className="field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Qué momento es"
          aria-label="Hito"
          maxLength={140}
          autoFocus={!milestone}
        />
        <textarea
          className="field"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Por qué merece la pena, o cómo vivirlo (opcional)"
          aria-label="Nota"
          maxLength={300}
        />
        {sealed ? (
          <p className="m-0 text-[14px] leading-snug text-ink-soft">
            ✦ Guarda su nombre de verdad para cuando lo marques.{" "}
            <button type="button" onClick={() => setSealed(false)} className="link-quiet text-[14px]">
              Verlo y editarlo
            </button>
          </p>
        ) : (
          <input
            className="field"
            value={reveal}
            onChange={(e) => setReveal(e.target.value)}
            placeholder="Su nombre de verdad: se desvela al marcarlo (opcional)"
            aria-label="Lo que se desvela al marcarlo"
            maxLength={140}
          />
        )}

        {milestone && onMove && (
          <div className="flex gap-2">
            <button
              type="button"
              className="chip"
              disabled={busy || !onMove.up}
              onClick={onMove.up}
            >
              Subir
            </button>
            <button
              type="button"
              className="chip"
              disabled={busy || !onMove.down}
              onClick={onMove.down}
            >
              Bajar
            </button>
          </div>
        )}

        {error && <p className="m-0 text-[14px] text-warn">{error}</p>}

        <div className="mt-2 grid gap-3">
          <button type="submit" disabled={busy || title.trim() === ""} className="btn w-full">
            {busy ? "Guardando…" : "Guardar"}
          </button>
          {onDelete && (
            <button type="button" onClick={onDelete} disabled={busy} className="btn btn-danger w-full">
              Quitar hito
            </button>
          )}
          <button type="button" onClick={onCancel} className="link-quiet mt-1 justify-self-center">
            Cancelar
          </button>
        </div>
      </form>
    </DialogFrame>
  );
}

/**
 * A whole trail at once. The milestones are tailored to each work, so
 * somebody has to write them each time: this copies the request to hand to
 * an assistant, and reads its answer back — one milestone per line.
 */
export function PasteTrailSheet({
  work,
  busy,
  error,
  onSave,
  onCancel,
}: {
  work: Work;
  busy: boolean;
  error: string | null;
  onSave: (parsed: ReturnType<typeof parseMilestones>) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const parsed = parseMilestones(text);
  const count = parsed.milestones.length;

  async function copy() {
    try {
      await navigator.clipboard.writeText(milestonesRequest(work));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <DialogFrame titleId="paste-trail-title" title="Escribir su camino" onCancel={onCancel}>
      <p className="-mt-2 mb-4 text-[14px] leading-relaxed text-ink-soft">
        Un hito por línea, y si quieres una nota tras un guion:{" "}
        <span className="text-ink">«Llegar a Skellige — sube a una cima y mira»</span>.
        O copia la petición, pásasela a tu asistente y pega aquí lo que responda.
      </p>

      <button type="button" onClick={copy} className="btn btn-soft mb-4 w-full">
        {copied ? "Petición copiada" : "Copiar la petición"}
      </button>

      <textarea
        className="field min-h-[150px]"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"Frase: …\nPrimer hito — nota\nSegundo hito\nSaltar: …"}
        aria-label="Hitos"
      />

      {error && <p className="mt-3 mb-0 text-[14px] text-warn">{error}</p>}

      <div className="mt-5 grid gap-3">
        <button
          type="button"
          disabled={busy || count === 0}
          onClick={() => onSave(parsed)}
          className="btn w-full"
        >
          {busy
            ? "Guardando…"
            : count === 0
              ? "Escribe o pega los hitos"
              : `Añadir ${count} ${count === 1 ? "hito" : "hitos"}`}
        </button>
        <button type="button" onClick={onCancel} className="link-quiet mt-1 justify-self-center">
          Cancelar
        </button>
      </div>
    </DialogFrame>
  );
}
