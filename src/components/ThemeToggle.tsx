import { Moon, Sun } from "lucide-react";
import { setTheme, useTheme } from "../lib/theme";
import { useT } from "../i18n";

/** Round 36px button in the top bar: Moon in light mode, Sun in dark mode. */
export function ThemeToggle() {
  const t = useT();
  const theme = useTheme((s) => s.theme);
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={(e) => {
        // Keyboard clicks have no pointer position: grow the circle from the button's centre.
        const box = e.currentTarget.getBoundingClientRect();
        const x = e.clientX || box.left + box.width / 2;
        const y = e.clientY || box.top + box.height / 2;
        setTheme(dark ? "light" : "dark", { x, y });
      }}
      aria-label={dark ? t.nav.toLight : t.nav.toDark}
      title={dark ? t.nav.toLight : t.nav.toDark}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-subtle transition-colors hover:bg-cream hover:text-ink"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
