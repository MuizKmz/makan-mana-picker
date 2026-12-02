import { Link } from "react-router";
import { motion } from "motion/react";
import type { Dish } from "../types/food";
import { priceText } from "../lib/price";
import { useT } from "../i18n";
import { DishImage } from "./DishImage";
import { FavouriteButton } from "./FavouriteButton";
import { rise } from "../animations/variants";

/** Dish tile: full-bleed photo with the name over a dark gradient. */
export function DishCard({ dish }: { dish: Dish }) {
  const t = useT();
  return (
    <motion.article variants={rise} className="group relative">
      <Link
        to={`/makanan/${dish.id}`}
        className="relative block overflow-hidden rounded-tile shadow-card ring-1 ring-black/5 transition-shadow duration-200 hover:shadow-lift"
      >
        <DishImage dish={dish} className="aspect-[4/5]" />
        {/* The gradient keeps white text readable on light photos and plate tiles alike. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/75 via-black/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4">
          <h3 className="line-clamp-2 text-[17px] leading-tight text-white">{dish.name}</h3>
          <p className="mt-1 truncate text-[13px] text-white/85">
            {t.cuisine[dish.cuisine]} · {priceText(dish, t)}
          </p>
        </div>
      </Link>
      {dish.spicy && <span className="tag tag-hot pointer-events-none absolute left-3 top-3">{t.common.spicy}</span>}
      <div className="absolute right-3 top-3">
        <FavouriteButton dish={dish} />
      </div>
    </motion.article>
  );
}
