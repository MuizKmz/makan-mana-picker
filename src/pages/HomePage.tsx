import { useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Dices } from "lucide-react";
import { Page } from "../layouts/Page";
import { SmartSearch } from "../components/SmartSearch";
import { DishImage } from "../components/DishImage";
import { DishCard } from "../components/DishCard";
import { Carousel } from "../components/ui/Carousel";
import { ModuleTile, MODULES } from "../components/ModuleTile";
import { Wheel3D } from "../components/Wheel3D";
import { useHeroRotation, type HeroSlot } from "../hooks/useHeroRotation";
import { foodService } from "../services/foodService";
import { filterDishes, mealTimeForHour, sampleDishes } from "../lib/picker";
import { useT } from "../i18n";
import { rise, stagger } from "../animations/variants";
import type { Region } from "../types/food";
import { CUISINE_REGION } from "../constants/labels";

/** Tile layout for the four hero photos (6x6 grid). */
const HERO_TILES = ["col-span-4 row-span-4", "col-span-2 row-span-3", "col-span-2 row-span-3", "col-span-4 row-span-2"];

/** One signature dish per region for the explore tiles. */
const REGION_TILES: { region: Region; dishId: string }[] = [
  { region: "malaysia", dishId: "nasi-lemak" },
  { region: "southeast-asia", dishId: "pad-thai" },
  { region: "east-asia", dishId: "ramen" },
  { region: "south-asia", dishId: "butter-chicken" },
  { region: "middle-east", dishId: "shawarma" },
  { region: "europe", dishId: "pizza-margherita" },
  { region: "americas", dishId: "tacos" },
  { region: "africa", dishId: "jollof-rice" },
  { region: "oceania", dishId: "pavlova" },
  { region: "fast-food", dishId: "burger" },
];

/**
 * One hero photo. When its dish changes, the new photo (already loaded) fades in over the old one.
 * The whole photo area is decorative for screen readers: it changes on its own and every dish is reachable elsewhere.
 */
function HeroPhoto({ slot, className }: { slot: HeroSlot; className: string }) {
  const t = useT();
  const { dish, src } = slot;
  return (
    <motion.div variants={rise} className={`relative overflow-hidden rounded-tile ring-1 ring-black/5 ${className}`}>
      <AnimatePresence initial={false}>
        <motion.div
          key={dish.id}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          <Link to={`/makanan/${dish.id}`} tabIndex={-1} className="group block h-full w-full">
            {src ? (
              <img src={src} alt="" className="h-full w-full object-cover" />
            ) : (
              <DishImage dish={dish} className="h-full w-full" eager />
            )}
            <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-md bg-white/95 px-2 py-0.5 text-xs font-medium text-zinc-900 shadow-card backdrop-blur-sm transition-colors group-hover:bg-white">
              {dish.name} · {t.cuisine[dish.cuisine]}
            </span>
          </Link>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

export default function HomePage() {
  const t = useT();
  const all = foodService.all();
  const meal = mealTimeForHour(new Date().getHours());
  const reduce = useReducedMotion();
  // Hero pool: dishes with a photo that suit the current meal (or any with a photo, if too few).
  const [heroPool] = useState(() => {
    const withPhoto = all.filter((d) => d.image || d.wiki);
    const forMeal = withPhoto.filter((d) => d.mealTime.includes(meal));
    return forMeal.length >= 10 ? forMeal : withPhoto;
  });
  const [heroPaused, setHeroPaused] = useState(false);
  const hero = useHeroRotation(heroPool, { paused: heroPaused || Boolean(reduce) });
  const cuisineCount = new Set(all.map((d) => d.cuisine)).size;
  // Picked once per visit, so switching language doesn't reshuffle the carousel.
  const [now] = useState(() => sampleDishes(filterDishes(all, { mealTime: meal }), 8));

  return (
    <Page title={t.home.title}>
      {/* Hero */}
      <section className="container-page grid grid-cols-[minmax(0,1fr)] items-center gap-10 pt-8 md:pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
        <motion.div variants={stagger} initial="initial" animate="animate">
          <motion.h1 variants={rise} className="text-[2.5rem] sm:text-5xl lg:text-[3.6rem]">
            {t.home.headline}
          </motion.h1>
          <motion.p variants={rise} className="mt-4 max-w-xl text-[17px] text-subtle">
            {t.home.sub}
          </motion.p>
          <motion.div variants={rise} className="mt-7 max-w-xl">
            <SmartSearch />
          </motion.div>
          <motion.div variants={rise} className="mt-5 flex max-w-xl flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
            <Link to="/putar" className="group inline-flex items-center gap-1.5 font-medium text-ink-soft hover:text-ink">
              <Dices size={16} className="text-orange-ink" aria-hidden="true" />
              {t.home.spinInstead}
              <ArrowRight size={15} className="text-placeholder transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            <span className="num text-muted">{t.home.stats(all.length, cuisineCount)}</span>
          </motion.div>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="initial"
          animate="animate"
          className="grid h-64 grid-cols-6 grid-rows-6 gap-2 sm:h-[30rem] sm:gap-3"
          aria-hidden="true"
          onPointerEnter={(e) => e.pointerType === "mouse" && setHeroPaused(true)}
          onPointerLeave={() => setHeroPaused(false)}
        >
          {hero.map((slot, i) => (
            <HeroPhoto key={i} slot={slot} className={HERO_TILES[i]} />
          ))}
        </motion.div>
      </section>

      {/* Quick actions */}
      <section className="container-page mt-12" aria-label={t.home.quickLabel}>
        {/* The four modules as gradient mesh tiles, like the Zora MES module row. */}
        <motion.ul variants={stagger} initial="initial" whileInView="animate" viewport={{ once: true, margin: "-60px" }} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {MODULES.map((m, i) => (
            <motion.li key={m.to} variants={rise} className="grid">
              <ModuleTile index={i} />
            </motion.li>
          ))}
        </motion.ul>
      </section>

      {/* Right now */}
      <section className="container-page mt-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">{t.home.nowTitle(t.meal[meal])}</h2>
            <p className="mt-2 text-muted">{t.home.nowSub}</p>
          </div>
          <Link to={`/cari?meal=${meal}`} className="btn-quiet hidden shrink-0 sm:inline-flex">
            {t.home.seeAll} <ArrowRight size={18} />
          </Link>
        </div>
        <motion.div variants={stagger} initial="initial" whileInView="animate" viewport={{ once: true, margin: "-60px" }} className="mt-6">
          <Carousel label={t.home.nowTitle(t.meal[meal])} slideSize="min(72cqw, 280px)" interval={2500} autoplay playControl={false}>
            {now.map((d) => (
              <DishCard key={d.id} dish={d} />
            ))}
          </Carousel>
        </motion.div>
      </section>

      {/* Cuisines */}
      <section className="container-page mt-20">
        <h2 className="text-2xl font-semibold sm:text-3xl">{t.home.cuisineTitle}</h2>
        <p className="mt-2 text-muted">{t.home.cuisineSub}</p>
        <motion.ul variants={stagger} initial="initial" whileInView="animate" viewport={{ once: true, margin: "-60px" }} className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {REGION_TILES.map(({ region, dishId }) => {
            const dish = foodService.get(dishId);
            if (!dish) return null;
            const count = all.filter((d) => CUISINE_REGION[d.cuisine] === region).length;
            return (
              <motion.li key={region} variants={rise}>
                <Link to={`/cari?region=${region}`} className="group relative block overflow-hidden rounded-tile ring-1 ring-black/5">
                  <DishImage dish={dish} className="aspect-[4/5]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/0" />
                  <span className="absolute inset-x-4 bottom-3 text-white">
                    <span className="block font-display text-[17px] font-semibold leading-tight">{t.region[region]}</span>
                    <span className="num block text-xs text-white/85">{t.home.regionCount(count)}</span>
                  </span>
                </Link>
              </motion.li>
            );
          })}
        </motion.ul>
      </section>

      {/* Picker band */}
      <section className="container-page mt-20">
        {/* The orange mesh card, with a real 3D wheel turning slowly on the right. */}
        <div className="mesh mesh-orange mesh-wide grid items-center gap-8 rounded-[20px] p-8 sm:p-12 md:grid-cols-[1.2fr_1fr]" style={{ ["--mesh-blur" as string]: "40px" }}>
          <div>
            <h2 className="text-3xl sm:text-4xl">{t.home.bandTitle}</h2>
            <p className="mt-3 max-w-md text-white/85">{t.home.bandBody}</p>
            <Link to="/putar" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-control bg-white px-4 text-sm font-medium text-zinc-900 shadow-btn transition-[transform,background-color] hover:bg-[#FFF4E8] active:scale-[0.98]">
              <Dices size={18} /> {t.home.bandCta}
            </Link>
          </div>
          <Wheel3D className="mx-auto mt-6 hidden w-56 md:block lg:w-60" />
        </div>
      </section>
    </Page>
  );
}
