import { describe, expect, it } from "vitest";
import { daysSince, instagramTagUrl, isStale, shopMapsUrl, sourcePlatform, tiktokSearchUrl } from "../src/lib/viral";
import type { ViralShop } from "../src/types/viral";

const shop: ViralShop = {
  id: "kedai-test",
  name: "Kedai Test",
  area: "Mount Austin, Johor Bahru",
  state: "Johor",
  dishes: ["nasi-lemak"],
  source: "https://www.tiktok.com/@someone/video/1",
  addedOn: "2026-06-01",
};

describe("viral helpers", () => {
  it("builds platform search links", () => {
    expect(tiktokSearchUrl("Nasi Lemak", "Johor")).toBe("https://www.tiktok.com/search?q=Nasi%20Lemak%20viral%20Johor");
    expect(instagramTagUrl("Char Kway Teow")).toBe("https://www.instagram.com/explore/tags/charkwayteow/");
  });

  it("links to the shop on Maps, preferring its own link", () => {
    expect(shopMapsUrl(shop)).toContain(encodeURIComponent("Kedai Test Mount Austin, Johor Bahru Johor"));
    expect(shopMapsUrl({ ...shop, maps: "https://maps.app.goo.gl/abc" })).toBe("https://maps.app.goo.gl/abc");
  });

  it("marks old listings as stale after about six months", () => {
    expect(daysSince("2026-06-01", new Date("2026-06-11T12:00:00"))).toBe(10);
    expect(isStale(shop, new Date("2026-08-01T00:00:00"))).toBe(false);
    expect(isStale(shop, new Date("2027-01-15T00:00:00"))).toBe(true);
  });

  it("names the source platform", () => {
    expect(sourcePlatform("https://vm.tiktok.com/abc")).toBe("TikTok");
    expect(sourcePlatform("https://www.instagram.com/reel/xyz")).toBe("Instagram");
    expect(sourcePlatform("https://youtu.be/123")).toBe("YouTube");
  });
});
