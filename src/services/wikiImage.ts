/**
 * Food photos come from Wikipedia page summaries (images hosted on Wikimedia Commons).
 * The REST endpoint allows cross-origin requests, so no backend or API key is needed.
 */
export interface WikiImage {
  /** 500px thumbnail: sharp enough for cards. */
  src: string;
  /** The thumbnail exactly as Wikipedia returned it, used if the 500px one fails. */
  fallback: string;
  pageUrl: string;
}

// v2: v1 stored 640px links, which Wikimedia no longer serves.
const CACHE_KEY = "makanmana:wiki-images:v2";
/** Wikimedia only serves certain thumbnail widths; 500 is one of them (250, 330, 500, 960, 1280). */
const WIDTH = 500;

// Drop the old cache so nobody keeps the broken 640px links.
try {
  localStorage.removeItem("makanmana:wiki-images:v1");
} catch {
  // storage blocked: nothing to clean
}
const memory = new Map<string, Promise<WikiImage | null>>();

function readCache(): Record<string, WikiImage | null> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function writeCache(title: string, value: WikiImage | null) {
  try {
    const cache = readCache();
    cache[title] = value;
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // storage full or blocked: the in-memory cache still works
  }
}

async function fetchImage(title: string): Promise<WikiImage | null> {
  const cached = readCache();
  if (title in cached) return cached[title];

  try {
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
    if (!res.ok) {
      writeCache(title, null);
      return null;
    }
    const json = await res.json();
    const thumb: string | undefined = json?.thumbnail?.source;
    if (!thumb) {
      writeCache(title, null);
      return null;
    }
    // Ask for a sharper thumbnail than the default, but only when the original is at least that wide.
    const original: number = json?.originalimage?.width ?? 0;
    const src = original >= WIDTH ? thumb.replace(/\/(\d+)px-/, `/${WIDTH}px-`) : thumb;
    const value: WikiImage = {
      src,
      fallback: thumb,
      pageUrl: json?.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${title}`,
    };
    writeCache(title, value);
    return value;
  } catch {
    // offline or blocked: don't cache, try again next time
    return null;
  }
}

export function getWikiImage(title: string): Promise<WikiImage | null> {
  let pending = memory.get(title);
  if (!pending) {
    pending = fetchImage(title);
    memory.set(title, pending);
  }
  return pending;
}
