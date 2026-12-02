import { motion } from "motion/react";
import { useLang, useT, type Lang } from "../i18n";

const OPTIONS: { value: Lang; label: string }[] = [
  { value: "ms", label: "BM" },
  { value: "en", label: "EN" },
];

/** Two-option segmented switch. The active pill slides between options. */
export function LangToggle({ className = "" }: { className?: string }) {
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  const t = useT();

  return (
    <div role="group" aria-label={t.nav.switchTo} className={`flex h-9 items-center rounded-control bg-cream p-[3px] ${className}`}>
      {OPTIONS.map((o) => {
        const active = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => setLang(o.value)}
            aria-pressed={active}
            lang={o.value}
            className={`relative h-full min-w-9 rounded-lg px-2.5 text-xs font-medium transition-colors ${active ? "text-ink" : "text-subtle hover:text-ink"}`}
          >
            {active && (
              <motion.span
                layoutId="lang-pill"
                className="absolute inset-0 rounded-lg bg-card shadow-raise"
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
