import { flushSync } from "react-dom";
import { create } from "zustand";

/**
 * Light / dark theme.
 * Dark mode is one "dark" class on <html>; every colour is a CSS variable that html.dark changes.
 * The choice is saved on the device and applied by a small script in index.html before the app starts,
 * so a page never flashes in the wrong theme.
 */
export type Theme = "light" | "dark";

export const THEME_KEY = "makanmana:theme:v1";
const BAR_COLOUR: Record<Theme, string> = { light: "#FFFFFF", dark: "#0C0C0F" };

const readTheme = (): Theme =>
  typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light";

export const useTheme = create<{ theme: Theme }>(() => ({ theme: readTheme() }));

function apply(next: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", next === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOUR[next]);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // storage blocked: the theme still changes for this visit
  }
  // Update React in the same frame, so the view transition captures the finished page.
  flushSync(() => useTheme.setState({ theme: next }));
}

/**
 * Switches theme. With a click point, the new theme spreads as a circle from there (800ms, ease-in-out),
 * using the View Transitions API. Reduced motion, or a browser without view transitions: switch at once.
 */
export function setTheme(next: Theme, from?: { x: number; y: number }) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (!from || reduce || !doc.startViewTransition) {
    apply(next);
    return;
  }
  const { x, y } = from;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = doc.startViewTransition(() => apply(next));
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 800, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
      );
    })
    .catch(() => {
      // the transition was skipped; the theme has already changed
    });
}
