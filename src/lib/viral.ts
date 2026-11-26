import type { ViralShop } from "../types/viral";

/** After this many days a listing is shown as "may not be viral anymore". */
export const STALE_AFTER_DAYS = 180;

/** Links that open the live, real conversation on each platform. We never copy their content. */
export function tiktokSearchUrl(what: string, area?: string | null) {
  const q = [what, "viral", area].filter(Boolean).join(" ");
  return `https://www.tiktok.com/search?q=${encodeURIComponent(q)}`;
}

export function instagramTagUrl(what: string) {
  // Instagram hashtags: letters and numbers only, no spaces ("Nasi Lemak" -> "nasilemak").
  const tag = what.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");
  return `https://www.instagram.com/explore/tags/${encodeURIComponent(tag)}/`;
}

export function viralMapsUrl(what: string, area?: string | null) {
  const q = [what, "viral", area].filter(Boolean).join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Google Maps link for a listed shop: its own link if given, otherwise a search for name + area. */
export function shopMapsUrl(shop: ViralShop) {
  if (shop.maps) return shop.maps;
  const q = `${shop.name} ${shop.area} ${shop.state}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function daysSince(isoDate: string, now: Date = new Date()) {
  const then = new Date(`${isoDate}T00:00:00`);
  return Math.floor((now.getTime() - then.getTime()) / 86_400_000);
}

export function isStale(shop: ViralShop, now: Date = new Date()) {
  return daysSince(shop.addedOn, now) > STALE_AFTER_DAYS;
}

/** Which platform the source video is on, for the button label. */
export function sourcePlatform(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, "");
  if (host.endsWith("tiktok.com")) return "TikTok";
  if (host.endsWith("instagram.com")) return "Instagram";
  if (host.endsWith("youtube.com") || host === "youtu.be") return "YouTube";
  if (host.endsWith("facebook.com") || host === "fb.watch") return "Facebook";
  if (host.endsWith("threads.net")) return "Threads";
  if (host === "x.com" || host.endsWith("twitter.com")) return "X";
  return host;
}
