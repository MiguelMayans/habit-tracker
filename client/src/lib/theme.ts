export type Theme = "dark" | "light";

const KEY = "theme";
const CHROME: Record<Theme, string> = { dark: "#11142e", light: "#f2ebe0" };

/** Day unless night was chosen on this device; the bottom bar switches. */
export function getTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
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
