// Draws all art and writes ../art.js (one picture sheet plus its map). Run after changing anything here:  node tools/bake-art.js
// One art pixel is two game px. Fighters are drawn from above, facing up, then turned to every angle with the light fixed top left.
const fs = require('fs'), path = require('path');
const { RAMP, OUT, clamp, hash, noise, Px, E, C, B, arc, at, fig, png } = require('./art/draw.js');
const PI = Math.PI, frames = {}, add = (name, p) => { frames[name] = p; };
let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

// ---------- fighters ----------
// st = step (-1, 0, 1), a = how far the weapon is thrust forward (0..1)
const feet = (st, m = 'wood', w = 2.7) => { const s = st * 4.4; return [C(-w, 1.5 - s, -w, -1.5 - s, 1.7, 0, 1.6, m), C(w, 1.5 + s, w, -1.5 + s, 1.7, 0, 1.6, m)]; };
const ends = (rim, mid) => (i, n) => (i === 0 || i === n - 1 ? rim : mid);
// an upright shield or bow shows only its edge from above, so shields are thin curves and the bow is a slim line along the aim
const shield = (cx, cy, rad, face, boss) => [...arc(cx, cy + rad, rad, -152, -28, 6, 1.35, 4.5, 1.6, ends('bronze', face)), E(cx, cy - 0.9, 1.7, 1.3, 6, 1.4, boss)];
const MAN = {
  // half-turned like a real archer: bow arm out at the target, string hand at the chin. a = 1: the arrow has just left
  hero: (st, a) => [...feet(st * 0.4), E(1.5, 5.6, 5.6, 4, 0.4, 2, 'blue'), C(-4.4, -1.6, 5, 2.4, 3.5, 2, 4, 'blue'), E(-5.2, -2, 2.6, 2.7, 5, 2.2, 'linen'), E(6, 2.8, 2.6, 2.7, 5, 2.2, 'linen'),
    C(-5, -3.6, -3.2, -11.6, 1.5, 4, 1.8, 'skin'),
    ...(a ? [C(7, 3.6, 10, 6, 1.5, 4, 1.8, 'skin'), C(10, 6, 7.4, 0.4, 1.35, 5, 1.5, 'skin')] : [C(7, 3.6, 9.2, 7.6, 1.5, 4, 1.8, 'skin'), C(9.2, 7.6, 2.6, -4.6, 1.35, 5, 1.5, 'skin'), C(2.6, -4.6, -1.8, -4.4, 1.3, 5, 1.5, 'skin')]),
    C(-6.6, -8.8 - a, -5.2, -12 - a, 0.8, 7, 1, 'wood'), C(-5.2, -12 - a, -2.8, -13.4 - a, 1.05, 7, 1.2, 'wood'), C(-2.8, -13.4 - a, -0.4, -12 - a, 1.05, 7, 1.2, 'wood'), C(-0.4, -12 - a, 1, -8.8 - a, 0.8, 7, 1, 'wood'),
    ...(a ? [C(-6.4, -9, 0.8, -9, 0.45, 7, 0.5, 'linen')] : [C(-2.4, -4.4, -2.9, -17, 0.5, 9, 0.6, 'linen'), C(-2.9, -17, -3, -19, 0.85, 9, 0.7, 'steel')]),
    C(-1, 7, 5, 6.2, 1.7, 3.4, 2, 'wood'), E(5.8, 6.2, 1.2, 1.2, 6, 1, 'linen'), E(0.6, 0.6, 4.3, 4.6, 8, 5, 'bronze'), C(0.4, -2.4, 0.9, 5.4, 0.9, 13, 1.4, 'blue')],
  foe: (st, a) => { const w = -a * 6; return [...feet(st), E(0, 0.6, 7.6, 4.2, 2, 4, 'red'), E(6.6, 0.4 + w / 3, 2.4, 2.7, 4, 2.4, 'red'), C(-6, -1, -5, -5, 1.5, 3, 1.5, 'skin'), C(6.8, 1 + w / 3, 7.6, -3.6 + w, 1.5, 4, 1.6, 'skin'),
    C(7.6, 8 + w, 7.6, -13 + w * 0.6, 0.7, 6, 0.8, 'wood'), C(7.6, -13 + w * 0.6, 7.6, -16 + w * 0.6, 1, 6, 1, 'steel'), ...shield(-4, -6.6, 6.2, 'red', 'gold'), E(0, 0.8, 4.3, 4.6, 7, 5, 'steel'), C(0, -2.4, 0, 5.6, 0.95, 12, 1.4, 'red')]; },
  run: (st, a) => { const w = -a * 5; return [...feet(st * 1.3), E(0, 0.4, 7, 3.9, 2, 4, 'skin'), C(-5, 2.6, 5, 2.6, 1.3, 5.4, 0.8, 'red'), C(-6, 0, -4.6, -5 + st * 2, 1.5, 3, 1.6, 'skin'), C(6, 0, 4.6, -6 + w, 1.5, 3, 1.6, 'skin'), C(3.6, -6.8 + w, 5.6, -6.8 + w, 0.7, 5, 0.7, 'bronze'), C(4.6, -7.4 + w, 4.6, -11.6 + w, 0.75, 5, 0.9, 'steel'),
    E(0, -0.2, 3.8, 4, 7, 5, 'hair'), C(-3, 1, 3, 1, 0.75, 11, 0.7, 'red')]; },
  // bare-chested, bald, with a studded club
  giant: (st, a) => { const q = 0.55 - a * 0.9, club = at([C(0, 0, 0, -6, 1, 7, 1, 'wood'), C(0, -6, 0, -12.5, 2.3, 7, 2.4, 'wood'), ...[[-1.6, -7.6], [1.5, -9], [-1.3, -11], [1.4, -12.4]].map(([x, y]) => E(x, y, 0.8, 0.8, 9.6, 1, 'steel'))], 7, -5 - a * 3, q);
    return [...feet(st, 'wood', 3.6), E(0, 0.8, 9.6, 5.4, 2, 4.6, 'skin'), E(-8, 0.4, 3.2, 3.4, 4, 2.8, 'skin'), E(8, 0.4 - a * 2, 3.2, 3.4, 4, 2.8, 'skin'), C(-8.4, -1, -6.6, -6, 2, 3, 2, 'skin'), C(8.4, -1 - a * 2, 7, -5 - a * 3, 2, 4, 2, 'skin'),
      C(-6.8, -3, 5.6, 4.6, 1.7, 6, 1.2, 'red'), C(-6, 5, 6, 5, 2, 4.6, 1.4, 'red'), ...club, E(0, 0.4, 4.6, 4.9, 9, 5, 'hair'), C(-3.6, -0.6, 3.6, -0.6, 1.1, 13.4, 1, 'red'), E(0, 5.6, 1.5, 1.7, 9, 2, 'hair')]; },
  boss: (st, a) => { const w = -a * 6; return [...feet(st, 'bronze'), E(0, 6, 7.6, 6, 0.4, 2, 'red'), E(0, 0, 9.4, 5, 2, 4.4, 'bronze'), E(-7.8, 0.2, 3.2, 3.5, 5, 2.8, 'gold'), E(7.8, 0.2 + w / 3, 3.2, 3.5, 5, 2.8, 'gold'), C(-7.4, -2, -6, -6, 1.8, 3, 1.8, 'skin'), C(8, -2 + w / 3, 8, -7.4 + w, 1.8, 4, 1.8, 'skin'),
    C(5.8, -8.2 + w, 10.2, -8.2 + w, 0.85, 6, 0.9, 'gold'), C(8, -8.8 + w, 8, -17.6 + w * 0.6, 1, 6, 1.4, 'steel'), ...shield(-4.6, -8.2, 7.6, 'red', 'gold'), E(0, 0.4, 5, 5.4, 8, 5.6, 'gold'), C(0, -3.4, 0, 7.2, 1.2, 13.6, 1.6, 'red')]; },
  // a wide scaly back with a ridge, four clawed feet and a tail
  hydra: (st) => { const s = st * 1.6, scale = (a, b) => (Math.sin(a * 2.1 + Math.floor(b) % 2 * 1.5) * Math.sin(b * 1.7) > 0.45 ? 'gold' : 'green');
    return [...[[-10, -5 - s, -1], [10, -5 + s, 1], [-9.6, 6 + s, -1], [9.6, 6 - s, 1]].flatMap(([x, y, d]) => [C(x * 0.7, y, x + d * 2.6, y - 2, 2.2, 1, 2.4, 'green'), ...[-1.8, 0, 1.8].map((k) => C(x + d * 2.8 + k * 0.6, y - 3, x + d * 3.4 + k, y - 5.4, 0.6, 1, 0.8, 'linen'))]),
      C(0, 9, 3 + s, 14.4, 3, 1.5, 3, 'green'), C(3 + s, 14.4, 7.4 + s * 1.6, 17.6, 1.9, 1.2, 2.2, 'green'), C(7.4 + s * 1.6, 17.6, 11.4 + s * 2, 17.4, 1, 1, 1.4, 'green'),
      E(0, 1, 10.6, 11.6, 2, 8, scale), E(0, -9, 7, 4, 3, 5, 'green'), C(0, -10, s * 0.6, -14, 2.5, 5, 3, 'green'), E(s * 0.6, -16, 3.5, 4, 8, 3, 'green'), E(s * 0.6 - 2.5, -14.6, 1.1, 1.1, 11, 1, 'gold'), E(s * 0.6 + 2.5, -14.6, 1.1, 1.1, 11, 1, 'gold'), ...[-6.4, -2.4, 1.8, 6, 9.6].map((y, i) => C(0, y - 1, 0, y + 1.4, 1.5 - Math.abs(i - 2) * 0.18, 11, 2.4, 'gold'))]; },
  head: (st, a) => [E(0, 3.4, 4.2, 5, 2, 4.4, 'green'), ...(a ? [C(-1.6, -1.6, -4.2, -8.6, 1.9, 5, 2.6, 'green'), C(1.6, -1.6, 4.2, -8.6, 1.9, 5, 2.6, 'green'), E(0, -3.4, 2.4, 3.4, 3, 1, 'red'), C(-3.4, -9, -2.6, -10.8, 0.6, 7, 0.8, 'linen'), C(3.4, -9, 2.6, -10.8, 0.6, 7, 0.8, 'linen')]
    : [E(0, -2.6, 4, 5.8, 5, 3.4, 'green'), E(-1.3, -7, 0.6, 0.6, 9, 0.6, 'hair'), E(1.3, -7, 0.6, 0.6, 9, 0.6, 'hair')]),
    E(-3.3, -1, 1.3, 1.4, 9, 1, 'gold'), E(3.3, -1, 1.3, 1.4, 9, 1, 'gold'), C(-3.4, 3, -5.8, 7, 0.9, 8, 1.4, 'linen'), C(3.4, 3, 5.8, 7, 0.9, 8, 1.4, 'linen'), C(0, 0, 0, 6, 0.9, 10, 1.2, 'gold')],
  net: (st, a) => [...feet(st * 0.4), E(0, 0.4, 7.4, 4.1, 2, 4, 'blue'), E(-6.6, 0.2, 2.6, 2.8, 4.4, 2.4, 'bronze'), C(6.4, 0, 7.6, -5, 1.5, 4, 1.6, 'skin'), C(-6.6, -1, -5.6 + a * 2, -5.6 - a * 4, 1.5, 3, 1.6, 'skin'), C(7.8, 7, 7.8, -10, 0.7, 6, 0.8, 'wood'),
    C(5.9, -10.4, 9.7, -10.4, 0.6, 6, 0.8, 'steel'), C(5.9, -10.4, 5.9, -13.6, 0.55, 6, 0.8, 'steel'), C(7.8, -10.4, 7.8, -14.6, 0.55, 6, 0.8, 'steel'), C(9.7, -10.4, 9.7, -13.6, 0.55, 6, 0.8, 'steel'),
    ...(a ? [] : [C(-5.6, -6.6, -7.8, -1.6, 1.7, 1, 2.6, (x, y) => ((Math.round(x) + Math.round(y)) & 1 ? 'wood' : 'linen'))]), E(0, 0, 3.9, 4.1, 7, 5, 'hair'), C(-3.2, 0.8, 3.2, 0.8, 0.8, 11, 0.8, 'blue')],
  guard: (st, a) => [...feet(st * 0.4), E(0, 0.8, 7.6, 4.3, 2, 4, 'blue'), E(6.8, 0.6, 2.4, 2.7, 4, 2.4, 'steel'), E(-6.8, 0.6, 2.4, 2.7, 4, 2.4, 'steel'), C(-6, -1, -3, -5 - a * 4, 1.5, 3, 1.6, 'skin'), C(7, -0.6, 7.4, -5, 1.5, 3, 1.6, 'skin'), C(7.4, -5.4, 7.4, -11, 0.8, 5, 1, 'steel'),
    ...arc(-1.6, 3.4 - a * 5, 11, -132, -48, 7, 1.5, 4.5, 1.8, (i, n) => (i === 0 || i === n - 1 || i === 3 ? 'gold' : 'blue')), E(0, 0.8, 4.4, 4.6, 7, 5, 'steel'), C(-3.2, 0.8, 3.2, 0.8, 0.95, 12, 1.2, 'blue')],
  // wolf pelt over the shoulders, its ears on his head, and a short stick. Everyone on the hero's side wears blue, enemies wear red
  beast: (st, a) => [...feet(st * 0.4), E(0, 4.6, 6, 5, 1, 2.4, 'fur'), E(0, 0.6, 7.4, 4.3, 2, 4, 'blue'), C(-4.6, 3.4, 4.6, 3.4, 1.5, 5, 1, 'fur'), C(-6.4, -0.6, -5, -5.4, 1.5, 3, 1.6, 'skin'), C(6.4, -0.6, 6.4, -5.6 - a * 3, 1.5, 4, 1.6, 'skin'), C(6.4, -4 - a * 3, 6.6, -12 - a * 3, 0.8, 6, 0.9, 'wood'),
    E(0, 0.2, 4.2, 4.6, 7, 5, 'fur'), E(-2.9, 2, 1.3, 1.6, 10.6, 1.4, 'hair'), E(2.9, 2, 1.3, 1.6, 10.6, 1.4, 'hair'), E(0, -3, 2, 1.7, 9, 1, 'skin'), C(-3.4, -0.6, 3.4, -0.6, 1, 12, 1, 'blue')],
  wolf: (st, a) => { const s = st * 2.6; return [C(-2.6, -2 - s, -4, -5.6 - s, 1.2, 0, 1.4, 'fur'), C(2.6, -2 + s, 4, -5.6 + s, 1.2, 0, 1.4, 'fur'), C(-2.6, 6 + s, -4.4, 8.4 + s, 1.3, 0, 1.4, 'fur'), C(2.6, 6 - s, 4.4, 8.4 - s, 1.3, 0, 1.4, 'fur'),
    C(0, 7, 1 + st * 2, 11.6, 1.5, 3, 1.8, 'fur'), C(1 + st * 2, 11.6, 2.4 + st * 3.4, 15.4, 1.3, 3, 1.4, 'fur'), C(0, -2, 0, 6.4, 3.5, 2, 4.4, 'fur'), E(0, -2, 4.4, 3.8, 2.6, 4.4, 'fur'),
    C(-3.4, -4.4, 3.4, -4.4, 1.5, 8.4, 1.2, 'blue'), C(-3.4, 1.4, 3.4, 1.4, 1.9, 6.2, 1, 'blue'), E(0, -7.6, 3.6, 3.2, 6, 3.6, 'fur'), C(0, -9.6, 0, -12.4 - a, 1.5, 6, 1.8, 'fur'), E(0, -13.4 - a, 1, 0.8, 8, 0.8, 'hair'), C(-2.6, -6.4, -3.4, -4.2, 1.1, 9, 1.6, 'hair'), C(2.6, -6.4, 3.4, -4.2, 1.1, 9, 1.6, 'hair')]; },
};
// name: size, half width of the ground shadow, angles, has a walk
const WHO = { hero: [1.12, 12, 32, 0], foe: [1, 11, 24, 1], run: [0.94, 10, 24, 1], giant: [1.3, 16, 24, 1], boss: [1.55, 19, 24, 1], hydra: [1.75, 24, 24, 1], head: [1.25, 9, 24, 0], net: [1, 11, 24, 0], guard: [1, 11, 24, 0], beast: [1, 11, 24, 0], wolf: [1.05, 11, 24, 1] };
for (const [k, [s, sh, turns, walks]] of Object.entries(WHO)) for (let t = 0; t < turns; t++) {
  if (!t) {   // a soft oval shadow, its own picture so it can lie under everyone
    const ry = Math.round(sh * 0.75), p = new Px(2 * sh + 1, 2 * ry + 1);
    for (let y = -ry; y <= ry; y++) for (let x = -sh; x <= sh; x++) { const q = Math.hypot(x / sh, y / ry); if (q <= 1) p.set(sh + x, ry + y, '#1a1008', q > 0.82 ? 56 : 104); }
    add('shade_' + k, p);
  }
  const poses = walks ? [[0, 0], [1, 0], [-1, 0], [0, 1]] : [[0, 0], [0, 1]];
  poses.forEach(([st, a], i) => { const R = Math.ceil(23 * s) + 2, p = new Px(2 * R + 1, 2 * R + 1); fig(p, MAN[k](st, a), R, R, t / turns * PI * 2, s, { r: 23, shadow: 0, out: '#1a1008' }); add(`${k}_${t}_${i}`, p); });
}

// ---------- the crowd ----------
const LOOKS = 14, FAN_TURNS = 16;
for (let i = 0; i < LOOKS; i++) {
  const tunic = ['red', 'blue', 'linen', 'gold', 'marble', 'red', 'linen'][i % 7], hair = pick(['hair', 'hair', 'wood', 'bronze', 'steel']), cloth = i % 3 ? pick(['red', 'gold', 'linen', 'blue']) : null;
  const body = [E(0, 0.6, 4.2, 2.6, 0, 2, tunic), E(0, 0.2, 2.1, 2.3, 3, 2, hair)], up = [C(-3.4, 0, -3.8, -4.2, 1.1, 2, 1, 'skin'), C(3.4, 0, 3.8, -4.2, 1.1, 2, 1, 'skin'), ...(cloth ? [E(4.2, -5.6, 2, 1.8, 5, 1, cloth)] : [])], clap = [C(-3.2, 0, -0.6, -3.6, 1, 2, 1, 'skin'), C(3.2, 0, 0.6, -3.6, 1, 2, 1, 'skin')];
  for (let t = 0; t < FAN_TURNS; t++) [body, [...body, ...clap], [...body, ...up]].forEach((l, j) => { const p = new Px(17, 17); fig(p, l, 8, 8, t / FAN_TURNS * PI * 2, 1, { r: 8, shadow: 0 }); add(`fan${i}_${t}_${j}`, p); });
}
// flags hang calm or wave hard
for (const [name, wave] of [['flag', 0.7], ['wave', 2.1]]) for (const c of ['red', 'blue', 'gold']) for (let f = 0; f < 6; f++) {
  const p = new Px(15, 18), t = f / 6 * PI * 2; p.rect(0, 1, 1, 17, OUT);
  for (let i = 0; i < 12; i++) { const o = 3 + Math.round(Math.sin(t - i * 0.6) * wave * i / 11), sh = Math.cos(t - i * 0.6); p.set(1 + i, o - 1, OUT); for (let j = 0; j < 7; j++) p.set(1 + i, o + j, RAMP[c][j === 3 ? 3 : sh > 0.2 ? 2 : 1]); p.set(1 + i, o + 7, OUT); }
  add(`${name}_${c}_${f}`, p);
}

// ---------- things that fly and flash ----------
for (let t = 0; t < 32; t++) { const p = new Px(31, 31), a = t / 32 * PI * 2, u = Math.sin(a), w = -Math.cos(a); for (let i = 0; i < 14; i++) p.set(15 + u * (7 - i) + 3, 15 + w * (7 - i) + 5, '#2a1a10', 40); for (let i = 0; i < 14; i++) p.set(15 + u * (7 - i), 15 + w * (7 - i), i < 2 ? '#ece2c4' : i > 10 ? '#ac4430' : '#38241a'); add('arrow_' + t, p); }
[6, 4, 1, 4].forEach((w, f) => { const p = new Px(8, 8), x = 4 - w / 2; for (let y = 0; y < 8; y++) for (let i = 0; i < 8; i++) { const q = Math.hypot((i - 3.5) / (w / 2 + 1), (y - 3.5) / 4); if (q <= 1) p.set(i, y, Math.hypot((i - 3.5) / (w / 2), (y - 3.5) / 3) > 1 ? OUT : i < 3.5 - w / 6 ? '#f2d27a' : y > 5 ? '#a06e22' : '#d09c38'); } add('coin_' + f, p); });
{ const p = new Px(1, 1); p.set(0, 0, '#ffffff'); add('px', p); }
for (let f = 0; f < 5; f++) {   // dust: a round puff that breaks up
  const p = new Px(17, 17), r = 3 + f * 1.3; for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const d = Math.hypot(x - 8, y - 8) + (noise(x / 2.4 + f * 3, y / 2.4) - 0.5) * 3; if (d < r && noise(x / 2 + 9, y / 2 + f) > f * 0.15) p.set(x, y, d < r * 0.5 && x < 9 && y < 9 ? '#ece2c4' : d < r * 0.8 ? '#d9c8a2' : '#a9916b'); } add('dust_' + f, p);
}
const star = (r, n, deep, z, h, m, turn = 0) => ({ m, f: (a, b) => { const q = Math.atan2(b, a) + turn, R = r * (1 - deep * Math.abs(Math.sin(q * n / 2))), d = Math.hypot(a, b) / R; return d > 1 ? -1 : z + h * (1 - d); } });
for (let f = 0; f < 4; f++) { const p = new Px(25, 25), r = [6, 11, 11, 9][f]; fig(p, f < 3 ? [star(r, 8, 0.62, 0, 3, f === 1 ? 'gold' : 'linen', 0.2), star(r * 0.5, 6, 0.4, 3, 2, 'linen')] : [star(r, 8, 0.8, 0, 2, 'gold', 0.2)], 12, 12, 0, 1, { r: 12, shadow: 0, line: f < 2 }); add('hit_' + f, p); }
for (let f = 0; f < 4; f++) {   // the cut an enemy leaves on the hero, pointing up
  const p = new Px(33, 33), from = -150 + f * 14, to = from + [40, 80, 70, 34][f]; for (let q = from; q < to; q += 1.5) { const a = q * PI / 180, u = (q - from) / (to - from), w = Math.sin(u * PI) * [2, 3.4, 2.6, 1.2][f]; for (let k = 0; k <= w; k += 0.5) p.set(16 + Math.cos(a) * (13 - k), 16 + Math.sin(a) * (13 - k), k < 1 ? '#f4ecd4' : '#d06c4a'); } add('cut_' + f, p);
}
const netTone = (x, y) => ((Math.round(x + y) % 4 === 0 || Math.round(x - y) % 4 === 0) ? 'linen' : null);
[7, 12].forEach((r, f) => { const p = new Px(27, 27); for (let y = 0; y < 27; y++) for (let x = 0; x < 27; x++) { const d = Math.hypot(x - 13, y - 13); if (d > r) continue; if (d > r - 1.2 || (!f && netTone(x, y))) p.set(x, y, d > r - 1.2 ? '#7c5636' : '#ece2c4', d > r - 1.2 ? 255 : 200); } add('net_' + f + 'x', p); });
{ const p = new Px(15, 15); fig(p, [E(0, 0, 5, 5, 1, 5, 'green'), C(0, -2, 0, 2, 0.9, 7, 1, 'gold')], 6, 6, 0, 1, { r: 6, shadow: 2 }); add('neck', p); }
{ const p = new Px(9, 9); fig(p, [E(0, 0, 2.6, 2.6, 0, 3, 'green')], 4, 4, 0, 1, { r: 4, shadow: 0 }); add('spit', p); }
// the hero's gold ring on the ground
{ const p = new Px(37, 31); for (let y = 0; y < 31; y++) for (let x = 0; x < 37; x++) { const q = Math.hypot((x - 18) / 18, (y - 15) / 15); if (q <= 1 && q > 0.8) p.set(x, y, q > 0.94 || q < 0.86 ? '#6a4414' : '#f2c84a'); } add('halo', p); }
// small signs above an enemy's head: caught in a net, shield holds, shield broken
const STATUS = { net: ['..kkkkk..', '.kLkLkLk.', 'kLkLkLkLk', 'kkLkLkLkk', 'kLkLkLkLk', '.kLkLkLk.', '..kkkkk..'],
  hold: ['kkkkkkkkk', 'kLLLLMMMk', 'kLLLMMMDk', 'kLLLMMMDk', '.kLLMMDk.', '..kLMDk..', '...kkk...'] };
for (const [k, rows] of Object.entries(STATUS)) { const p = new Px(9, 7); p.map(rows, 0, 0, { k: '#2b1d1a', L: '#ecd8b4', M: '#c09a68', D: '#8a6440' }); add('sign_' + k, p); }
// a shield's strength: one solid band that gets shorter as the shield breaks, in eight steps
for (const [name, r] of [['s', 12], ['m', 17], ['l', 27]]) for (let n = 1; n <= 8; n++) {
  const R = r + 3, p = new Px(2 * R + 1, 2 * R + 1);
  for (let y = 0; y <= 2 * R; y++) for (let x = 0; x <= 2 * R; x++) { const dx = x - R, dy = y - R, d = Math.hypot(dx, dy), q = ((Math.atan2(dx, -dy) / PI / 2 + 1) % 1) * 8; if (q >= n || Math.abs(d - r) > 2) continue; p.set(x, y, Math.abs(d - r) > 1.2 ? '#4a3220' : -dx - dy > 0 ? '#ecd8b4' : '#c09a68'); }
  add(`ring${name}_${n}`, p);
}

// ---------- upgrade icons: 24 x 24, six frames; frame 0 is the resting picture ----------
const sword = (len = 12) => [C(0, -3, 0, -len, 1.7, 3, 1.6, 'steel'), C(0, -len, 0, -len - 1.6, 0.9, 3, 1.4, 'steel'), C(-3.4, -2.4, 3.4, -2.4, 1.1, 4, 1.2, 'gold'), C(0, -1.4, 0, 2.6, 1.1, 3, 1.2, 'wood'), E(0, 3.6, 1.5, 1.5, 4, 1.2, 'gold')];
const heart = (x, y, r, m) => ({ m, f: (a, b) => { const u = (a - x) / r, v = -(b - y) / r, q = (u * u + v * v - 1) ** 3 - u * u * v * v * v; return q > 0 ? -1 : 2 + 5 * Math.min(1, Math.pow(-q, 0.33)) * r / 8; } });
const PLUS = ['..kkkk..', '..kWGk..', 'kkkWGkkk', 'kWWWGGGk', 'kGGGGgGk', 'kkkGgkkk', '..kGgk..', '..kkkk..'], plus = (p, x, y) => p.map(PLUS, x, y, { k: OUT, W: '#d4e08a', G: '#94b04a', g: '#66783a' });
const swoosh = (p, from, to, dim) => { for (const [r, c, w] of [[10.6, '#f4ecd4', 1], [9.2, '#a8c8e4', 1], [7.4, '#6c9ccc', 0.8]]) for (let q = from; q <= to; q += 2) { const u = (q - from) / (to - from || 1); if (u < 0.15 * (11 - r) || (dim && r < 8)) continue; const a = (q - 90) * PI / 180; p.set(11.5 + Math.cos(a) * r, 17 + Math.sin(a) * r * 1.18, c); if (u > 0.5) p.set(11.5 + Math.cos(a) * (r - w), 17 + Math.sin(a) * (r - w) * 1.18, c); } };
const ICONS = {
  dmg: (p, f) => { const o = [0, -3, 2, 3, 2, 1][f]; if (f === 2 || f === 3) fig(p, [star(f === 2 ? 5 : 7, 8, 0.62, 0, 2, 'gold')], 18, 5, 0, 1, { r: 8, shadow: 0, line: false }); fig(p, sword(13), 8 + o, 16 - o, PI / 4, 1, { r: 17, shadow: 0 }); },
  // one quick cut, right to left and back, with the air it cuts
  spd: (p, f) => { const q = [58, 20, -40, -64, 0, 64][f]; if (f === 0) swoosh(p, -58, 40, false); else if (f === 2) swoosh(p, -34, 50, true); else if (f === 3) swoosh(p, -56, 20, true); else if (f === 5) swoosh(p, -50, 54, false); fig(p, sword(11), 11, 18, q * PI / 180, 1, { r: 16, shadow: 0 }); },
  critC: (p, f) => { const s = f === 3 ? 1.08 : 1, ring = (a, b) => { const d = Math.hypot(a, b); return d > 7.4 ? 'red' : d > 5 ? 'linen' : d > 2.6 ? 'red' : 'gold'; }; fig(p, [{ m: ring, f: (a, b) => (Math.hypot(a, b) > 9.4 ? -1 : 2 + Math.sqrt(1 - (Math.hypot(a, b) / 9.4) ** 2)) }], 11, 13, 0, s, { r: 11, shadow: 0 });
    const o = [0, 9, 5, 0, 0.6, 0][f]; if (f !== 1) fig(p, at([C(0, 0, 0, -9, 0.7, 6, 1, 'wood'), C(-1.6, -8, 0, -10.4, 0.8, 7, 1, 'blue'), C(1.6, -8, 0, -10.4, 0.8, 7, 1, 'blue')], 0, 0, PI / 4), 11 + o, 13 - o, 0, 1, { r: 11, shadow: 0 }); },
  // the same hit, but much bigger
  critD: (p, f) => { const r = [10.6, 5, 8.5, 11.6, 11.2, 10.8][f]; fig(p, [star(r, 9, 0.45, 0, 3, 'red', 0.3 + f * 0.1), star(r * 0.68, 9, 0.42, 3.2, 3, 'gold', 0.3 + f * 0.1), star(r * 0.34, 6, 0.3, 6.4, 2, 'linen')], 11, 12, 0, 1, { r: 12, shadow: 0 }); },
  hp: (p, f) => fig(p, [heart(0, 0.6, [8, 9, 9.4, 8.6, 7.6, 8][f], 'red'), E(-3.4, -3, 1.6, 1.3, 9, 1, 'linen')], 11, 12, 0, 1, { r: 12, shadow: 0 }),
  regen: (p, f) => { fig(p, [heart(0, 0, 6.4 + [0, 0, 0.4, 1, 0.6, 0][f], 'red'), E(-2.8, -2.6, 1.2, 1, 9, 1, 'linen')], 9, 15, 0, 1, { r: 11, shadow: 0 }); plus(p, 15, [1, 9, 6, 3, 0, 1][f]); if (f > 2 && f < 5) p.map(['kGk', 'GWG', 'kGk'], 1, 16 - f * 4, { G: '#94b04a', W: '#d4e08a' }); },
};
for (const [k, draw] of Object.entries(ICONS)) for (let f = 0; f < 6; f++) { const p = new Px(24, 24); draw(p, f); add(`i_${k}_${f}`, p); }

// pictures for the trials and the settings: 24 x 24, one frame
const S = (r, x = 0, y = 0, m = 'linen', z = 4) => E(x, y, r, r, z, r, m), line = (pts, w, m) => pts.slice(1).map((q, i) => C(pts[i][0], pts[i][1], q[0], q[1], w, 4, w, m));
const PICTURE = {
  string: [...line([[-3, -9], [3, -5], [5, 0], [3, 5], [-3, 9]], 1.5, 'wood'), ...line([[-3, -9], [-4, -4], [-7, -1]], 0.6, 'linen'), ...line([[-3, 9], [-5, 5], [-3, 2]], 0.6, 'linen')],
  giants: [C(-6, 8, 2, -1, 1.8, 3, 1.8, 'wood'), C(2, -1, 6, -6, 3.8, 3, 3.6, 'wood'), S(1.1, 2, -5, 'steel', 8), S(1.1, 7, -3, 'steel', 8), S(1.1, 7, -8, 'steel', 8)],
  glass: [C(0, 3, 0, 5, 5, 2, 5, 'blue'), C(0, -6, 0, 0, 2.4, 3, 2.4, 'blue'), C(-3, -8, 3, -8, 1.3, 5, 1.3, 'blue'), S(1.2, -2, 2, 'linen', 8)],
  stampede: [...line([[-8, -7], [-2, 0], [-8, 7]], 1.6, 'red'), ...line([[-1, -7], [5, 0], [-1, 7]], 1.6, 'red')],
  silent: [E(0, 0, 7, 8.6, 1, 6, 'linen'), E(-3, -2, 1.3, 1.5, 9, 1, 'wood'), E(3, -2, 1.3, 1.5, 9, 1, 'wood'), C(-4, 4, 4, 4, 1.2, 8, 1.2, 'red')],
  shields: [E(0, 0, 8.6, 8.6, 1, 4, 'gold'), E(0, 0, 6.6, 6.6, 4, 3, 'red'), S(2.4, 0, 0, 'gold', 7)],
  gear: [...Array.from({ length: 8 }, (_, i) => C(0, 0, Math.sin(i * PI / 4) * 8.4, Math.cos(i * PI / 4) * 8.4, 1.6, 2, 1.6, 'steel')), E(0, 0, 6.2, 6.2, 2, 4, 'steel'), S(2.4, 0, 0, 'wood', 7)],
  music: [...line([[-3, 6], [-3, -7], [6, -9], [6, 4]], 1.2, 'gold'), E(-5.4, 6.4, 3, 2.4, 3, 2, 'gold'), E(3.6, 4.4, 3, 2.4, 3, 2, 'gold')],
  sfx: [C(-7, 4, 0, 1, 1.4, 3, 1.4, 'gold'), C(0, 1, 4, -1.4, 2.4, 3, 2.4, 'gold'), C(4, -1.4, 6, -2.6, 4.4, 3, 4, 'gold'), E(7, -3.2, 2, 3, 8, 1, 'wood')],
  shake: [C(-4, 0, 4, 0, 5, 2, 4, 'stone'), ...line([[-1, -6], [1, -2], [-2, 1], [1, 6]], 0.7, 'wood')],
  flash: [star(10, 8, 0.6, 0, 3, 'gold'), S(3.4, 0, 0, 'linen', 5)],
  buzz: [C(0, -6, 0, 6, 3.6, 2, 3, 'steel'), C(-1.6, -4, -1.6, 2, 1.6, 6, 1, 'blue'), C(1.6, -4, 1.6, 2, 1.6, 6, 1, 'blue'), C(-7.4, -3, -7.4, 3, 0.8, 3, 1, 'gold'), C(7.4, -3, 7.4, 3, 0.8, 3, 1, 'gold')],
  full: [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => line([[a * 3, b * 8], [a * 8, b * 8], [a * 8, b * 3]], 1.3, 'linen')),
  hits: [...line([[-7, -4], [-4, -7], [-4, 6]], 1.3, 'gold'), ...line([[1, -5], [4, -7], [6, -4], [1, 6], [7, 6]], 1.3, 'gold')],
  stats: [C(-6, 7, -6, 2, 1.8, 3, 1.6, 'red'), C(0, 7, 0, -3, 1.8, 3, 1.6, 'gold'), C(6, 7, 6, -7, 1.8, 3, 1.6, 'blue')],
  speed: [...line([[-8, -6], [-2, 0], [-8, 6]], 1.4, 'gold'), ...line([[0, -6], [6, 0], [0, 6]], 1.4, 'gold')],
  jump: [C(-5, 9, -5, -8, 1.1, 3, 1.1, 'wood'), C(-2, -6, 5, -5, 2.4, 3, 1.6, 'red'), C(-2, -3, 4, -3, 2, 3, 1.6, 'red')],
  away: [C(-5, -8, 5, -8, 1.2, 6, 1, 'wood'), C(-5, 8, 5, 8, 1.2, 6, 1, 'wood'), E(0, -4, 4, 3.6, 2, 3, 'linen'), E(0, 4, 4, 3.6, 2, 3, 'gold')],
  erase: [E(0, -2, 7, 6.4, 1, 5, 'linen'), C(-2, 5, 2, 5, 2.6, 2, 2, 'linen'), E(-3, -1, 1.8, 2, 9, 1, 'wood'), E(3, -1, 1.8, 2, 9, 1, 'wood')],
};
for (const [k, parts] of Object.entries(PICTURE)) { const p = new Px(24, 24); fig(p, parts, 11, 11, 0, 1, { r: 12, shadow: 0 }); add('i_' + k, p); }

// ---------- the imperial scroll: a rolled end (stretched sideways), the open sheet, the wax seal, the red "something new" dot ----------
for (const [name, h] of [['roll', 22], ['rod', 14]]) {
  const p = new Px(24, h), tone = ['#8f7044', '#c4a870', '#e0cb98', '#f4e8c4', '#f4e8c4', '#ecdcae', '#e0cb98', '#d2b884', '#bc9c64', '#96784a'];
  const k0 = (h >> 1) - 3; p.rect(0, k0, 24, 6, OUT); p.rect(1, k0 + 1, 22, 4, '#a06e22'); p.rect(1, k0 + 1, 22, 2, '#f2d27a');   // the gold knobs of the stick
  p.rect(3, 0, 18, h, OUT);
  for (let y = 1; y < h - 1; y++) for (let x = 4; x < 20; x++) p.set(x, y, tone[clamp(Math.floor((y - 1) / (h - 2) * 10) - (x === 5 || x === 18 ? 1 : 0), 0, 9)]);
  add(name, p);
}
{ const p = new Px(12, 14); p.rect(0, 0, 12, 14, OUT); p.rect(1, 0, 10, 14, '#d2b884'); p.rect(2, 0, 8, 14, '#f0e2ba'); add('b_sheet', p); }
{ const p = new Px(18, 18); for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) { const a = x - 8.5, b = y - 8.5, d = Math.hypot(a, b), r = 7.7 + 0.8 * Math.sin(Math.atan2(b, a) * 5 + 1); if (d > r) continue; p.set(x, y, d > r - 1.1 ? OUT : d > 5.6 ? (a + b < 0 ? '#d06c4a' : '#852d24') : d > 4.6 ? '#6a201a' : '#ac4430'); }
  p.map(['..k..', '.kkk.', 'k.k.k', '..k..', '.kkk.'], 6, 6, { k: '#6a201a' }); add('seal', p); }
{ const p = new Px(8, 8); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.hypot(x - 3.5, y - 3.5); if (d < 4) p.set(x, y, d > 2.9 ? OUT : x + y < 6 ? '#ff8a6a' : '#e03c28'); } add('dot', p); }

// ---------- small signs ----------
const G = { g: '#d09c38', G: '#f2d27a', y: '#a06e22', w: '#dcd6c6', s: '#a8a49c', S: '#78767a', b: '#7c5636', r: '#ac4430', R: '#852d24', p: '#d06c4a', u: '#3d6aa8', U: '#6c9ccc', k: OUT, l: '#ece2c4', n: '#66783a', N: '#94a45a' };
const SIGN = {
  coin: ['...yyyyy...', '.yyGGGGgyy.', '.yGGggggGy.', 'yGGgyyygGgy', 'yGgyGGgyggy', 'yGgyGggyggy', 'yGgyggyyggy', 'yGggyyygggy', '.ygggggggy.', '.yygggggyy.', '...yyyyy...'],
  laurel: ['..GG.....GG..', '.GGg.....gGG.', 'GGg..GGG..gGG', '.gGG.....GGg.', 'GGgg.....ggGG', '.GGgG...GgGG.', '..ggGG.GGgg..', '.GGGggGggGGG.', '...ggrRrgg...', '....rr.rr....'],
  grain: ['....kGk...', '...kGgGk..', '..kGkgkGk.', '..kgGgGgk.', '..kGkgkGk.', '..kgGgGgk.', '...kkgkk..', '....kgk...', '....kbk...', '....kkk...'],
  stone: ['..........', '...kkkk...', '..kwwssk..', '..kwssSk..', '.kkkkkkkk.', 'kwwskkwwsk', 'kwssSkwsSk', 'kssSSkssSk', '.kkkkkkkk.', '..........'],
  den: ['...SSSSS...', '.SSwwwwsSS.', '.SwwsssswS.', 'SwwsSSSswsS', 'SwsSwwsSssS', 'SwsSwssSssS', 'SwsSssSSssS', 'SwssSSSsssS', '.SsssssssS.', '.SSsssssSS.', '...SSSSS...'],
  gift: ['.kkk.kkk.', 'kGGkkkGGk', '.kkGGGkk.', 'kkkkkkkkk', 'krrrGrrRk', 'kkkkkkkkk', 'krrrGrrRk', 'krrrGrRRk', 'krrrGrRRk', 'kkkkkkkkk'],
  lock: ['..kkkkk...', '.kwwwssk..', '.kwkkksk..', '.kwk.ksk..', 'kkkkkkkkk.', 'kGGggggyk.', 'kGgkkkgyk.', 'kGggkggyk.', 'kggyyyyyk.', 'kkkkkkkkk.'],
  skull: ['.kkkkkkk.', 'klllllssk', 'klllllssk', 'klkkskksk', 'klkkskksk', 'klllkslsk', '.klllssk.', '.klkskk..', '.kkkkkk..'],
  heart: ['.kkk..kkk.', 'kpprkkrrRk', 'kpprrrrrRk', 'kprrrrrrRk', 'kprrrrrrRk', '.krrrrrRk.', '..krrrRk..', '...krRk...', '....kk....'],
};
for (const [k, m] of Object.entries(SIGN)) { const p = new Px(m[0].length, m.length); p.map(m, 0, 0, G); add('s_' + k, p); }

// ---------- buildings, 30 x 22 (so they fit inside a row; the ground is row 20), five steps: wood, brick, stone, marble, gold ----------
const MAT = [RAMP.wood, RAMP.red, RAMP.stone, RAMP.marble, RAMP.gold];
const block = (p, x, y, w, h, r) => { p.rect(x - 1, y - 1, w + 2, h + 2, OUT); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const joint = j % 4 === 3 || (i + (j >> 2) * 3) % 7 === 6; p.set(x + i, y + j, r[clamp((i < w * 0.3 ? 3 : i < w * 0.75 ? 2 : 1) - (joint ? 1 : 0), 0, 3)]); } };
const roof = (p, cx, y, w, h, r) => { for (let j = 0; j <= h; j++) { const q = Math.round(w / 2 * j / h); for (let i = -q - 1; i <= q + 1; i++) p.set(cx + i, y + j, Math.abs(i) > q || j === h ? OUT : r[i < -q * 0.2 ? 2 : 1]); } p.set(cx, y - 1, OUT); };
const column = (p, x, y, h, r) => { p.rect(x - 1, y, 5, h, OUT); p.rect(x, y, 1, h, r[3]); p.rect(x + 1, y, 1, h, r[2]); p.rect(x + 2, y, 1, h, r[1]); p.rect(x - 1, y, 5, 1, r[3]); p.rect(x - 1, y + h - 1, 5, 1, r[2]); };
const door = (p, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (j > 0 || (i > 0 && i < w - 1)) p.set(x + i, y + j, '#1e1410'); };
const HOUSE = {
  farm: (p, r, t) => { const n = 3 + t; const h = 7 + (t >> 1), rh = 5 + (t >> 1); block(p, 2, 20 - h, 9 + t, h, r); roof(p, 6 + (t >> 1), 19 - h - rh, 13 + t, rh, RAMP.red); door(p, 5, 15, 4, 5); for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const x = 15 + t + i * Math.floor((14 - t) / n + 0.4); p.set(x, 19 - j, j < 3 ? '#66783a' : '#d09c38'); if (j > 3) p.set(x + 1, 19 - j + (j & 1), '#f2d27a'); } },
  quarry: (p, r, t) => { for (let y = 0; y <= 1 + (t + 1 >> 1); y++) for (let i = 0; i < 3 + (t >> 1) - y; i++) block(p, 2 + y * 3 + i * 6, 16 - y * 5, 5, 3, r); p.rect(23, 1, 1, 19, OUT); p.rect(24, 1, 1, 19, '#7c5636'); p.rect(14, 0, 13, 1, OUT); p.rect(14, 1, 13, 1, '#a07a50'); p.rect(15, 2, 1, 4 - (t >> 1), '#dcd6c6'); },
  mint: (p, r, t) => { const w = 18 + t, x = 15 - (w >> 1), h = 12 + t, y0 = 20 - h; block(p, x, y0, w, h, r); p.rect(x - 2, y0 - 3, w + 4, 3, OUT); p.rect(x - 1, y0 - 2, w + 2, 1, r[3]); for (let y = -5; y <= 5; y++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, y); if (d < 5.4) p.set(15 + i, 14 - (t >> 1) + y, d > 4.3 ? OUT : d > 3 ? '#a06e22' : i + y < -1 ? '#f2d27a' : '#d09c38'); } },
  market: (p, r, t) => { const w = 20 + t; const x = 15 - (w >> 1); column(p, x + 1, 7, 13, r); column(p, x + w - 4, 7, 13, r); block(p, x + 1, 14, w - 2, 6, r); for (let i = 0; i < w + 2; i++) { const c = (i >> 2) & 1 ? '#ece2c4' : ['#3d6aa8', '#ac4430', '#ac4430', '#3d6aa8', '#852d24'][t]; p.set(x - 1 + i, 0, OUT); for (let j = 1; j < 7; j++) p.set(x - 1 + i, j, c); if (((i >> 2) + i) % 4) p.set(x - 1 + i, 7, c); p.set(x - 1 + i, 8, OUT); } for (let i = 0; i < 3 + t; i++) { p.rect(x + 3 + i * 3, 12, 2, 2, ['#ac4430', '#d09c38', '#66783a'][i % 3]); } },
  baths: (p, r, t) => { const w = 20 + t, x = 15 - (w >> 1), R = 6 + (t >> 1); for (let y = -R; y <= 0; y++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, y); if (d < R + 0.5) p.set(15 + i, 8 + y, d > R - 0.6 ? OUT : r[i + y < -R * 0.5 ? 3 : i < 2 ? 2 : 1]); } block(p, x, 8, w, 12, r); p.rect(x + 3, 13, w - 6, 7, OUT); for (let y = 14; y < 20; y++) for (let i = x + 4; i < x + w - 4; i++) p.set(i, y, (i + y * 2) % 6 < 2 ? '#6c9ccc' : '#3d6aa8'); },
  barracks: (p, r, t) => { const w = 20 + t, x = 15 - (w >> 1); const rh = 7 + (t >> 1); block(p, x, 10, w, 10, r); roof(p, 15, 10 - rh, w + 4, rh, RAMP.red); const n = 2 + (t + 1 >> 1); for (let i = 0; i < n; i++) { const cx = Math.round(x + (i + 0.5) * w / n); for (let y = -3; y <= 3; y++) for (let q = -2; q <= 2; q++) p.set(cx + q, 15 + y, Math.abs(q) === 2 || Math.abs(y) === 3 ? OUT : q ? '#3d6aa8' : '#f2d27a'); } },
  mars: (p, r, t) => { const w = 20 + t, x = 15 - (w >> 1), n = 3 + (t >> 1); p.rect(x - 1, 17, w + 2, 4, OUT); p.rect(x, 18, w, 2, r[2]); p.rect(x, 18, w, 1, r[3]); p.rect(x + 1, 8, w - 2, 9, '#3a1614'); for (let i = 0; i < n; i++) column(p, Math.round(x + 1 + i * (w - 5) / (n - 1)), 8, 9, r); p.rect(x - 1, 6, w + 2, 2, OUT); p.rect(x, 6, w, 1, r[3]); roof(p, 15, 0, w + 2, 6, r); p.rect(14, 3, 3, 2, '#ac4430'); },
  colosseum: (p, r, t) => { const w = 22 + t, x = 15 - (w >> 1), fl = t > 0 ? 3 : 2, s = t > 0 ? 5 : 7, y0 = 20 - fl * s; block(p, x, y0, w, fl * s, r); for (let f = 0; f < fl; f++) { p.rect(x, y0 + f * s, w, 1, r[3]); for (let i = 0; i < 5; i++) door(p, Math.round(x + 1 + i * (w - 5) / 4), y0 + (s > 5 ? 2 : 1) + f * s, 3, s > 5 ? 5 : 4); } if (t > 1) { p.rect(x + 1, 0, 1, 5, OUT); p.rect(x + 2, 0, 5, 3, '#ac4430'); p.rect(x + w - 7, 0, 1, 5, OUT); p.rect(x + w - 6, 0, 5, 3, '#d09c38'); } },
  arch: (p, r, t) => { const w = 18 + t, x = 15 - (w >> 1), y = 5 - (t >> 1); block(p, x, y, w, 20 - y, r); p.rect(x - 2, y - 3, w + 4, 4, OUT); p.rect(x - 1, y - 2, w + 2, 2, RAMP.gold[2]); p.rect(x - 1, y - 2, w + 2, 1, RAMP.gold[3]); for (let j = -4; j < 10; j++) for (let i = -4; i <= 4; i++) if (j >= 0 || Math.hypot(i, j) < 4.6) p.set(15 + i, 10 + j, j < 0 ? Math.hypot(i, j) > 3.5 ? OUT : '#1e1410' : Math.abs(i) === 4 ? OUT : '#1e1410'); column(p, x + 1, y + 3, 17 - y, r); column(p, x + w - 4, y + 3, 17 - y, r); },
};
for (const [k, draw] of Object.entries(HOUSE)) for (let t = 0; t < 5; t++) { const p = new Px(30, 22); p.rect(1, 20, 28, 1, '#5a4632'); p.rect(0, 21, 30, 1, OUT); draw(p, MAT[t], t); add(`h_${k}_${t}`, p); }

// ---------- menu pieces ----------
// plates are stretched from their middle: 3 px borders, the bottom 5 px hold the lower edge and the shadow
const PLATE = { cream: ['#e6d6ac', '#f6ecce', '#c4b080'], gold: ['#d9a63e', '#f2d27a', '#a06e22'], dim: ['#6e5028', '#8a6836', '#523a1c'], grey: ['#6e5c46', '#86725a', '#564634'], brown: ['#8a6a48', '#a88660', '#6a4c36'], red: ['#ac4430', '#d06c4a', '#852d24'], green: ['#66783a', '#94a45a', '#46582a'], dark: ['#3a261c', '#4c3226', '#2f1f17'], flash: ['#fff6d8', '#ffffff', '#f2d27a'] };
for (const [k, [c, hi, lo]] of Object.entries(PLATE)) for (const down of [0, 1]) {
  const p = new Px(12, 14), y = down * 2; if (!down) p.rect(1, 12, 10, 2, '#2f1f17');
  p.rect(0, y + 1, 12, 10, OUT); p.rect(1, y, 10, 12, OUT); p.rect(1, y + 1, 10, 10, down ? lo : c); p.rect(1, y + 1, 10, 1, down ? c : hi); p.rect(1, y + 9, 10, 2, lo);
  if (down) p.rect(1, y + 2, 10, 7, c);
  add(`b_${k}${down ? '_d' : ''}`, p);
}
// list rows are flat, with one thin line under each, so the list reads as one calm surface
for (const [k, c, lo] of [['row', '#e0cfa2', '#c4b080'], ['row_off', '#c6b184', '#a8946a'], ['row_flash', '#fff6d8', '#f2d27a']]) { const p = new Px(12, 14); p.rect(0, 0, 12, 14, c); p.rect(0, 13, 12, 1, lo); add('b_' + k, p); }
{ const p = new Px(5, 14); p.rect(0, 0, 5, 14, OUT); p.rect(1, 1, 3, 12, '#3a261c'); p.rect(1, 1, 3, 1, '#2f1f17'); add('bar', p); }
for (const k of ['red', 'gold', 'bronze', 'steel', 'blue', 'linen']) { const p = new Px(1, 12); for (let j = 0; j < 12; j++) p.set(0, j, RAMP[k][j === 0 ? 3 : j > 9 ? 1 : 2]); add('fill_' + k, p); }
{ const p = new Px(1, 12); for (let j = 0; j < 12; j++) p.set(0, j, j === 0 ? '#ff8a6a' : j > 9 ? '#a82418' : '#dc3a28'); add('fill_boss', p); }
{ const p = new Px(1, 12); p.rect(0, 0, 1, 12, '#5e221a'); add('fill_lost', p); }
{ const p = new Px(270, 380); for (let y = 0; y < 380; y++) for (let x = 0; x < 270; x++) p.set(x, y, y % 24 === 23 ? '#38241a' : noise(x / 30, y / 2 + Math.floor(y / 24) * 40) > 0.68 ? '#55382a' : '#4c3226'); add('board', p); }
// an Ionic pillar: scrolls and a gold band on top, a rounded, stepped foot, a fluted shaft between
const CAP = ['OOOOOOOOOO', 'OLLLLLLMMO', 'OMMMMMMDDO', 'OOOOOOOOOO', 'OGGGGGGGgO', 'OLLLMMLLLO', 'OLOOMDOODO', 'OLOLMDOLDO', 'OMOMLMOMDO', 'ODMOOOODSO', '.OLLMMDSO.', '..OGGGgO..', '..OOOOOO..', '..OMDDSO..'];
const FOOT = ['..OOOOOO..', '..OLMDSO..', '.OOOOOOOO.', '.OLLMMDSO.', '.OMMMDDSO.', '..OSSSSO..', '.OLLMMDSO.', 'OLLLMMMDSO', 'OMMMMDDSSO', 'OOOOOOOOOO', 'OLLLLMMMDO', 'OMMMMMDDSO', 'ODDDDDSSSO', 'OOOOOOOOOO'];
const STONE = { O: OUT, L: '#ece2c4', M: '#cbb78e', D: '#a9916b', S: '#78614a', G: '#e0b450', g: '#a06e22' };
const cap = new Px(10, 14), foot = new Px(10, 14), shaft = new Px(10, 340); cap.map(CAP, 0, 0, STONE); foot.map(FOOT, 0, 0, STONE); add('p_cap', cap); add('p_foot', foot);
const flutes = [OUT, '#d8c8a0', '#f0e6c8', '#a08860', '#d3c199', '#8a7250', '#6a543e', OUT];
for (let y = 0; y < 340; y++) for (let i = 0; i < 8; i++) {
  const x = 1 + i; shaft.set(x, y, flutes[i]); if (!i || i === 7) continue;
  if (y < 3) shaft.dark(x, y, 0.62); else if (y < 7 || (y < 9 && (x + y) & 1)) shaft.dark(x, y, 0.8);
  if (y % 56 === 55) shaft.dark(x, y, 0.6);
  if (Math.abs(noise(x / 9 + 3, y / 13) - 0.5) < 0.014) shaft.dark(x, y, 0.8); else if (y > 9 && noise(x / 3, y / 5) > 0.74) shaft.dark(x, y, 0.92);
}
add('p_shaft', shaft);

// ---------- the arena, with 8 px to spare on every side for the shake ----------
const PAD = 8, CX = 135 + PAD, CY = 131 + PAD, R = 136, RY = 115, N = 2.5;   // half of CFG.arena in game.js
// how far out a spot is (1 = on the wall) and the slope there; N above 2 makes the oval's corners squarer
const pow = (v, n) => Math.sign(v) * Math.abs(v) ** n, out1 = (dx, dy) => (Math.abs(dx / R) ** N + Math.abs(dy / RY) ** N) ** (1 / N);
// a spot on the wall and the way straight out of it
const wall = (a) => { const c = pow(Math.cos(a), 2 / N), s = pow(Math.sin(a), 2 / N), nx = pow(c, N - 1) / R, ny = pow(s, N - 1) / RY, l = Math.hypot(nx, ny); return { x: c * R, y: s * RY, nx: nx / l, ny: ny / l }; };
const GATES = [-90, -141, -39].map((d) => wall(d * PI / 180)), gateAt = (dx, dy) => (g) => (dx - g.x) * g.nx + (dy - g.y) * g.ny > -6 && Math.abs((dy - g.y) * g.nx - (dx - g.x) * g.ny);
const bg = new Px(270 + PAD * 2, 247 + PAD * 2), torch = [];
for (let y = 0; y < bg.h; y++) for (let x = 0; x < bg.w; x++) {
  const dx = x - CX, dy = y - CY, f = out1(dx, dy), far = f ? (f - 1) * f ** (N - 1) / Math.hypot(pow(dx / R, N - 1) / R, pow(dy / RY, N - 1) / RY) : -RY, d = far > -16 ? R + far : f * R, a = Math.atan2(dy / RY, dx / R) + PI, lit = -(dx + dy) / (d + 1);
  const g = GATES.find((q) => { const o = gateAt(dx, dy)(q); return far > -1 && o !== false && o < 19; }), off = g ? (dy - g.y) * g.nx - (dx - g.x) * g.ny : 0, along = g ? (dx - g.x) * g.nx + (dy - g.y) * g.ny : 0;
  if (g !== undefined) {
    const e = Math.abs(off); bg.set(x, y, e > 18 || along < 0.6 ? OUT : e > 15 ? RAMP.gold[e > 17 ? 1 : 2] : along > 3 && along < 5 ? RAMP.steel[1] : RAMP.wood[Math.abs(Math.floor(off + 60) % 8) === 0 ? 0 : noise(off / 1.5 + 30, along / 8) > 0.55 ? 2 : 1]);
  } else if (d < R) {
    const ring = Math.floor((f * R + 5) / 26), n = Math.max(1, ring * 7), w = (f * R + 5) - ring * 26, sec = a / (PI * 2) * n + ring * 0.37, u = (sec - Math.floor(sec)) * (PI * 2 * d / n), id = Math.floor(sec) % n;
    let v = 0.66 + (hash(id + ring * 31, ring) - 0.5) * 0.1 + (noise(x / 11, y / 11) - 0.5) * 0.12 + (noise(x / 48 + 9, y / 48) - 0.5) * 0.12;
    if (Math.abs(noise(x / 18 + id * 7, y / 18 + ring * 3) - 0.5) < 0.014) v -= 0.1;
    if (w < 1 || (ring && u < 1)) v -= 0.2;
    v = 0.66 + (v - 0.66) * 0.7;   // calm sand, so fighters stand out
    v -= 0.26 * clamp(1 - (R - d) / 12, 0, 1) * (lit > 0 ? 1 : 0.35);
    bg.tone(x, y, v);
    const worn = noise(x / 6, y / 6) < 0.72;
    if (worn && d > R - 12 && d < R - 7) bg.set(x, y, Math.floor(a * 45) & 1 ? '#94694a' : '#cbb78e');
    if (worn && (Math.abs(d - R + 12.5) < 0.6 || Math.abs(d - R + 6.5) < 0.6)) bg.set(x, y, '#8a5a38');
  } else if (d < R + 5) bg.tone(x, y, d < R + 1 || d > R + 4 ? 0 : 0.8 + lit * 0.1 - (Math.floor(a * 27) !== Math.floor((a + 0.008) * 27) ? 0.3 : 0));
  else { const s = (d - R - 5) % 9; bg.set(x, y, s < 1 ? '#8a6a48' : s > 7.6 ? '#38241a' : noise(x / 3, y / 3) > 0.62 ? '#6a4c36' : '#5e4230'); }
}
add('arena', bg);
const fans = [];
for (let row = 0; row < 7; row++) {
  const out = 9 + row * 9;
  for (let a = row * 0.03, was = null, gone = 0; a < PI * 2 + row * 0.03; a += 0.002) {   // a seat every 9 px along the row, whatever its curve; closer together around the top gate
    const q = wall(a), dx = q.x + q.nx * out, dy = q.y + q.ny * out, top = dy < 0 && Math.abs(dx) < 80, x = Math.round(CX + dx) - PAD, y = Math.round(CY + dy) - PAD;
    if (was) gone += Math.hypot(dx - was[0], dy - was[1]);
    was = [dx, dy];
    if (gone < (top ? 7 : 9) + (rnd() - 0.5) * 0.05) continue;
    gone = 0;
    if (x < -4 || x > 274 || y < -3 || y > 251 || GATES.some((g) => { const o = gateAt(dx, dy)(g); return o !== false && o < 23; }) || (!top && rnd() < 0.05)) continue;
    fans.push([x, y, Math.floor(rnd() * LOOKS), Math.round(((Math.atan2(q.ny, q.nx) - PI / 2) / (PI * 2) + 1) * FAN_TURNS) % FAN_TURNS]);   // seats face the sand
  }
}

// ---------- pack: trim the empty edges, then fill shelves, tallest first ----------
const W = 1024, map = {}, items = Object.entries(frames).map(([name, p]) => {
  let x0 = p.w, y0 = p.h, x1 = -1, y1 = -1;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.d[(y * p.w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) x0 = y0 = x1 = y1 = 0;
  if (/^(b_|bar|fill_|p_)/.test(name)) { x0 = y0 = 0; x1 = p.w - 1; y1 = p.h - 1; }   // stretched pieces keep their full size
  return { name, p, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}).sort((a, b) => b.h - a.h || b.w - a.w);
let X = 1, Y = 1, row = 0;
for (const f of items) { if (X + f.w + 1 > W) { X = 1; Y += row + 1; row = 0; } f.X = X; f.Y = Y; X += f.w + 1; row = Math.max(row, f.h); }
const sheet = new Px(W, Y + row + 1);
for (const { name, p, x0, y0, w, h, X, Y } of items) {
  for (let j = 0; j < h; j++) sheet.d.set(p.d.subarray(((y0 + j) * p.w + x0) * 4, ((y0 + j) * p.w + x0 + w) * 4), ((Y + j) * W + X) * 4);
  map[name] = [X, Y, w, h, x0, y0, p.w, p.h];
}
const file = png(sheet);
fs.writeFileSync(path.join(__dirname, '..', 'art.js'), '// Made by tools/bake-art.js. Do not edit.\nconst ART = { img: "data:image/png;base64,' + file.toString('base64') + '",\nturns: ' + JSON.stringify(Object.fromEntries(Object.entries(WHO).map(([k, v]) => [k, v[2]]))) + ',\nfans: ' + JSON.stringify(fans) + ',\n// name: x, y, width, height on the sheet, then the trimmed left and top edge and the full size\nmap: ' + JSON.stringify(map) + ' };\n');
if (process.argv[2]) fs.writeFileSync(process.argv[2], file);
console.log(items.length + ' pictures, sheet ' + W + 'x' + sheet.h + ', ' + Math.round(file.length / 1024) + ' KB, ' + fans.length + ' fans');
