# Makan Mana? logo kit

**Makan Mana?** ("where do we eat?") is a food-suggestion website. Its logo is a chunky cowboy food ranger who shrugs with a spoon in his right hand and a fork in his left, the Malaysian way. He's giving the answer every group chat gives: *"mana-mana pun boleh"* (anywhere's fine). The site is the friend who finally decides.

![overview](makan-mana-kit-overview.png)

## Folders

| Folder | What's inside |
|---|---|
| `svg/` | Master vector files. All letters are outlined paths, so no font is needed. |
| `png/` | Transparent PNGs of every SVG at two widths, for example `-1200w` and `-2400w`. |
| `web/` | `favicon.ico` (16/32/48), `favicon.svg` (switches colour in dark mode), favicon PNGs, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `maskable-512.png`, `site.webmanifest`, `head-snippet.html` |
| `concepts/` | Working files from the concept round, kept for reference |
| `source/` | The scripts that drew the mascot and set the wordmark, plus the font licence |

### Logo versions

| File | Use it for |
|---|---|
| `makan-mana-logo-side` | **Main logo.** The cowboy next to "Makan / Mana?". Use it in headers, posters and anywhere with room. |
| `makan-mana-logo-line` | One line of text. Use it in narrow headers and footers. |
| `makan-mana-logo-stacked` | The cowboy above the name. Use it in square spaces, stickers and social posts. |
| `makan-mana-mascot` | The cowboy alone. Use it for avatars, the app icon artwork and illustrations. |
| `makan-mana-wordmark` | "Makan Mana?" alone, for when the cowboy is already on the page. |
| `makan-mana-icon-small` | Head and hat with the face. Use it at 24–64 px. |
| `makan-mana-icon-tiny` | Head and hat without the face. Use it at 16–24 px; it's the favicon source. |
| `makan-mana-app-icon` | Rounded dark tile (`-square` and `-maskable` are the iOS and Android versions). |

Each logo comes in four colour versions:

- *(no suffix)*: full colour on light backgrounds
- `-dark`: full colour on dark backgrounds
- `-black`: one colour
- `-white`: one colour, reversed

## Colours

| Name | HEX | RGB | Print (approx.) | Role |
|---|---|---|---|---|
| Ink | `#111111` | 17 17 17 | C60 M40 Y40 K100 (rich black) | The cowboy and the letters |
| Paper | `#F5F5F5` | 245 245 245 | C2 M1 Y1 K0 | Light backgrounds, and ink on dark backgrounds |
| Orange | `#FE8500` | 254 133 0 | C0 M55 Y100 K0 · nearest Pantone 151 C | **Small accent only**: the "?" and the neckerchief |

Orange stays small. Never use it for the whole cowboy, the letters or a large background.

## Type

- **Logo:** [Cherry Bomb One](https://fonts.google.com/specimen/Cherry+Bomb+One) by Satsuyako, SIL Open Font License 1.1 (`source/CherryBombOne-OFL.txt`). The font's own kerning is kept. The word space is tightened to 0.21 em, and the "?" is tilted 14° and lifted so it hops like the shrug.
- **Website:** use Cherry Bomb One for big headings only. Body text needs a plain, readable sans.

## Rules

- **Clear space:** keep at least ⅛ of the logo's height empty on every side.
- **Minimum sizes:** full cowboy 48 px tall. Side logo 40 px tall. Line logo 28 px tall. Below 48 px, switch to `icon-small` or `icon-tiny`.
- **Backgrounds:** use the colour version on white or Paper, and `-dark` on `#111111` or other deep colours. On photos, use `-white` or `-black` over a calm area.
- **Don't:**
  - stretch, rotate or outline the logo, or add shadows or gradients;
  - retype the name in another font;
  - turn the "?" black in the colour version;
  - recolour the cowboy;
  - move the "?" away from "Mana".

## Using it on the website

1. Copy everything in `web/` to the site root.
2. Paste `web/head-snippet.html` into the `<head>`.
3. `favicon.svg` switches to the light colour by itself when the browser is in dark mode.

## Notes

- Construction: the cowboy is built only from circle arcs and straight lines, with 4-unit white gaps separating the parts, in the style of the "Food Ritual" reference. The brim is a thin middle that flares into sharp upturned tips.
- Before the website launches publicly, check for trademark conflicts (search MyIPO and do a reverse image search).
- The scripts in `source/` are a record of how the files were made. Their file paths point at a temporary folder, so update them before re-running.
