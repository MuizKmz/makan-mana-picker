import { useEffect, useRef, useState } from "react";
import type { Dish } from "../types/food";
import { getWikiImage } from "../services/wikiImage";

export interface HeroSlot {
  dish: Dish;
  /** Preloaded photo link, or null for the first paint (DishImage loads those). */
  src: string | null;
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Finds the dish's photo and waits until the browser has it, so the swap never shows an empty tile. */
async function preload(dish: Dish): Promise<string | null> {
  const candidates: string[] = [];
  if (dish.image) candidates.push(dish.image);
  if (dish.wiki) {
    const wiki = await getWikiImage(dish.wiki);
    if (wiki) candidates.push(wiki.src, wiki.fallback);
  }
  for (const src of candidates) {
    try {
      const img = new Image();
      img.src = src;
      await img.decode();
      return src;
    } catch {
      // try the next link
    }
  }
  return null;
}

interface Options {
  count?: number;
  /** Milliseconds between swaps. */
  every?: number;
  /** Stop swapping, e.g. while the mouse is over the photos or motion is reduced. */
  paused?: boolean;
}

/**
 * Hero photos that change on their own: every few seconds one tile (never the same one twice in a row)
 * swaps to a dish not on screen and not shown recently. Skips work while the tab is hidden.
 */
export function useHeroRotation(pool: Dish[], { count = 4, every = 2600, paused = false }: Options = {}) {
  const [slots, setSlots] = useState<HeroSlot[]>(() => shuffle(pool).slice(0, count).map((dish) => ({ dish, src: null })));
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const lastTile = useRef(-1);
  const recent = useRef<string[]>([]);

  useEffect(() => {
    if (paused || pool.length <= count) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      if (!alive) return;
      if (document.visibilityState === "visible") {
        const onScreen = new Set(slotsRef.current.map((s) => s.dish.id));
        const choices = pool.filter((d) => !onScreen.has(d.id) && !recent.current.includes(d.id));
        const next = choices[Math.floor(Math.random() * choices.length)];
        const src = next ? await preload(next) : null;
        if (alive && next && src) {
          let tile = Math.floor(Math.random() * count);
          if (tile === lastTile.current) tile = (tile + 1) % count;
          lastTile.current = tile;
          recent.current = [next.id, ...recent.current].slice(0, Math.min(12, Math.floor(pool.length / 2)));
          setSlots((prev) => prev.map((s, i) => (i === tile ? { dish: next, src } : s)));
        }
      }
      if (alive) timer = setTimeout(tick, every);
    };

    timer = setTimeout(tick, every);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [pool, count, every, paused]);

  return slots;
}
