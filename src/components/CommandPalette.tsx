import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CornerDownLeft, Heart, Info, Search } from "lucide-react";
import { foodService } from "../services/foodService";
import { useT } from "../i18n";
import type { Dish } from "../types/food";
import { DishImage } from "./DishImage";
import { MODULES } from "./ModuleTile";

interface Props {
  open: boolean;
  onClose: () => void;
}

type Item =
  | { kind: "dish"; dish: Dish }
  | { kind: "page"; to: string; label: string; icon: React.ComponentType<{ size?: number }> }
  | { kind: "all"; q: string };

function norm(text: string) {
  return text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
}

/** Rank dishes by how well the name matches: whole start > word start > anywhere; cuisine as a fallback. */
export function matchDishes(dishes: Dish[], query: string, cuisineName: (d: Dish) => string, limit = 6): Dish[] {
  const q = norm(query);
  if (!q) return [];
  const scored: { d: Dish; s: number }[] = [];
  for (const d of dishes) {
    const name = norm(d.name);
    let s = 0;
    if (name.startsWith(q)) s = 3;
    else if (name.split(/\s+/).some((w) => w.startsWith(q))) s = 2;
    else if (name.includes(q)) s = 1.5;
    else if (norm(cuisineName(d)).startsWith(q)) s = 1;
    if (s > 0) scored.push({ d, s });
  }
  return scored.sort((a, b) => b.s - a.s || a.d.name.localeCompare(b.d.name)).slice(0, limit).map((x) => x.d);
}

/**
 * Ctrl K / "/" search popup, after the Zora page search.
 * Type to find dishes; Enter opens the highlighted one, or runs the smart search.
 */
export function CommandPalette({ open, onClose }: Props) {
  const t = useT();
  const navigate = useNavigate();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  const pages = useMemo(
    () => [
      ...MODULES.map((m, i) => ({ to: m.to, label: t.home.quick[i].title, icon: m.icon })),
      { to: "/simpan", label: t.footer.favourites, icon: Heart },
      { to: "/tentang", label: t.footer.about, icon: Info },
    ],
    [t]
  );

  const items: Item[] = useMemo(() => {
    const text = q.trim();
    const dishes = matchDishes(foodService.all(), text, (d) => t.cuisine[d.cuisine]);
    const pageHits = pages.filter((p) => !text || norm(p.label).includes(norm(text)));
    return [
      ...dishes.map((dish) => ({ kind: "dish" as const, dish })),
      ...(text ? [{ kind: "all" as const, q: text }] : []),
      ...pageHits.map((p) => ({ kind: "page" as const, ...p })),
    ];
  }, [q, pages, t]);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      // Wait a frame so the input exists before focusing it.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => setActive(0), [q]);

  const go = (item: Item | undefined) => {
    if (!item) {
      if (q.trim()) navigate(`/cari?q=${encodeURIComponent(q.trim())}`);
    } else if (item.kind === "dish") navigate(`/makanan/${item.dish.id}`);
    else if (item.kind === "page") navigate(item.to);
    else navigate(`/cari?q=${encodeURIComponent(item.q)}`);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(items[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  const optionId = (i: number) => `${id}-opt-${i}`;
  const firstPage = items.findIndex((i) => i.kind === "page");
  const hasDishes = items[0]?.kind === "dish";

  // Portal to <body>: the sticky header's backdrop blur would otherwise trap the fixed overlay inside it.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[rgb(9_9_11/0.4)] px-4 pt-[10vh] backdrop-blur-[3px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.cmdLabel}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-card shadow-panel"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center gap-3 border-b border-row-line px-4">
              <Search size={18} className="shrink-0 text-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKeyDown}
                role="combobox"
                aria-expanded="true"
                aria-controls={`${id}-list`}
                aria-activedescendant={items[active] ? optionId(active) : undefined}
                aria-label={t.nav.cmdLabel}
                placeholder={t.nav.cmdPlaceholder}
                className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-placeholder focus:outline-none focus-visible:shadow-none focus-visible:outline-none"
                autoComplete="off"
                enterKeyHint="go"
              />
              <kbd className="hidden rounded-md border border-line bg-inset px-1.5 py-0.5 text-[11px] font-medium text-muted sm:block">Esc</kbd>
            </div>

            <ul id={`${id}-list`} role="listbox" aria-label={t.nav.cmdLabel} className="max-h-[60vh] overflow-y-auto p-1.5">
              {hasDishes && <li role="presentation" className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted">{t.nav.cmdDishes}</li>}
              {q.trim() && !hasDishes && (
                <li role="presentation" className="px-2.5 py-3 text-sm text-muted">{t.nav.cmdNone(q.trim())}</li>
              )}
              {items.map((item, i) => (
                <ItemRow key={itemKey(item)} item={item} id={optionId(i)} active={i === active} onHover={() => setActive(i)} onPick={() => go(item)} t={t} />
              )).flatMap((row, i) =>
                i === firstPage
                  ? [<li key="pages-label" role="presentation" className="px-2.5 pb-1 pt-3 text-xs font-medium text-muted">{t.nav.cmdPages}</li>, row]
                  : [row]
              )}
            </ul>

            <div className="flex items-center gap-1.5 border-t border-row-line bg-inset px-4 py-2 text-xs text-muted">
              <CornerDownLeft size={13} aria-hidden="true" /> {t.nav.cmdHint}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function itemKey(item: Item) {
  return item.kind === "dish" ? `d-${item.dish.id}` : item.kind === "page" ? `p-${item.to}` : "all";
}

interface RowProps {
  item: Item;
  id: string;
  active: boolean;
  onHover: () => void;
  onPick: () => void;
  t: ReturnType<typeof useT>;
}

function ItemRow({ item, id, active, onHover, onPick, t }: RowProps) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      onMouseMove={onHover}
      onClick={onPick}
      className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5 text-sm transition-colors duration-100 ${active ? "bg-row-line" : ""}`}
    >
      {item.kind === "dish" && (
        <>
          <DishImage dish={item.dish} className="h-9 w-9 shrink-0 rounded-md" eager />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-ink">{item.dish.name}</span>
            <span className="block truncate text-xs text-muted">
              {t.cuisine[item.dish.cuisine]} · {t.category[item.dish.category]}
            </span>
          </span>
        </>
      )}
      {item.kind === "all" && (
        <>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-light text-orange-ink ring-1 ring-inset ring-brand-line">
            <Search size={16} />
          </span>
          <span className="min-w-0 flex-1 truncate font-medium text-ink">{t.nav.cmdAll(item.q)}</span>
        </>
      )}
      {item.kind === "page" && (
        <>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-cream text-subtle">
            <item.icon size={16} />
          </span>
          <span className="min-w-0 flex-1 truncate font-medium text-ink">{item.label}</span>
        </>
      )}
      <ArrowRight size={15} className={`shrink-0 text-placeholder ${active ? "opacity-100" : "opacity-0"}`} aria-hidden="true" />
    </li>
  );
}
