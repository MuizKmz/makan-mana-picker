// Checks data/dishes.json so a bad pull request fails CI instead of breaking the site.
// Run: node scripts/validate.mjs
import { readFileSync } from "node:fs";

const MEAL_TIMES = ["breakfast", "lunch", "teatime", "dinner", "supper"];
const PRICES = ["cheap", "mid", "pricey"];
const CATEGORIES = ["rice", "noodle", "bread", "meat", "soup", "salad", "snack", "dessert", "drink"];
// Keep in sync with REGION_CUISINES in src/constants/labels.ts
const CUISINES = [
  "malay", "chinese", "mamak", "peranakan", "east-malaysia", "western",
  "thai", "indonesian", "vietnamese", "filipino", "burmese", "cambodian",
  "china", "taiwanese", "japanese", "korean",
  "indian", "pakistani", "sri-lankan", "nepali",
  "middle-eastern", "turkish",
  "italian", "french", "spanish", "greek", "british", "german", "east-european",
  "american", "mexican", "south-american", "caribbean",
  "african", "oceanian", "fast-food",
];

const file = new URL("../src/data/dishes.json", import.meta.url);
const errors = [];
let dishes;

try {
  dishes = JSON.parse(readFileSync(file, "utf8"));
} catch (err) {
  console.error(`dishes.json is not valid JSON: ${err.message}`);
  process.exit(1);
}

if (!Array.isArray(dishes)) {
  console.error("dishes.json must be an array of dishes.");
  process.exit(1);
}

const seen = new Set();

dishes.forEach((d, i) => {
  const where = `dish #${i + 1} (${d?.id ?? "no id"})`;
  const fail = (msg) => errors.push(`${where}: ${msg}`);

  if (typeof d.id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id)) {
    fail('id must be lowercase-kebab-case, e.g. "nasi-lemak"');
  } else if (seen.has(d.id)) {
    fail("id is duplicated");
  } else {
    seen.add(d.id);
  }

  if (typeof d.name !== "string" || d.name.trim() === "") fail("name is required");
  if (typeof d.emoji !== "string" || d.emoji.trim() === "") fail("emoji is required");
  if (!CATEGORIES.includes(d.category)) fail(`category must be one of: ${CATEGORIES.join(", ")}`);
  if (!CUISINES.includes(d.cuisine)) fail(`cuisine must be one of: ${CUISINES.join(", ")}`);
  if (d.image !== null && (typeof d.image !== "string" || !/^(\/food\/[a-z0-9-]+\.(webp|jpe?g|png|avif)|https:\/\/.+)$/.test(d.image))) {
    fail('image must be null, a file like "/food/nasi-lemak.webp", or an https URL');
  }
  if (d.wiki !== null && (typeof d.wiki !== "string" || /\s/.test(d.wiki))) fail("wiki must be null or a Wikipedia title with underscores, e.g. \"Nasi_lemak\"");
  if (!PRICES.includes(d.price)) fail(`price must be one of: ${PRICES.join(", ")}`);
  if (
    d.priceMYR !== null &&
    !(Array.isArray(d.priceMYR) && d.priceMYR.length === 2 && d.priceMYR.every((n) => typeof n === "number" && n > 0 && n <= 1000) && d.priceMYR[0] <= d.priceMYR[1])
  ) {
    fail("priceMYR must be null or [min, max] in ringgit, e.g. [5, 9]");
  }
  if (typeof d.spicy !== "boolean") fail("spicy must be true or false");
  if (typeof d.halalOption !== "boolean") fail("halalOption must be true or false");

  if (!Array.isArray(d.mealTime) || d.mealTime.length === 0) {
    fail("mealTime must be a non-empty list");
  } else {
    d.mealTime
      .filter((m) => !MEAL_TIMES.includes(m))
      .forEach((m) => fail(`unknown mealTime "${m}" (use: ${MEAL_TIMES.join(", ")})`));
  }

  if (typeof d.description !== "string" || d.description.length < 10 || d.description.length > 120) {
    fail("description must be 10–120 characters");
  }
  if (typeof d.descriptionEn !== "string" || d.descriptionEn.length < 10 || d.descriptionEn.length > 120) {
    fail("descriptionEn (English) must be 10–120 characters");
  }
});

if (errors.length) {
  console.error(`Found ${errors.length} problem(s) in dishes.json:\n`);
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log(`dishes.json OK: ${dishes.length} dishes.`);

// ---------- viral-shops.json ----------
const STATES = [
  "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis",
  "Pulau Pinang", "Sabah", "Sarawak", "Selangor", "Terengganu", "Kuala Lumpur", "Putrajaya", "Labuan",
];
const SOURCE_HOSTS = ["tiktok.com", "instagram.com", "youtube.com", "youtu.be", "facebook.com", "fb.watch", "threads.net", "x.com", "twitter.com"];
const dishIds = new Set(dishes.map((d) => d.id));

let shops;
try {
  shops = JSON.parse(readFileSync(new URL("../src/data/viral-shops.json", import.meta.url), "utf8"));
} catch (err) {
  console.error(`viral-shops.json is not valid JSON: ${err.message}`);
  process.exit(1);
}
if (!Array.isArray(shops)) {
  console.error("viral-shops.json must be an array.");
  process.exit(1);
}

const shopErrors = [];
const shopIds = new Set();
const today = new Date().toISOString().slice(0, 10);
const isHttpsOn = (url, hosts) => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "").replace(/^vm\./, "");
    return u.protocol === "https:" && hosts.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
};

shops.forEach((s, i) => {
  const where = `viral shop #${i + 1} (${s?.id ?? "no id"})`;
  const fail = (msg) => shopErrors.push(`${where}: ${msg}`);
  if (typeof s.id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.id)) fail("id must be lowercase-kebab-case");
  else if (shopIds.has(s.id)) fail("id is duplicated");
  else shopIds.add(s.id);
  if (typeof s.name !== "string" || !s.name.trim()) fail("name is required");
  if (typeof s.area !== "string" || !s.area.trim()) fail("area is required");
  if (!STATES.includes(s.state)) fail(`state must be one of: ${STATES.join(", ")}`);
  if (!Array.isArray(s.dishes)) fail("dishes must be a list of dish ids (can be empty)");
  else s.dishes.filter((id) => !dishIds.has(id)).forEach((id) => fail(`unknown dish id "${id}"`));
  if (!isHttpsOn(s.source, SOURCE_HOSTS)) fail(`source must be an https link to the post on ${SOURCE_HOSTS.join(", ")}`);
  if (s.maps !== undefined && !isHttpsOn(s.maps, ["google.com", "maps.app.goo.gl", "goo.gl"])) fail("maps must be an https Google Maps link");
  if (typeof s.addedOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s.addedOn) || Number.isNaN(Date.parse(s.addedOn))) fail("addedOn must be a date like 2026-11-26");
  else if (s.addedOn > today) fail("addedOn can't be in the future");
  for (const key of ["note", "noteEn"]) {
    if (s[key] !== undefined && (typeof s[key] !== "string" || s[key].length > 140)) fail(`${key} must be text up to 140 characters`);
  }
});

if (shopErrors.length) {
  console.error(`Found ${shopErrors.length} problem(s) in viral-shops.json:\n`);
  shopErrors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}
console.log(`viral-shops.json OK: ${shops.length} shops.`);
