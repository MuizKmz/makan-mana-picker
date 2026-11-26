# Contributing

Terima kasih! The easiest way to help is to add a dish.

## Add a dish

1. Fork the repo and create a branch, e.g. `add-nasi-tomato`.
2. Add your dish to the end of `src/data/dishes.json`, following the format in the README.
3. For `wiki`, find the dish on English Wikipedia and copy the page title from the URL (e.g. `https://en.wikipedia.org/wiki/Nasi_lemak` gives `Nasi_lemak`). Use `null` if there's no page with a good photo.
4. Run the checks:
   ```bash
   npm run validate
   npm test
   ```
5. Open a pull request. Mention which state or region the dish is from if it's a local speciality.

## Guidelines

- One dish per entry. Variants (roti telur, roti bawang) belong in the main dish's description.
- Write `description` in Malay and `descriptionEn` in English, short and friendly (10–120 characters each).
- Set `halalOption` to `true` only if a halal version is easy to find in Malaysia.
- `price` is relative: `cheap` for street food and stalls, `mid` for casual restaurants, `pricey` for sit-down or special-occasion food.
- `cuisine` must be one of the cuisines in `REGION_CUISINES` (`src/constants/labels.ts`). Adding a new cuisine means adding it there, to `scripts/validate.mjs`, and a label in both `src/i18n/ms.ts` and `src/i18n/en.ts`.

## Add a viral shop

Know a shop that's going viral? Add it to `src/data/viral-shops.json`:

```json
{
  "id": "nasi-lemak-contoh-mount-austin",
  "name": "Nasi Lemak Contoh",
  "area": "Mount Austin, Johor Bahru",
  "state": "Johor",
  "dishes": ["nasi-lemak"],
  "source": "https://www.tiktok.com/@someone/video/1234567890",
  "maps": "https://maps.app.goo.gl/xxxx",
  "addedOn": "2026-11-26",
  "note": "Sambal sotong dia paling laku. Datang awal, beratur panjang.",
  "noteEn": "The squid sambal sells out first. Come early, the queue is long."
}
```

Rules, so the list stays honest:

- **It must be a real, open shop** that you know exists.
- **`source` is required**: a link to the TikTok, Instagram, YouTube, Facebook, Threads or X post that made it viral. No source, no listing.
- `state` is one of the 16 Malaysian states and federal territories (see `src/types/viral.ts`).
- `dishes` uses ids from `dishes.json`. Add the dish first if it's missing, or leave the list empty.
- `maps`, `note` and `noteEn` are optional. Notes are up to 140 characters; keep them factual.
- **If you own or work at the shop, say so in your pull request.** Paid promotions are fine to list only if the source post is public.
- Listings older than about six months show "may not be viral anymore". If a shop has closed, open a PR to remove it.

`npm run validate` checks every rule above.

## Code changes

- Never hardcode interface text in components. Add the key to both `src/i18n/ms.ts` and `src/i18n/en.ts`, then use `useT()`.
- Logic lives in `src/lib/` as pure functions. If you change `picker.ts` or `smartSearch.ts`, add or update a test in `tests/`.
- Run `npm run build` before opening a PR; it type-checks everything.
- Never put API keys in frontend code or in `VITE_` environment variables.
