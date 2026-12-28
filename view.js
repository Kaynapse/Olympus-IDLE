// THE PICTURE. Draws what the rules in game.js do, and turns taps into purchases. Art comes from art.js (made by tools/bake-art.js).
// One art pixel is two game px. The arena is drawn in arena px, the same the rules use; AY is where it starts on the screen.
const W = CFG.W, HC = CFG.hero, AH = CFG.arena.h, AY = 84;
const HP_Y = AY + AH, HP_H = 26, INFO_Y = HP_Y + HP_H + 2, SCROLL_Y = INFO_Y + 36, LIST_Y = SCROLL_Y + 48, LIST_X = 26, LIST_W = 488, PROG_X = 186, CROWD_Y = 40, CROWD_H = 40, CROWD_W = W - 122, BUY_W = 170, BUY_H = 44, BUY_X = LIST_W - BUY_W - 6;   // every buy button has the same size
const PITCH = 60, ICON_X = 38, TEXT_X = 74, NAME_Y = 20, VAL_Y = 41;   // one row, the same in every list: picture, two lines, button
const INK = '#2b1d1a', CREAM = '#f4ecd4', GOLD = '#f2d27a', DIM = '#4e3426', MUTED = '#6a5442', LIME = '#c8e08a', GLORY = '#cfa35c';
// K = screen pixels per game px. The canvas has the screen's real resolution and the camera zooms by K, so everything else still counts in game px
let K = 1;
// THE TYPE SCALE. Every text in the game uses one of these: [font, size in game px, outline in game px (only drawn where asked for)]
const TYPE = {
  currency: ['bold', 30],     // gold, glory
  header:   ['title', 28],    // STAGE N, window titles
  title:    ['title', 21],    // row titles, the scroll
  titleS:   ['title', 18],    // one step smaller, for text that doesn't fit
  body:     ['semi', 19],     // buttons, prices, sentences
  small:    ['medium', 17],   // levels, stat lines
  tiny:     ['medium', 15],   // one step smaller
  bonus:    ['bold', 26],     // the crowd's gold multiplier
  bar:      ['semi', 17, 1.5],   // labels on moving bars
  // over the arena: damage numbers, then words
  hit: ['bold', 20, 2], crit: ['bold', 27, 2], huge: ['bold', 34, 2.5],
  word: ['title', 26, 2], shout: ['title', 34, 2.5], boss: ['title', 42, 3],
};
const SMALLER = { title: 'titleS', body: 'small', small: 'tiny' };
const FACE = { title: [400, 'Marcellus', 'Marcellus-Regular'], medium: [500, 'Barlow Semi Condensed', 'BarlowSemiCondensed-Medium'], semi: [600, 'Barlow Semi Condensed', 'BarlowSemiCondensed-SemiBold'], bold: [700, 'Barlow Semi Condensed', 'BarlowSemiCondensed-Bold'] };
// a font that fails to load falls back to the phone's own, so the game always starts
const loadFaces = () => Promise.allSettled(Object.values(FACE).map(([weight, name, file]) => new FontFace(name, `url(fonts/${file}.ttf)`, { weight }).load().then((f) => document.fonts.add(f))));

// All letters are drawn once into one picture, at the exact size they have on this screen. Again only when the screen size changes.
let bakedK = 0;
const KERN = {};   // how much closer a pair of letters stands, as a share of the font size: KERN[face][second][first]
const bakeFonts = (scene) => {
  if (bakedK === K) return;
  bakedK = K;
  const tex = scene.textures.exists('letters') ? scene.textures.get('letters') : scene.textures.createCanvas('letters', 2048, 64), c = tex.context, WIDE = 2048, jobs = [], sets = {};
  const pen = (face, px) => { c.font = `${FACE[face][0]} ${px}px "${FACE[face][1]}", ${face === 'title' ? 'serif' : 'sans-serif'}`; }, wide = (s) => c.measureText(s).width;
  for (const face of Object.keys(FACE)) if (!KERN[face]) {
    pen(face, 200); KERN[face] = {};
    const one = []; for (let a = 33; a < 127; a++) one[a] = wide(String.fromCharCode(a));
    for (let b = 33; b < 127; b++) { const row = KERN[face][b] = {}; for (let a = 33; a < 127; a++) { const k = (wide(String.fromCharCode(a, b)) - one[a] - one[b]) / 200; if (Math.abs(k) > 0.004) row[a] = k; } }
  }
  let x = 1, y = 1, row = 0;
  for (const [key, [face, size, line = 0]] of Object.entries(TYPE)) {
    const px = size * K; pen(face, px);
    // the middle of a line is the middle of its capitals, so centred text looks centred
    const h = Math.round(px * 1.2), base = Math.round((h + c.measureText('H').actualBoundingBoxAscent) / 2), set = sets[key] = { h, chars: {}, fat: line ? {} : null };
    for (let code = 32; code < 127; code++) {
      const ch = String.fromCharCode(code), m = c.measureText(ch), kerning = {}; for (const [a, k] of Object.entries(KERN[face][code] || {})) { const n = Math.round(k * px); if (n) kerning[a] = n; }
      for (const r of line ? [0, line * K] : [0]) {
        const pad = Math.ceil(r) + 1, l = Math.ceil(m.actualBoundingBoxLeft) + pad, up = Math.ceil(m.actualBoundingBoxAscent) + pad, w = code === 32 ? 0 : l + Math.ceil(m.actualBoundingBoxRight) + pad, gh = code === 32 ? 0 : up + Math.ceil(m.actualBoundingBoxDescent) + pad;
        if (x + w + 1 > WIDE) { x = 1; y += row + 1; row = 0; }
        (r ? set.fat : set.chars)[code] = { x, y, width: w, height: gh, centerX: w >> 1, centerY: gh >> 1, xOffset: -l, yOffset: base - up, xAdvance: Math.round(m.width), data: {}, kerning };
        if (w) jobs.push([face, px, ch, x + l, y + up, r]);
        x += w + 1; row = Math.max(row, gh);
      }
    }
  }
  const tall = y + row + 1;
  tex.setSize(WIDE, tall); c.clearRect(0, 0, WIDE, tall); c.fillStyle = c.strokeStyle = '#ffffff'; c.lineJoin = 'round';
  for (const [face, px, ch, X, Y, r] of jobs) { pen(face, px); c.fillText(ch, X, Y); if (r) { c.lineWidth = r * 2; c.strokeText(ch, X, Y); } }
  tex.refresh(); tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  const cache = scene.cache.bitmapFont;
  for (const [key, { h, chars, fat }] of Object.entries(sets)) {
    for (const g of [...Object.values(chars), ...Object.values(fat || {})]) Object.assign(g, { u0: g.x / WIDE, v0: 1 - g.y / tall, u1: (g.x + g.width) / WIDE, v1: 1 - (g.y + g.height) / tall });
    if (!cache.exists(key)) cache.add(key, { data: { font: key, size: 1 }, texture: 'letters', frame: '__BASE' });
    Object.assign(cache.get(key).data, { lineHeight: h, chars, fat });
  }
};
const drawLetters = Phaser.GameObjects.BitmapText.prototype.renderWebGL;
// Text made of those letters, always on whole screen pixels. Changing it costs no new picture
class Words extends Phaser.GameObjects.BitmapText {
  constructor(scene, x, y, s, type, color, ox, oy, line) {
    super(scene, x, y, type, s, 1 / K, ox === 0.5 ? 1 : ox ? 2 : 0);
    this.type0 = type; this.k = K; this.outlined = line; this.y0 = y;
    this.setColor(color).setOrigin(ox, oy);
  }
  face(type) {
    if (this.type0 !== type) { this.font = this.type0 = type; this.fontData = this.scene.cache.bitmapFont.get(type).data; this._dirty = true; }
    return this;
  }
  setColor(c) { if (c !== this.color) { this.color = c; this.setTint(parseInt(c.slice(1), 16)); } return this; }
  // bump: a little bigger, if it fits the screen. hop: one art pixel higher. Both can be tweened from 1 to 0
  get bump() { return this._bump || 0; }
  set bump(v) { if (v === this._bump) return; this._bump = v; this.setScale(1); if (v > 0) this.setScale(1 + v * clamp((W - 16) / this.width - 1, 0, 0.2)); }
  get hop() { return this._hop || 0; }
  set hop(v) { this._hop = v; this.y = this.y0 - (v > 0.3 ? 2 : 0); }
  getTextBounds(round) {
    if (this.k !== K) { this.k = K; this._dirty = true; this.setFontSize(1 / K); }   // the letters were drawn again for a new screen size
    const b = super.getTextBounds(round);
    if (this._align && this.snapped !== b.characters) { this.snapped = b.characters; for (const q of b.characters) q.x = Math.round(q.x * K) / K; }
    return b;
  }
  // the outline is the same word in fatter letters, drawn first
  renderWebGL(renderer, t, ctx, matrix) {
    const b = t.getTextBounds(false), { x, y } = t, dx = (matrix ? matrix.tx : 0) - t.displayOriginX * t.scaleX, dy = (matrix ? matrix.ty : 0) - t.displayOriginY * t.scaleY;
    t.x = Math.round((x + dx) * K) / K - dx; t.y = Math.round((y + dy) * K) / K - dy;
    if (t.outlined && t.fontData.fat) {
      const chars = b.characters, color = t.tintTopLeft;
      if (t.lineOf !== chars) { const n = 1 / K; t.lineOf = chars; t.fat = chars.map((q) => { const g = t.fontData.fat[q.code]; return { ...q, glyph: g, x: q.x + (g.xOffset - q.glyph.xOffset) * n, y: q.y + (g.yOffset - q.glyph.yOffset) * n, w: g.width * n, h: g.height * n }; }); }
      b.characters = t.fat; t.setTint(0x2b1d1a);
      drawLetters(renderer, t, ctx, matrix);
      b.characters = chars; t.setTint(color);
    }
    drawLetters(renderer, t, ctx, matrix);
    t.x = x; t.y = y;
  }
}
const LOOK = { walker: 'foe', runner: 'run', brute: 'giant', head: 'head' };
const roman = (n) => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, c]) => { while (n >= v) { s += c; n -= v; } return s; }, '');
// normal capitals in lists
const nice = (s) => s.toLowerCase().replace(/^\w/, (c) => c.toUpperCase()).replace(/\bhp\b/g, 'HP').replace(' mars', ' Mars');
const RANK = ['defeat', 'boss', 'trial', 'trialWon', 'slain', 'roar', 'rome', 'unlock', 'joined', 'double'];   // announcements, most important first
// THE SECTIONS of the panel, in the order of the scroll. A new one needs a line here and a list with the same id in buildPanel.
// open = can you go there yet (at = the stage that opens it), news = is there something to do: that shows the red dot
const SECTIONS = [
  { id: 'hero', name: 'Hero', icon: 'i_dmg_0', about: 'Make your fighter stronger', news: (g) => UP.some((u) => g.canBuy(u.k)) },
  { id: 'rome', name: 'Rome', icon: 'h_colosseum_3', about: 'Build the city with glory', at: R.openBoss, open: (g) => g.romeOpen(), news: (g) => BK.some((k) => g.canBuild(k)) },
  { id: 'trials', name: 'Trials', icon: 'i_shields', about: 'Special fights, lasting rewards', at: CFG.trials.t.string.at, open: (g) => g.trialsOpen(), news: (g) => !g.S.trial && Object.entries(CFG.trials.t).some(([k, t]) => !g.won(k) && g.trueBest() > t.at) },
  { id: 'settings', name: 'Settings', icon: 'i_gear', about: 'Sound, effects and testing' },
];
const isOpen = (g, s) => !s.open || s.open(g), hasNews = (g, s) => g.S.tab !== s.id && isOpen(g, s) && !!s.news?.(g);
const TAU = Math.PI * 2, STEP = [0, 1, 0, 2];
const turn = (k, a) => ((Math.round(a / TAU * ART.turns[k]) % ART.turns[k]) + ART.turns[k]) % ART.turns[k];
const facing = (x, y, tx, ty) => Math.atan2(tx - x, -(ty - y));
const fitK = () => { const r = document.getElementById('game').getBoundingClientRect(); return Math.min((r.width || W) / W, (r.height || CFG.H) / CFG.H) * (window.devicePixelRatio || 1); };
const fitH = () => { const g = document.getElementById('game'), w = g.clientWidth || 540, h = g.clientHeight || 1170; return w > h * 0.72 ? 1170 : clamp(Math.round(270 * h / w) * 2, 1060, 1300); };

// how the stands behave: which share of them bobs, claps and waves, and how fast. Silent, then one line per crowd tier, then the full ROAR
const SHADE = { hero: 12, net: 8, guard: 8, beast: 8, wolf: 8, foe: 8, run: 8, giant: 12, boss: 14, hydra: 18, head: 7 };   // how far below the middle a shadow lies
const FAN = [[0, 0], [34, -8], [-34, -8], [0, -26], [62, -20], [-62, -20], [30, -40], [-30, -40], [84, 4], [-84, 4]];   // where a damage number may go when its spot is taken
const CHEER = [[0, 0, 0, 1], [0.25, 0, 0, 1], [0.6, 0.25, 0, 1.2], [0.85, 0.6, 0.25, 1.5], [1, 0.9, 0.6, 1.9], [1, 1, 1, 2.4]];

Object.assign(Play.prototype, {
  // ---------- building blocks ----------
  pic(parent, x, y, frame, scale = 2) { const i = this.add.image(x, y, 'art', frame).setScale(scale); parent?.add(i); return i; },
  px(parent, x, y, w, h, color, alpha = 1) { const i = this.add.image(x, y, 'art', 'px').setOrigin(0).setScale(w, h).setTint(color).setAlpha(alpha); parent?.add(i); return i; },
  txt(parent, x, y, s, size, color, ox = 0, oy = 0.5, line = false) {
    const t = this.add.existing(new Words(this, Math.round(x), Math.round(y), s, size, color, ox, oy, line));
    parent?.add(t);
    return t;
  },
  plate(parent, x, y, w, h, color) {
    const n = this.add.nineslice(x, y, 'art', 'b_' + color, w / 2, h / 2, 3, 3, 3, 5).setOrigin(0).setScale(2);
    n.look = 'b_' + color;
    n.wear = (f) => { if (n.look !== f) { n.look = f; n.setFrame(f); n.updateVertices(); } return n; };
    parent?.add(n);
    return n;
  },
  // a stretched picture whose ends keep their shape
  nine(parent, x, y, w, h, frame) { const n = this.add.nineslice(x, y, 'art', frame, w / 2, h / 2, 6, 6).setOrigin(0).setScale(2); parent.add(n); return n; },
  // a button is a plate that sinks when pressed. on() says whether it can be used now
  button(parent, x, y, w, h, color, label, size, cb, o = {}) {
    const b = { parent, x, y, w, h, color, cb, on: () => true, size, ...o, img: this.plate(parent, x, y, w, h, color) };
    b.t = this.txt(parent, x + w / 2, y + h / 2 - 4, label, size, INK, 0.5);
    b.set = (color, label, ink = color === 'gold' || color === 'cream' ? INK : CREAM) => { b.color = color; b.t.setText(label).setColor(ink); b.draw(); return b; };
    b.draw = () => { b.img.wear('b_' + b.color + (b.down ? '_d' : '')); b.t.y = b.y + b.h / 2 - 4 + (b.down ? 4 : 0); if (b.extra) for (const q of b.extra) q.y = q.y0 + (b.down ? 4 : 0); };
    b.press = (d) => { if (b.down !== d) { b.down = d; b.draw(); } };
    b.show = (v) => { b.hidden = !v; b.img.setVisible(v); b.t.setVisible(v); if (b.extra) for (const q of b.extra) q.setVisible(v); };
    b.set(color, label);
    return b;
  },
  bar(parent, x, y, w, h, fill) {
    const back = this.add.nineslice(x, y, 'art', 'bar', w / 2, h / 2, 2, 2, 2, 2).setOrigin(0).setScale(2);
    parent.add(back);
    const mk = (f) => this.pic(parent, x + 2, y + 2, 'fill_' + f, 1).setOrigin(0).setScale(w - 4, (h - 4) / 12);
    const ghost = mk('lost'), f = mk(fill), b = { back, ghost, fill: f, v: 1, g: 1, w: w - 4 };
    b.look = (k) => { if (b.k !== k) { b.k = k; f.setFrame('fill_' + k); } };
    // the lost part stays dark red for a moment, so you can see how much a hit took
    b.set = (v, dt) => { v = clamp(v, 0, 1); if (v >= b.g) b.g = v; else if ((b.wait = (b.wait || 0.25) - dt) <= 0) { b.g = Math.max(v, b.g - dt * 1.6); b.wait = 0.001; } if (v < b.v - 1e-4 && b.g - b.v < 0.01) b.wait = 0.25; b.v = v; f.scaleX = Math.round(b.w * v / 2) * 2; ghost.scaleX = Math.round(b.w * b.g / 2) * 2; };
    b.show = (v) => { back.setVisible(v); f.setVisible(v); ghost.setVisible(v); };
    return b;
  },

  // ---------- setup ----------
  create() {
    bakeFonts(this);
    if (!this.textures.exists('art')) this.textures.addAtlas('art', SHEET, { frames: Object.fromEntries(Object.entries(ART.map).map(([k, [x, y, w, h, l, t, fw, fh]]) => [k, { frame: { x, y, w, h }, rotated: false, trimmed: true, spriteSourceSize: { x: l, y: t, w, h }, sourceSize: { w: fw, h: fh } }])) });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches && !loadSave().opt) Object.assign(this.S.opt, { shake: 0.4, flash: 0 });
    this.flying = { grain: 0, stone: 0, den: 0 };   // collected but still in the air: hidden from the counters
    this.men = new Map(); this.anims2 = []; this.slotT = 0; this.tipQ = []; this.modals = []; this.btns = [];
    this.shotSeen = 1e9; this.aim = 0; this.loose = 0; this.kick = { x: 0, y: 0 }; this.crowdT = 0; this.party = 0; this.gasp = 0; this.hurtGlow = 0; this.goldShown = this.S.gold;
    this.allyCd = { net: 1, shield: 1, wolf: 1 };
    this.buildPanel();
    this.buildArena();
    this.buildTop();
    this.buildWait();
    this.tweens.timeScale = SPEED;   // arrows and coins must keep up with ?speed
    this.relayout();
    this.enterStage();
    if (JUMP && JUMP_TO && !JUMPS[QS.get('jump')]) this.note('Started from nearest save: stage ' + JUMP_FROM);
    this.applyAway();
    this.time.addEvent({ delay: CFG.save.everyS * 1000, loop: true, callback: () => this.saveGame() });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveGame(); else this.applyAway(); this.playMusic(); });
    window.addEventListener('pagehide', () => this.saveGame());
    let wait; window.addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (fitH() !== CFG.H || Math.abs(fitK() - K) > 1e-3) this.relayout(); }, 150); });
    // the music loads after the game is up, and browsers allow sound only after a tap
    this.load.audio('march', 'music/roman-march.ogg'); for (const k of ['cheer', 'unroll', 'thump']) this.load.audio(k, `sounds/${k}.ogg`); this.load.once('complete', () => this.playMusic()); this.load.start();
    this.input.once('pointerup', () => { this.tapped = true; this.playMusic(); });
    const at = (p) => ({ id: p.id, x: p.x / K, y: p.y / K, wasCanceled: p.wasCanceled });   // fingers come in screen pixels
    this.input.on('pointerdown', (p) => this.touch(at(p)));
    this.input.on('pointermove', (p) => this.drag(at(p)));
    this.input.on('pointerup', (p) => this.release(at(p)));
    this.input.on('pointerupoutside', (p) => this.release(at(p)));
    this.input.on('gameout', () => this.release(null));
    this.input.on('wheel', (p, o, dx, dy) => { if (!this.modals.length) { this.fling = 0; this.scrollBy(dy); } });
  },

  // starts, pauses or resumes the loop, whatever is right now. Silent while the game is hidden
  playMusic() {
    if (!this.tapped || !this.cache.audio.exists('march')) return;
    const m = this.march = this.march || this.sound.add('march', { loop: true, volume: 0.5 });
    if (document.hidden || !this.S.opt.music) m.pause(); else if (m.isPaused) m.resume(); else if (!m.isPlaying) m.play();
  },

  // a sound effect, never twice within gap seconds. Quiet until the first tap, like the music
  sfx(name, gap = 0) {
    const now = performance.now() / 1000, last = this.heard ||= {};
    if (!this.tapped || !this.S.opt.sfx || document.hidden || !this.cache.audio.exists(name) || now - (last[name] ?? -1e9) < gap) return;
    last[name] = now;
    this.sound.play(name, { volume: 0.6 * this.S.opt.sfx, rate: rnd(0.95, 1.05) });
  },

  // only the list below the arena grows and shrinks with the screen
  relayout() {
    CFG.H = fitH(); K = fitK();
    this.scale.zoom = 1 / (window.devicePixelRatio || 1); this.scale.resize(Math.round(W * K), Math.round(CFG.H * K));
    this.cameras.main.setOrigin(0).setZoom(K); bakeFonts(this);
    for (const p of this.pillars) p.foot.y = CFG.H - 28;
    this.scrollBy(0);
  },

  buildPanel() {
    const S = this.S;
    this.pic(null, 0, HP_Y, 'board').setOrigin(0).setDepth(0);
    this.lists = {};
    const list = (k, top, n, pitch = PITCH) => { const c = this.add.container(LIST_X, top).setDepth(2); return this.lists[k] = { c, top, pitch, h: n * pitch + 4, y: 0, rows: [] }; };
    // THE ROW, the same in every list: a picture, title and level, one line of effect, one button. Tapping anywhere on it presses the button
    const row = (L, i, k, icon, act, hold) => {
      const y = i * L.pitch, h = L.pitch, r = { k, y, h, L, act, x0: ICON_X, bg: this.plate(L.c, 0, y, LIST_W, h, 'row') };
      r.flash = this.plate(L.c, 0, y, LIST_W, h, 'row_flash').setAlpha(0);
      r.shine = this.px(L.c, 0, y, 14, h - 2, 0xffffff, 0).setVisible(false);
      r.icon = this.pic(L.c, ICON_X, y + 30, icon);
      r.name = this.txt(L.c, TEXT_X, y + NAME_Y, '', 'title', INK); r.lv = this.txt(L.c, 0, y + NAME_Y + 1, '', 'small', MUTED); r.val = this.txt(L.c, TEXT_X, y + VAL_Y, '', 'small', MUTED);
      r.btn = this.button(L.c, BUY_X, y + 9, BUY_W, BUY_H, 'gold', '', 'body', act, { list: L, row: r, hold });
      r.cost = [0, 1].map(() => ({ s: this.pic(L.c, 0, 0, 's_coin').setVisible(false), t: this.txt(L.c, 0, 0, '', 'body', INK).setVisible(false) }));
      r.btn.extra = r.cost.flatMap((c) => [c.s, c.t]);
      L.rows.push(r);
      return r;
    };
    const H = list('hero', LIST_Y, UP.length);
    UP.forEach((u, i) => {
      const r = row(H, i, u.k, `i_${u.k}_0`, () => this.tapBuy(r), () => this.canBuy(u.k));
      r.auto = this.button(H.c, BUY_X - 44, r.y + 12, 38, 36, 'gold', 'A', 'body', () => this.switchAuto(u.k), { list: H });
      r.auto.show(false);
    });
    const Rm = list('rome', LIST_Y + 28, BK.length);
    BK.forEach((k, i) => { const r = row(Rm, i, k, `h_${k}_0`, () => this.tapBuild(r), () => this.canBuild(k)); });
    const T = list('trials', LIST_Y, Object.keys(CFG.trials.t).length);
    Object.keys(CFG.trials.t).forEach((k, i) => {
      const r = row(T, i, k, 'i_' + k, () => this.tapTrial(r.k));   // which trial a row shows can change, see drawTrialList
      r.sign = this.pic(T.c, BUY_X + BUY_W / 2, r.y + 29, 's_lock');
    });
    const sets = this.settings(), O = list('settings', LIST_Y, sets.length);
    sets.forEach((o, i) => { const r = row(O, i, o.k, 'i_' + (o.icon || o.k), () => { o.act(r); this.saveGame(); this.refresh(); }); r.o = o; });
    this.thumb = this.px(null, LIST_X + LIST_W + 1, LIST_Y, 4, 40, 0xd9a63e).setDepth(3);

    // Rome's first line, what it has in store, stays in place while the buildings scroll under it
    this.resBox = this.add.container(0, 0).setDepth(3);
    this.resBox.add(this.add.image(0, HP_Y, 'art', 'board').setScale(2).setOrigin(0).setCrop(0, (SCROLL_Y - HP_Y) / 2, 270, 37));
    this.resLine = this.add.container(0, LIST_Y); this.resBox.add(this.resLine);
    this.buildScroll(row);

    // the header hides rows that scroll up, up to the middle of the rolled scroll
    const g = this.head = this.add.container(0, 0).setDepth(10);
    this.headBoard = this.pic(g, 0, HP_Y, 'board').setOrigin(0).setCrop(0, 0, 270, (SCROLL_Y + 24 - HP_Y) / 2);
    this.gFly = this.add.container(0, 0); g.add(this.gFly); this.air = 0;   // rewards in flight: over the arena, but under every bar, tab and number of the panel
    this.resTxt = Object.keys(RES).map((k, i) => { const x = LIST_X + 4 + i * 166; return { k, x: x + 10, sign: this.pic(this.resLine, x + 10, 12, 's_' + k), t: this.txt(this.resLine, x + 26, 12, '', 'body', CREAM), rate: this.txt(this.resLine, 0, 12, '', 'small', '#c8b594') }; });
    this.pillars = [0, W - 20].map((x) => {
      this.px(g, x ? x - 6 : x + 18, HP_Y + HP_H, 8, 700, 0x1a0e08, 0.3);
      this.pic(g, x, HP_Y + HP_H + 26, 'p_shaft').setOrigin(0); this.pic(g, x, HP_Y + HP_H, 'p_cap').setOrigin(0);
      return { foot: this.pic(g, x, 0, 'p_foot').setOrigin(0) };
    });
    this.hpBar = this.bar(g, 0, HP_Y, W, HP_H, 'red');   // the hero's health
    this.hpTxt = this.txt(g, W / 2, HP_Y + HP_H / 2, '', 'bar', CREAM, 0.5, 0.5, true);
    this.heartPics = [0, 1, 2].map((i) => this.pic(g, W / 2 + (i - 1) * 34, HP_Y - 14, 's_heart').setVisible(false));
    this.coinPic = this.pic(g, LIST_X + 14, INFO_Y + 17, 's_coin');
    this.goldTxt = this.txt(g, LIST_X + 36, INFO_Y + 17, '', 'currency', GOLD);
    this.gloryTxt = this.txt(g, LIST_X + LIST_W - 2, INFO_Y + 17, '', 'currency', GLORY, 1);
    this.gloryPic = this.pic(g, 0, INFO_Y + 17, 's_laurel');
    // the rolled scroll: the section you are in, and the seal that opens the rest
    this.roll = this.nine(g, LIST_X - 6, SCROLL_Y, LIST_W + 12, 44, 'roll');
    this.rollTxt = this.txt(g, W / 2, SCROLL_Y + 22, '', 'header', INK, 0.5);
    this.seal = this.pic(g, LIST_X + LIST_W - 32, SCROLL_Y + 22, 'seal');
    this.sealDot = this.pic(g, LIST_X + LIST_W - 16, SCROLL_Y + 10, 'dot').setVisible(false);
    this.scrollBtn = { parent: g, x: LIST_X - 6, y: SCROLL_Y - 2, w: LIST_W + 12, h: 48, press: (d) => { this.seal.y = SCROLL_Y + (d ? 24 : 22); }, cb: () => this.openScroll(!this.scrollOpen) };
  },

  // THE SCROLL. It slides out from under its roll, over the list only; the fight goes on
  buildScroll(row) {
    const c = this.sheet = this.add.container(LIST_X, 0).setDepth(4).setVisible(false), h = this.sheetH = SECTIONS.length * PITCH + 8;
    this.px(c, 0, h + 26, LIST_W, 8, 0x140a06, 0.4);
    this.plate(c, 0, -20, LIST_W, h + 30, 'sheet');
    const L = this.menu = { c, pitch: PITCH, rows: [] };
    for (const [i, s] of SECTIONS.entries()) {
      const r = row(L, i, s.id, s.icon, () => this.openTab(s.id));
      r.btn.show(false); r.bg.setVisible(false);
      r.dot = this.pic(c, LIST_W - 34, r.y + 30, 'dot'); r.lock = this.pic(c, LIST_W - 34, r.y + 30, 's_lock');
      r.btn = { parent: c, press: (d) => { r.flash.setAlpha(d || s.id === this.S.tab ? 0.8 : 0); }, cb: r.act };
      if (i) this.px(c, 14, r.y - 2, LIST_W - 28, 2, 0xc4a870);
    }
    this.nine(c, -6, h, LIST_W + 12, 28, 'rod');
    this.outside = { press: () => {}, cb: () => this.openScroll(false) };
    this.scrollOpen = false;
  },
  openScroll(open) {
    if (this.scrollOpen === open) return;
    this.scrollOpen = open; this.fling = 0;
    const c = this.sheet, hidden = LIST_Y - this.sheetH - 40;
    this.tweens.killTweensOf(c);
    if (open) { if (!c.visible) c.y = hidden; c.setVisible(true); this.drawScroll(); this.sfx('unroll'); }
    this.tweens.add({ targets: c, y: open ? LIST_Y - 2 : hidden, duration: (open ? 250 : 200) * SPEED, ease: open ? 'Cubic.easeOut' : 'Cubic.easeIn', onComplete: () => { if (!open) { c.setVisible(false); this.sfx('thump'); } } });
  },
  drawScroll() {
    const now = SECTIONS.find((s) => s.id === this.S.tab), room = LIST_W - TEXT_X - 60;
    this.rollTxt.setText(now.name.toUpperCase());
    this.sealDot.setVisible(SECTIONS.some((s) => hasNews(this, s)));
    if (!this.scrollOpen) return;
    this.menu.rows.forEach((r, i) => {
      const s = SECTIONS[i], open = isOpen(this, s);
      this.label(r, s.name, '', open ? s.about : 'Opens after stage ' + s.at, room);
      r.icon.setAlpha(open ? 1 : 0.45); r.lock.setVisible(!open); r.dot.setVisible(hasNews(this, s)); r.btn.press(false);
    });
  },

  buildTop() {
    const g = this.add.container(0, 0).setDepth(10);
    this.pic(g, 0, AY, 'board').setOrigin(0, 1);   // the same wood as below
    this.px(g, 0, AY - 2, W, 2, 0x2b1d1a);
    // line 1: the stage and how far it is. On a boss stage the same bar is his health
    this.stageTxt = this.txt(g, 10, 20, '', 'header', CREAM);
    this.prog = this.bar(g, PROG_X, 7, W - 4 - PROG_X, 26, 'gold');
    this.progTxt = this.txt(g, (PROG_X + W - 4) / 2, 20, '', 'bar', CREAM, 0.5, 0.5, true);
    const c = this.add.container(0, 0); g.add(c);
    // line 2, the crowd bar: a tick per tier, a streak badge that only shows when it pays, and the gold bonus in its own dark box, so it reads on any fill
    const b = this.crowdBar = this.bar(c, 4, CROWD_Y, CROWD_W, CROWD_H, 'bronze'), y = CROWD_Y + 2, h = CROWD_H - 4, mid = CROWD_Y + CROWD_H / 2; b.ghost.setAlpha(0);
    c.addAt(this.px(null, 6, y, CROWD_W - 4, h, 0x5c4522), c.getIndex(b.back) + 1);
    this.shine = this.px(c, 6, y, 32, h, 0xfff6d8, 0.3).setVisible(false);
    this.crowdGlow = this.px(c, 6, y, CROWD_W - 4, h, 0xfff6d8, 0);
    this.marks = CFG.hype.tiers.slice(0, -1).map((t) => { return this.px(c, 6 + Math.round((CROWD_W - 4) * t / 200) * 2, y, 2, h, 0xffffff); });
    this.hypeTxt = this.txt(c, 20, mid, '', 'bar', CREAM, 0, 0.5, true);
    const box = CROWD_W + 2; c.add(this.add.nineslice(box, CROWD_Y, 'art', 'bar', (W - 4 - box) / 2, CROWD_H / 2, 2, 2, 2, 2).setOrigin(0).setScale(2));
    this.bonusTxt = this.txt(c, 0, mid, '', 'bonus', GOLD);
    this.bonusPic = this.pic(c, 0, mid, 'coin_0'); this.bonusMid = (box + W - 4) / 2;
    this.badge = [this.plate(c, 330, mid - 13, 56, 28, 'red'), this.txt(c, 358, mid - 3, '', 'bar', CREAM, 0.5)];
    this.tierWas = 0; this.tierFlash = 0; this.closeT = 0;
  },

  // a dashed circle, one thin art pixel wide, cut off at the wall. Several frames let the dashes creep round
  ringPic(key, rad, dash, color, frames) {
    const A = CFG.arena, r = Math.round(rad / 2), n = 2 * r + 5, m = r + 2;
    if (this.textures.exists(key)) this.textures.remove(key);
    const t = this.textures.createCanvas(key, n * frames, n), c = t.getContext();
    for (let f = 0; f < frames; f++) {
      const steps = Math.round(TAU * r * 1.5), per = TAU * r / Math.round(TAU * r / (dash * 1.8));
      for (let i = 0; i < steps; i++) {
        const q = i / steps * TAU, x = Math.round(Math.cos(q) * r), y = Math.round(Math.sin(q) * r), on = (q * r + f / frames * per) % per < dash;
        if (!on || !this.inside({ x: HC.x + x * 2, y: HC.y + y * 2 }, -4)) continue;
        c.fillStyle = color; c.fillRect(f * n + m + x, m + y, 1, 1);
      }
      t.add(f, 0, f * n, 0, n, n);
    }
    t.refresh();
    return this.add.image(HC.x, HC.y, key, 0).setScale(2);
  },

  buildArena() {
    // everything in here shakes together
    const w = this.world = this.add.container(0, AY).setDepth(5), layer = () => { const c = this.add.container(0, 0); w.add(c); return c; };
    this.floor = this.pic(w, -16, -16, 'arena').setOrigin(0);
    this.gCrowd = layer(); this.gRing = layer(); this.gShade = layer(); this.gNeck = layer(); this.gMen = layer(); this.gBars = layer(); this.gPals = layer(); this.gHero = layer(); this.gFx = layer();   // enemies, their health, allies, the hero on top
    const A = CFG.arena;
    this.fans = ART.fans.map(([x, y, look, t]) => { const d = Math.hypot(A.x - x * 2, A.y - y * 2); return { img: this.pic(this.gCrowd, x * 2, y * 2, `fan${look}_${t}_0`), n: `fan${look}_${t}_`, x: x * 2, y: y * 2, ix: Math.round((A.x - x * 2) / d) * 2, iy: Math.round((A.y - y * 2) / d) * 2, a: Math.atan2(y * 2 - A.y, x * 2 - A.x), ph: rnd(0, 9), sp: rnd(1.5, 4), mood: Math.random(), pose: 0, up: 0 }; });
    this.flags = [[76, 18, 'red'], [176, 6, 'blue'], [352, 6, 'gold'], [452, 18, 'red'], [12, 408, 'gold'], [514, 408, 'blue'], [70, 458, 'red'], [456, 458, 'gold']].map(([x, y, c], i) => ({ img: this.pic(this.gCrowd, x, y, `flag_${c}_0`), c, i }));
    this.rangeRing = this.ringPic('range', CFG.weapons.bow.range, 7, '#f4ecd4', 8).setAlpha(0.35);
    this.gRing.add(this.rangeRing);
    this.shade = (k, x, y) => this.pic(this.gShade, x, y + SHADE[k], 'shade_' + k);   // all shadows lie under all fighters
    this.pic(this.gHero, HC.x, HC.y + 4, 'halo').setAlpha(0.85); this.hero = this.pic(this.gHero, HC.x, HC.y, 'hero_0_0'); this.shade('hero', HC.x, HC.y);
    this.allies = Object.fromEntries(Object.entries(CFG.warriors.k).map(([k, a]) => [k, { a, look: { net: 'net', shield: 'guard', wolf: 'beast' }[k], img: this.pic(this.gPals, a.x, a.y, 'net_0_0'), act: 0, ox: 0, oy: 0 }]));
    for (const o of Object.values(this.allies)) o.lv = this.txt(this.gRing, o.a.x + (o.look === 'guard' ? 38 : 0), o.a.y + (o.look === 'guard' ? 8 : 32), '', 'small', INK, 0.5).setAlpha(0.6);
    for (const o of Object.values(this.allies)) o.shade = this.shade(o.look, o.a.x, o.a.y);
    this.wolf = { img: this.pic(this.gPals, 0, 0, 'wolf_0_0'), shade: this.shade('wolf', 0, 0), x: this.allies.wolf.a.x + 34, y: this.allies.wolf.a.y + 14, run: null };
    this.bits = Array.from({ length: 140 }, () => ({ img: this.px(this.gFx, 0, 0, 4, 4, 0xffffff).setVisible(false), life: 0 }));   // small square bits, reused
    this.bitAt = 0;

    // coloured edges: red when hurt, gold when the crowd roars
    const EH = Math.ceil(AH / 4), t = this.textures.createCanvas('edge', 135, EH), c = t.getContext(), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < EH; y++) for (let x = 0; x < 135; x++) { const q = Math.max(0, 1 - Math.min(x, 134 - x, y, EH - 1 - y) / 26) ** 1.6 * 16; if (q > B4[(y & 3) * 4 + (x & 3)] + 0.5) { c.fillStyle = '#ffffff'; c.fillRect(x, y, 1, 1); } }
    t.refresh();
    this.edge = this.add.image(0, AY, 'edge').setOrigin(0).setScale(4).setDepth(6).setAlpha(0);

    // words and numbers don't shake, so they stay readable
    const o = this.over = this.add.container(0, AY).setDepth(8);
    this.nums = Array.from({ length: 30 }, () => this.txt(o, 0, 0, '', 'hit', CREAM, 0.5, 0.5, true).setVisible(false));
    this.sayTxt = this.txt(o, W / 2, 150, '', 'shout', CREAM, 0.5, 0.5, true).setAlpha(0);
    this.lost = this.add.container(0, 0).setAlpha(0); o.add(this.lost);
    this.lostBg = this.plate(this.lost, 60, 6, W - 120, 80, 'dark');
    this.lostTxt = [this.txt(this.lost, W / 2, 24, '', 'title', '#ffb09a', 0.5), this.txt(this.lost, W / 2, 40, '', 'body', CREAM, 0.5, 0)];
    this.trialTxt = this.txt(o, W / 2, 62, '', 'word', '#e8d4ff', 0.5, 0.5, true);
    this.dbg = this.txt(o, 8, AH - 14, '', 'bar', '#e6d6ac', 0, 0.5, true);
  },

  // ---------- touch: rows act when you let go, so a scroll never buys anything ----------
  hits(p) {
    const top = this.modals.at(-1), L = this.lists[this.S.tab];
    const at = (b) => { const m = b.parent; return p.x >= m.x + b.x && p.x < m.x + b.x + b.w && p.y >= m.y + b.y && p.y < m.y + b.y + b.h; };
    if (top) return top.btns.find((b) => !b.hidden && at(b));
    if (at(this.scrollBtn)) return this.scrollBtn;
    if (this.scrollOpen) return (p.y >= LIST_Y && this.menu.rows.find((r) => at({ parent: this.sheet, x: 0, y: r.y, w: LIST_W, h: r.h }))?.btn) || this.outside;
    const free = this.btns.find((b) => !b.hidden && at(b));
    if (free) return free;
    if (p.y < L.top) return null;
    for (const r of L.rows) { if (r.auto && !r.auto.hidden && at({ parent: L.c, x: r.auto.x - 8, y: r.y, w: r.auto.w + 12, h: r.h })) return r.auto; if (at({ parent: L.c, x: 0, y: r.y, w: LIST_W, h: r.h })) return r.btn; }
    return null;
  },
  touch(p) {
    if (this.finger) this.release({ id: this.finger.id });   // a second thumb: the first tap still counts
    const L = this.lists[this.S.tab], gliding = Math.abs(this.fling || 0) > 1 && !this.modals.length && !this.scrollOpen && p.y > L.top;
    const b = gliding ? null : this.hits(p);   // a tap on a gliding list only stops it
    this.fling = 0;
    this.finger = { id: p.id, b, y: p.y, y0: p.y, x0: p.x, list: !this.modals.length && !this.scrollOpen && p.y > LIST_Y ? L : null, at: performance.now() + 380, run: this.S.run, t: performance.now(), v: 0 };
    b?.press(true);
  },
  drag(p) {
    const f = this.finger;
    if (!f || p.id !== f.id) return;
    if (!f.moved && Math.abs(p.y - f.y0) > 10 && f.list && !f.held) { f.moved = true; f.b?.press(false); f.b = null; f.y = p.y; }
    if (!f.moved && !f.held && f.list && Math.abs(p.x - f.x0) > 24 && Math.abs(p.x - f.x0) > 1.5 * Math.abs(p.y - f.y0)) { f.swipe = true; f.list = null; f.b?.press(false); f.b = null; }
    if (f.b && !f.held && (Math.abs(p.x - f.x0) > 60 || Math.abs(p.y - f.y0) > 40)) { f.b.press(false); f.b = null; }
    if (!f.moved) return;
    const now = performance.now(), dy = f.y - p.y;
    f.v = f.v * 0.6 + dy / Math.max(8, now - f.t) * 0.4; f.t = now; f.y = p.y;
    this.scrollBy(dy);
  },
  release(p) {
    const f = this.finger;
    if (!f || (p && p.id !== f.id)) return;
    if (p?.wasCanceled) p = null;   // the phone took the finger away
    this.finger = null;
    f.b?.press(false);
    if (p && f.swipe && f.run === this.S.run && Math.abs(p.x - f.x0) > 60) return this.swipe(p.x < f.x0 ? 1 : -1);
    if (p && f.moved) this.fling = performance.now() - f.t < 80 ? f.v * 16 : 0;
    if (p && f.b && !f.held && !f.b.hidden && f.run === this.S.run) { this.buzz(8); f.b.cb(f.b); }
  },
  // holding a row keeps buying it; stops when the run changes, so a trial ending can't spend your main gold
  holdTick() {
    const f = this.finger, now = performance.now();
    if (Math.abs(this.fling || 0) > 0.2) { this.scrollBy(this.fling); this.fling *= 0.94; }
    if (!f?.b?.hold || now < f.at) return;
    if (this.modals.length || f.run !== this.S.run) return this.release(null);
    if (!f.b.hold()) return;
    f.held = true; f.at = now + 110;
    f.b.cb(f.b);
  },
  scrollBy(dy) {
    for (const [k, L] of Object.entries(this.lists)) {
      const on = k === this.S.tab, max = Math.max(0, L.h - (CFG.H - L.top));
      if (on) L.y = clamp(L.y + dy, 0, max);
      L.c.setVisible(on).y = L.top - Math.round(L.y);
      if (on) { const v = CFG.H - L.top; this.thumb.setVisible(max > 0).setScale(4, Math.round(v * v / L.h)).y = L.top + L.y * v / L.h; }
    }
  },
  openTab(k) {
    const s = SECTIONS.find((x) => x.id === k);
    if (!isOpen(this, s)) return this.note(s.name.toUpperCase() + (s.name.endsWith('s') ? ' open' : ' opens') + ' after stage ' + s.at);
    this.S.tab = k; this.fling = 0;
    this.openScroll(false);
    this.refresh(); this.redraw();
  },
  // a finger across the list: the next open section on that side slides in
  swipe(step) {
    const i = SECTIONS.findIndex((s) => s.id === this.S.tab), side = step > 0 ? SECTIONS.slice(i + 1) : SECTIONS.slice(0, i).reverse(), s = side.find((x) => isOpen(this, x));
    if (!s) return;
    this.openTab(s.id);
    const c = this.lists[s.id].c; this.tweens.killTweensOf(c); c.x = LIST_X + step * 80;
    this.tweens.add({ targets: c, x: LIST_X, duration: 160 * SPEED, ease: 'Cubic.easeOut' });
  },

  // ---------- shop feedback ----------
  tapBuy(r) { if (this.buy(r.k)) this.fxBuy(r.k); else this.refuse(r, !this.banned(r.k)); this.refresh(); },
  tapBuild(r) {
    const was = this.houseLook(r.k), n = this.S.b[r.k];
    if (!this.build(r.k)) { this.refuse(r); return this.refresh(); }
    this.bought(r);
    r.icon.setFrame(`h_${r.k}_${this.houseLook(r.k)}`).setAlpha(1);
    this.tweens.killTweensOf(r.icon);
    r.icon.setScale(2.7, 1.1); this.tweens.add({ targets: r.icon, scaleX: 2, scaleY: 2, duration: 380, ease: 'Back.easeOut' });
    for (const x of [-22, 0, 22]) this.flip('dust', 5, r.L.c, r.icon.x + x, r.y + 53, 14);
    if (this.houseLook(r.k) !== was && n) this.flip('hit', 4, r.L.c, r.icon.x, r.y + 29, 12, 3);
    if (R.b[r.k].prod && R.doubleAt.includes(this.S.b[r.k])) this.cheer('double', R.b[r.k].name + ' DOUBLED!', GOLD, 'shout', 1300);
    this.saveGame();
    this.refresh();
  },
  houseLook(k) { const n = this.S.b[k], at = R.look[R.b[k].kind === 'big' ? 'big' : 'steady']; return at.filter((x) => n >= x).length; },
  // the row lights up, its number jumps, gold bits leave the button
  bought(r, auto) {
    this.tweens.killTweensOf(r.flash);
    r.flash.setAlpha(this.S.opt.flash ? auto ? 0.45 : 0.75 : 0.25); this.tweens.add({ targets: r.flash, alpha: 0, duration: 260 });
    this.tweens.killTweensOf(r.val);
    r.val.hop = 1; this.tweens.add({ targets: r.val, hop: 0, duration: 160 });
    if (!auto) { this.buzz(14); for (let i = 0; i < 7; i++) this.spark(r.L.c, r.btn.x + rnd(10, r.btn.w - 10), r.y + 14, i % 3 ? 0xf2d27a : 0xfff6d8); }
  },
  fxBuy(k, auto) {
    const r = this.lists.hero.rows.find((x) => x.k === k), now = performance.now();
    if (this.S.tab === 'hero') this.bought(r, auto);
    r.play = 0;   // the picture acts out what you bought
    if (now - (this.auraAt || 0) < 450) return;
    this.auraAt = now;
    const i = this.pic(this.gFx, HC.x, HC.y - 26, `i_${k}_0`).setAlpha(0.95);   // and it reaches the hero
    this.tweens.add({ targets: i, y: HC.y - 74, duration: 620, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: i, alpha: 0, delay: 380, duration: 240, onComplete: () => i.destroy() });
    for (let j = 0; j < 8; j++) this.bit(HC.x + rnd(-20, 20), HC.y + rnd(-6, 18), 0, rnd(-90, -40), rnd(0.35, 0.6), 0xf2d27a, 4, 0);
  },
  refuse(r, poor = true) {
    this.tweens.killTweensOf(r.btn);
    r.no = 0.28;
    if (poor) { this.goldRed = r.L === this.lists.hero ? 0.35 : 0; this.resRed = r.L === this.lists.rome ? 0.35 : 0; }
    this.buzz(25);
  },
  buzz(ms) { if (this.S.opt.buzz) try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } },
  spark(parent, x, y, color) {
    const q = this.px(parent, x, y, 4, 4, color);
    this.tweens.add({ targets: q, x: x + rnd(-34, 34), y: y - rnd(16, 46), duration: rnd(240, 420), ease: 'Quad.easeOut' });
    this.tweens.add({ targets: q, alpha: 0, delay: 200, duration: 200, onComplete: () => q.destroy() });
  },

  // ---------- fight feedback. Small hits get small effects, big ones get the screen ----------
  flip(name, n, parent, x, y, fps, scale = 2, o = {}) { const img = this.pic(parent, x, y, name + '_0', scale); if (o.rot) img.setRotation(o.rot); this.anims2.push({ img, name, n, fps, t: 0 }); return img; },
  bit(x, y, vx, vy, life, color, size = 4, g = 260) {
    const b = this.bits[this.bitAt = (this.bitAt + 1) % this.bits.length];
    Object.assign(b, { x, y, vx, vy, life, full: life, g }); b.img.setVisible(true).setAlpha(1).setTint(color).setScale(size).setPosition(x, y);
  },
  spray(x, y, a, spread, n, speed, colors, size = 4) { for (let i = 0; i < n; i++) { const q = a + rnd(-spread, spread), v = speed * rnd(0.4, 1); this.bit(x, y, Math.cos(q) * v, Math.sin(q) * v, rnd(0.2, 0.45), colors[i % colors.length], size); } },
  fxShot(t, n, land) {
    const a = this.aim = facing(HC.x, HC.y, t.x, t.y), ux = Math.sin(a), uy = -Math.cos(a), i = Math.round(a / TAU * 32);
    this.loose = 0.09; this.kick.x = -ux * 4; this.kick.y = -uy * 4;
    const to = this.spot(t), ar = this.pic(this.gFx, HC.x + ux * 26, HC.y + uy * 26, 'arrow_' + ((i % 32) + 32) % 32);
    if (n > 1.5) ar.setTint(0xffe08a);
    this.tweens.add({ targets: ar, x: to.x - ux * 12, y: to.y - uy * 12, duration: CFG.feel.arrowMs, onComplete: () => { ar.destroy(); land(); } });
  },
  fxHit(e, crit) {
    const s = this.men.get(e), a = Math.atan2(e.y - HC.y, e.x - HC.x), f = CFG.feel;
    e.flash = f.flashS * (crit ? 1.8 : 1);
    if (s) { const k = e.boss ? 2 : e.type === 'brute' ? 3 : 5; s.ox = Math.cos(a) * k * (crit ? 1.8 : 1); s.oy = Math.sin(a) * k * (crit ? 1.8 : 1); s.sq = crit ? 0.22 : 0.1; }
    const p = this.spot(e), x = p.x - Math.cos(a) * e.r * 0.6, y = p.y - Math.sin(a) * e.r * 0.6;
    if (crit && performance.now() - (this.starAt || 0) > 70) { this.starAt = performance.now(); this.flip('hit', 4, this.gFx, x, y, 22); this.spray(x, y, a, 0.7, 5, 230, [0xf2d27a, 0xfff6d8]); }
    else this.spray(x, y, a + Math.PI, 0.9, 2, 120, [0xece2c4, 0xd9c8a2]);
  },
  // status is a small sign above the enemy; big words are for big hits and the crowd
  fxSign(e, k) {
    const s = this.men.get(e), now = performance.now(); if (!s || (k === 'hold' && now - (s.signAt || 0) < 350)) return;
    s.signAt = now;
    const p = this.spot(e), q = this.pic(this.gBars, p.x, p.y - e.r - 22, 'sign_' + k);
    this.tweens.add({ targets: q, y: q.y - 14, duration: 500, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: q, alpha: 0, delay: 350, duration: 200, onComplete: () => q.destroy() });
  },
  fxShield(e) {
    if (e.shield > 0) return this.spray(e.x, e.y, Math.atan2(HC.y - e.y, HC.x - e.x), 0.8, 2, 140, [0xecd8b4, 0xc09a68]);
    // it bursts: the pieces fly outward from its rim
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, v = rnd(110, 260); this.bit(e.x + Math.cos(a) * e.r * 1.4, e.y + Math.sin(a) * e.r * 1.4, Math.cos(a) * v, Math.sin(a) * v, rnd(0.3, 0.55), [0xecd8b4, 0xc09a68, 0x5c4028][i % 3], i % 2 ? 6 : 4); }
  },
  // arrows bounce off: the ring jumps and throws sparks
  fxImmune(e) {
    const s = this.men.get(e), a = Math.atan2(HC.y - e.y, HC.x - e.x), r = e.r * 1.4;
    if (s) s.ping = 1;
    this.spray(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, a, 0.9, 7, 240, [0xffe6a0, 0xecd8b4, 0xffffff]);
  },
  // a heart breaks in two above the hero
  fxHeart() {
    for (const d of [-1, 1]) {
      const h = this.pic(this.gFx, HC.x, HC.y - 58, 's_heart', 4), w = h.frame.realWidth;
      h.setCrop(d < 0 ? 0 : w / 2, 0, w / 2, h.frame.realHeight);
      this.tweens.add({ targets: h, x: h.x + d * 22, y: h.y + 26, rotation: d * 0.7, delay: 160, duration: 520, ease: 'Quad.easeIn' });
      this.tweens.add({ targets: h, alpha: 0, delay: 460, duration: 240, onComplete: () => h.destroy() });
    }
  },
  // a kill close to the hero: the stands jump up, their edge flashes gold, the crowd bar lights up and they cheer
  fxClose() { this.closeT = 1; this.sfx('cheer', 4); },
  fxKill(e) {
    const s = this.men.get(e), a = Math.atan2(e.y - HC.y, e.x - HC.x), big = e.boss;
    this.men.delete(e);
    if (s) {   // falls away from the arrow and fades
      const far = big ? 14 : 34;
      for (const q of [s.shade, s.bar, s.barBg, s.ring, s.web, s.net, ...(s.neck || [])]) q?.destroy();
      s.img.setTintMode(Phaser.TintModes.MULTIPLY).setTint(0xc8a890);
      this.gRing.add(s.img);   // under the living
      this.tweens.add({ targets: s.img, x: e.x + s.px + Math.cos(a) * far, y: e.y + s.py + Math.sin(a) * far, rotation: rnd(0.5, 1.1) * (Math.random() < 0.5 ? 1 : -1), scaleX: 1.8, scaleY: 1.7, duration: big ? 500 : 240, ease: 'Quad.easeOut' });
      this.tweens.add({ targets: s.img, alpha: 0, delay: big ? 900 : 260, duration: big ? 500 : 260, onComplete: () => s.img.destroy() });
    }
    this.flip('dust', 5, this.gFx, e.x, e.y + 6, big ? 9 : 15, big ? 6 : e.type === 'brute' ? 4 : 2);
    const c = e.hydra || e.type === 'head' ? [0x94a45a, 0x66783a, 0xf2d27a] : [0xd06c4a, 0xd9c8a2, 0xa8a49c];
    this.spray(e.x, e.y, a, big ? Math.PI : 1, big ? 40 : 6, big ? 380 : 210, c, big ? 6 : 4);
    if (!big) return;
    for (const [x, y, t] of [[-30, -20, 90], [26, 10, 180], [0, -34, 270], [-14, 24, 360]]) this.time.delayedCall(t, () => { this.flip('hit', 4, this.gFx, e.x + x, e.y + y, 14, 4); this.flip('dust', 5, this.gFx, e.x + x, e.y + y, 10, 4); });
    this.party = 2.2; this.petals(46); this.buzz([30, 40, 60]);
  },
  fxHurt(e, dmg, share) {
    const a = Math.atan2(HC.y - e.y, HC.x - e.x), now = performance.now(), k = 3 + 9 * Math.min(1, share / CFG.feel.hurtFull);
    this.kick.x = Math.cos(a) * k; this.kick.y = Math.sin(a) * k;
    if (now - (this.redAt || 0) > 360) { this.redAt = now; this.heroFlash = 0.09; }   // under three flashes a second
    this.hurtGlow = Math.max(this.hurtGlow, Math.min(1, 0.15 + share * 3));
    this.barKick = Math.max(this.barKick || 0, Math.min(1, 0.2 + share * 4));
    if (now - (this.cutAt || 0) > 90) {
      this.cutAt = now;
      this.flip('cut', 4, this.gFx, HC.x - Math.cos(a) * 6, HC.y - Math.sin(a) * 6, 22, share > 0.1 ? 3 : 2, { rot: a - Math.PI / 2 });
      this.spray(HC.x, HC.y, a, 0.8, share > 0.1 ? 9 : 3, 200, [0xd06c4a, 0xf4ecd4]);
    }
    if (share > CFG.feel.bigHit) { this.gasp = 0.7; this.buzz(35); }
  },
  fxDeath() { this.flip('dust', 5, this.gFx, HC.x, HC.y, 9, 5); this.spray(HC.x, HC.y, 0, Math.PI, 24, 300, [0x3d6aa8, 0xece2c4, 0xd06c4a], 6); this.gasp = 1.6; this.hurtGlow = 1; this.buzz([60, 40, 90]); },
  fxBite(e) {
    const q = this.pic(this.gFx, e.x, e.y, 'spit', 2);
    this.tweens.add({ targets: q, x: HC.x, y: HC.y, duration: 140, onComplete: () => { q.destroy(); this.spray(HC.x, HC.y, 0, Math.PI, 5, 150, [0x94a45a, 0xd4e08a]); } });
  },
  fxPierce(e) {
    const a = Math.atan2(e.y - HC.y, e.x - HC.x), b = this.add.image(e.x, e.y, 'art', 'px').setOrigin(0, 0.5).setScale(520, 4).setRotation(a).setTint(0xf2d27a);
    this.gFx.add(b);
    this.tweens.add({ targets: b, alpha: 0, scaleY: 1, duration: 180, onComplete: () => b.destroy() });
  },
  fxAlly(k, a, e) {
    const o = this.allies[k], x = e.x, y = e.y;
    o.act = 0.3; o.face = facing(a.x, a.y, x, y);
    if (k === 'net') { const q = this.pic(this.gFx, a.x, a.y, 'net_0x'); this.tweens.add({ targets: q, x, y, rotation: 5, duration: 160, onComplete: () => q.destroy() }); }
    else if (k === 'wolf') { const w = this.wolf; w.run = { x: x - Math.sign(x - w.x) * 16, y, t: 0, fx: w.x, fy: w.y }; }
    else { const d = Math.hypot(x - a.x, y - a.y) || 1; o.ox = (x - a.x) / d * 16; o.oy = (y - a.y) / d * 16; this.flip('hit', 4, this.gFx, x, y, 22); }
  },
  // the counter hops and lights up, its laurel pops
  fxGlory() {
    const t = this.gloryTxt.setColor('#ffe9b0'), l = this.gloryPic; this.tweens.killTweensOf([t, l]);
    this.tweens.add({ targets: t, hop: { from: 1, to: 0 }, duration: 320, onComplete: () => t.setColor(GLORY) });
    this.tweens.add({ targets: l, scale: { from: 3, to: 2 }, duration: 320, ease: 'Back.easeOut' });
  },
  petals(n) { for (let i = 0; i < n; i++) this.bit(rnd(0, W), rnd(-60, 120), rnd(-30, 30), rnd(60, 150), rnd(1.2, 2.4), [0xac4430, 0xd06c4a, 0xece2c4, 0xf2d27a][i % 4], 4, 20); },

  // Damage numbers. "few" (the default): only the blow that kills a giant, a hydra head or a boss, and what a boss loses, added up once a second.
  // "all": every hit, small and white, crits gold with a !, huge hits the biggest. Quick hits on the same target add up in one rising number. color marks hits soaked up by a shield.
  dmgNumber(who, x, y, d, crit, color) {
    const q = this.men.get(who); if (q) { x += q.px; y += q.py; }
    const show = this.S.opt.hits, n = who.num, dead = who.hp <= 0;
    if (!show) return;
    if (show === 1) {
      if (who.boss) {
        who.sum = (who.sum || 0) + d; who.sumAt ??= this.S.t;
        if (!dead && this.S.t - who.sumAt < 1) return;
        d = who.sum; who.sum = 0; who.sumAt = this.S.t;
      } else if (!dead || (who.type !== 'brute' && who.type !== 'head')) return;
      return void this.number(x, y, fmt(Math.ceil(d)), dead && who.boss ? 2 : 1, GOLD);
    }
    const big = who.boss || d >= who.maxHp / 2 ? 2 : crit ? 1 : 0;
    if (big) color = GOLD;
    if (!n || n.t.used !== n.used || n.t.age > 0.9) { const t = this.number(x, y, fmt(Math.ceil(d)) + (crit ? '!' : ''), big, color); who.num = { t, used: t.used, sum: d, big, bang: crit }; return; }
    n.sum += d; n.bang = n.bang || crit;
    n.t.setText(fmt(Math.ceil(n.sum)) + (n.bang ? '!' : ''));
    n.t.life = Math.max(n.t.life, Math.min(1.3, n.t.age + 0.4));
    if (big > n.big) { n.big = big; this.numLook(n.t, big, color); }
    if (crit) n.t.pop = 0;
  },
  numLook(t, big, color) { t.face(['hit', 'crit', 'huge'][big]).setColor(color || (big ? GOLD : '#ffffff')); },
  // at most 25 at once: the oldest fades out early
  number(x, y, s, big, color) {
    const live = this.nums.filter((q) => q.visible && q.age < q.life - 0.12).sort((p, q) => q.age - p.age);
    if (live.length >= 25) live[0].life = live[0].age + 0.12;
    const t = this.nums.find((q) => !q.visible) || live[0];
    this.numLook(t, big = +big, color);
    t.used = (t.used || 0) + 1; t.age = 0; t.life = big ? 0.8 : 0.55; t.pop = big ? 0 : 1; t.rise = [32, 54, 62][big]; t.y0 = Math.round(Math.max(50, y));
    // fans out to the first free spot next to numbers that are still fresh
    const w = t.setText(s).width, near = this.nums.filter((q) => q !== t && q.visible && q.age < 0.6);
    let px = x; for (const [dx, dy] of FAN) { const a = clamp(x + dx + rnd(-4, 4), 40, W - 40), b = Math.max(40, t.y0 + dy); px = a; if (!near.some((q) => Math.abs(q.x - a) < (q.wide + w) / 2 && Math.abs(q.y - b) < 22)) { t.y0 = b; break; } }
    t.wide = w; t.setPosition(Math.round(px), t.y0).setVisible(true).setAlpha(1);
    return t;
  },
  drawNumbers(dt) {
    for (const t of this.nums) if (t.visible) {
      if ((t.age += dt) >= t.life) { t.setVisible(false); continue; }
      t.pop = Math.min(1, t.pop + dt * 6);
      const q = Math.min(1, t.age / 0.8);
      t.bump = t.pop < 0.5 ? 1 : 0;
      t.setAlpha(Math.min(1, (t.life - t.age) / 0.25)).y = t.y0 - Math.round(t.rise * q * (2 - q));
    }
  },
  coin(x, y, amount, delay) {
    if (this.air >= 6) { this.S.gold += amount; this.coinPop = 1; this.stale = true; return; }   // enough in the air: the rest just counts
    this.air++;
    const run = this.S.run, main = !this.S.trial, c = this.pic(this.gFly, x, y + AY, 'coin_0'), a = rnd(0, TAU);
    this.anims2.push({ img: c, name: 'coin', n: 4, fps: 14, t: rnd(0, 1), loop: true });
    this.tweens.chain({ targets: c, tweens: [
      { x: x + Math.cos(a) * 18, y: y + AY + Math.sin(a) * 12 - 10, delay: delay / 2, duration: 110, ease: 'Quad.easeOut' },
      { x: this.coinPic.x, y: this.coinPic.y, duration: 340, ease: 'Cubic.easeIn', onComplete: () => {
        c.destroy(); this.air--;
        if (run !== this.S.run) { if (main) (this.S.main || this.S).gold += amount; return; }   // the run changed while it flew: main gold is kept, trial gold is not
        this.S.gold += amount;
        this.coinPop = 1;
        this.refresh();
      } }] });
  },
  // THE ANNOUNCEMENTS: one slot in the upper arena, one message at a time, at least 3 s apart. A more important one replaces what is there, anything else is dropped, never queued.
  claim(kind, hold) {
    const now = this.clock || 0, rank = RANK.indexOf(kind);
    if (now < this.slotT && rank >= this.slotRank) return false;
    this.slotRank = rank; this.slotT = now + Math.max(3, hold / 1000 + 0.5);
    this.tweens.killTweensOf([this.sayTxt, this.lost]); this.sayTxt.setAlpha(0); this.lost.setAlpha(0);
    return true;
  },
  cheer(kind, s, color, size, hold) {
    if (kind === 'roar') { this.petals(60); this.buzz([20, 30, 20]); }
    if (kind === 'slain' || kind === 'trialWon') { this.party = 3; this.petals(60); }
    if (!this.claim(kind, hold)) return;
    const t = this.sayTxt.setText(s).face(size).setColor(color).setAlpha(1); t.bump = 1;
    this.tweens.add({ targets: t, bump: 0, duration: 180 });
    this.tweens.add({ targets: t, alpha: 0, delay: 200 + hold, duration: 250 });
  },
  // a short note at the top of the arena, clear of the fight. It beats every other message
  defeat(title, why, hold = 2250) {
    this.slotT = 0; this.claim('defeat', hold);
    const c = this.lost, [a, b] = this.lostTxt;
    a.setText(title); b.setText(why); this.lostBg.setSize(this.lostBg.width, Math.ceil((b.height + 50) / 2));
    this.over.bringToTop(c.setAlpha(1).setY(-40));
    this.tweens.add({ targets: c, y: 0, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: hold, duration: 250 });
  },
  // Each tip shows once per save: 4 s in a strip at the bottom of the panel, one at a time. Never on boss stages or under the defeat note: it waits. A tap closes it.
  tip(k, s) {
    if (JUMP || SWARM || this.S.tips[k]) return;
    this.S.tips[k] = 1;
    this.tipQ.push({ s });
  },
  note(s) { if (this.tipQ[0]?.s !== s) this.tipQ.unshift({ s, always: true }); },   // shows at once, on any stage
  tipTick(dt) {
    const q = this.tipQ[0], b = this.tipBar ||= this.button(this.add.container(0, 0).setDepth(12), LIST_X, 0, LIST_W, 56, 'dark', '', 'body', () => { this.tipLeft = 0; });
    if (!this.tipNow) b.show(false);
    if (!q) return;
    const wait = !q.always && (this.isBossStage() || this.lost.alpha > 0);
    if (this.tipNow !== q) {
      if (wait || this.paused) return;
      this.tipNow = q; this.tipLeft = 4;
      b.y = CFG.H - 62; b.img.y = b.y; b.set('dark', q.s); b.show(true);
      if (!this.btns.includes(b)) this.btns.push(b);
    } else if (wait) { this.tipNow = null; b.show(false); }   // comes back later
    else if (!this.paused && (this.tipLeft -= dt) <= 0) { this.tipQ.shift(); this.tipNow = null; b.show(false); }
  },

  // ---------- keeping the words up to date ----------
  refresh() { this.stale = true; },
  redraw() {
    const S = this.S, m = this.rule(), auto = S.trial ? [] : this.automated();
    this.stale = false;
    if (this.runWas !== S.run) { this.runWas = S.run; this.armed = null; }
    this.floor.setTint(m.tint || 0xffffff);
    this.stageTxt.setText('STAGE ' + S.stage);
    this.trialTxt.setText(S.trial ? nice(m.name) + '\nbeat stage ' + m.goal + (m.hearts ? ', three hearts' : ', one life') : '');
    this.goldTxt.setText(fmt(Math.floor(S.gold)));
    this.gloryTxt.setText('GLORY ' + fmt(Math.floor(S.glory)));
    this.gloryPic.x = LIST_X + LIST_W - 2 - this.gloryTxt.width - 18;
    if (auto.length) this.tip('autoA', 'A buys for you. Gold is on, tap it to switch it off.');
    if (UP.some((u) => this.canBuy(u.k))) this.tip('buy', 'Tap an upgrade to buy it.\nHold it to keep buying.');
    this.drawScroll();
    this.resBox.setVisible(S.tab === 'rome');
    ({ hero: () => this.drawHeroList(auto), rome: () => this.drawRomeList(), trials: () => this.drawTrialList(), settings: () => this.drawSettings() })[S.tab]();
    this.scrollBy(0);
  },
  // a row that you can suddenly afford gets one glint
  afford(r, ok) {
    if (ok && r.ok === false && !r.shine.visible) { r.shine.setVisible(true).setAlpha(0.55).x = 4; this.tweens.add({ targets: r.shine, x: LIST_W - 20, alpha: 0.1, duration: 420, ease: 'Sine.easeInOut', onComplete: () => r.shine.setVisible(false) }); }
    r.ok = ok;
    r.bg.wear(ok ? 'b_row' : 'b_row_off');
    for (const t of [r.lv, r.val]) t?.setColor(ok ? MUTED : DIM);   // darker on the darker plate, so it stays readable
  },
  // text never wraps: if it doesn't fit it gets one step smaller, then it ends in dots
  fit(t, s, room) {
    if (t.want === s && t.room === room && t.fitK === K) return;
    t.want = s; t.room = room; t.fitK = K; t.size0 ||= t.type0;
    t.face(t.size0).setText(s);
    if (t.width > room && SMALLER[t.size0]) t.face(SMALLER[t.size0]);
    while (t.width > room && s) t.setText((s = s.slice(0, -1).trimEnd()) + '...');
  },
  // the two lines of a row
  label(r, name, lv, val, room = BUY_X - TEXT_X - 8) {
    r.lv.setText(lv);
    this.fit(r.name, name, room - (lv ? r.lv.width + 8 : 0)); r.lv.x = TEXT_X + r.name.width + 8;
    this.fit(r.val, val, room);
  },
  // costs on a buy button: icon and number, next to each other in the middle of it
  price(r, parts) {
    const b = r.btn, two = parts.length > 1, gap = two ? 10 : 0, pad = two ? 3 : 5;
    r.cost.forEach((c, i) => { const q = parts[i]; c.s.setVisible(!!q); c.t.setVisible(!!q); if (q) { c.s.setFrame('s_' + q[0]); c.t.setColor(q[2]); } });
    const room = (b.w - 12 - gap * (parts.length - 1)) / parts.length;
    r.cost.forEach((c, i) => { if (parts[i]) { this.fit(c.t, parts[i][1], room - c.s.displayWidth - pad); c.w = c.s.displayWidth + pad + c.t.width; } });
    let x = b.x + b.w / 2 - (r.cost.reduce((a, c, i) => a + (parts[i] ? c.w : 0), 0) + gap * (parts.length - 1)) / 2;
    r.cost.forEach((c, i) => {
      if (!parts[i]) return;
      c.s.x = Math.round(x + c.s.displayWidth / 2); c.t.x = Math.round(x + c.s.displayWidth + pad); x += c.w + gap;
      c.s.y0 = b.y + b.h / 2 - 4; c.t.y0 = b.y + b.h / 2 - 4; for (const o of [c.s, c.t]) o.y = o.y0 + (b.down ? 4 : 0);
    });
  },
  drawHeroList(auto) {
    const S = this.S;
    for (const r of this.lists.hero.rows) {
      const u = UP_BY[r.k], l = S.lv[r.k], cm = this.metaMul(r.k), cur = u.val(l) * cm, next = u.val(l + 1) * cm, maxed = next === cur, ok = this.canBuy(r.k), a = auto.includes(r.k);
      this.afford(r, ok);
      this.label(r, nice(u.name), 'Lv ' + l, maxed ? u.show(cur) : u.show(cur) + ' > ' + u.show(next), (a ? r.auto.x : BUY_X) - TEXT_X - 8);
      if (this.banned(r.k)) r.btn.set('grey', this.shopClosed() ? 'CLOSED' : 'SEALED', '#ffd0b0');
      else r.btn.set(ok ? 'gold' : maxed ? 'grey' : 'dim', maxed ? 'MAX' : '', ok ? INK : CREAM);
      this.price(r, maxed || this.banned(r.k) ? [] : [['coin', fmt(this.cost(r.k), true), ok ? INK : CREAM]]);
      r.auto.show(a);
      if (a) { const on = this.autoOn(r.k); r.auto.set(on ? 'gold' : 'grey', 'A', on ? INK : CREAM); }
    }
  },
  // what a building does now and after the next level
  effect(k) {
    const b = R.b[k], l = this.S.b[k], two = (pre, f, post = '') => pre + (l ? f(l) + ' > ' : '') + f(l + 1) + post;
    if (b.prod) return two('', (n) => fmt(this.made(k, n)), ' ' + RES[b.res].name.toLowerCase() + '/s') + (l && R.doubleAt.includes(l + 1) ? ' DOUBLE!' : '');
    const pct = (per) => (n) => '+' + fmt(Math.round(per * n * 100)) + '%', mul = (m, from = 1) => (n) => times(from * m ** n);
    if (b.gold) return two('Gold ', pct(b.gold));
    if (b.hp) return two('Max HP ', pct(b.hp));
    if (b.spd) return two('Speed ', pct(b.spd));
    if (b.dmg) return two('Damage ', mul(b.dmg));
    if (b.hype) return two('Crowd ', mul(b.hype, CFG.hype.goldMult.at(-1)));
    return two('Glory ', mul(b.fame));
  },
  drawRomeList() {
    const S = this.S, rate = this.rates();
    for (const t of this.resTxt) { const n = Math.max(0, S.res[t.k] - this.flying[t.k]); t.t.setText(fmt(Math.floor(n))); t.rate.setText('+' + fmt(+rate[t.k].toFixed(1)) + '/s').x = t.x + 24 + t.t.width; }
    for (const r of this.lists.rome.rows) {
      const k = r.k, l = S.b[k], need = this.gloryNeed(k), locked = S.glory < need, can = this.canBuild(k), costs = this.bCost(k);
      this.afford(r, can);
      r.icon.setFrame(`h_${k}_${this.houseLook(k)}`).setAlpha(l ? 1 : 0.45);
      this.label(r, nice(R.b[k].name), l ? 'Lv ' + l : 'New', this.effect(k));
      r.btn.set(can ? 'gold' : 'dim', '');
      this.price(r, locked ? [['laurel', fmt(need, true), '#ecc994']] : costs.map(([q, n]) => [q, fmt(n, true), can ? INK : S.res[q] >= n ? '#f4ecd4' : '#ffc8a0']));
    }
  },
  drawTrialList() {
    const S = this.S, best = this.trueBest(), rows = this.lists.trials.rows;
    // the running trial and the ones you can start come first, then the locked ones, then the won ones
    const rank = (k) => this.won(k) ? 3 : best <= CFG.trials.t[k].at ? 2 : S.trial === k ? 0 : 1;
    Object.keys(CFG.trials.t).sort((a, b) => rank(a) - rank(b)).forEach((k, i) => { const r = rows[i]; if (r.k !== k) { r.k = k; r.ok = undefined; r.icon.setFrame('i_' + k); } });
    for (const r of rows) {
      const t = CFG.trials.t[r.k], won = this.won(r.k), here = S.trial === r.k, locked = !won && best <= t.at, ready = !won && !locked && !S.trial, armed = this.armed === r.k;
      this.afford(r, ready || here);
      this.label(r, nice(t.name), '', locked ? 'Opens after stage ' + t.at : t.win);
      r.sign.setVisible(won || locked).setFrame(won ? 's_laurel' : 's_lock');
      r.btn.show(!won && !locked);
      for (const q of [r.bg, r.icon]) q.setAlpha(won || locked ? q === r.icon ? 0.6 : 0.86 : 1);   // dimmed, but the words stay readable
      r.btn.set(here ? 'red' : ready ? 'gold' : 'grey', armed ? 'SURE?' : here ? 'GIVE UP' : ready ? 'START' : 'BUSY', ready ? INK : CREAM);
    }
  },
  // starting asks in a window that explains the trial; giving up takes two taps
  tapTrial(k) {
    const S = this.S, t = CFG.trials.t[k], r = this.lists.trials.rows.find((x) => x.k === k);
    if (this.won(k)) return;
    if ((S.trial && S.trial !== k) || this.trueBest() <= t.at) return this.refuse(r, false);
    if (!S.trial) return this.openTrial(k);
    if (this.armed !== k) { this.armed = k; this.time.delayedCall(2500, () => { if (this.armed === k) this.armed = null; this.refresh(); }); }
    else { this.armed = null; this.endTrial(false); }
    this.refresh();
  },
  openTrial(k) {
    const S = this.S, t = CFG.trials.t[k], ban = (t.ban || []).map((u) => nice(UP_BY[u].name)).join(', '), lines = [
      ['Rule', t.rule], ...(ban ? [['Disabled upgrade' + (t.ban.length > 1 ? 's' : ''), ban]] : []), ['Goal', 'Beat stage ' + t.goal + (t.hearts ? ', three hearts' : ', one life')], ['Reward', t.win], ...(S.tried[k] ? [['Best try', 'Stage ' + S.tried[k]]] : [])];
    const h = 76 + lines.length * 66 + 136, m = this.modal(500, h, t.name);
    lines.forEach(([a, b], i) => { m.text(W / 2, 86 + i * 66, a, 'small', '#c9a88c'); m.text(W / 2, 110 + i * 66, b, 'body', a === 'Reward' ? LIME : CREAM); });
    const y = 76 + lines.length * 66;
    m.text(W / 2, y + 14, 'You start from zero. Your run waits.', 'small', '#c9a88c');
    m.button(148, y + 44, 216, 66, 'brown', 'Not now', () => m.close());
    m.button(392, y + 44, 216, 66, 'gold', 'START', () => { m.close(); this.startTrial(k); this.refresh(); });
  },

  // ---------- windows ----------
  modal(w, h, title) {
    const c = this.add.container(0, 0).setDepth(40 + this.modals.length), m = { c, btns: [], x: (W - w) / 2, y: Math.round((CFG.H - h) / 4) * 2, w, h };
    this.px(c, 0, 0, W, 1400, 0x140a06, 0.72);
    this.plate(c, m.x - 6, m.y - 6, w + 12, h + 16, 'gold'); this.plate(c, m.x, m.y, w, h, 'dark');
    if (title) this.txt(c, W / 2, m.y + 34, title, 'header', GOLD, 0.5);
    m.text = (x, y, s, size, color) => this.txt(c, x, m.y + y, s, size, color, 0.5, 0.5);
    m.button = (x, y, bw, bh, color, label, cb, size = 'body') => { const b = this.button(c, x - bw / 2, m.y + y, bw, bh, color, label, size, cb); m.btns.push(b); return b; };
    m.close = () => { this.modals = this.modals.filter((q) => q !== m); c.destroy(); this.paused = this.modals.length > 0; };
    this.modals.push(m);
    this.paused = true;
    return m;
  },
  // the rows of the last section. text = what the button says, act = what a tap does
  settings() {
    const S = this.S, O = S.opt, onOff = (v) => (v ? 'On' : 'Off'), level = (v) => (v > 0.9 ? 'Full' : v ? 'Low' : 'Off'), lower = (v) => (v > 0.9 ? 0.4 : v ? 0 : 1);
    let armed = false;   // two taps, so a stray thumb can't erase progress
    return [
      { k: 'music', name: 'Music', about: 'The march of the arena', text: () => onOff(O.music), act: () => { O.music = O.music ? 0 : 1; this.playMusic(); } },
      { k: 'sfx', name: 'Sounds', about: 'Crowd and scroll', text: () => level(O.sfx), act: () => { O.sfx = lower(O.sfx); this.sfx('cheer'); } },
      { k: 'shake', name: 'Shake', about: 'How hard big hits shake', text: () => level(O.shake), act: () => { O.shake = lower(O.shake); this.shake(0.7); } },
      { k: 'flash', name: 'Flashes', about: 'Bright flashes on hits', text: () => (O.flash ? 'Full' : 'Soft'), act: () => { O.flash = O.flash ? 0 : 1; } },
      navigator.vibrate && { k: 'buzz', name: 'Vibration', about: 'The phone buzzes on taps', text: () => onOff(O.buzz), act: () => { O.buzz = O.buzz ? 0 : 1; this.buzz(40); } },
      { k: 'hits', name: 'Damage numbers', about: 'Few: big moments only', text: () => ['Off', 'Few', 'All'][O.hits], act: () => { O.hits = (O.hits + 2) % 3; } },
      document.documentElement.requestFullscreen && { k: 'full', name: 'Full screen', about: 'Hide the browser bars', text: () => onOff(document.fullscreenElement), act: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => this.refresh(), () => {}); } },
      { k: 'stats', name: 'Stats', about: 'Test: arena numbers', text: () => onOff(S.stats), act: () => { S.stats = !S.stats; } },
      { k: 'speed', name: 'Speed', about: 'Test: faster game', text: () => 'x' + SPEED, act: () => { SPEED = SPEED < 3 ? 3 : SPEED < 10 ? 10 : 1; this.tweens.timeScale = SPEED; } },
      { k: 'jump', name: 'Jump to a stage', about: 'Test: your save is kept', text: () => 'Choose', act: () => this.openJumps() },
      { k: 'away', name: 'Time away', about: 'Test: pretend 8 hours', text: () => 'Try', act: () => { this.lastSeen = Date.now() - 28800e3; this.applyAway(); } },
      JUMP ? { k: 'back', icon: 'erase', name: 'Leave the test', about: 'Back to your own save', text: () => 'Leave', act: () => { location.search = ''; } }
        : { k: 'erase', name: 'Erase my save', about: 'Starts the game from zero', red: true, text: () => (armed ? 'Sure?' : 'Erase'), act: () => { if (armed) return wipe(); armed = true; this.time.delayedCall(2500, () => { armed = false; this.refresh(); }); } },
    ].filter(Boolean);
  },
  drawSettings() { for (const r of this.lists.settings.rows) { this.label(r, r.o.name, '', r.o.about); r.btn.set(r.o.red ? 'red' : 'brown', r.o.text()); } },
  // test saves; the real save is never touched
  openJumps() {
    const m = this.modal(500, 640, 'JUMP TO A STAGE'), go = (k) => () => { location.search = '?jump=' + k; };
    m.text(W / 2, 74, 'Your own save is kept', 'small', CREAM);
    Object.keys(JUMPS).filter((k) => +k).forEach((k, i) => m.button(96 + (i % 4) * 116, 98 + Math.floor(i / 4) * 60, 108, 52, 'brown', k, go(k)));
    m.button(W / 2, 410, 456, 56, 'brown', 'All trials unlocked (stage ' + JUMPS.open.stage + ')', go('open'));
    m.button(W / 2, 474, 456, 56, 'brown', 'All trials won (stage ' + JUMPS.won.stage + ')', go('won'));
    m.button(W / 2, 562, 456, 56, 'gold', 'Close', () => m.close());
  },
  showAway(s, push, gain) {
    const got = Object.keys(gain), full = s >= CFG.save.offlineCapH * 3600, n = this.affordable(), m = this.modal(500, 230 + got.length * 48 + (push ? 64 : 0), 'WHILE YOU WERE AWAY');
    m.text(W / 2, 72, 'Rome worked for ' + (s < 60 ? Math.round(s) + ' seconds' : s < 7200 ? Math.round(s / 60) + ' minutes' : +(s / 3600).toFixed(1) + ' hours') + (full ? ' (stores full)' : ''), 'body', CREAM);
    let y = 112;
    const from = {};
    for (const k of got) { const t = m.text(W / 2 + 16, y, '+' + fmt(Math.floor(gain[k])) + ' ' + RES[k].name, 'currency', RES[k].color); this.pic(m.c, W / 2 - t.width / 2 - 10, m.y + y, 's_' + k, 3); from[k] = m.y + y; y += 48; }
    if (push) { m.text(W / 2, y, 'Hero at stage ' + this.S.stage + (push.up ? ' (new best ' + this.S.best + ')' : '') + '\n+' + fmt(push.gold) + ' gold', 'body', GOLD); y += 60; }
    m.text(W / 2, y, n ? 'Enough for ' + n + (n > 1 ? ' upgrades!' : ' upgrade!') : 'Saving up for the next upgrade', 'body', LIME);
    m.button(W / 2, y + 22, 300, 72, 'gold', 'COLLECT', () => { m.close(); this.openTab('rome'); this.lists.rome.y = 0; this.payout(gain, from); });
  },
  // The loot is already saved. This only shows it landing, then the crowd greets you with a free ROAR.
  payout(gain, from) {
    const keys = Object.keys(gain), N = 6, WAVE = 600;   // one resource after the other
    this.calm = this.clock + 4.5;   // a waiting warrior lets the welcome finish first
    for (const k of keys) this.flying[k] = gain[k];
    this.redraw();
    keys.forEach((k, i) => {
      const t = this.resTxt.find((x) => x.k === k);
      for (let j = 0; j < N; j++) {
        const c = this.pic(this.gFly, W / 2, from[k], 's_' + k).setScale(0);
        this.tweens.chain({ targets: c, tweens: [
          { x: W / 2 + rnd(-190, 190), y: from[k] + rnd(-70, 70), scale: 2, delay: i * WAVE, duration: 150, ease: 'Quad.easeOut' },
          { x: t.x, y: LIST_Y + 10, delay: j * 20, duration: 320, ease: 'Cubic.easeIn', onComplete: () => {
            c.destroy();
            this.flying[k] -= gain[k] / N;
            this.refresh();
            this.tweens.killTweensOf(t.sign); t.sign.setScale(3); this.tweens.add({ targets: t.sign, scale: 2, duration: 160, ease: 'Back.easeOut' });
          } }] });
      }
    });
    this.time.delayedCall((keys.length - 1) * WAVE + 700, () => {
      for (const k of keys) this.flying[k] = 0;
      const S = this.S;
      if (!S.trial) { S.hype = 100; S.roar = CFG.hype.roarTime; S.tier = this.hypeTier(); }   // no Glory, so reopening can't farm it
      this.shake(0.6);
      this.cheer('roar', 'ROME WELCOMES YOU!', GOLD, 'shout', 1500);
      this.refresh();
    });
  },
  offerWarrior() {
    const S = this.S, m = this.modal(500, 460, 'A WARRIOR JOINS YOU');
    m.text(W / 2, 70, 'Choose who fights beside you', 'body', CREAM);
    Object.entries(CFG.warriors.k).forEach(([k, a], i) => {
      const top = 94 + i * 120, x = 330, l = S.team[k];
      const b = m.button(W / 2, top, 472, 112, 'cream', '', () => {
        S.team[k]++;
        m.close();
        this.cheer('joined', a.short + (l ? ' LEVEL ' + (l + 1) + '!' : ' JOINS YOU!'), LIME, 'shout', 1300);
        this.party = 1.5;
        this.refresh(); this.saveGame();
      });
      const art = this.pic(m.c, 90, m.y + top + 50, { net: 'net', shield: 'guard', wolf: 'beast' }[k] + '_12_0', 3), bits = [art, m.text(x, top + 20, nice(a.name) + (l ? ' ' + roman(l + 1) : ''), 'title', INK), m.text(x, top + 66, l ? a.up : a.does, 'small', MUTED)];
      if (k === 'wolf') bits.push(this.pic(m.c, 140, m.y + top + 58, 'wolf_12_0', 2));
      for (const q of bits) q.y0 = q.y;
      b.extra = bits;
    });
  },
  // the fight stands still until you tap: a gift after a giant, or the break before a wave
  buildWait() {
    const mk = (x, w, color, k) => { const b = this.button(this.over, x - w / 2, 236, w, k === 'wave' ? 130 : 100, color, '', 'body', () => this.choose(k)); this.btns.push(b); return b; };
    this.waitUi = { gold: mk(143, 230, 'gold', 'gold'), heal: mk(397, 230, 'green', 'heal'), wave: mk(270, 440, 'gold', 'wave') };
    this.waitWas = undefined;
    for (const b of Object.values(this.waitUi)) b.show(false);
  },
  drawWait() {
    const S = this.S, w = S.wait, m = this.rule(), U = this.waitUi, now = w ? (w.wave ? 'wave' + S.stage : 'gift' + w.gold) : '';
    if (now === this.waitWas) return;
    this.waitWas = now;
    for (const [k, b] of Object.entries(U)) b.show(!!w && (k === 'wave') === !!w.wave);
    if (!w) return;
    const name = (n) => { if (n > m.goal) return ''; const v = this.wave(n); return n % CFG.stage.bossEvery ? v.n + ' ' + v.name : 'BOSS'; };
    if (w.wave) U.wave.set('gold', 'Next: ' + nice(name(S.stage)) + (name(S.stage + 1) ? '\nthen ' + nice(name(S.stage + 1)) : '') + '\nThe shop is open\nTAP TO FIGHT: GOLD +' + Math.round(m.interest * 100) + '%');
    else { U.gold.set('gold', 'TAKE GOLD\n+' + fmt(w.gold)); U.heal.set('green', 'HEAL\n+' + Math.round(m.gift.heal * 100) + '% HP'); }
  },

  // ---------- every frame ----------
  drawMen(dt, rdt) {
    const S = this.S, fall = Math.exp(-14 * rdt), soft = !S.opt.flash, t = this.clock;
    for (const [e, s] of this.men) if (e.dead || !S.enemies.includes(e)) { for (const q of [s.img, s.shade, s.bar, s.barBg, s.ring, s.web, s.net, ...(s.neck || [])]) q?.destroy(); this.men.delete(e); }
    for (const e of S.enemies) {
      if (e.dead) continue;
      let s = this.men.get(e);
      if (!s) {
        const k = e.boss ? (e.hydra ? 'hydra' : 'boss') : LOOK[e.type];
        s = { k, img: this.pic(this.gMen, e.x, e.y, k + '_0_0'), ph: rnd(0, 4), ox: 0, oy: 0, sq: 0, x: e.x, y: e.y, px: 0, py: 0, tight: 0, id: this.manId = (this.manId || 0) + 1, foot: e.y, shade: this.shade(k, e.x, e.y) };
        if (!e.boss) { s.barBg = this.px(this.gBars, 0, 0, e.r * 2 + 2, 4, 0x1a1008).setVisible(false); s.bar = this.px(this.gBars, 0, 0, e.r * 2, 2, 0xe85a40).setVisible(false); }
        if (e.type === 'head') { s.neck = Array.from({ length: 7 }, () => this.pic(this.gNeck, 0, 0, 'neck')); s.grow = 0; }
        if (e.shield > 0 || e.boss || this.rule().charges) s.ring = this.pic(this.gMen, 0, 0, 'rings_8').setVisible(false);
        this.men.set(e, s);
      }
      s.ox *= fall; s.oy *= fall; s.sq *= fall;
      if (e.go) s.ph += dt * (3 + Math.hypot(e.x - s.x, e.y - s.y) / Math.max(dt, 0.004) * 0.05);
      s.x = e.x; s.y = e.y;
      let x = e.x, y = e.y, a = facing(e.x, e.y, HC.x, HC.y);
      if (e.go) a += Math.sin(s.ph * 1.57) * 0.08;
      const winding = e.wind > 0;
      if (e.strike > 0) { const q = Math.sin(clamp(e.strike / CFG.feel.strikeS, 0, 1) * Math.PI) * (e.boss ? 10 : 6); x += Math.sin(a) * q; y -= Math.cos(a) * q; }
      if (winding) { x -= Math.sin(a) * 8 + Math.sin(t * 60) * 1.5; y += Math.cos(a) * 8; }   // leans back before the charge
      if (s.neck) {   // the head grows out of the body on a swaying neck
        s.grow = Math.min(1, s.grow + rdt * 3.5); const b = e.neck, q = 1 - (1 - s.grow) ** 3, sway = Math.sin(t * 3 + e.r + s.ph) * 7;
        x = b.x + (x - b.x) * q + sway; y = b.y + (y - b.y) * q;
        s.neck.forEach((n, i) => { const u = (i + 1) / 9; n.setPosition(b.x + (x - b.x) * u + Math.sin(u * 3.1) * sway, b.y + (y - b.y) * u); });
      }
      x += s.px; y += s.py;
      s.shade.setPosition(Math.round(x), Math.round(y) + SHADE[s.k]).setVisible(this.inside(e, 34));
      x += s.ox; y += s.oy;
      const n = turn(s.k, a), last = s.k === 'hydra' ? STEP[Math.floor(s.ph) % 4] : e.strike > 0 || e.dash ? (s.k === 'head' ? 1 : 3) : s.k === 'head' ? (e.atk < 0.3 ? 1 : 0) : e.go ? STEP[Math.floor(s.ph) % 4] : 0;
      s.img.setFrame(`${s.k}_${n}_${last}`).setPosition(Math.round(x), Math.round(y)).setScale(2 * (1 + s.sq), 2 * (1 - s.sq * 0.7));
      s.img.setVisible(this.inside(e, 34));
      const hot = winding && Math.sin(t * (soft ? 6 : 18)) > 0, white = e.flash > 0 && !soft;
      const mode = white ? 'w' : e.flash > 0 ? 'p' : hot || (s.k === 'head' && e.atk < 0.35) ? 'g' : e.slow > 0 ? 's' : '';
      if (mode !== s.mode) { s.mode = mode; s.img.setTintMode(white ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY).setTint({ w: 0xfff8e4, p: 0xffd0c0, g: 0xffd070, s: 0xc8ae8c, '': 0xffffff }[mode]); }
      if (s.bar) { s.big = e.type === 'brute'; s.hurt = (s.big || e.hp < e.maxHp) && s.img.visible; s.bar.setPosition(Math.round(x) - e.r, Math.round(y) - e.r - 14).setScale(Math.max(2, Math.round(e.r * 2 * Math.max(0, e.hp / e.maxHp))), 2); s.barBg.setPosition(s.bar.x - 1, s.bar.y - 1); }
      if (s.ring) {
        const f = e.immune ? 8 : e.shield > 0 ? Math.max(1, Math.ceil(e.shield / e.shieldMax * 8)) : 0; s.ring.setVisible(f > 0 && s.img.visible);
        if (f) s.ring.setFrame(`ring${e.boss ? 'l' : e.type === 'brute' ? 'm' : 's'}_${f}`).setPosition(Math.round(x), Math.round(y)).setScale((e.boss ? 2.4 : 2) * (1 + 0.2 * (s.ping = Math.max(0, (s.ping || 0) - rdt * 5)))).setTint(e.immune && !(s.ping > 0.4) ? 0xffe6a0 : 0xffffff);
      }
      if (e.slow > 0 && !s.web) { s.web = this.pic(this.gMen, 0, 0, 'net_1x'); s.net = this.pic(this.gBars, 0, 0, 'sign_net'); }
      s.web?.setVisible(e.slow > 0).setPosition(Math.round(x), Math.round(y)).setAlpha(0.6);
      s.net?.setVisible(e.slow > 0 && s.img.visible).setPosition(Math.round(x), Math.round(y) - e.r - 24);
    }
    // the hero
    this.loose -= rdt; this.kick.x *= fall; this.kick.y *= fall;
    const near = this.closest(CFG.weapons.bow.range);
    if (near && this.loose <= 0) { const d = Math.atan2(Math.sin(facing(HC.x, HC.y, near.x, near.y) - this.aim), Math.cos(facing(HC.x, HC.y, near.x, near.y) - this.aim)); this.aim += d * Math.min(1, rdt * 14); }
    this.heroFlash = Math.max(0, (this.heroFlash || 0) - rdt);
    const safe = this.rule().hearts && S.t < S.safeT;
    this.hero.setFrame(`hero_${turn('hero', this.aim)}_${this.loose > 0 ? 1 : 0}`).setPosition(Math.round(HC.x + this.kick.x), Math.round(HC.y + this.kick.y)).setAlpha(safe && Math.sin(t * 14) > 0 ? 0.5 : 1);
    const hm = this.heroFlash > 0 ? (soft ? 'p' : 'r') : S.roar > 0 ? 'g' : '';
    if (hm !== this.heroMode) { this.heroMode = hm; this.hero.setTint({ r: 0xff9c88, p: 0xffb0a0, g: 0xffecb0, '': 0xffffff }[hm]); }
    // warriors
    for (const [k, o] of Object.entries(this.allies)) {
      const on = !S.trial && S.team[k] > 0; o.img.setVisible(on); o.lv.setVisible(on); o.shade.setVisible(on);
      if (k === 'wolf') { this.wolf.img.setVisible(on); this.wolf.shade.setVisible(on); }
      if (!on) continue;
      if (o.lvWas !== S.team[k]) { o.lvWas = S.team[k]; o.lv.setText(S.team[k] > 1 ? roman(S.team[k]) : ''); }
      o.act -= rdt; o.ox *= Math.exp(-8 * rdt); o.oy *= Math.exp(-8 * rdt);
      const f = near ? facing(o.a.x, o.a.y, near.x, near.y) : 0; o.face = o.act > 0 ? o.face : f;
      o.img.setFrame(`${o.look}_${turn(o.look, o.face || 0)}_${o.act > 0 ? 1 : 0}`).setPosition(Math.round(o.a.x + o.ox), Math.round(o.a.y + o.oy)); o.shade.setPosition(o.img.x, o.img.y + SHADE[o.look]);
    }
    const w = this.wolf, hx = this.allies.wolf.a.x + 34, hy = this.allies.wolf.a.y + 14;
    let wa = near ? facing(w.x, w.y, near.x, near.y) : 0, wf = 0;
    if (w.run) { const r = w.run; r.t += rdt * SPEED; const q = r.t < 0.16 ? r.t / 0.16 : Math.max(0, 1 - (r.t - 0.22) / 0.5), k = r.t >= 0.16 && r.t < 0.22 ? 1 : q, bx = r.t < 0.16 ? r.fx : hx, by = r.t < 0.16 ? r.fy : hy; w.x = bx + (r.x - bx) * k; w.y = by + (r.y - by) * k; wa = r.t < 0.2 ? facing(bx, by, r.x, r.y) : facing(r.x, r.y, hx, hy); wf = r.t > 0.14 && r.t < 0.24 ? 3 : STEP[Math.floor(t * 18) % 4]; if (r.t > 0.72) w.run = null; }
    else { w.x = hx; w.y = hy; }
    w.img.setFrame(`wolf_${turn('wolf', wa)}_${wf}`).setPosition(Math.round(w.x), Math.round(w.y)); w.shade.setPosition(w.img.x, w.img.y + SHADE.wolf);
    // giants always show their health, others only when hurt and only while it doesn't cover another bar
    const shown = [], bars = [...this.men].filter(([, s]) => s.bar).sort(([, a], [, b]) => b.big - a.big || a.id - b.id);
    for (const [e, s] of bars) {
      const v = s.hurt && (s.big || !shown.some(([o, q]) => Math.abs(q.bar.y - s.bar.y) < 8 && s.bar.x < q.bar.x + o.r * 2 + 6 && q.bar.x < s.bar.x + e.r * 2 + 6));
      s.bar.setVisible(v); s.barBg.setVisible(v); if (v) shown.push([e, s]);
    }
    this.squeeze(rdt);
    // lower on the screen = in front. The feet must move 12 px before the order changes, so neighbours never flicker
    const row = [...this.men.values()];
    for (const s of row) { const y = s.y + s.py + s.r / 2; if (Math.abs(y - s.foot) > 12) s.foot = y; }
    row.sort((a, b) => a.foot - b.foot || a.id - b.id).forEach((s, i) => { s.img.ord = i * 3; if (s.ring) s.ring.ord = i * 3 + 1; if (s.web) s.web.ord = i * 3 + 2; });
    this.gMen.list.sort((a, b) => (a.ord ?? 1e6) - (b.ord ?? 1e6));
  },
  // A crowd presses together but nobody stands fully inside someone else. Only the picture moves: the rules keep their own places, so this never changes a fight.
  squeeze(dt) {
    const L = [...this.men].filter(([e]) => !e.dead && e.type !== 'head'), back = Math.exp(-4 * dt), f = Math.min(0.5, 10 * dt), t = this.clock;
    if (this.paused) return;
    for (const [e, s] of L) {
      s.tight = Math.max(0, s.tight - dt); s.r = e.r;
      let tx = 0, ty = 0;
      if (s.tight && !e.boss) {   // blocked: sways on the spot and now and then throws its weight at the hero
        const d = Math.hypot(HC.x - e.x, HC.y - e.y) || 1, w = 2.6 + s.id % 5 * 0.35, shove = Math.max(0, Math.sin(t * w * 0.5 + s.id * 2.4)) ** 8 * 9;
        tx = Math.sin(t * w + s.id) * 3 + (HC.x - e.x) / d * shove; ty = Math.cos(t * w * 0.8 + s.id * 1.7) * 2 + (HC.y - e.y) / d * shove;
      }
      s.px = tx + (s.px - tx) * back; s.py = ty + (s.py - ty) * back;
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const [a, p] = L[i], [b, q] = L[j], want = (a.r + b.r) * 0.85;
      let dx = b.x + q.px - a.x - p.px, dy = b.y + q.py - a.y - p.py;
      if (Math.abs(dx) >= want || Math.abs(dy) >= want) continue;
      let d = Math.hypot(dx, dy); if (d >= want) continue;
      if (d < 1) { dx = Math.cos(q.id * 2.4); dy = Math.sin(q.id * 2.4); d = 1; }
      const m = (want - d) / d * f, pa = a.boss ? 0 : b.boss ? 1 : b.r * b.r / (a.r * a.r + b.r * b.r);   // giants give way less
      p.px -= dx * m * pa; p.py -= dy * m * pa; q.px += dx * m * (1 - pa); q.py += dy * m * (1 - pa);
      p.tight = q.tight = 0.4;
    }
    for (const [e, s] of L) if (!e.boss) {
      const x = e.x + s.px - HC.x, y = e.y + s.py - HC.y, d = Math.hypot(x, y) || 1, min = Math.min(e.r + 18, Math.hypot(e.x - HC.x, e.y - HC.y));
      if (d < min) { s.px += x / d * (min - d); s.py += y / d * (min - d); }   // not into the hero
      const far = Math.hypot(s.px, s.py), max = 30; if (far > max) { s.px *= max / far; s.py *= max / far; }
      if (this.inside(e, -14) && !this.inside({ x: e.x + s.px, y: e.y + s.py }, -14)) { s.px *= 0.7; s.py *= 0.7; }
    }
  },
  // where an enemy is drawn
  spot(e) { const s = this.men.get(e); return { x: e.x + (s?.px || 0), y: e.y + (s?.py || 0) }; },
  drawCrowd(rdt) {
    this.party -= rdt; this.gasp -= rdt;
    if ((this.crowdT -= rdt) > 0) return;
    this.crowdT = 0.09;
    const S = this.S, t = this.clock, roar = S.roar > 0 || this.party > 0, mood = roar ? 5 : S.hype < 5 ? 0 : 1 + S.tier, [moves, claps, waves, pace] = CHEER[mood], wave = (t * 1.6) % (TAU + 2) - Math.PI - 1, still = this.gasp > 0 && !roar, yay = this.closeT > 0;
    for (const f of this.fans) {
      const beat = Math.floor(t * f.sp * pace + f.ph) & 1, inWave = mood > 2 && Math.abs(f.a - wave) < 0.35;
      const pose = still ? 0 : roar || yay || inWave || (f.mood < waves && beat) ? 2 : f.mood < claps && beat ? 1 : 0, up = still ? 0 : roar || yay ? 1 + beat : inWave || (f.mood < moves && beat) ? 1 : 0;
      if (pose !== f.pose) { f.pose = pose; f.img.setFrame(f.n + pose); }
      if (up !== f.up) { f.up = up; f.img.setPosition(f.x + f.ix * up, f.y + f.iy * up); }
    }
    for (const g of this.flags) g.img.setFrame(`${mood > 2 ? 'wave' : 'flag'}_${g.c}_${(Math.floor(this.flagT = (this.flagT || 0) + 0.3 + mood * 0.14) + g.i * 2) % 6}`);
    if (S.opt.shake) this.rangeRing.setFrame(Math.floor(t * 7) % 8);
  },
  drawBars(rdt) {
    const S = this.S, H = CFG.hype, m = this.rule(), roar = S.roar > 0, losing = m.drain && S.hype < 30, maxHp = this.stat('hp');
    S.hypePulse = Math.max(0, S.hypePulse - rdt * 4);
    this.crowdBar.set(S.hype >= 1 ? Math.max(0.015, S.hype / 100) : 0, rdt); this.crowdBar.look(losing ? 'red' : 'gold');
    this.shine.setVisible(roar).x = 6 + (this.clock * 260) % (CROWD_W - 36);   // only a roar shimmers
    this.hypeTxt.setText(losing ? 'LOSING THEM! ' + Math.ceil(S.hype) : roar ? 'ROAR!   SPEED x' + H.roarSpeed : 'CROWD ' + Math.floor(S.hype));
    if (S.tier > this.tierWas) this.tierFlash = 1;
    this.tierWas = S.tier; this.tierFlash = Math.max(0, this.tierFlash - rdt * 2.5); this.closeT = Math.max(0, this.closeT - rdt * 2.2);
    this.crowdGlow.setAlpha(Math.max(this.tierFlash * (S.opt.flash ? 0.8 : 0.3), this.closeT * 0.35, S.hypePulse * 0.3)).setScale(Math.max(2, (CROWD_W - 4) * (this.tierFlash > 0 || this.closeT > 0 ? 1 : S.hype / 100)), CROWD_H - 4);
    this.marks.forEach((q, i) => q.setVisible(!roar && !losing).setTint(S.tier > i ? 0xfff0c0 : 0xb08a48));
    this.bonusTxt.setText(times(this.hypeMult(S.tier))).bump = this.tierFlash;
    this.bonusPic.x = this.bonusMid - Math.round(this.bonusTxt.width / 2) - 4; this.bonusTxt.x = this.bonusPic.x + 14;
    const streak = S.streak >= H.streakMin && !roar && !losing;
    for (const q of this.badge) q.setVisible(streak);
    if (streak) this.badge[1].setText('x' + S.streak);
    // health
    this.barKick = Math.max(0, (this.barKick || 0) - rdt * 4);
    const kick = Math.round(Math.sin(this.clock * 70) * this.barKick * 5 * S.opt.shake), low = m.hearts ? S.hearts === 1 : S.hp / maxHp < CFG.feel.lowHp;
    this.hpBar.set(m.hearts ? S.hearts / m.hearts : S.hp / maxHp, rdt);
    for (const q of [this.hpBar.back, this.hpBar.fill, this.hpBar.ghost]) q.y = (q === this.hpBar.back ? HP_Y : HP_Y + 2) + kick;
    this.hpTxt.setText(m.hearts ? '' : 'HP ' + fmt(Math.max(0, Math.ceil(S.hp))) + ' / ' + fmt(Math.round(maxHp))).y = HP_Y + HP_H / 2 + kick;   // three hearts need no number
    this.heartPics.forEach((h, i) => h.setVisible(!!m.hearts && i < S.hearts));
    this.hpBar.fill.setTint(low && !this.paused && Math.sin(this.clock * 6) > 0 ? 0xffb090 : 0xffffff);
    // coloured edges
    this.hurtGlow = Math.max(0, this.hurtGlow - rdt * 2.6);
    const pulse = low && !this.paused ? 0.22 + 0.14 * Math.sin(this.clock * 5) : 0, red = roar ? pulse : Math.max(this.hurtGlow * (S.opt.flash ? 0.8 : 0.4), pulse);   // a roar stays gold, unless you are about to die
    if (red > 0.02) this.edge.setTint(0xb02a1c).setAlpha(red); else this.edge.setTint(0xffc850).setAlpha(roar ? 0.2 + 0.05 * Math.sin(this.clock * 6) : this.closeT * (S.opt.flash ? 0.22 : 0.1));
    // the bar beside the stage: kills, or the boss's health
    const b = S.boss, boss = this.isBossStage(), bar = this.prog;
    if (boss !== this.bossStage || (b && this.bossWas !== b)) { bar.v = bar.g = b ? 1 : 0; bar.look(boss ? 'boss' : 'gold'); bar.ghost.setAlpha(boss ? 1 : 0); }
    this.bossStage = boss; this.bossWas = b;
    if (boss) {
      bar.set(b ? b.hp / b.maxHp : clamp((CFG.stage.bossDelay - S.bossT) / 0.6, 0, 1), rdt);   // fills up while he is announced
      const name = this.isHydra() ? 'HYDRA' : 'BOSS';
      this.progTxt.setText(b ? (b.immune ? (b.hydra ? 'KILL THE HEADS! ' : 'CHARGING! ') : name + ' ') + fmt(Math.max(0, Math.ceil(b.hp))) + ' / ' + fmt(Math.round(b.maxHp)) : name).setColor(b?.immune ? GOLD : CREAM);
    } else { bar.set(S.kills / this.killsNeeded(), rdt); this.progTxt.setText(S.kills + ' / ' + this.killsNeeded()).setColor(CREAM); }
    // counters
    this.coinPop = Math.max(0, (this.coinPop || 0) - rdt * 7); this.goldRed = Math.max(0, (this.goldRed || 0) - rdt); this.resRed = Math.max(0, (this.resRed || 0) - rdt);
    this.goldTxt.hop = this.coinPop; this.goldTxt.setColor(this.goldRed > 0 ? '#ff8a70' : GOLD).x = LIST_X + 36 + (this.goldRed > 0 ? Math.round(Math.sin(this.clock * 60) * 3) : 0);
    this.coinPic.setScale(2 + this.coinPop * 0.7);
    this.resLine.x = this.resRed > 0 ? Math.round(Math.sin(this.clock * 60) * 3) : 0;
  },
  drawFx(rdt) {
    for (const b of this.bits) { if (b.life <= 0) continue; b.life -= rdt; if (b.life <= 0) { b.img.setVisible(false); continue; } b.vy += b.g * rdt; b.x += b.vx * rdt; b.y += b.vy * rdt; b.img.setPosition(Math.round(b.x), Math.round(b.y)).setAlpha(Math.min(1, b.life / b.full * 2)); }
    this.anims2 = this.anims2.filter((a) => {
      if (!a.img.active) return false;
      a.t += rdt * a.fps; const f = Math.floor(a.t);
      if (!a.loop && f >= a.n) { a.img.destroy(); return false; }
      a.img.setFrame(a.name + '_' + f % a.n);
      return true;
    });
    for (const r of this.lists.hero.rows) if (r.play !== undefined) { r.play += rdt * 20; const f = Math.floor(r.play); if (f >= 6) { r.play = undefined; r.icon.setFrame(`i_${r.k}_0`); } else r.icon.setFrame(`i_${r.k}_${f}`); }
    for (const r of this.lists[this.S.tab].rows) if (r.no > 0) { r.no -= rdt; const o = r.no > 0 ? Math.round(Math.sin(r.no * 70) * r.no * 26) : 0; r.btn.img.x = r.btn.x + o; r.btn.t.x = r.btn.x + r.btn.w / 2 + o; }
    if (this.sealDot.visible) this.sealDot.y = SCROLL_Y + 10 - Math.round(Math.abs(Math.sin(this.clock * 3))) * 2;
  },

  update(_time, delta) {
    const S = this.S, F = CFG.feel, rdt = Math.min(delta, 50) / 1000;
    this.clock = (this.clock || 0) + rdt;
    // shake and pops run on real time, so they keep moving through a hit-stop
    S.trauma = Math.max(0, S.trauma - F.traumaDecay * rdt);
    const sh = S.trauma * S.trauma * S.opt.shake; S.shakeT += rdt * 30;
    this.world.setPosition(Math.round(F.maxOffset * sh * Math.sin(S.shakeT * 1.7)), AY + Math.round(F.maxOffset * sh * Math.sin(S.shakeT * 2.3)));

    this.holdTick();
    if (!this.paused && !SWARM && !S.trial && this.picksLeft() > 0 && this.clock > (this.calm || 0)) this.offerWarrior();
    const dt = rdt * SPEED * (performance.now() < S.stopUntil ? F.hitStopScale : 1) * (this.paused ? 0 : 1);
    for (let n = Math.ceil(dt / 0.05), i = 0; i < n; i++) this.step(dt / n);
    this.crowdRules(S.wait ? 0 : dt);
    this.drawWait();
    this.drawMen(dt, rdt);
    this.drawCrowd(rdt);
    this.drawBars(rdt);
    this.drawNumbers(rdt * SPEED);
    this.tipTick(rdt);
    this.drawFx(rdt);

    S.dpsT += dt;
    if (S.dpsT >= 1) { S.dps = S.dps * 0.5 + (S.dpsAcc / S.dpsT) * 0.5; S.dpsAcc = 0; S.dpsT = 0; }
    if ((S.uiT -= rdt) <= 0) {
      S.uiT = 0.25; this.stale = true;
      const m = Math.floor(S.t / 60), s = String(Math.floor(S.t % 60)).padStart(2, '0');
      this.dbg.setVisible(!!S.stats).setText(`${m}:${s}  dps ${fmt(Math.round(S.dps))}  best ${S.best}  deaths ${S.deaths}  roars ${S.roars}  fps ${Math.round(this.game.loop.actualFps)}` + (SPEED !== 1 ? `  x${SPEED}` : ''));
    }
    if (this.stale) this.redraw();
  },
});

// ---------- start, once the art is ready ----------
const SHEET = new Image();
let GAME;
SHEET.src = ART.img;
Promise.all([SHEET.decode(), loadFaces()]).then(() => {
  CFG.H = fitH(); K = fitK();
  GAME = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: Math.round(W * K), height: Math.round(CFG.H * K), backgroundColor: '#2b1d1a', pixelArt: true, roundPixels: true, input: { activePointers: 2 }, audio: { disableWebAudio: location.protocol === 'file:' }, scale: { mode: Phaser.Scale.NONE, zoom: 1 / (window.devicePixelRatio || 1), autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [Play] });
});
