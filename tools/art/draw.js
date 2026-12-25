// Pixel drawing tools: shapes with height, lit from the top left, on one shared palette. Used by tools/bake-art.js only.
const RAMP = {
  blue: ['#1c2d52', '#2a4a80', '#3d6aa8', '#6c9ccc'], red: ['#561d1a', '#852d24', '#ac4430', '#d06c4a'], gold: ['#6a4414', '#a06e22', '#d09c38', '#f2d27a'],
  bronze: ['#4e2c18', '#7c4c26', '#a87238', '#d4a662'], skin: ['#7a4630', '#a86c48', '#cc9468', '#e6bc92'], wood: ['#38241a', '#5a3a26', '#7c5636', '#a07a50'],
  stone: ['#5a4632', '#78614a', '#927a59', '#a9916b'], steel: ['#4c4a50', '#78767a', '#a8a49c', '#dcd6c6'], linen: ['#7a6a50', '#a89672', '#cfc09a', '#ece2c4'], marble: ['#7e6a4c', '#a8946e', '#cbb88f', '#e8dcbc'], hair: ['#24160f', '#3a2418', '#52341f', '#6e4a2c'],
  green: ['#2c3a1c', '#46582a', '#66783a', '#94a45a'], fur: ['#3a2c24', '#5c4838', '#86705a', '#b8a488'],
};
const FLOOR = ['#5a4632', '#78614a', '#927a59', '#a9916b', '#bba57c', '#cbb78e', '#d9c8a2'];
const OUT = '#2b1d1a', BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const cache = {}, rgb = (h) => cache[h] || (cache[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); }
  at(x, y) { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : (y * this.w + x) * 4; }
  set(x, y, col, alpha = 255) { const i = this.at(x, y); if (i >= 0) { const c = rgb(col); this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = alpha; } }
  dark(x, y, f) { const i = this.at(x, y), d = this.d; if (i >= 0) { d[i] *= f; d[i + 1] *= f * 0.97; d[i + 2] *= f * 0.98; } }
  rect(x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col); }
  // brightness 0..1 to a colour ramp, dithered between steps
  tone(x, y, v, ramp = FLOOR) { const t = clamp(v, 0, 0.999) * (ramp.length - 1), k = Math.floor(t); this.set(x, y, ramp[k + (t - k > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 * 0.7 + 0.15 ? 1 : 0)]); }
  map(rows, x, y, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) this.set(x + i, y + j, pal[ch]); })); }
  put(p, x, y) { for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const s = (j * p.w + i) * 4, t = this.at(x + i, y + j); if (t >= 0 && p.d[s + 3]) this.d.set(p.d.subarray(s, s + 4), t); } }
}

// ellipse, capsule, box: f(x, y) gives the height there, or -1
const E = (x, y, rx, ry, z, h, m) => ({ m, f: (a, b) => { const q = ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2; return q > 1 ? -1 : z + h * Math.sqrt(1 - q); } });
const C = (x0, y0, x1, y1, r, z, h, m) => ({ m, f: (a, b) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((a - x0) * dx + (b - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = ((a - x0 - t * dx) ** 2 + (b - y0 - t * dy) ** 2) / (r * r); return q > 1 ? -1 : z + h * Math.sqrt(1 - q); } });
const B = (x, y, hw, hh, z, h, m, bevel = 1.5) => ({ m, f: (a, b) => { const d = Math.min(hw - Math.abs(a - x), hh - Math.abs(b - y)); return d < 0 ? -1 : z + h * Math.min(1, d / bevel); } });
const arc = (cx, cy, rad, from, to, n, r, z, h, m) => Array.from({ length: n }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180, b = (from + (to - from) * (i + 1) / n) * Math.PI / 180; return C(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, cx + Math.cos(b) * rad, cy + Math.sin(b) * rad, r, z, h, typeof m === 'function' ? m(i, n) : m); });
// moves and turns a group of shapes
const at = (layers, x, y, ang = 0, s = 1) => { const c = Math.cos(ang), q = Math.sin(ang); return layers.map((l) => { const g = (a, b) => [((a - x) * c + (b - y) * q) / s, (-(a - x) * q + (b - y) * c) / s]; return { m: typeof l.m === 'function' ? (a, b) => l.m(...g(a, b)) : l.m, f: (a, b) => l.f(...g(a, b)) }; }); };

// draws shapes centred on cx, cy, turned by ang. Shadows are see-through black, so they work on any floor
function fig(p, layers, cx, cy, ang = 0, s = 1, o = {}) {
  const R = Math.ceil((o.r || 20) * s), n = 2 * R + 1, ca = Math.cos(ang), sa = Math.sin(ang), hit = new Array(n * n).fill(null);
  const loc = (x, y) => [(x * ca + y * sa) / s, (-x * sa + y * ca) / s];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [a, b] = loc(i - R, j - R); let z = -1, L = null;
    for (const l of layers) { const v = l.f(a, b); if (v > z) { z = v; L = l; } }
    if (L) hit[j * n + i] = { z, L, a, b };
  }
  // a soft oval on the ground under a fighter, always lying the same way: half width, half height
  if (o.oval) for (let [rx, ry] = o.oval, y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const q = Math.hypot(x / rx, y / ry); if (q <= 1) p.set(cx + x, cy + Math.round(ry * 0.5) + y, '#1a1008', q > 0.82 ? 56 : 104);
  }
  const len = o.shadow ?? 6;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (hit[j * n + i]) for (let t = 1; t <= len; t++) {
    const x = cx - R + i + Math.round(t * 0.8), y = cy - R + j + t, k = p.at(x, y); if (k >= 0 && !p.d[k + 3]) p.set(x, y, '#2a1a10', 52);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const h = hit[j * n + i], X = cx - R + i, Y = cy - R + j;
    if (!h) { if (o.line !== false && ((i && hit[j * n + i - 1]) || (i < n - 1 && hit[j * n + i + 1]) || (j && hit[(j - 1) * n + i]) || (j < n - 1 && hit[(j + 1) * n + i]))) p.set(X, Y, o.out || OUT); continue; }
    const g = (dx, dy) => { const [a, b] = loc(i - R + dx, j - R + dy), v = h.L.f(a, b); return v < 0 ? h.z - 1.6 : v; };
    const nx = g(-0.6, 0) - g(0.6, 0), ny = g(0, -0.6) - g(0, 0.6), l = Math.hypot(nx, ny, 1.2);
    let v = (-0.55 * nx - 0.62 * ny + 0.62 * 1.2) / l;
    const up = i && j && hit[(j - 1) * n + i - 1];   // something taller towards the light puts this pixel in its shade
    if (up && up.L !== h.L && up.z - h.z > 1.2) v -= 0.4;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const q = hit[(j + b) * n + i + a]; return q && q.L !== h.L && q.z - h.z > 1.3; })) v = -1;
    const m = typeof h.L.m === 'function' ? h.L.m(h.a, h.b) : h.L.m;
    p.set(X, Y, m[0] === '#' ? m : RAMP[m][v > 0.86 ? 3 : v > 0.48 ? 2 : v > 0.12 ? 1 : 0]);
  }
}

// ---------- PNG, with nothing but Node ----------
const zlib = require('zlib');
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(p) {
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const pal = new Map(), idx = Buffer.alloc((p.w + 1) * p.h);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = (y * p.w + x) * 4, a = p.d[i + 3], k = a ? (p.d[i] << 24 | p.d[i + 1] << 16 | p.d[i + 2] << 8 | a) >>> 0 : 0;
    if (!pal.has(k)) pal.set(k, pal.size);
    idx[y * (p.w + 1) + 1 + x] = pal.get(k);
  }
  if (pal.size > 256) throw new Error('more than 256 colours: ' + pal.size);
  const head = Buffer.alloc(13); head.writeUInt32BE(p.w, 0); head.writeUInt32BE(p.h, 4); head[8] = 8; head[9] = 3;
  const cols = [...pal.keys()], plte = Buffer.from(cols.flatMap((c) => [c >>> 24, c >>> 16 & 255, c >>> 8 & 255])), trns = Buffer.from(cols.map((c) => c & 255));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', plte), chunk('tRNS', trns), chunk('IDAT', zlib.deflateSync(idx, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
module.exports = { RAMP, FLOOR, OUT, clamp, hash, noise, Px, E, C, B, arc, at, fig, png };
