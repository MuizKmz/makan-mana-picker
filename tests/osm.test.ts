import { describe, expect, it } from "vitest";
import { buildShopQuery, distanceKm, formatDistance, OSM_CUISINES, parseShops, prettyCuisine, type OverpassElement } from "../src/lib/osm";
import { CUISINES } from "../src/constants/labels";

const jb = { lat: 1.4927, lng: 103.7414 };

describe("OSM_CUISINES", () => {
  it("maps every cuisine to at least one OSM value", () => {
    for (const c of CUISINES) expect(OSM_CUISINES[c].length, c).toBeGreaterThan(0);
  });

  it("only uses values that are safe inside the query regex", () => {
    for (const values of Object.values(OSM_CUISINES)) for (const v of values) expect(v).toMatch(/^[a-z_-]+$/);
  });
});

describe("buildShopQuery", () => {
  it("searches named food places of the cuisine around the point", () => {
    const q = buildShopQuery("western", jb, 3000);
    expect(q).toContain("around:3000,1.49270,103.74140");
    expect(q).toContain('["name"]');
    expect(q).toContain("restaurant|fast_food|cafe|food_court");
    expect(q).toContain("western|steak_house|burger|american");
    expect(q).toContain("out center tags");
  });
});

describe("distanceKm", () => {
  it("is zero for the same point", () => {
    expect(distanceKm(jb, jb)).toBe(0);
  });

  it("measures JB to KL as roughly 300 km", () => {
    const d = distanceKm(jb, { lat: 3.139, lng: 101.6869 });
    expect(d).toBeGreaterThan(280);
    expect(d).toBeLessThan(320);
  });
});

describe("parseShops", () => {
  const els: OverpassElement[] = [
    { type: "node", id: 1, lat: 1.51, lon: 103.75, tags: { name: "Far Cafe", cuisine: "western;burger", "diet:halal": "only" } },
    { type: "way", id: 2, center: { lat: 1.4935, lon: 103.7414 }, tags: { name: " Near Grill ", cuisine: "steak_house", "diet:halal": "no", opening_hours: "Mo-Su 11:00-23:00" } },
    { type: "node", id: 3, lat: 1.5, lon: 103.74, tags: { cuisine: "western" } },
    { type: "relation", id: 4, tags: { name: "No position" } },
  ];
  const shops = parseShops(els, jb);

  it("skips places without a name or position", () => {
    expect(shops.map((s) => s.id)).toEqual(["way/2", "node/1"]);
  });

  it("sorts nearest first and uses the centre of ways", () => {
    expect(shops[0].name).toBe("Near Grill");
    expect(shops[0].distanceKm).toBeLessThan(shops[1].distanceKm);
  });

  it("reads halal, cuisines and opening hours", () => {
    expect(shops[1].halal).toBe("yes");
    expect(shops[1].cuisines).toEqual(["western", "burger"]);
    expect(shops[1].hours).toBeNull();
    expect(shops[0].halal).toBe("no");
    expect(shops[0].hours).toBe("Mo-Su 11:00-23:00");
  });

  it("treats a missing halal tag as unknown", () => {
    const [s] = parseShops([{ type: "node", id: 9, lat: 1.49, lon: 103.74, tags: { name: "Kedai" } }], jb);
    expect(s.halal).toBe("unknown");
  });
});

describe("formatting", () => {
  it("shows metres under 1 km and km above", () => {
    expect(formatDistance(0.444)).toBe("440 m");
    expect(formatDistance(0.001)).toBe("10 m");
    expect(formatDistance(2.345)).toBe("2.3 km");
  });

  it("prettifies OSM cuisine values", () => {
    expect(prettyCuisine("fish_and_chips")).toBe("Fish and chips");
  });
});
