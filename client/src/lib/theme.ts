export type Theme = "dark" | "light";

const KEY = "theme";
const CHROME: Record<Theme, string> = { dark: "#110f1a", light: "#f2ebe0" };

/** Night is the app's look; the sand-and-paper one is kept for who wants it. */
export function getTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

/** Puts the theme on <html> (index.css swaps its tokens) and on the browser's chrome. */
export function applyTheme(theme: Theme = getTheme()) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", CHROME[theme]);
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private mode: the choice lasts until the tab closes.
  }
  applyTheme(theme);
}
