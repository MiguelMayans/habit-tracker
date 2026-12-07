import { placeOf } from "../lib/workArt";
import { WorkArt } from "./WorkArt";

/**
 * The strip of land behind a band (index.css, `.cat-band`): a category's own
 * place, or the missions'. Still on purpose: the posters are what moves.
 */
export function PlaceArt({ slug }: { slug: string }) {
  return (
    <WorkArt
      work={{ title: slug, kind: "game", theme: null }}
      theme={placeOf(slug)}
      alive={false}
      fit="xMidYMax slice"
      className="poster-art"
    />
  );
}
