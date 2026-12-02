import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowUp, Search } from "lucide-react";
import { useT } from "../i18n";
import { mealTimeForHour } from "../lib/picker";

interface Props {
  initial?: string;
  size?: "lg" | "md";
  onSearch?: (q: string) => void;
  showChips?: boolean;
}

/** Sentence-style search box. Submits to /cari?q=... unless onSearch is given. */
export function SmartSearch({ initial = "", size = "lg", onSearch, showChips = true }: Props) {
  const [q, setQ] = useState(initial);
  const navigate = useNavigate();
  const t = useT();

  const submit = (value: string) => {
    const text = value.trim();
    if (!text) return;
    if (onSearch) onSearch(text);
    else navigate(`/cari?q=${encodeURIComponent(text)}`);
  };

  const big = size === "lg";

  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
        className={`flex items-center gap-2 rounded-[14px] border border-input-strong bg-card pl-4 pr-2 shadow-card transition-[border-color,box-shadow] duration-150 focus-within:border-focus focus-within:shadow-[0_0_0_4px_rgb(0_0_0/0.06)] ${
          big ? "h-14" : "h-12"
        }`}
      >
        <Search size={19} className="shrink-0 text-muted" aria-hidden="true" />
        <label htmlFor="smart-search" className="sr-only">
          {t.search.label}
        </label>
        <input
          id="smart-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.search.placeholder}
          className={`min-w-0 flex-1 bg-transparent text-ink placeholder:text-placeholder focus:outline-none focus-visible:shadow-none focus-visible:outline-none ${
            big ? "text-base sm:text-lg" : "text-base"
          }`}
          autoComplete="off"
          enterKeyHint="search"
        />
        <button
          type="submit"
          aria-label={t.search.submit}
          className={`grid shrink-0 place-items-center rounded-control bg-brand text-white shadow-btn transition-colors hover:bg-brand-hover ${
            big ? "h-10 w-10" : "h-9 w-9"
          }`}
        >
          <ArrowUp size={20} />
        </button>
      </form>

      {showChips && (
        <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 [mask-image:linear-gradient(to_right,black_82%,transparent)] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:[mask-image:none]">
          {/* Phones: one row that scrolls, fading at the right edge so it's clear there's more. Wider screens: all chips wrap into view. */}
          {t.search.chips[mealTimeForHour(new Date().getHours())].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setQ(chip);
                submit(chip);
              }}
              className="chip shrink-0"
            >
              {chip}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
