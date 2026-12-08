import { useState } from "react";
import { getTheme, setTheme, type Theme } from "../lib/theme";
import { haptic } from "../lib/haptics";
import { withViewTransition } from "../lib/viewTransition";

/**
 * Day or night, on the home, beside the sound: where Miguel looks for it. The
 * other theme opens out from the button itself, like a light being turned on
 * (index.css, `data-nav="theme"`).
 */
export function ThemeToggle() {
  const [theme, set] = useState<Theme>(getTheme);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const box = e.currentTarget.getBoundingClientRect();
    const root = document.documentElement.style;
    root.setProperty("--theme-x", `${box.left + box.width / 2}px`);
    root.setProperty("--theme-y", `${box.top + box.height / 2}px`);
    haptic(8);
    withViewTransition(() => {
      setTheme(next);
      set(next);
    }, "theme");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Pasar al tema claro" : "Pasar al tema oscuro"}
      className="theme-toggle glass-chip h-10 w-10 justify-center p-0"
    >
      <svg
        key={theme}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[18px] w-[18px]"
        aria-hidden="true"
      >
        {/* It shows where a tap takes you: the moon by day, the sun by night. */}
        {theme === "light" ? (
          <path d="M19.5 14.2A7.6 7.6 0 0 1 9.8 4.5a7.6 7.6 0 1 0 9.7 9.7Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="3.8" />
            <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6" />
          </>
        )}
      </svg>
    </button>
  );
}
