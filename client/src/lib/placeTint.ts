import { useEffect } from "react";

/**
 * Tints the ground of the whole app with the colour of the place on screen
 * (index.css, `--place`): Cuerpo's warm red, the Refuge's violet, the home's
 * colour of the hour. Set while the screen is up and simply replaced by the
 * next screen's, so between two screens the ground changes from one colour
 * to the other instead of flashing back to grey.
 */
export function usePlaceTint(color: string | undefined) {
  useEffect(() => {
    const root = document.documentElement;
    if (color) root.style.setProperty("--place", color);
    else root.style.removeProperty("--place");
  }, [color]);
}
