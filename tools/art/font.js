// Reads a pixel font file (.ttf) and gives its letters as exact pixels: no browser, no soft edges. Used by tools/bake-art.js only.
const fs = require('fs');
module.exports = (file, unit) => {   // unit = font units per pixel of the letter
  const d = fs.readFileSync(file), T = {};
  for (let i = 0; i < d.readUInt16BE(4); i++) T[d.toString('latin1', 12 + i * 16, 16 + i * 16)] = d.readUInt32BE(20 + i * 16);
  const long = d.readInt16BE(T.head + 50), wide = d.readUInt16BE(T.hhea + 34), loca = (g) => long ? d.readUInt32BE(T.loca + g * 4) : d.readUInt16BE(T.loca + g * 2) * 2;
  let sub = 0;
  for (let i = 0; i < d.readUInt16BE(T.cmap + 2); i++) { const o = T.cmap + d.readUInt32BE(T.cmap + 8 + i * 8); if (d.readUInt16BE(o) === 4) sub = o; }
  const n = d.readUInt16BE(sub + 6), glyphOf = (c) => {
    for (let i = 0; i < n; i += 2) if (c <= d.readUInt16BE(sub + 14 + i)) {
      const from = d.readUInt16BE(sub + 16 + n + i), add = d.readUInt16BE(sub + 16 + n * 2 + i), at = sub + 16 + n * 3 + i, off = d.readUInt16BE(at);
      if (c < from) return 0;
      const g = off ? d.readUInt16BE(at + off + (c - from) * 2) : c;
      return g && (g + add) & 65535;
    }
    return 0;
  };
  // the outline as closed loops of [x, y]; pixel fonts only have straight lines
  const loops = (g) => {
    if (loca(g) === loca(g + 1)) return [];
    let p = T.glyf + loca(g); const count = d.readInt16BE(p); p += 10;
    if (count < 0) {   // built from other letters
      const out = []; let f;
      do {
        f = d.readUInt16BE(p); const part = d.readUInt16BE(p + 2);
        if (f & 0xc8 || !(f & 2)) throw new Error('letter part with a scale or point match: ' + file);
        const [x, y] = f & 1 ? [d.readInt16BE(p + 4), d.readInt16BE(p + 6)] : [d.readInt8(p + 4), d.readInt8(p + 5)];
        p += f & 1 ? 8 : 6;
        for (const l of loops(part)) out.push(l.map(([a, b]) => [a + x, b + y]));
      } while (f & 32);
      return out;
    }
    const ends = Array.from({ length: count }, (_, i) => d.readUInt16BE(p + i * 2)), total = ends[count - 1] + 1, flags = [];
    p += count * 2; p += 2 + d.readUInt16BE(p);
    while (flags.length < total) { const f = d[p++]; flags.push(f); if (f & 8) for (let r = d[p++]; r > 0; r--) flags.push(f); }
    const axis = (small, same) => { let v = 0; return flags.map((f) => { if (f & small) v += f & same ? d[p++] : -d[p++]; else if (!(f & same)) { v += d.readInt16BE(p); p += 2; } return v; }); };
    const xs = axis(2, 16), ys = axis(4, 32);
    return ends.map((e, i) => { const s = i ? ends[i - 1] + 1 : 0; return xs.slice(s, e + 1).map((x, j) => [x, ys[s + j]]); });
  };
  const inside = (ls, x, y) => { let w = 0; for (const l of ls) l.forEach(([x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length]; if ((y0 <= y) !== (y1 <= y) && x0 + (y - y0) / (y1 - y0) * (x1 - x0) > x) w += y1 > y0 ? 1 : -1; }); return w !== 0; };
  // one letter: which pixels are on (y counts up from the line the letters stand on) and how far the next letter is
  return (ch) => {
    const g = glyphOf(ch.charCodeAt(0)), ls = loops(g), on = [], adv = d.readUInt16BE(T.hmtx + Math.min(g, wide - 1) * 4) / unit;
    if (!g) throw new Error(file + ' has no ' + ch);
    if (adv % 1) throw new Error(`${file}: ${ch} is ${adv} pixels wide`);
    const pts = ls.flat(), lo = (k) => Math.floor(Math.min(...pts.map((q) => q[k])) / unit), hi = (k) => Math.ceil(Math.max(...pts.map((q) => q[k])) / unit);
    if (pts.length) for (let y = lo(1); y < hi(1); y++) for (let x = lo(0); x < hi(0); x++) {
      const hit = [0.1, 0.5, 0.9].flatMap((a) => [0.1, 0.5, 0.9].map((b) => inside(ls, (x + a) * unit, (y + b) * unit)));
      if (hit.some((v) => v !== hit[4])) throw new Error(`${file}: ${ch} is off the pixel grid at ${x},${y}`);
      if (hit[4]) on.push([x, y]);
    }
    return { on, adv };
  };
};
