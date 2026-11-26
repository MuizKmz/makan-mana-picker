import { useMemo, useState } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import { Flame, GitPullRequest, Hash, MapPin, Play, TriangleAlert } from "lucide-react";
import { Page } from "../layouts/Page";
import { viralService } from "../services/viralService";
import { foodService } from "../services/foodService";
import { daysSince, instagramTagUrl, isStale, shopMapsUrl, sourcePlatform, tiktokSearchUrl, viralMapsUrl } from "../lib/viral";
import { MY_STATES, type MyState, type ViralShop } from "../types/viral";
import { rise, stagger } from "../animations/variants";
import { useLang, useT } from "../i18n";

const ADD_URL = "https://github.com/MuizKmz/makan-mana-picker/blob/main/CONTRIBUTING.md#add-a-viral-shop";

function ShopCard({ shop }: { shop: ViralShop }) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const stale = isStale(shop);
  const note = lang === "en" ? shop.noteEn ?? shop.note : shop.note ?? shop.noteEn;

  return (
    <motion.article variants={rise} className="flex h-full flex-col rounded-card border border-line bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-extrabold leading-tight">{shop.name}</h3>
          <p className="mt-0.5 text-sm text-muted">
            {shop.area}, {shop.state}
          </p>
        </div>
        {stale ? (
          <span className="shrink-0 rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-muted">{t.viral.stale}</span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-tomato/10 px-2.5 py-1 text-xs font-semibold text-tomato-ink">
            <Flame size={13} /> {t.nav.viral}
          </span>
        )}
      </div>

      {note && <p className="mt-3 text-sm text-ink/85">{note}</p>}

      {shop.dishes.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-muted">{t.viral.knownFor}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {shop.dishes.map((id) => {
              const dish = foodService.get(id);
              if (!dish) return null;
              return (
                <Link key={id} to={`/makanan/${id}`} className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold hover:bg-[#ffeedd]">
                  {dish.emoji} {dish.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-auto pt-4">
        <p className="text-xs text-muted">{t.viral.added(Math.max(0, daysSince(shop.addedOn)))}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={shop.source} target="_blank" rel="noreferrer" className="btn-primary !min-h-10 !px-4 text-sm">
            <Play size={16} /> {t.viral.source(sourcePlatform(shop.source))}
          </a>
          <a href={shopMapsUrl(shop)} target="_blank" rel="noreferrer" className="btn-ghost !min-h-10 !px-4 text-sm">
            <MapPin size={16} /> {t.viral.openMaps}
          </a>
        </div>
      </div>
    </motion.article>
  );
}

export default function ViralPage() {
  const t = useT();
  const all = viralService.all();
  const [state, setState] = useState<MyState | "all">("all");

  const shops = useMemo(() => (state === "all" ? all : all.filter((s) => s.state === state)), [all, state]);
  // Only offer states that actually have listings, so every chip leads somewhere.
  const statesWithShops = MY_STATES.filter((s) => all.some((shop) => shop.state === s));
  const searchArea = state === "all" ? "Malaysia" : state;

  return (
    <Page title={t.viral.title}>
      <section className="container-page pt-8 md:pt-12">
        <div className="max-w-2xl">
          <h1 className="inline-flex items-center gap-3 text-4xl font-extrabold sm:text-5xl">
            {t.viral.headline} <Flame className="text-tomato" size={40} aria-hidden="true" />
          </h1>
          <p className="mt-3 text-lg text-muted">{t.viral.sub}</p>
        </div>

        {/* Live link-outs: always current, even when our list is empty. */}
        <div className="mt-8 rounded-card bg-ink p-6 text-white sm:p-8">
          <h2 className="text-xl font-extrabold">{t.viral.watchNow}</h2>
          <p className="mt-1 text-sm text-white/75">{t.viral.watchSub}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={tiktokSearchUrl("kedai makan", searchArea)} target="_blank" rel="noreferrer" className="btn-primary !min-h-11">
              <Play size={17} /> {t.viral.tiktok}: {searchArea}
            </a>
            <a href={instagramTagUrl("makananviral")} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 font-bold hover:bg-white/20">
              <Hash size={17} /> {t.viral.instagram}
            </a>
            <a href={viralMapsUrl("kedai makan", searchArea)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 font-bold hover:bg-white/20">
              <MapPin size={17} /> {t.viral.maps}
            </a>
          </div>
        </div>

        {statesWithShops.length > 0 && (
          <div className="mt-8" role="group" aria-label={t.viral.state}>
            <p className="mb-2 text-sm font-bold">{t.viral.state}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="chip" aria-pressed={state === "all"} onClick={() => setState("all")}>
                {t.viral.allStates}
              </button>
              {statesWithShops.map((s) => (
                <button key={s} type="button" className="chip" aria-pressed={state === s} onClick={() => setState(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {shops.length === 0 ? (
          <div className="mt-8 rounded-card border border-dashed border-line p-10 text-center">
            <Flame size={32} className="mx-auto text-tomato" />
            <p className="mt-3 text-lg font-bold">{state === "all" ? t.viral.emptyTitle : t.viral.emptyStateTitle(state)}</p>
            <p className="mx-auto mt-1 max-w-lg text-muted">{t.viral.emptyBody}</p>
            <a href={ADD_URL} target="_blank" rel="noreferrer" className="btn-primary mt-5">
              <GitPullRequest size={18} /> {t.viral.add}
            </a>
          </div>
        ) : (
          <>
            <motion.div
              key={state}
              variants={stagger}
              initial="initial"
              animate="animate"
              className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {shops.map((s) => (
                <ShopCard key={s.id} shop={s} />
              ))}
            </motion.div>
            <a href={ADD_URL} target="_blank" rel="noreferrer" className="btn-ghost mt-8">
              <GitPullRequest size={18} /> {t.viral.add}
            </a>
          </>
        )}

        <p className="mt-8 flex max-w-2xl items-start gap-2 text-sm text-muted">
          <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {t.viral.disclaimer}
        </p>
      </section>
    </Page>
  );
}
