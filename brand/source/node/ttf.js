// minimal TrueType reader: cmap(4/12), hmtx, loca/glyf (simple + composite) -> SVG paths (y down)
const fs = require('fs');
function readFont(file) {
  const b = fs.readFileSync(file);
  const u16 = o => b.readUInt16BE(o), i16 = o => b.readInt16BE(o), u32 = o => b.readUInt32BE(o);
  const numTables = u16(4), T = {};
  for (let i = 0; i < numTables; i++) {
    const o = 12 + i * 16;
    T[b.toString('ascii', o, o + 4)] = { off: u32(o + 8), len: u32(o + 12) };
  }
  const head = T.head.off, upm = u16(head + 18), locFmt = i16(head + 50);
  const numGlyphs = u16(T.maxp.off + 4);
  const hhea = T.hhea.off, ascender = i16(hhea + 4), descender = i16(hhea + 6), nHM = u16(hhea + 34);
  const adv = []; for (let g = 0; g < numGlyphs; g++) adv.push(u16(T.hmtx.off + 4 * Math.min(g, nHM - 1)));
  const loca = []; for (let g = 0; g <= numGlyphs; g++) loca.push(locFmt ? u32(T.loca.off + 4 * g) : u16(T.loca.off + 2 * g) * 2);
  // OS/2 metrics
  let xHeight = null, capHeight = null;
  if (T['OS/2']) { const v = u16(T['OS/2'].off); if (v >= 2) { xHeight = i16(T['OS/2'].off + 86); capHeight = i16(T['OS/2'].off + 88); } }
  // cmap
  const cmap = T.cmap.off, nSub = u16(cmap + 2); let map = {};
  for (let i = 0; i < nSub; i++) {
    const pid = u16(cmap + 4 + i * 8), eid = u16(cmap + 6 + i * 8), so = cmap + u32(cmap + 8 + i * 8);
    const fmt = u16(so);
    if (fmt === 4 && pid === 3) {
      const segX2 = u16(so + 6), ends = so + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ros = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const end = u16(ends + 2 * s), start = u16(starts + 2 * s), delta = i16(deltas + 2 * s), ro = u16(ros + 2 * s);
        for (let c = start; c <= end && c !== 0xFFFF; c++) {
          let g;
          if (ro === 0) g = (c + delta) & 0xFFFF; else { const go = ros + 2 * s + ro + 2 * (c - start); g = u16(go); if (g) g = (g + delta) & 0xFFFF; }
          if (!(c in map)) map[c] = g;
        }
      }
    } else if (fmt === 12) {
      const n = u32(so + 12);
      for (let k = 0; k < n; k++) { const sc = u32(so + 16 + 12 * k), ec = u32(so + 20 + 12 * k), sg = u32(so + 24 + 12 * k); for (let c = sc; c <= ec; c++) map[c] = sg + c - sc; }
    }
  }
  function glyphContours(g) {
    const o = T.glyf.off + loca[g], len = loca[g + 1] - loca[g];
    if (len === 0) return [];
    const nc = i16(o);
    if (nc >= 0) {
      const ends = []; for (let i = 0; i < nc; i++) ends.push(u16(o + 10 + 2 * i));
      const np = ends[nc - 1] + 1; let p = o + 10 + 2 * nc; const il = u16(p); p += 2 + il;
      const flags = []; while (flags.length < np) { const f = b[p++]; flags.push(f); if (f & 8) { let r = b[p++]; while (r--) flags.push(f); } }
      const xs = [], ys = []; let x = 0, y = 0;
      for (let i = 0; i < np; i++) { const f = flags[i]; if (f & 2) { const d = b[p++]; x += (f & 16) ? d : -d; } else if (!(f & 16)) { x += i16(p); p += 2; } xs.push(x); }
      for (let i = 0; i < np; i++) { const f = flags[i]; if (f & 4) { const d = b[p++]; y += (f & 32) ? d : -d; } else if (!(f & 32)) { y += i16(p); p += 2; } ys.push(y); }
      const cs = []; let s = 0;
      for (const e of ends) { const c = []; for (let i = s; i <= e; i++) c.push({ x: xs[i], y: ys[i], on: !!(flags[i] & 1) }); cs.push(c); s = e + 1; }
      return cs;
    }
    // composite
    let p = o + 10, out = [], more = true;
    while (more) {
      const f = u16(p), gi = u16(p + 2); p += 4; let dx, dy;
      if (f & 1) { dx = i16(p); dy = i16(p + 2); p += 4; } else { dx = b.readInt8(p); dy = b.readInt8(p + 1); p += 2; }
      let a = 1, bb = 0, c = 0, d = 1;
      if (f & 8) { a = d = i16(p) / 16384; p += 2; } else if (f & 0x40) { a = i16(p) / 16384; d = i16(p + 2) / 16384; p += 4; } else if (f & 0x80) { a = i16(p) / 16384; bb = i16(p + 2) / 16384; c = i16(p + 4) / 16384; d = i16(p + 6) / 16384; p += 8; }
      for (const cn of glyphContours(gi)) out.push(cn.map(q => ({ x: a * q.x + c * q.y + dx, y: bb * q.x + d * q.y + dy, on: q.on })));
      more = !!(f & 0x20);
    }
    return out;
  }
  return { upm, ascender, descender, xHeight, capHeight, map, adv, glyphContours };
}
function contoursToD(cs, ox, oy, s) {
  // y up (font) -> y down (svg): X = ox + x*s, Y = oy - y*s
  const P = q => [ox + q.x * s, oy - q.y * s];
  const f = v => (Math.round(v * 100) / 100).toString();
  let d = '';
  for (const c0 of cs) {
    if (!c0.length) continue;
    // start at an on-curve point
    let c = c0.slice(); let k = c.findIndex(q => q.on);
    if (k < 0) { const m = { x: (c[0].x + c[1].x) / 2, y: (c[0].y + c[1].y) / 2, on: true }; c.unshift(m); k = 0; }
    c = c.slice(k).concat(c.slice(0, k));
    let [sx, sy] = P(c[0]); d += `M${f(sx)} ${f(sy)}`;
    const n = c.length;
    for (let i = 1; i <= n; i++) {
      const q = c[i % n];
      if (q.on) { const [x, y] = P(q); d += `L${f(x)} ${f(y)}`; }
      else {
        const nx = c[(i + 1) % n];
        let ex, ey;
        if (nx.on) { [ex, ey] = P(nx); i++; } else { [ex, ey] = P({ x: (q.x + nx.x) / 2, y: (q.y + nx.y) / 2 }); }
        const [cx, cy] = P(q); d += `Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}`;
      }
    }
    d += 'Z';
  }
  return d;
}
module.exports = { readFont, contoursToD };
if (require.main === module) {
  const [, , file, text, sizeArg, trackArg, kernArg] = process.argv;
  const F = readFont(file);
  const size = parseFloat(sizeArg || '100');           // font size (em) in svg units
  const s = size / F.upm, track = parseFloat(trackArg || '0');
  const kern = kernArg ? JSON.parse(kernArg) : {};     // {"ka": -20, ...} in font units
  let x = 0, d = '', parts = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], g = F.map[ch.codePointAt(0)] || 0;
    if (i > 0) { const pair = text[i - 1] + ch; if (pair in kern) x += kern[pair] * s; }
    const cs = F.glyphContours(g);
    const gd = contoursToD(cs, x, 0, s);
    d += gd; parts.push({ ch, x, adv: F.adv[g] * s });
    x += F.adv[g] * s + track;
  }
  console.log(JSON.stringify({ upm: F.upm, ascender: F.ascender * s, descender: F.descender * s, xHeight: F.xHeight * s, capHeight: F.capHeight * s, width: x - track, d, parts }));
}
