import { useEffect, useState } from "react";
import { LocateFixed, MapPin, Navigation, RotateCw, Search } from "lucide-react";
import type { Dish } from "../types/food";
import { useT } from "../i18n";
import { formatDistance, prettyCuisine, type LatLng, type Shop } from "../lib/osm";
import { findShops, geocodeArea, OsmBusyError } from "../services/osm";
import { mapsSearchUrl } from "../lib/maps";

type Where = LatLng & { label: string | null };
type Phase = "idle" | "locating" | "loading" | "done" | "error" | "busy";
type Note = "denied" | "unsupported" | "notFound" | null;

const RADII = [3000, 10000];
const PAGE = 12;
const WHERE_KEY = "osm:where";

/** Remembered for the browser session, so moving between dish pages doesn't ask again. */
function savedWhere(): Where | null {
  try {
    const raw = sessionStorage.getItem(WHERE_KEY);
    return raw ? (JSON.parse(raw) as Where) : null;
  } catch {
    return null;
  }
}

/** Nearby shops for a dish's cuisine, from OpenStreetMap, in a table people can compare. */
export function NearbyShops({ dish }: { dish: Dish }) {
  const t = useT();
  const cuisine = t.cuisine[dish.cuisine];
  const [where, setWhere] = useState<Where | null>(savedWhere);
  const [area, setArea] = useState("");
  const [radius, setRadius] = useState(RADII[0]);
  const [phase, setPhase] = useState<Phase>(() => (savedWhere() ? "loading" : "idle"));
  const [note, setNote] = useState<Note>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [halalOnly, setHalalOnly] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const choose = (w: Where | null) => {
    setWhere(w);
    setRadius(RADII[0]);
    setShowAll(false);
    if (!w) setPhase("idle");
    try {
      if (w) sessionStorage.setItem(WHERE_KEY, JSON.stringify(w));
      else sessionStorage.removeItem(WHERE_KEY);
    } catch {
      // optional
    }
  };

  useEffect(() => {
    if (!where) return;
    const ctrl = new AbortController();
    setPhase("loading");
    findShops(dish.cuisine, where, radius, ctrl.signal)
      .then((list) => {
        setShops(list);
        setPhase("done");
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        setPhase(err instanceof OsmBusyError ? "busy" : "error");
      });
    return () => ctrl.abort();
  }, [dish.cuisine, where, radius, attempt]);

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setNote("unsupported");
      return;
    }
    setNote(null);
    setPhase("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => choose({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: null }),
      () => {
        setNote("denied");
        setPhase("idle");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const searchArea = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = area.trim();
    if (!q) return;
    setNote(null);
    setPhase("locating");
    try {
      const place = await geocodeArea(q);
      if (place) choose({ ...place, label: q });
      else {
        setNote("notFound");
        setPhase("idle");
      }
    } catch (err) {
      setPhase(err instanceof OsmBusyError ? "busy" : "error");
    }
  };

  const km = radius / 1000;
  const visible = halalOnly ? shops.filter((s) => s.halal === "yes") : shops;
  const rows = showAll ? visible : visible.slice(0, PAGE);
  const widerRadius = RADII.find((r) => r > radius);
  const mapsFallback = (
    <a href={mapsSearchUrl(dish.name, where)} target="_blank" rel="noreferrer" className="btn-ghost">
      <MapPin size={18} /> {t.shops.tryMaps}
    </a>
  );

  return (
    <section className="container-page mt-16" aria-labelledby="nearby-shops">
      <div className="rounded-card border border-line bg-white p-5 sm:p-6">
        <h2 id="nearby-shops" className="text-2xl font-extrabold">
          {t.shops.title(cuisine)}
        </h2>
        <p className="mt-1 text-muted">{t.shops.sub}</p>

        {/* Where to search */}
        {where && phase !== "locating" ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <MapPin size={16} className="text-orange-ink" /> {t.shops.near(where.label ?? t.shops.yourLocation)}
            </span>
            <button type="button" onClick={() => choose(null)} className="font-semibold text-muted underline underline-offset-4 hover:text-ink">
              {t.shops.change}
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <button type="button" onClick={locate} disabled={phase === "locating"} className="btn-primary">
              <LocateFixed size={18} /> {phase === "locating" ? t.shops.locating : t.shops.useLocation}
            </button>
            <form onSubmit={searchArea} className="flex flex-1 gap-2">
              <div className="min-w-0 flex-1">
                <label htmlFor="shops-area" className="block text-sm font-bold">
                  {t.shops.areaLabel}
                </label>
                <input
                  id="shops-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder={t.shops.areaPlaceholder}
                  className="mt-1.5 h-12 w-full rounded-2xl border-2 border-line bg-white px-4 font-medium focus:border-orange focus:outline-none"
                />
              </div>
              <button type="submit" disabled={phase === "locating"} className="btn-ghost self-end px-4!" aria-label={t.shops.search}>
                <Search size={18} />
              </button>
            </form>
          </div>
        )}
        {note && (
          <p className="mt-2 text-sm text-tomato-ink" role="status">
            {note === "notFound" ? t.shops.notFound(area.trim()) : t.shops[note]}
          </p>
        )}

        {/* Results */}
        <div className="mt-5" aria-live="polite" aria-busy={phase === "loading"}>
          {phase === "loading" && (
            <div className="space-y-2">
              <p className="text-sm text-muted">{t.shops.loading}</p>
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-cream" />
              ))}
            </div>
          )}

          {(phase === "error" || phase === "busy") && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-tomato-ink">{phase === "busy" ? t.shops.busy : t.shops.error}</p>
              <button type="button" onClick={() => (where ? setAttempt((n) => n + 1) : setPhase("idle"))} className="btn-ghost">
                <RotateCw size={16} /> {t.shops.retry}
              </button>
              {mapsFallback}
            </div>
          )}

          {phase === "done" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold">{t.shops.count(visible.length, km)}</p>
                <button type="button" className="chip min-h-9!" aria-pressed={halalOnly} onClick={() => setHalalOnly((v) => !v)}>
                  {t.shops.halalOnly}
                </button>
              </div>

              {visible.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-line p-6 text-center">
                  <p className="font-semibold">{halalOnly && shops.length > 0 ? t.shops.emptyHalal : t.shops.empty(cuisine, km)}</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {widerRadius && (
                      <button type="button" onClick={() => setRadius(widerRadius)} className="btn-primary">
                        {t.shops.wider(widerRadius / 1000)}
                      </button>
                    )}
                    {mapsFallback}
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-160 text-left text-sm">
                      <thead>
                        <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                          <th scope="col" className="py-2 pr-3 font-semibold">{t.shops.colShop}</th>
                          <th scope="col" className="py-2 pr-3 font-semibold">{t.shops.colDistance}</th>
                          <th scope="col" className="py-2 pr-3 font-semibold">{t.shops.colHalal}</th>
                          <th scope="col" className="py-2 pr-3 font-semibold">{t.shops.colHours}</th>
                          <th scope="col" className="py-2 font-semibold"><span className="sr-only">{t.shops.colGo}</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((s) => (
                          <tr key={s.id} className="border-b border-line last:border-0">
                            <td className="py-3 pr-3">
                              <p className="font-bold">{s.name}</p>
                              {s.cuisines.length > 0 && <p className="text-xs text-muted">{s.cuisines.slice(0, 3).map(prettyCuisine).join(" · ")}</p>}
                            </td>
                            <td className="whitespace-nowrap py-3 pr-3 font-semibold">{formatDistance(s.distanceKm)}</td>
                            <td className="py-3 pr-3">
                              {s.halal === "yes" && <span className="rounded-full bg-avocado/15 px-2 py-0.5 text-xs font-bold text-avocado-deep">{t.shops.halalYes}</span>}
                              {s.halal === "no" && <span className="text-xs font-semibold text-tomato-ink">{t.shops.halalNo}</span>}
                              {s.halal === "unknown" && <span className="text-xs text-muted">{t.shops.unknown}</span>}
                            </td>
                            <td className="max-w-56 py-3 pr-3">
                              {s.hours ? <span className="line-clamp-2 text-xs" title={s.hours}>{s.hours}</span> : <span className="text-xs text-muted">{t.shops.unknown}</span>}
                            </td>
                            <td className="py-3 text-right">
                              <a
                                href={mapsSearchUrl(s.name, { lat: s.lat, lng: s.lng })}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={t.shops.directionsTo(s.name)}
                                className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-bold hover:border-[#e2d3c0]"
                              >
                                <Navigation size={13} /> {t.shops.colGo}
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {!showAll && visible.length > PAGE && (
                      <button type="button" onClick={() => setShowAll(true)} className="btn-ghost">
                        {t.shops.showAll(visible.length)}
                      </button>
                    )}
                    {widerRadius && (
                      <button type="button" onClick={() => setRadius(widerRadius)} className="btn-ghost">
                        {t.shops.wider(widerRadius / 1000)}
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        <p className="mt-5 text-xs text-muted">
          {t.shops.note}{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2 hover:text-ink">
            © OpenStreetMap contributors
          </a>
        </p>
      </div>
    </section>
  );
}
