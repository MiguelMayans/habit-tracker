import type { ReactNode } from "react";
import type { Category } from "../api/client";
import { categoryColorVar } from "../lib/categoryColor";
import { placeVars } from "../lib/workArt";
import { PlaceArt } from "./PlaceArt";

/**
 * The top of a sheet that belongs to a place (logging in it, what a log was
 * worth): a strip of its land with the words set on it and, on the right,
 * whatever its sun has to say. Goes in `DialogFrame`'s `head`.
 */
export function PlaceHead({
  category: c,
  titleId,
  title,
  line,
  children,
}: {
  category: Pick<Category, "slug">;
  titleId: string;
  title: string;
  line?: ReactNode;
  /** The sun: a `LevelSun`, usually. */
  children?: ReactNode;
}) {
  return (
    <div
      className="place-head"
      style={{ "--accent": categoryColorVar(c.slug), ...placeVars(c.slug) } as React.CSSProperties}
    >
      <PlaceArt slug={c.slug} />
      <div className="relative min-w-0 flex-1 self-end">
        <h2 id={titleId} className="display m-0 text-[30px] leading-none">
          {title}
        </h2>
        {line && <p className="mt-2 mb-0 text-[14px] leading-snug opacity-90">{line}</p>}
      </div>
      {children}
    </div>
  );
}
