import { Link } from "react-router";
import { motion } from "motion/react";
import type { Dish } from "../types/food";
import { priceText } from "../lib/price";
import { useT } from "../i18n";
import { DishImage } from "./DishImage";
import { FavouriteButton } from "./FavouriteButton";
import { rise } from "../animations/variants";

/** Compact dish row: one-line row with a small thumbnail, for favourites and short lists. */
export function DishCardCompact({ dish }: { dish: Dish }) {
  const t = useT();
  return (
    <motion.article variants={rise} className="group relative">
      <Link
        to={`/makanan/${dish.id}`}
        className="flex items-center gap-3 card p-2 pr-16 transition-colors hover:border-input-strong"
      >
        <DishImage dish={dish} className="h-14 w-14 shrink-0 rounded-lg" />
        <div className="min-w-0">
          <h3 className="truncate text-[15px]">{dish.name}</h3>
          <p className="truncate text-sm text-muted">
            {t.cuisine[dish.cuisine]} · {priceText(dish, t)}
            {dish.spicy && <span className="font-medium text-tomato-ink"> · {t.common.spicy}</span>}
          </p>
        </div>
      </Link>
      <div className="absolute right-3 top-1/2 -translate-y-1/2">
        <FavouriteButton dish={dish} />
      </div>
    </motion.article>
  );
}
