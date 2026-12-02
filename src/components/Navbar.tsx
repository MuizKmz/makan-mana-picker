import { useEffect, useRef, useState } from "react";
import { NavLink, Link, useLocation } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { Clock, Compass, Dices, Flame, Heart, Home, Info, LayoutGrid, MapPin, Search } from "lucide-react";
import { Logo } from "./Logo";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { CommandPalette } from "./CommandPalette";
import { ModuleTile, MODULES } from "./ModuleTile";
import { useFoodStore } from "../store/useFoodStore";
import { useLang, useT } from "../i18n";
import { mealTimeForHour } from "../lib/picker";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Opens the search popup on Ctrl/Cmd+K, or "/" when the person isn't typing somewhere. */
function useSearchShortcut(open: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        open();
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
}

/** Current time, refreshed every 30 seconds. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** "Lunch now · 2:52 PM": links to dishes for the meal that fits the time (like Zora's date chip). */
function MealNowChip() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const now = useNow();
  const meal = mealTimeForHour(now.getHours());
  const time = new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-MY", { hour: "numeric", minute: "2-digit" }).format(now);
  return (
    <Link
      to={`/cari?meal=${meal}`}
      aria-label={t.nav.mealNowLabel(t.meal[meal])}
      className="hidden h-9 items-center gap-1.5 rounded-control px-2.5 text-[13px] text-subtle transition-colors hover:bg-cream hover:text-ink xl:inline-flex"
    >
      <Clock size={15} aria-hidden="true" />
      <span className="num">{t.nav.mealNow(t.meal[meal], time)}</span>
    </Link>
  );
}

/** Grid button that opens the module switcher: the four mesh tiles plus quieter links. */
function ModuleSwitcher() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const more = [
    { to: "/", label: t.nav.home, icon: Home },
    { to: "/simpan", label: t.footer.favourites, icon: Heart },
    { to: "/tentang", label: t.nav.about, icon: Info },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t.nav.openMenu}
        className={`grid h-10 w-10 place-items-center rounded-full transition-colors ${open ? "bg-cream-hover text-ink" : "bg-cream text-subtle hover:bg-cream-hover hover:text-ink"}`}
      >
        <LayoutGrid size={18} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -4 }}
            transition={{ duration: 0.14, ease: EASE }}
            style={{ transformOrigin: "top left" }}
            className="absolute left-0 top-12 z-50 w-[22rem] rounded-[14px] border border-line bg-card p-3 shadow-panel"
          >
            <p className="px-1 pb-2 font-display text-[15px] font-semibold">{t.nav.menuTitle}</p>
            <div className="grid grid-cols-2 gap-2">
              {MODULES.map((_, i) => (
                <ModuleTile key={i} index={i} size="sm" onClick={() => setOpen(false)} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-row-line pt-3">
              {more.map(({ to, label, icon: Icon }) => (
                <Link key={to} to={to} onClick={() => setOpen(false)} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-input-line px-3 text-xs font-medium text-ink-soft hover:border-input-strong hover:bg-hover">
                  <Icon size={14} aria-hidden="true" /> {label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Navbar() {
  const t = useT();
  const favCount = useFoodStore((s) => s.favourites.length);
  const [searchOpen, setSearchOpen] = useState(false);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  useSearchShortcut(() => setSearchOpen(true));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-shell/90 backdrop-blur-md">
      <div className="container-page">
        <nav aria-label={t.nav.mainNav} className="flex h-16 items-center gap-3">
          <Logo variant="line" height={30} />

          <div className="hidden md:block">
            <ModuleSwitcher />
          </div>

          {/* Search field, Zora style: opens the search popup. */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-haspopup="dialog"
            className="hidden h-10 min-w-0 max-w-md flex-1 items-center gap-2.5 rounded-full bg-cream pl-3.5 pr-2 text-left text-sm text-muted transition-colors hover:bg-cream-hover md:flex"
          >
            <Search size={17} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{t.nav.cmdOpen}</span>
            <kbd className="hidden shrink-0 rounded-md border border-line bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted lg:block">
              {isMac ? "⌘ K" : "Ctrl K"}
            </kbd>
          </button>

          <div className="ml-auto flex items-center gap-1">
            <MealNowChip />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t.nav.search}
              className="grid h-9 w-9 place-items-center rounded-control text-subtle hover:bg-cream hover:text-ink md:hidden"
            >
              <Search size={19} />
            </button>
            <LangToggle />
            <ThemeToggle />
            <Link
              to="/simpan"
              className="relative flex h-9 items-center gap-1 rounded-control px-2 text-subtle hover:bg-cream hover:text-ink"
              aria-label={t.nav.favourites(favCount)}
            >
              <Heart size={18} className={favCount > 0 ? "fill-tomato text-tomato" : ""} />
              {favCount > 0 && <span className="num text-xs font-medium text-ink-soft">{favCount}</span>}
            </Link>
            <Link to="/putar" className="mesh mesh-orange ml-1 hidden h-9 items-center gap-1.5 rounded-control px-3.5 text-sm font-medium shadow-btn sm:inline-flex">
              <Dices size={16} aria-hidden="true" /> {t.nav.spin}
            </Link>
          </div>
        </nav>
      </div>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

/** Bottom tab bar on phones so the picker and search stay one thumb away. */
export function MobileTabBar() {
  const t = useT();
  const tabs = [
    { to: "/", label: t.nav.home, icon: Home, end: true },
    { to: "/cari", label: t.nav.discover, icon: Compass, end: false },
    { to: "/putar", label: t.nav.spin, icon: Dices, end: false },
    { to: "/dekat", label: t.nav.near, icon: MapPin, end: false },
    { to: "/viral", label: t.nav.viral, icon: Flame, end: false },
  ];

  return (
    <nav aria-label={t.nav.bottomNav} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-shell/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isSpin = tab.to === "/putar";
          return (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                    isActive ? "text-orange-ink" : "text-muted"
                  }`
                }
              >
                {isSpin ? (
                  <span className="mesh mesh-orange -mt-5 grid h-11 w-11 place-items-center rounded-full shadow-btn ring-4 ring-shell">
                    <Icon size={22} />
                  </span>
                ) : (
                  <Icon size={21} />
                )}
                {tab.label}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
