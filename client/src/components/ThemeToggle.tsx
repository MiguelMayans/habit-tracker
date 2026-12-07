import { useState } from "react";
import { getTheme, setTheme, type Theme } from "../lib/theme";
import { withViewTransition } from "../lib/viewTransition";

/** Night or day, from the home: the whole app cross-fades to the other. */
export function ThemeToggle() {
  const [theme, set] = useState<Theme>(getTheme);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    withViewTransition(() => {
      setTheme(next);
      set(next);
    }, "page");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Pasar al tema claro" : "Pasar al tema oscuro"}
      className="glass-chip h-10 w-10 justify-center p-0"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[18px] w-[18px]"
        aria-hidden="true"
      >
        {theme === "dark" ? (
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
