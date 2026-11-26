import type { Cuisine } from "../types/food";

/**
 * OpenStreetMap helpers with no network calls (those live in services/osm.ts),
 * so everything here is easy to test.
 */

export type LatLng = { lat: number; lng: number };

export type HalalTag = "yes" | "no" | "unknown";

export interface Shop {
  /** OSM id, e.g. "node/123". */
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceKm: number;
  /** Raw OSM cuisine values, e.g. ["malaysian", "nasi_lemak"]. */
  cuisines: string[];
  halal: HalalTag;
  /** OSM opening_hours text as mapped, e.g. "Mo-Su 07:00-22:00". */
  hours: string | null;
}

/**
 * OSM `cuisine` values that count as each of our cuisines.
 * Malaysian shops are often tagged loosely ("malaysian"), so local cuisines share some values.
 */
export const OSM_CUISINES: Record<Cuisine, string[]> = {
  malay: ["malay", "malaysian", "nasi_lemak", "nasi_campur"],
  chinese: ["chinese", "cantonese", "hakka", "hokkien", "teochew", "hainanese", "dim_sum", "noodle"],
  mamak: ["mamak", "indian_muslim", "nasi_kandar", "indian", "malaysian"],
  peranakan: ["peranakan", "nyonya", "malaysian"],
  "east-malaysia": ["sarawakian", "sabahan", "malaysian"],
  western: ["western", "steak_house", "burger", "american"],
  thai: ["thai"],
  indonesian: ["indonesian", "padang"],
  vietnamese: ["vietnamese"],
  filipino: ["filipino"],
  burmese: ["burmese", "myanmar"],
  cambodian: ["cambodian", "khmer"],
  china: ["chinese", "sichuan", "hunan", "hot_pot", "dumpling"],
  taiwanese: ["taiwanese", "bubble_tea"],
  japanese: ["japanese", "sushi", "ramen"],
  korean: ["korean"],
  indian: ["indian", "south_indian", "north_indian", "banana_leaf"],
  pakistani: ["pakistani"],
  "sri-lankan": ["sri_lankan"],
  nepali: ["nepalese", "nepali"],
  "middle-eastern": ["arab", "arabic", "lebanese", "middle_eastern", "yemeni", "persian", "kebab"],
  turkish: ["turkish", "kebab"],
  italian: ["italian", "pizza", "pasta"],
  french: ["french", "crepe"],
  spanish: ["spanish", "tapas"],
  greek: ["greek"],
  british: ["british", "fish_and_chips"],
  german: ["german"],
  "east-european": ["russian", "polish", "ukrainian", "georgian"],
  american: ["american", "burger", "steak_house", "barbecue"],
  mexican: ["mexican", "tex-mex", "tacos"],
  "south-american": ["brazilian", "peruvian", "argentinian", "latin_american"],
  caribbean: ["caribbean", "jamaican"],
  african: ["african", "ethiopian", "moroccan", "nigerian"],
  oceanian: ["australian"],
  "fast-food": ["burger", "chicken", "fried_chicken", "pizza", "sandwich"],
};

/** Overpass QL query: named food places within `radiusM` metres whose cuisine matches. */
export function buildShopQuery(cuisine: Cuisine, center: LatLng, radiusM: number): string {
  const values = OSM_CUISINES[cuisine].join("|");
  // cuisine can hold several values ("malaysian;indian"), so match any one of them.
  const cuisineMatch = `["cuisine"~"(^|;) *(${values}) *(;|$)",i]`;
  const where = `(around:${Math.round(radiusM)},${center.lat.toFixed(5)},${center.lng.toFixed(5)})`;
  const places = `["amenity"~"^(restaurant|fast_food|cafe|food_court)$"]["name"]`;
  return `[out:json][timeout:20];nwr${where}${places}${cuisineMatch};out center tags;`;
}

/** Straight-line distance in km (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function halalTag(tags: Record<string, string>): HalalTag {
  const v = (tags["diet:halal"] ?? "").toLowerCase();
  if (v === "yes" || v === "only") return "yes";
  if (v === "no") return "no";
  return "unknown";
}

/** Turns Overpass results into shops, nearest first. Places without a name or position are skipped. */
export function parseShops(elements: OverpassElement[], center: LatLng): Shop[] {
  const shops: Shop[] = [];
  for (const el of elements) {
    const tags = el.tags ?? {};
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    const name = tags.name?.trim();
    if (!name || lat === undefined || lng === undefined) continue;
    shops.push({
      id: `${el.type}/${el.id}`,
      name,
      lat,
      lng,
      distanceKm: distanceKm(center, { lat, lng }),
      cuisines: (tags.cuisine ?? "").split(";").map((c) => c.trim()).filter(Boolean),
      halal: halalTag(tags),
      hours: tags.opening_hours?.trim() || null,
    });
  }
  return shops.sort((a, b) => a.distanceKm - b.distanceKm);
}

/** "450 m" under 1 km, otherwise "1.2 km". */
export function formatDistance(km: number): string {
  return km < 1 ? `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m` : `${km.toFixed(1)} km`;
}

/** "fish_and_chips" -> "Fish and chips". */
export function prettyCuisine(value: string): string {
  const s = value.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
