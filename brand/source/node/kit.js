// builds every SVG of the Makan Mana? kit
const fs = require('fs'), path = require('path');
const { readFont } = require('./ttf.js');
const [, , FONT, FIN, KIT] = process.argv;
const F = readFont(FONT);
const M = JSON.parse(fs.readFileSync(FIN + '/mascot.json')), I = JSON.parse(fs.readFileSync(FIN + '/icon.json'));
const KERN = { Ma: -20, ak: -20, ka: -30, an: -10, na: -20 }, SPACE = 210;
const C = { ink: '#111111', paper: '#F5F5F5', orange: '#FE8500' };
const SCHEMES = {
  '': { ink: C.ink, accent: C.orange },            // full colour, light backgrounds
  '-dark': { ink: C.paper, accent: C.orange },      // full colour, dark backgrounds
  '-black': { ink: '#111111', accent: '#111111' },  // one colour
  '-white': { ink: '#FFFFFF', accent: '#FFFFFF' },  // one colour reversed
};
const f2 = v => (Math.round(v * 100) / 100).toString();

function glyphD(ch, map) {
  const cs = F.glyphContours(F.map[ch.codePointAt(0)] || 0);
  let d = '';
  for (const c0 of cs) {
    let c = c0.slice();
    const k = c.findIndex(q => q.on);
    c = c.slice(k).concat(c.slice(0, k));
    const [sx, sy] = map(c[0]);
    d += `M${f2(sx)} ${f2(sy)}`;
    const n = c.length;
    for (let i = 1; i <= n; i++) {
      const q = c[i % n];
      if (q.on) { const [x, y] = map(q); d += `L${f2(x)} ${f2(y)}`; }
      else {
        const nx = c[(i + 1) % n];
        let e;
        if (nx.on) { e = map(nx); i++; } else e = map({ x: (q.x + nx.x) / 2, y: (q.y + nx.y) / 2 });
        const [cx, cy] = map(q);
        d += `Q${f2(cx)} ${f2(cy)} ${f2(e[0])} ${f2(e[1])}`;
      }
    }
    d += 'Z';
  }
  return d;
}

// set a line of text; the '?' goes to the accent layer, optionally tilted (q = {rot, dy})
function setText(text, size, ox, base, q) {
  const s = size / F.upm;
  let x = ox, ink = '', acc = '', bb = [1e9, 1e9, -1e9, -1e9];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (i > 0 && (text[i - 1] + ch) in KERN) x += KERN[text[i - 1] + ch] * s;
    const g = F.map[ch.codePointAt(0)] || 0;
    if (ch !== ' ') {
      let map;
      if (ch === '?' && q) {
        const cxg = F.adv[g] / 2, cyg = 350, a = q.rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        map = p => {
          const lx = p.x - cxg, ly = p.y - cyg, rx = lx * ca + ly * sa, ry = -lx * sa + ly * ca;
          return [x + (cxg + rx) * s, base + (q.dy || 0) - (cyg + ry) * s];
        };
      } else map = p => [x + p.x * s, base - p.y * s];
      for (const c of F.glyphContours(g)) for (const p of c) {
        const [X, Y] = map(p);
        bb = [Math.min(bb[0], X), Math.min(bb[1], Y), Math.max(bb[2], X), Math.max(bb[3], Y)];
      }
      const d = glyphD(ch, map);
      if (ch === '?') acc += d; else ink += d;
    }
    x += (ch === ' ' ? SPACE : F.adv[g]) * s;
  }
  return { ink, acc, bb, end: x };
}

// layers: [d, role('ink'|'accent'), fillRule, transform]
function svgDoc(w, h, layers, title, scheme, bg) {
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f2(w)} ${f2(h)}" width="${Math.round(w)}" height="${Math.round(h)}" role="img" aria-labelledby="t">`, `<title id="t">${title}</title>`];
  if (bg) out.push(bg);
  for (const [d, role, rule, tf] of layers) if (d) out.push(`<path fill="${scheme[role]}" fill-rule="${rule}"${tf ? ` transform="${tf}"` : ''} d="${d}"/>`);
  out.push('</svg>');
  return out.join('\n') + '\n';
}
function emit(base, w, h, layers, title) {
  for (const [suf, sc] of Object.entries(SCHEMES)) fs.writeFileSync(path.join(KIT, 'svg', base + suf + '.svg'), svgDoc(w, h, layers, title, sc));
  console.log('svg', base, Math.round(w) + 'x' + Math.round(h));
}

fs.mkdirSync(path.join(KIT, 'svg'), { recursive: true });
fs.mkdirSync(path.join(KIT, 'web'), { recursive: true });
const mascot = tf => [[M.ink, 'ink', 'evenodd', tf], [M.accent, 'accent', 'evenodd', tf]];
const XH = F.xHeight / F.upm, CAP = 0.70, X0 = 246 + 26;
const Q_STACK = { rot: 14, dy: -6 }, Q_LINE = { rot: 14, dy: -10 };

// 1 mascot
emit('makan-mana-mascot', 256, 256, mascot(), 'Makan Mana? mascot');

// 2 side lockup: Makan / Mana?
{
  const xh = 0.25 * 256, size = xh / XH, capH = CAP * size, lead = xh * 0.42, blockH = 2 * capH + lead, top = 128 - blockH / 2 + 4;
  const b1 = top + capH, b2 = b1 + lead + capH;
  const t1 = setText('Makan', size, X0, b1), t2 = setText('Mana?', size, X0, b2, Q_STACK);
  emit('makan-mana-logo-side', Math.max(t1.bb[2], t2.bb[2]) + 12, 256,
    [...mascot(), [t1.ink + t2.ink, 'ink', 'nonzero'], [t2.acc, 'accent', 'nonzero']], 'Makan Mana? logo');
}

// 3 one-line lockup
{
  const size = 0.30 * 256 / XH, base = 128 + (0.30 * 256) / 2 + 6;
  const t = setText('Makan Mana?', size, X0 + 4, base, Q_LINE);
  emit('makan-mana-logo-line', t.bb[2] + 14, 256, [...mascot(), [t.ink, 'ink', 'nonzero'], [t.acc, 'accent', 'nonzero']], 'Makan Mana? logo');
}

// 4 stacked lockup (mascot over the name)
{
  const probe = setText('Makan Mana?', 100, 0, 0, Q_LINE), pw = probe.bb[2] - probe.bb[0], targetW = 320, size = 100 * targetW / pw;
  const t0 = setText('Makan Mana?', size, 0, 0, Q_LINE), asc = -t0.bb[1], desc = t0.bb[3], W = Math.max(256, targetW) + 28;
  const base = 228 + 24 + asc;
  const t = setText('Makan Mana?', size, (W - (t0.bb[2] - t0.bb[0])) / 2 - t0.bb[0], base, Q_LINE);
  emit('makan-mana-logo-stacked', W, base + desc + 16,
    [...mascot(`translate(${f2((W - 256) / 2)} 0)`), [t.ink, 'ink', 'nonzero'], [t.acc, 'accent', 'nonzero']], 'Makan Mana? logo');
}

// 5 wordmark alone
{
  const size = 200, p = 16, t0 = setText('Makan Mana?', size, 0, 0, Q_LINE);
  const t = setText('Makan Mana?', size, p - t0.bb[0], p - t0.bb[1], Q_LINE);
  emit('makan-mana-wordmark', t0.bb[2] - t0.bb[0] + 2 * p, t0.bb[3] - t0.bb[1] + 2 * p, [[t.ink, 'ink', 'nonzero'], [t.acc, 'accent', 'nonzero']], 'Makan Mana? wordmark');
}

// 6 small icons (head + hat) for 16-48 px
emit('makan-mana-icon-small', 256, 256, [[I.face, 'ink', 'evenodd']], 'Makan Mana? icon');
emit('makan-mana-icon-tiny', 256, 256, [[I.noface, 'ink', 'evenodd']], 'Makan Mana? favicon');

// 7 app icons: dark tile, cream mascot with the orange neckerchief
{
  const s = 0.80, o = 128 - 128 * s;
  fs.writeFileSync(path.join(KIT, 'svg', 'makan-mana-app-icon.svg'),
    svgDoc(256, 256, mascot(`translate(${f2(o)} ${f2(o + 4)}) scale(${s})`), 'Makan Mana? app icon', SCHEMES['-dark'], `<rect width="256" height="256" rx="56" fill="${C.ink}"/>`));
  const sm = 0.66, om = 128 - 128 * sm;   // maskable: full-bleed tile, mascot inside the 80 % safe zone
  fs.writeFileSync(path.join(KIT, 'svg', 'makan-mana-app-icon-maskable.svg'),
    svgDoc(256, 256, mascot(`translate(${f2(om)} ${f2(om + 4)}) scale(${sm})`), 'Makan Mana? app icon', SCHEMES['-dark'], `<rect width="256" height="256" fill="${C.ink}"/>`));
  console.log('svg app icons');
}

// 8 theme-aware favicon.svg (tiny head icon; flips to cream in dark browser themes)
fs.writeFileSync(path.join(KIT, 'web', 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">\n<style>path{fill:${C.ink}}@media (prefers-color-scheme:dark){path{fill:${C.paper}}}</style>\n<path fill-rule="evenodd" d="${I.noface}"/>\n</svg>\n`);
console.log('web favicon.svg');
