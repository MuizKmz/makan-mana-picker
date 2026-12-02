import { Link } from "react-router";
import { motion } from "motion/react";
import { Check, MapPin, RotateCw, X } from "lucide-react";
import type { Dish } from "../types/food";
import { priceText } from "../lib/price";
import { useDescription, useT } from "../i18n";
import { DishImage } from "./DishImage";
import { FavouriteButton } from "./FavouriteButton";
import { CardBody } from "./ui/Card";
import { mapsSearchUrl } from "../lib/maps";

interface Props {
  dish: Dish;
  reasons: string[];
  onAgain: () => void;
  onExclude: () => void;
}

/** The spin result card. */
export function ResultCard({ dish, reasons, onAgain, onExclude }: Props) {
  const t = useT();
  const desc = useDescription();
  return (
    <motion.section
      key={dish.id}
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      aria-live="polite"
      className="card overflow-hidden shadow-lift"
    >
      <div>
        <div className="relative">
          <DishImage dish={dish} className="aspect-[16/10]" credit eager />
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="tag tag-brand absolute left-4 top-4 shadow-card"
          >
            {t.picker.resultKicker}
          </motion.p>
        </div>
        <CardBody>
          <h2 className="text-2xl sm:text-3xl">{dish.name}</h2>
          <p className="mt-1 text-sm text-muted">
            {t.cuisine[dish.cuisine]} · {t.category[dish.category]} · {priceText(dish, t)}
          </p>
          <p className="mt-3 text-ink-soft">{desc(dish)}</p>

          <ul className="mt-4 flex flex-wrap gap-2">
            {reasons.map((r) => (
              <li key={r} className="tag tag-ok h-auto py-0.5 text-[13px] before:hidden">
                <Check size={15} className="shrink-0" aria-hidden="true" /> {r}
              </li>
            ))}
          </ul>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button type="button" onClick={onAgain} className="btn-ghost col-span-2 sm:col-span-1">
              <RotateCw size={18} /> {t.picker.again}
            </button>
            <FavouriteButton dish={dish} variant="full" />
            <button type="button" onClick={onExclude} className="btn-ghost">
              <X size={18} /> {t.picker.nope}
            </button>
            <a href={mapsSearchUrl(dish.name)} target="_blank" rel="noreferrer" className="btn-ghost col-span-2 sm:col-span-1">
              <MapPin size={18} /> {t.common.findNearby}
            </a>
          </div>
          <Link to={`/makanan/${dish.id}`} className="mt-4 inline-block text-sm font-medium text-muted underline underline-offset-4 hover:text-ink">
            {t.picker.details(dish.name)}
          </Link>
        </CardBody>
      </div>
    </motion.section>
  );
}
