// Shared pixel drawing tools for the design mockups. Not used by the game.
const RAMP = {
  blue: ['#1c2d52', '#2a4a80', '#3d6aa8', '#6c9ccc'], red: ['#561d1a', '#852d24', '#ac4430', '#d06c4a'], gold: ['#6a4414', '#a06e22', '#d09c38', '#f2d27a'],
  bronze: ['#4e2c18', '#7c4c26', '#a87238', '#d4a662'], skin: ['#7a4630', '#a86c48', '#cc9468', '#e6bc92'], wood: ['#38241a', '#5a3a26', '#7c5636', '#a07a50'],
  stone: ['#5a4632', '#78614a', '#927a59', '#a9916b'], steel: ['#4c4a50', '#78767a', '#a8a49c', '#dcd6c6'], linen: ['#7a6a50', '#a89672', '#cfc09a', '#ece2c4'], marble: ['#7e6a4c', '#a8946e', '#cbb88f', '#e8dcbc'], hair: ['#24160f', '#3a2418', '#52341f', '#6e4a2c'],
};
const FLOOR = ['#5a4632', '#78614a', '#927a59', '#a9916b', '#bba57c', '#cbb78e', '#d9c8a2'];
let SHADE = 0.66;   // how dark shadows are: 1 = none
const OUT = '#2b1d1a', BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

// ---------- a tiny pixel canvas ----------
class Px {
  constructor(id) { this.cv = document.getElementById(id); this.c = this.cv.getContext('2d'); this.w = this.cv.width; this.h = this.cv.height; this.im = this.c.createImageData(this.w, this.h); this.clip = [0, 0, this.w, this.h]; }
  set(x, y, col) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (x < k[0] || y < k[1] || x >= k[2] || y >= k[3]) return; const a = Array.isArray(col) ? col : rgb(col), i = (y * this.w + x) * 4; this.im.data.set([a[0], a[1], a[2], 255], i); }
  dark(x, y, f) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (x < k[0] || y < k[1] || x >= k[2] || y >= k[3]) return; const i = (y * this.w + x) * 4, d = this.im.data; d[i] *= f; d[i + 1] *= f * 0.97; d[i + 2] *= f * 0.98; }
  rect(x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col); }
  shade(x, y, w, h, f) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dark(x + i, y + j, f); }
  // brightness 0..1 to a colour ramp, dithered between steps
  tone(x, y, v, ramp = FLOOR) { const t = clamp(v, 0, 0.999) * (ramp.length - 1), k = Math.floor(t); this.set(x, y, ramp[k + (t - k > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 * 0.7 + 0.15 ? 1 : 0)]); }
  done() { this.c.putImageData(this.im, 0, 0); }
}

// ---------- figures: shapes with height, lit from the top left ----------
const E = (x, y, rx, ry, z, h, m) => ({ m, f: (a, b) => { const q = ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2; return q > 1 ? -1 : z + h * Math.sqrt(1 - q); } });
const C = (x0, y0, x1, y1, r, z, h, m) => ({ m, f: (a, b) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((a - x0) * dx + (b - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = ((a - x0 - t * dx) ** 2 + (b - y0 - t * dy) ** 2) / (r * r); return q > 1 ? -1 : z + h * Math.sqrt(1 - q); } });
const B = (x, y, hw, hh, z, h, m, bevel = 1.5) => ({ m, f: (a, b) => { const d = Math.min(hw - Math.abs(a - x), hh - Math.abs(b - y)); return d < 0 ? -1 : z + h * Math.min(1, d / bevel); } });
function fig(p, layers, cx, cy, ang, s = 1, o = {}) {
  const R = Math.ceil((o.r || 17) * s), n = 2 * R + 1, ca = Math.cos(ang), sa = Math.sin(ang), hit = new Array(n * n).fill(null);
  const loc = (x, y) => [(x * ca + y * sa) / s, (-x * sa + y * ca) / s];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [a, b] = loc(i - R, j - R); let z = -1, L = null;
    for (const l of layers) { const v = l.f(a, b); if (v > z) { z = v; L = l; } }
    if (L) hit[j * n + i] = { z, L, a, b };
  }
  const sh = new Set(), len = o.shadow ?? 4;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (hit[j * n + i]) for (let t = 1; t <= len; t++) sh.add((i + Math.round(t * 0.8)) + ',' + (j + t));
  for (const k of sh) { const [i, j] = k.split(',').map(Number); if (!hit[j * n + i] || i >= n || j >= n) p.dark(cx - R + i, cy - R + j, SHADE); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const h = hit[j * n + i], X = cx - R + i, Y = cy - R + j;
    if (!h) { if (o.line !== false && ((i && hit[j * n + i - 1]) || (i < n - 1 && hit[j * n + i + 1]) || (j && hit[(j - 1) * n + i]) || (j < n - 1 && hit[(j + 1) * n + i]))) p.set(X, Y, OUT); continue; }
    const g = (dx, dy) => { const [a, b] = loc(i - R + dx, j - R + dy), v = h.L.f(a, b); return v < 0 ? h.z - 1.6 : v; };
    const nx = g(-0.6, 0) - g(0.6, 0), ny = g(0, -0.6) - g(0, 0.6), l = Math.hypot(nx, ny, 1.2);
    let v = (-0.55 * nx - 0.62 * ny + 0.62 * 1.2) / l;
    const up = i && j && hit[(j - 1) * n + i - 1];   // something taller towards the light puts this pixel in its shade
    if (up && up.L !== h.L && up.z - h.z > 1.2) v -= 0.4;
    const over = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const o = hit[(j + b) * n + i + a]; return o && o.L !== h.L && o.z - h.z > 1.3; });
    if (over) v = -1;
    const m = typeof h.L.m === 'function' ? h.L.m(h.a, h.b) : h.L.m;
    p.set(X, Y, RAMP[m][v > 0.86 ? 3 : v > 0.48 ? 2 : v > 0.12 ? 1 : 0]);
  }
}
const target = (x, y, r, rim, a, b) => (u, v) => { const d = Math.hypot(u - x, v - y) / r; return d > 0.8 ? rim : d > 0.38 ? a : b; };
const HERO = [
  E(0, 4, 6, 4.6, 0, 1.5, 'blue'), C(-3.5, 5.5, 4, 6.5, 1.9, 2, 1.6, 'wood'), E(5.4, 6.8, 1.2, 1.2, 4, 1, 'linen'),
  E(0, 0, 8.6, 4.6, 2, 3, 'blue'), E(-7.4, 0.4, 2.4, 2.8, 3.5, 2, 'linen'), E(7.4, 0.4, 2.4, 2.8, 3.5, 2, 'linen'),
  C(-7, -2, -1, -9.6, 1.6, 3, 1.4, 'skin'), C(7, -2, 2.6, -5.4, 1.6, 3, 1.4, 'skin'),
  C(-9, -6.6, -5.5, -10, 0.95, 5, 1, 'wood'), C(-5.5, -10, 0, -11.4, 1, 5, 1, 'wood'), C(0, -11.4, 5.5, -10, 1, 5, 1, 'wood'), C(5.5, -10, 9, -6.6, 0.95, 5, 1, 'wood'),
  C(2, -5.2, -0.4, -15, 0.55, 6, 0.5, 'linen'), E(0, 0.2, 4.7, 5, 6, 4, 'bronze'), C(0, -3, 0, 5.4, 0.9, 10, 1.2, 'blue')];
const FOE = [
  E(0, 0.4, 8, 4.4, 2, 3, 'red'), E(6.8, 0, 2.5, 2.8, 3.4, 2, 'red'), C(6.8, -1.5, 8.2, -6, 1.6, 3, 1.4, 'skin'),
  C(8.4, 6, 8.4, -13, 0.7, 5, 0.6, 'wood'), C(8.4, -13, 8.4, -16, 0.95, 5, 0.8, 'steel'),
  E(-4.6, -5.6, 5.6, 5, 4.4, 1.6, target(-4.6, -5.6, 5.4, 'bronze', 'red', 'gold')), E(0, 0.8, 4.6, 4.8, 6, 4, 'bronze'), C(0, -2.4, 0, 5.8, 0.9, 10, 1, 'red')];
const RUNNER = [
  E(0, 0.3, 7.4, 4.2, 2, 3, 'skin'), C(-6, -0.5, -4.6, -5.4, 1.5, 3, 1.3, 'skin'), C(6, -0.5, 4.2, -6, 1.5, 3, 1.3, 'skin'), C(4, -6.6, 3, -11.4, 0.85, 4, 0.8, 'steel'),
  C(-5, 3, 5, 3, 1.2, 5, 0.6, 'red'), E(0, -0.3, 3.9, 4.1, 6, 4, 'hair'), C(-3.2, 0.6, 3.2, 0.6, 0.7, 9.6, 0.6, 'red')];
const BOSS = [
  E(0, 5.4, 7.6, 6.4, 0, 1.6, 'red'), E(0, 0, 9.4, 5, 2, 3.4, 'bronze'), E(-7.6, 0, 3.2, 3.5, 4, 2.4, 'gold'), E(7.6, 0, 3.2, 3.5, 4, 2.4, 'gold'),
  C(7.8, -2, 7.4, -7.4, 1.8, 3, 1.5, 'skin'), C(4.6, -8.2, 10, -8.2, 0.9, 5, 0.8, 'gold'), C(7.3, -8.6, 7.3, -17.5, 1.25, 5, 1.1, 'steel'),
  E(-5.4, -6.4, 6.6, 5.8, 5, 1.8, target(-5.4, -6.4, 6.2, 'gold', 'red', 'gold')), E(0, 0.4, 5.2, 5.6, 7, 4.4, 'gold'), C(0, -3.6, 0, 7.4, 1.2, 11, 1.4, 'red')];
const NET = [
  E(0, 0.2, 7.8, 4.2, 2, 3, 'blue'), E(-6.6, 0, 2.7, 2.9, 3.6, 2, 'bronze'), C(6.6, -1, 7.6, -6, 1.5, 3, 1.3, 'skin'), C(-6.6, -1, -4.8, -6.4, 1.5, 3, 1.3, 'skin'),
  C(8, 5, 8, -10, 0.7, 5, 0.6, 'wood'), C(5.8, -10.4, 10.2, -10.4, 0.7, 5, 0.6, 'steel'), C(5.8, -10.4, 5.8, -14, 0.6, 5, 0.6, 'steel'), C(8, -10.4, 8, -15, 0.6, 5, 0.6, 'steel'), C(10.2, -10.4, 10.2, -14, 0.6, 5, 0.6, 'steel'),
  E(-4.8, -8.6, 4, 3, 4, 1.4, (a, b) => ((Math.round(a) + Math.round(b)) & 1 ? 'wood' : 'linen')), E(0, -0.3, 3.7, 4, 6, 4, 'hair'), C(-3.4, 0.4, 3.4, 0.4, 0.75, 9.6, 0.6, 'blue')];
const GUARD = [
  E(0, 0.6, 8, 4.4, 2, 3, 'blue'), E(6.6, 0.4, 2.5, 2.8, 3.4, 2, 'steel'), E(-6.6, 0.4, 2.5, 2.8, 3.4, 2, 'steel'), C(6.8, -1, 6, -5, 1.6, 3, 1.4, 'skin'),
  B(0, -7.4, 8.4, 2.1, 4, 1.6, (a, b) => (Math.abs(a) > 7 ? 'bronze' : Math.abs(a) < 1.6 ? 'gold' : 'blue'), 1.4), E(0, 0.6, 4.6, 4.8, 6, 4, 'steel'), C(-3.4, 0.6, 3.4, 0.6, 1, 10, 1, 'blue')];
const flute = (a, b) => Math.cos(Math.atan2(b, a) * 14);
const COLUMN = [
  B(0, 0, 10.5, 10.5, 0, 1.5, 'stone', 1.5), E(0, 0, 10, 10, 2, 2.4, 'linen'),
  { m: (a, b) => (Math.hypot(a, b) > 5.2 && flute(a, b) < -0.25 ? 'stone' : 'marble'), f: (a, b) => { const d = Math.hypot(a, b); return d > 8 ? -1 : 6 + 1.8 * Math.sqrt(1 - (d / 8) ** 2); } },
  E(0, 0, 4.4, 4.4, 9.2, 1, 'marble')];
const POT = [E(0, 0, 5, 5, 0, 3.6, 'red'), E(0, 0, 3, 3, 3.6, 1, 'bronze'), E(0, 0, 1.8, 1.8, 5, 0.01, () => 'hair')];
const fan = (tunic, hair) => [E(0, 0, 4.2, 2.5, 0, 2, tunic), E(0, -0.3, 2.1, 2.2, 3, 2, hair)];
const G = { g: '#d09c38', G: '#f2d27a', y: '#a06e22', w: '#dcd6c6', s: '#a8a49c', S: '#78767a', b: '#7c5636', r: '#ac4430', R: '#852d24', p: '#d06c4a', u: '#3d6aa8', U: '#6c9ccc', k: OUT, l: '#ece2c4' };
const ICON = {
  dmg: ['.......kkk', '......kwwk', '.....kwwsk', '....kwwsk.', '...kwwsk..', 'kkkwwsk...', 'kggwsk....', '.kggk.....', 'kbkggk....', 'kkkkkk....'],
  spd: ['..kkkkk...', '.kUUuuukk.', '..kkkUuuuk', '....kkUuuk', 'kkkkkkkUuk', 'kUUUUUuuuk', '.kkkkkkkk.', '...kUUuuk.', '....kkkk..', '..........'],
  cc: ['..kkkkkk..', '.krrrrrrk.', 'krllllllRk', 'krlrrrrlRk', 'krlrGGrlRk', 'krlrGgrlRk', 'krlrrrrlRk', 'krllllllRk', '.kRRRRRRk.', '..kkkkkk..'],
  cd: ['....kk....', '...kGGk...', 'kkkkGgkkkk', 'kGGGGgggyk', '.kGGgggyk.', '..kGggyk..', '.kGggggyk.', '.kGgykgyk.', 'kGykk.kkyk', 'kkk.....kk'],
  hp: ['.kkk..kkk.', 'kpprkkrrRk', 'kpprrrrrRk', 'kprrrrrrRk', 'kprrrrrrRk', '.krrrrrRk.', '..krrrRk..', '...krRk...', '....kk....', '..........'],
  rg: ['...kkkk...', '...kbbk...', '...klsk...', '..klUusk..', '.klUuuusk.', 'klUuuuuusk', 'klUuuuuusk', 'ksuuuuuusk', '.kssssssk.', '..kkkkkk..'],
  coin: ['.kkkk.', 'kGGggk', 'kGyggk', 'kGyggk', 'kggyyk', '.kkkk.'],
};
const icon = (p, n, x, y) => ICON[n].forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') p.set(x + i, y + j, G[ch]); }));
