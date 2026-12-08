import { placeOf } from "../lib/workArt";
import { WorkArt } from "./WorkArt";

/**
 * A category's own place, or the missions': its land in its colour, with no
 * orb of its own — the level's sun is set on it by whoever draws it
 * (LevelSun.tsx). Still unless asked: on the home the posters of the Refuge
 * are what moves; at the head of its own screen a place is `alive`.
 */
export function PlaceArt({
  slug,
  fit = "xMidYMax slice",
  alive = false,
  orbAt,
  className = "",
  style,
}: {
  slug: string;
  fit?: string;
  alive?: boolean;
  /** Where its own orb stands, for the one place that has one (the Refuge). */
  orbAt?: { x: number; y: number };
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <WorkArt
      work={{ title: slug, kind: "game", theme: null }}
      theme={placeOf(slug)}
      alive={alive}
      fit={fit}
      orbAt={orbAt}
      className={`poster-art ${className}`}
      style={style}
    />
  );
}
