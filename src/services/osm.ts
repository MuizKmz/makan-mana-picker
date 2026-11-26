import type { Cuisine } from "../types/food";
import { buildShopQuery, parseShops, type LatLng, type OverpassElement, type Shop } from "../lib/osm";

/**
 * Free OpenStreetMap services, called straight from the browser (no key, no server).
 * Both are run by volunteers with fair-use rules, so results are cached for the session
 * and nothing is requested until the user asks.
 */
/** Public Overpass servers, tried in order: the main one is often at capacity. */
const OVERPASS_URLS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const OVERPASS_TIMEOUT_MS = 25000;
const BUSY = new Set([429, 502, 503, 504]);
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

export class OsmBusyError extends Error {}

function cached<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function remember(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked: caching is optional
  }
}

/** Food places of this cuisine within `radiusM` metres, nearest first. */
export async function findShops(cuisine: Cuisine, center: LatLng, radiusM: number, signal?: AbortSignal): Promise<Shop[]> {
  // Round the position (~100 m) so small GPS jitter reuses the cache.
  const key = `osm:shops:${cuisine}:${center.lat.toFixed(3)},${center.lng.toFixed(3)}:${radiusM}`;
  const hit = cached<Shop[]>(key);
  if (hit) return hit;

  // Only a ~100 m rounded position leaves the browser; distances use the exact one.
  const rounded = { lat: Number(center.lat.toFixed(3)), lng: Number(center.lng.toFixed(3)) };
  const body = new URLSearchParams({ data: buildShopQuery(cuisine, rounded, radiusM) });
  const json = await queryOverpass(body, signal);
  const shops = parseShops(json.elements ?? [], center);
  remember(key, shops);
  return shops;
}

/** Tries each server in turn when one is busy or slow. Other errors stop straight away. */
async function queryOverpass(body: URLSearchParams, signal?: AbortSignal): Promise<{ elements?: OverpassElement[] }> {
  let lastError: Error = new OsmBusyError("No Overpass server answered");
  for (const url of OVERPASS_URLS) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), OVERPASS_TIMEOUT_MS);
    const stop = () => ctrl.abort();
    signal?.addEventListener("abort", stop);
    try {
      const res = await fetch(url, { method: "POST", body, signal: ctrl.signal });
      if (BUSY.has(res.status)) {
        lastError = new OsmBusyError(`Overpass ${res.status}`);
        continue;
      }
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      return (await res.json()) as { elements?: OverpassElement[] };
    } catch (err) {
      if (signal?.aborted) throw err;
      // Our own timeout or a network failure: try the next server.
      if (ctrl.signal.aborted || err instanceof TypeError) {
        lastError = new OsmBusyError(`Overpass unreachable: ${url}`);
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
    }
  }
  throw lastError;
}

/** Position of a typed place name in Malaysia, or null when nothing matches. */
export async function geocodeArea(query: string, signal?: AbortSignal): Promise<LatLng | null> {
  const q = query.trim();
  const key = `osm:geo:${q.toLowerCase()}`;
  const hit = cached<LatLng | null>(key);
  if (hit) return hit;

  const params = new URLSearchParams({ q, format: "jsonv2", limit: "1", countrycodes: "my" });
  const res = await fetch(`${NOMINATIM_URL}?${params}`, { signal });
  if (res.status === 429) throw new OsmBusyError("Nominatim 429");
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);

  const [first] = (await res.json()) as { lat: string; lon: string }[];
  if (!first) return null;
  const place = { lat: Number(first.lat), lng: Number(first.lon) };
  remember(key, place);
  return place;
}
