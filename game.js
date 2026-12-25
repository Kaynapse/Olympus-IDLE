// ALL tuning numbers live here. Edit, save, reload.
// Tip: add ?speed=4 to the URL to fast-forward the simulation while tuning.
// Tall phones get a taller panel (bigger cards and tabs). The arena never changes size, so balance is the same everywhere.
const TALL = typeof innerWidth === 'undefined' ? 960 : Math.max(960, Math.min(1200, Math.round(540 * innerHeight / innerWidth) || 960));
const CFG = {
  W: 540, H: TALL, ARENA_H: 576,

  // ===== META: GLORY BUILDS ROME =====
  rome: {
    openBoss: 10,                   // Rome opens when this stage's boss falls
    start: { grain: 10, stone: 0, den: 0 },
    glory: { stage: 1, bossStep: 10, roar: 1 },   // stages and bosses pay on first clear only; boss n pays n * bossStep
    doubleAt: [10, 25, 50],         // production buildings double at these levels
    // cost = cost * grow^level. Every tierEvery levels needs more Glory: +tierGlory, then +2x, +3x...
    kind: {
      prod:   { grow: 1.3, tierEvery: 10, tierGlory: 60 },
      steady: { grow: 1.3, tierEvery: 10, tierGlory: 60 },
      big:    { grow: 2.5, tierEvery: 2,  tierGlory: 120 },
    },
    b: {                            // glory = needed to unlock, prod = per second per level
      farm:      { kind: 'prod',   name: 'FARM',           glory: 0,   cost: { grain: 10 },             res: 'grain', prod: 0.2 },
      quarry:    { kind: 'prod',   name: 'QUARRY',         glory: 0,   cost: { grain: 25 },             res: 'stone', prod: 0.15 },
      mint:      { kind: 'prod',   name: 'MINT',           glory: 45,  cost: { grain: 60, stone: 40 },  res: 'den',   prod: 0.1 },
      market:    { kind: 'steady', name: 'MARKET',         glory: 70,  cost: { stone: 80 },             gold: 0.05 },
      baths:     { kind: 'steady', name: 'BATHS',          glory: 110, cost: { grain: 120 },            hp: 0.05 },
      barracks:  { kind: 'steady', name: 'BARRACKS',       glory: 160, cost: { grain: 150, stone: 100 }, spd: 0.03 },
      mars:      { kind: 'big',    name: 'TEMPLE OF MARS', glory: 240, cost: { den: 150 },              dmg: 1.25 },   // big ones multiply per level
      colosseum: { kind: 'big',    name: 'COLOSSEUM',      glory: 520, cost: { stone: 800, den: 300 },  hype: 1.2 },
      arch:      { kind: 'big',    name: 'TRIUMPHAL ARCH', glory: 850, cost: { den: 1200 },             fame: 1.2 },
    },
    look: { growLevels: 5, colorEvery: 2, flagEvery: 3, maxFlags: 4, scale: 0.62,
            colors: [0x7a5a3a, 0xa07850, 0xb8a890, 0xe4dccb, 0xf0cf6a] },  // wood > brick > stone > marble > gold
  },

  // ===== THE TRIALS =====
  // A separate run with one life: stage, gold and hero upgrades start over, Rome stays, warriors and auto-buy wait outside.
  // Gold is limited because you can't go back. Beat stage `goal` to win.
  trials: {
    autoEvery: 10, autoShare: 0.5,      // seconds per automatic purchase; it spends at most this share of your gold, until every upgrade is automatic
    autoPrice: { OFF: 0, LOW: 2, NORMAL: 1, HIGH: 0.5 },   // it buys the cheapest; a priority makes a price look this much higher or lower
    push: { share: 1 / 24, maxS: 300, minS: 30, tick: 0.1 },   // while away the hero really fights: this share of the time, at most maxS seconds (reached after 2 hours), once at least minS have added up
    // hearts = any hit costs one heart, whatever the damage, then pushes everyone back and keeps you safe for heartSafe s
    // drain = crowd bar starts at crowdStart and loses this much a second, + drainPer per stage. Zero loses the trial
    heartSafe: 1.5, heartPush: 1800, crowdStart: 60,
    // Each trial is built around one strategy (see hint). Rewards go from the weakest automation to the strongest.
    // enemy tuning: hp, dmg, speed and gold multiply; grow = extra hp per stage; every > 1 = enemies arrive slower; kills = per stage; maxAlive = at once
    // pierce = crits also hit everyone behind the target, for this many times their damage; plain = damage of normal hits; charge = strength of charges; charges = everyone charges when first hit, like a boss
    // cheap = price of an upgrade group = enemies arrive in lines of this many; runners = share of runners
    // gift = after each kill choose extra gold (x the kill's gold) or healing (share of max HP)
    // waves = one per stage, in turn; the shop is open only between them; interest = growth of unspent gold per wave
    // closeHype / farHype = crowd per kill inside / outside the red ring; hitHype = crowd when you are hit
    // shield = hits the first of each group takes for everyone within guard px, + shieldPer per stage
    t: {
      string:   { name: 'BROKEN STRING',   at: 30,  goal: 20, rule: 'Weak hits, but crits pierce', win: 'Auto-buys both crits', ban: ['spd'], auto: ['critC', 'critD'],
                  hint: 'Crits hit the whole line.\nTry more CRIT CHANCE and CRIT DAMAGE', pierce: 2, plain: 0.1, cheap: { critC: 0.1, critD: 0.2 }, group: 4, hp: 0.45, grow: 1.06, dmg: 0.3, charge: 0.3, every: 3.4, sky: 0x2b2230 },
      giants:   { name: 'GIANTS ONLY',     at: 40,  goal: 20, rule: 'Every giant charges you', win: 'Auto-buys HP and regen', auto: ['hp', 'regen'],
                  hint: 'Giants hit very hard.\nTry more MAX HP and REGEN', only: 'brute', kills: 2, maxAlive: 1, gift: { gold: 1, heal: 0.35 }, charges: true, charge: 0.7, speed: 1.8, hp: 0.65, grow: 1.05, dmg: 3, every: 1, gold: 0.35, sky: 0x2a1f38 },
      glass:    { name: 'GLASS GLADIATOR', at: 50,  goal: 20, rule: 'Three hearts, many runners', win: 'Auto-buys attack speed', ban: ['hp', 'regen'], auto: ['spd'],
                  hint: 'Nothing may touch you.\nTry more DAMAGE and ATTACK SPEED', hearts: 3, runners: 0.7, hp: 0.7, grow: 1.06, dmg: 1.2, every: 1, sky: 0x1f2c34 },
      stampede: { name: 'STAMPEDE',        at: 65,  goal: 25, rule: 'Shop only between waves', win: 'Auto-buys damage', auto: ['dmg'],
                  hint: 'Save some gold, and buy\nfor the wave you see coming', interest: 0.25, speed: 1.4, hp: 0.8, grow: 1.05, dmg: 1.5, every: 0.35, sky: 0x35261a,
                  waves: [{ type: 'walker', n: 12, name: 'FIGHTERS' }, { type: 'runner', n: 18, name: 'RUNNERS' }, { type: 'brute', n: 3, name: 'GIANTS' }] },
      silent:   { name: 'SILENT CROWD',    at: 80,  goal: 30, rule: 'They want close kills, wounds', win: 'Hero pushes while away',
                  hint: 'The crowd wants danger. Try more\nMAX HP and let enemies come close', drain: 1.6, drainPer: 0.02, closeHype: 10, farHype: 1.4, hitHype: 2, hp: 0.4, grow: 1.04, dmg: 7, charge: 1.2, every: 1, sky: 0x1c1c22 },
      shields:  { name: 'SHIELD WALL',     at: 100, goal: 30, rule: 'Carriers shield those behind', win: '2 fewer kills per stage',
                  hint: 'Shields count hits, not damage.\nTry more ATTACK SPEED', group: 4, shield: 8, shieldPer: 0.6, guard: 150, shieldBoss: 20, fewer: 2, hp: 0.2, grow: 0.9, dmg: 0.4, charge: 0.2, every: 4, sky: 0x1e2a30 },
    },
  },

  // ===== SIDE WARRIORS =====
  // Clearing these stages lets you pick 1 of 3. Picking the same one again levels him up.
  // dps = share of the hero's own damage per second, so they help at every stage without taking over.
  warriors: {
    picks: [20, 60, 110, 160], perLevel: 0.6,
    k: {
      net:    { name: 'NET FIGHTER',  short: 'NET',    does: 'Throws nets that\nslow 3 enemies',      up: 'Nets hit harder\nand last longer', x: 190, y: 478, color: 0x4fb0a0, every: 4,   dps: 0.06, slowS: 2.5, slowPer: 0.5, slow: 0.35 },
      shield: { name: 'SHIELD MAN',   short: 'SHIELD', does: 'Blocks 20% of damage\nand bashes',      up: 'Blocks 5% more\nand bashes harder', x: 270, y: 432, color: 0xb0b8c8, every: 1.5, dps: 0.08, block: 0.2, blockPer: 0.05, range: 150 },
      wolf:   { name: 'BEASTMASTER',  short: 'WOLF',   does: 'His wolf hunts\nenemies down',         up: 'The wolf bites\nmuch harder',      x: 350, y: 478, color: 0xb07840, every: 1.3, dps: 0.15 },
    },
  },

  save: { everyS: 5, offlineCapH: 8, offlineRate: 0.25, minAwayS: 20 },   // Rome works this many hours at this speed; shorter absences than minAwayS are ignored

  // ===== HOOK: THE CROWD =====
  hype: {
    tiers: [25, 50, 75, 100],
    goldMult: [1, 1.5, 2, 2.5, 3],  // by number of tiers reached
    streakWindow: 2, streakMin: 3,  // seconds to land the next kill; streak shows from this many
    streakPer: 0.3, streakMax: 3, // hype per kill = streak * streakPer, up to streakMax
    crit: 1, critEvery: 0.5,        // crits pay at most once per critEvery s, so a crit build can't fill the bar alone
    closeZone: 70, close: 6,        // px from the hero to the enemy's edge (red ring)
    bossFull: 40,                   // hype for 100% of a boss's HP, paid out as you damage it
    grace: 2, decay: 3,             // seconds without style before decay, then hype/s
    roarTime: 5, roarSpeed: 1.6, roarDropTo: 50,
    onDeath: 0,
  },

  hero: { x: 270, y: 515, r: 22 },

  // ===== BOSS CHARGE =====
  // Each time its HP falls to one of the `at` shares, the boss can't be hurt: it flashes for `windup` s,
  // dashes in for a hit worth `dmg` normal boss hits, returns to where he dashed from (`back` = how fast), and can be hurt again.
  // Giants in their trial bounce off by `recoil` instead. No amount of damage skips a charge.
  // rage: walks and hits faster as it loses HP, up to 1 + rage times as fast when almost dead.
  boss: { at: [0.7, 0.35], windup: 1, dashSpeed: 520, dmg: 6, back: 7, recoil: 2400, rage: 1.5 },

  // ===== THE HYDRA =====
  // Replaces this stage's boss until you beat it once. At each `at` share of HP it can't be hurt and grows `heads`,
  // which bite from a distance every `every` s until killed. Head HP and bite are under types.head. glory = extra for the win
  hydra: { stage: 50, at: [0.75, 0.5, 0.25], heads: [2, 3, 4], every: 1.5, glory: 100, color: 0x2f6b3a },

  // ===== SHIELDED ENEMIES =====
  // From the first tier's stage on, a share of all enemies carries a shield: extra HP, `share` of their own, on top of it.
  // Tiers only set the strength, a shield always looks the same. Add stronger ones here for after rebirth.
  // While it holds they can't be pushed back; breaking it throws them back by `knock`
  armor: { chance: 0.5, knock: 900, tiers: [{ from: 101, share: 1 }] },

  stage: {
    kills: 10, killsEvery: 10, killsMax: 20,   // kills to clear a stage: +1 every killsEvery stages. Gold per kill shrinks to match
    bossEvery: 10,
    bossDelay: 1.6,         // seconds between the banner and the boss spawning. The banner waits for an empty arena
    hpGrowth: 1.14,        // enemy HP per stage
    dmgGrowth: 1.09,        // enemy damage per stage
    goldGrowth: 1.10,       // gold per kill per stage (below hpGrowth = eventual wall)
    bossHpMult: 10, bossDmgMult: 3, bossGoldMult: 10,
    deathDrop: 2,           // stages lost on death
    spawnInterval: 0.9,     // seconds between spawns at stage 1
    spawnIntervalDecay: 0.985, // multiplied per stage
    spawnIntervalMin: 0.45,
    maxAlive: 14,
  },

  enemy: { baseHp: 20, baseDmg: 4, baseGold: 3, attackInterval: 1.0 },

  // hp / dmg / gold are multipliers on the stage-scaled base. speed in px/s.
  types: {
    walker: { hp: 1,    speed: 55,  dmg: 1,   gold: 1,   r: 14, color: 0xc0503a },
    runner: { hp: 0.45, speed: 125, dmg: 0.6, gold: 0.8, r: 10, color: 0xe8c547 },
    brute:  { hp: 7,    speed: 30,  dmg: 2.5, gold: 6,   r: 22, color: 0x7d4fa8 },
    head:   { hp: 10,   speed: 0,   dmg: 7,   gold: 0,   r: 17, color: 0x4fa85a },   // the Hydra's
    boss:   { speed: 22, r: 46, color: 0x8a1c1c },
  },

  // chance of each harder type = clamp((stage - from) * per, 0, max)
  mix: { runnerFrom: 3, runnerPer: 0.04, runnerMax: 0.35,
         bruteFrom: 7,  brutePer: 0.012, bruteMax: 0.14 },

  // dmg = multiplier on hero Damage, rate = attacks/s before Attack speed, knock in px
  // maxRate = most arrows a second; attack speed beyond that makes each arrow count as more hits
  weapons: {
    bow:   { range: 430, dmg: 1,   rate: 2.2, maxRate: 10, knock: 4 },
  },

  // cost = cost * costGrowth^level
  up: {
    costGrowth: 1.15,
    dmg:   { cost: 30, base: 10,   mult: 1.12 },
    spd:   { cost: 40, per: 0.06 },                       // +6% attack rate per level
    critC: { cost: 50, base: 0.05, per: 0.01, cap: 0.75, grow: 1.25 },
    critD: { cost: 50, base: 1.5,  per: 0.15 },
    hp:    { cost: 30, base: 100,  mult: 1.12 },
    regen: { cost: 40, base: 0.015, per: 0.001, grow: 1.25 },         // share of max HP healed per second
  },

  feel: {
    shake: 1,               // 0 = off, 1 = full
    maxOffset: 10,          // px at full trauma
    traumaDecay: 1.6,       // per real second
    critTrauma: 0.12, bossHitTrauma: 0.06, heroHitTrauma: 0.15,
    bossHitStopMs: 140, hitStopScale: 0.05,
    flashS: 0.06, arrowMs: 90,
  },
};

// ---------- the loop and the juice ----------
const QS = new URLSearchParams(location.search);
let SPEED = +QS.get('speed') || 1;
const FAKE_AWAY = +QS.get('away') || 0;   // ?away=120 pretends you left 120 minutes ago
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => {
  if (n < 1000) return (n < 100 && n % 1) ? n.toFixed(1) : String(Math.round(n));
  const u = ['K', 'M', 'B', 'T'];
  let i = -1;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + u[i];
};

const U = CFG.up;
const UP = [
  { k: 'dmg',   name: 'DAMAGE',       val: (l) => U.dmg.base * U.dmg.mult ** l,                        show: fmt },
  { k: 'spd',   name: 'ATTACK SPEED', val: (l) => 1 + U.spd.per * l,                                   show: (v) => 'x' + v.toFixed(2) },
  { k: 'critC', name: 'CRIT CHANCE',  val: (l) => Math.min(U.critC.cap, U.critC.base + U.critC.per * l), show: (v) => Math.round(v * 100) + '%' },
  { k: 'critD', name: 'CRIT DAMAGE',  val: (l) => U.critD.base + U.critD.per * l,                      show: (v) => 'x' + v.toFixed(2) },
  { k: 'hp',    name: 'MAX HP', val: (l) => U.hp.base * U.hp.mult ** l,                        show: fmt },
  { k: 'regen', name: 'REGEN',        val: (l) => U.regen.base + U.regen.per * l,                      show: (v) => (v * 100).toFixed(1) + '%/s' },
];
const UP_BY = Object.fromEntries(UP.map((u) => [u.k, u]));

// ---------- save ----------
const KEY = 'odyssey-rome4';
// ?jump=50 starts from a save my simulator had at that stage. It never touches your real save.
const JUMPS = {
  50: {gold: 3284, stage: 50, kills: 0, best: 50, deaths: 26, glory: 185, t: 1476, roars: 40, lv: {dmg: 39, spd: 37, critC: 22, critD: 36, hp: 39, regen: 23}, res: {grain: 564, stone: 225, den: 2582}, b: {farm: 16, quarry: 15, mint: 13, market: 12, baths: 10, barracks: 3, mars: 0, colosseum: 0, arch: 0}},
  100: {gold: 777799, stage: 100, kills: 0, best: 100, deaths: 29, glory: 625, t: 2351, roars: 85, lv: {dmg: 73, spd: 71, critC: 44, critD: 70, hp: 73, regen: 45}, res: {grain: 178, stone: 779, den: 5538}, b: {farm: 20, quarry: 16, mint: 14, market: 14, baths: 12, barracks: 11, mars: 4, colosseum: 1, arch: 0}},
  150: {gold: 18879830, stage: 150, kills: 0, best: 150, deaths: 33, glory: 1529, t: 3794, roars: 162, lv: {dmg: 111, spd: 108, critC: 67, critD: 107, hp: 111, regen: 68}, res: {grain: 231, stone: 148, den: 5584}, b: {farm: 23, quarry: 19, mint: 17, market: 17, baths: 16, barracks: 15, mars: 5, colosseum: 3, arch: 3}},
};
const JUMP = JUMPS[QS.get('jump')];
let wiped = !!JUMP;
const loadSave = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const writeSave = (o) => { if (!wiped) try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private mode: play on without saving */ } };
const wipe = () => { wiped = true; if (!JUMP) try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } location.reload(); };

const R = CFG.rome, BK = Object.keys(R.b);
const RES = { grain: { name: 'GRAIN', color: '#e8c96a' }, stone: { name: 'STONE', color: '#c4ccd8' }, den: { name: 'DENARII', color: '#f0a860' } };

class Play extends Phaser.Scene {
  constructor() { super('play'); }

  init() {
    this.S = {
      glory: 0, res: { ...R.start }, b: Object.fromEntries(BK.map((k) => [k, 0])), gold: 0, stage: 1, kills: 0, best: 1, deaths: 0, t: 0,
      lv: { dmg: 0, spd: 0, critC: 0, critD: 0, hp: 0, regen: 0 }, roars: 0,
      enemies: [], boss: null, bossT: 0, spawnT: 1,
      cd: 0,
      hype: 0, tier: 0, roar: 0, hypeIdle: 0, critT: 0, streak: 0, streakT: 0, trial: null, main: null, done: {}, tried: {}, team: { net: 0, shield: 0, wolf: 0 }, tips: {}, stats: false, hearts: 0, safeT: 0, wait: null, sent: 0, run: 0, owed: 0, autoT: 0, auto: {}, hypePulse: 0, tab: 'hero', sel: 'farm',
      trauma: 0, shakeT: 0, stopUntil: 0, heroFlash: 0,
      dpsAcc: 0, dps: 0, dpsT: 0, uiT: 0,
    };
    const s = JUMP || loadSave(), S = this.S;
    for (const k of ['gold', 'stage', 'kills', 'best', 'deaths', 'glory', 't', 'roars', 'trial', 'main', 'done', 'tried', 'tips', 'stats', 'owed']) if (s[k] !== undefined) S[k] = s[k];
    for (const k of ['lv', 'res', 'b', 'team', 'auto']) Object.assign(S[k], s[k]);
    for (const [k, t] of Object.entries(CFG.trials.t)) if (S.done[k] === false) { S.done[k] = true; for (const u of t.auto || []) S.auto[u] = 'OFF'; }   // older saves kept the switch here
    this.lastSeen = FAKE_AWAY ? Date.now() - FAKE_AWAY * 60e3 : s.last;
    this.flying = { grain: 0, stone: 0, den: 0 };   // collected but still in the air: hidden from the counters
    if (this.rule().hearts) S.hearts = s.hearts || this.rule().hearts;
    if (this.rule().drain) S.hype = s.hype || CFG.trials.crowdStart;
    S.hp = S.trial && s.hp > 0 ? s.hp : this.stat('hp');   // reloading must not heal you in a trial
  }

  saveData() { const { gold, stage, kills, best, deaths, glory, t, roars, lv, res, b, trial, main, done, tried, team, tips, stats, hearts, hype, hp, auto, owed } = this.S; return { gold, stage, kills, best, deaths, glory, t, roars, lv, res, b, trial, main, done, tried, team, tips, stats, hearts, hype, hp, auto, owed }; }

  stat(k) { return UP_BY[k].val(this.S.lv[k]) * this.metaMul(k); }
  metaMul(k) {
    const b = this.S.b;
    return k === 'dmg' ? R.b.mars.dmg ** b.mars : k === 'hp' ? 1 + R.b.baths.hp * b.baths : k === 'spd' ? 1 + R.b.barracks.spd * b.barracks : 1;
  }
  trueBest() { return this.S.main ? this.S.main.best : this.S.best; }   // best of the real run, also during a trial
  rule() { return CFG.trials.t[this.S.trial] || {}; }
  shopClosed() { return !!this.rule().waves && !this.S.wait; }
  banned(k) { return !!this.rule().ban?.includes(k) || this.shopClosed(); }
  won(k) { return k in this.S.done; }
  automated() { return Object.entries(CFG.trials.t).filter(([k, t]) => t.auto && this.won(k)).flatMap(([, t]) => t.auto); }
  autoMode(k) { return this.S.auto[k] || 'NORMAL'; }
  autos() { return this.automated().filter((k) => this.autoMode(k) !== 'OFF'); }
  isHydra() { return this.S.stage === CFG.hydra.stage && !this.S.trial && this.S.best <= CFG.hydra.stage; }   // gone once you are past it
  romeOpen() { return this.trueBest() > R.openBoss; }
  wave(stage) { const w = this.rule().waves; return w[(stage - 1) % w.length]; }
  killsNeeded() { const t = CFG.stage, m = this.rule(); if (m.waves) return this.wave(this.S.stage).n; if (m.kills) return m.kills; return Math.min(t.killsMax, t.kills + Math.floor(this.S.stage / t.killsEvery)) - ('shields' in this.S.done ? CFG.trials.t.shields.fewer : 0); }
  cost(k) { return Math.ceil(U[k].cost * (this.rule().cheap?.[k] || 1) * (U[k].grow || U.costGrowth) ** this.S.lv[k]); }
  isBossStage() { return this.S.stage % CFG.stage.bossEvery === 0; }
  shake(a) { this.S.trauma = Math.min(1, this.S.trauma + a); }

  txt(x, y, s, size, color) {
    return this.add.text(x, y, s, { fontFamily: 'Arial', fontStyle: 'bold', fontSize: size + 'px', color, resolution: 2 }).setDepth(11);
  }

  // ---------- build ----------
  create() {
    const { W, H, ARENA_H: AH, hero: HC } = CFG;
    this.ground = this.add.rectangle(0, 0, W, AH, 0x2b2620).setOrigin(0);

    // Everything in the arena lives in this container, so shake moves the arena and not the buttons.
    this.olympus = this.drawOlympus();
    this.world = this.add.container(0, 0);
    this.ring = this.add.circle(HC.x, HC.y, 10).setStrokeStyle(1, 0xffffff, 0.18);
    this.heroBody = this.add.circle(HC.x, HC.y, HC.r, 0x3f7fd9).setStrokeStyle(3, 0xe6c15a);
    this.world.add([this.ring, this.add.rectangle(HC.x, HC.y - HC.r - 5, 6, 14, 0xc0392b), this.heroBody]);

    // panel: `extra` is the height a tall phone adds, shared between tabs, text and cards
    const extra = H - 960, tabH = 34 + Math.round(extra * 0.1), big = 1 + extra / 1600, huge = 1 + extra / 700;
    const top = AH + 59 + tabH, pitch = Math.floor((H - 2 - top) / 3);
    this.lay = { extra, big, huge, top, pitch, cardH: pitch - 5 };
    this.add.rectangle(0, AH, W, H - AH, 0x16181d).setOrigin(0).setDepth(10);
    const bar = (x, y, w, h, color) => {
      this.add.rectangle(x, y, w, h, 0x000000, 0.6).setOrigin(0).setDepth(11);
      return this.add.rectangle(x, y, w, h, color).setOrigin(0).setDepth(11);
    };
    this.hpFill = bar(20, AH - 21, W - 40, 16, 0x4caf50);
    this.hpTxt = this.txt(W / 2, AH - 13, '', 13, '#ffffff').setOrigin(0.5);
    this.bossFill = bar(60, 44, W - 120, 14, 0xd63a2f);
    this.bossBg = this.children.list[this.children.list.length - 2];
    this.bossTxt = this.txt(W / 2, 51, 'BOSS', 13, '#ffffff').setOrigin(0.5);
    this.dbg = this.txt(20, AH - 40, '', 13, '#9aa3b5').setAlpha(0.8);

    this.goldTxt = this.txt(20, AH + 10, '', 24, '#f2c94c');
    this.stageTxt = this.txt(W - 20, AH + 12, '', 20, '#ffffff').setOrigin(1, 0);
    this.progFill = bar(0, AH + 46, W, 4, 0xe6c15a);

    const btn = (x, y, w, h, cb) => {
      const bg = this.add.rectangle(x, y, w, h, 0x2d3340).setOrigin(0).setDepth(11).setStrokeStyle(2, 0x4a5368).setInteractive();
      bg.on('pointerdown', (p) => cb(bg, p));
      return bg;
    };

    // upgrades, 2 x 3
    this.uBtns = UP.map((u, i) => {
      const x = 12 + (i % 2) * 262, y = top + Math.floor(i / 2) * pitch;
      return {
        u,
        bg: btn(x, y, 254, pitch - 5, (bg, p) => { this.buy(u.k, bg); this.hold = { k: u.k, bg, p, run: this.S.run, at: performance.now() + 350 }; }),
        name: this.txt(x + 10, y + 8, u.name, 15 * big, '#cfd6e4'),
        lv: this.txt(x + 244, y + 8, '', 14 * big, '#8b95a8').setOrigin(1, 0),
        val: this.txt(x + 10, y + pitch * 0.36, '', 18 * huge, '#ffffff'),
        cost: this.txt(x + 244, y + pitch - 13, '', 17 * huge, '#f2c94c').setOrigin(1, 1),
        auto: btn(x + 7, y + pitch * 0.62, 112, pitch * 0.38 - 12, () => this.cycleAuto(u.k)).setDepth(12),
        autoTxt: this.txt(x + 63, y + pitch * 0.81 - 6, '', 11.5 * big, '#ffffff').setOrigin(0.5).setDepth(13),
      };
    });

    this.bannerTxt = this.add.text(W / 2, 210, '', { fontFamily: 'Arial', fontStyle: 'bold', fontSize: '30px', color: '#fff', stroke: '#000', strokeThickness: 6, align: 'center', resolution: 2 })
      .setOrigin(0.5).setDepth(15).setAlpha(0);

    this.allyArt = Object.fromEntries(Object.entries(CFG.warriors.k).map(([k, a]) => {
      const c = this.add.circle(a.x, a.y, 15, a.color).setStrokeStyle(3, 0xe6c15a), t = this.txt(a.x, a.y + 25, '', 13, '#ffffff').setOrigin(0.5);
      this.world.add([c, t]);
      return [k, { c, t }];
    }));
    this.allyCd = { net: 1, shield: 1, wolf: 1 };
    this.buildCrowd();
    this.buildRome(btn);
    this.buildTrials(btn);
    this.tabs = ['hero', 'rome', 'trials'].map((k, i) => {
      const x = 12 + i * 154, bg = btn(x, AH + 53, 148, tabH, () => { if (k === 'hero' || (k === 'rome' ? this.romeOpen() : this.trialsOpen())) this.S.tab = k; this.refresh(); });
      return { k, bg, label: this.txt(x + 74, AH + 53 + tabH / 2, k.toUpperCase(), 15, '#ffffff').setOrigin(0.5) };
    });
    btn(474, AH + 53, 54, tabH, () => this.openMenu());
    for (const d of [-8, 0, 8]) this.add.rectangle(501, AH + 53 + tabH / 2 + d, 24, 3, 0xcfd6e4).setDepth(11);
    this.tipQ = [];
    this.tweens.timeScale = SPEED;   // arrows and coins must keep up with ?speed
    this.enterStage();
    this.applyAway();
    this.time.addEvent({ delay: CFG.save.everyS * 1000, loop: true, callback: () => this.saveGame() });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveGame(); else this.applyAway(); });
    window.addEventListener('pagehide', () => this.saveGame());
  }

  // the goal, without a word: Olympus on the horizon, nearer and brighter the further you get
  drawOlympus() {
    const g = this.add.graphics().setPosition(CFG.W / 2, 175);
    g.fillStyle(0x6d6a86).fillTriangle(-210, 0, -30, -78, 90, 0).fillTriangle(-60, 0, 70, -92, 220, 0);
    g.fillStyle(0x8f8cab).fillTriangle(-130, 0, 0, -118, 130, 0);
    g.fillStyle(0xf2efe6).fillTriangle(-33, -88, 0, -118, 33, -88);
    g.fillStyle(0xffd86b, 0.25).fillCircle(0, -80, 34);
    g.fillStyle(0xffe9a8).fillRect(-17, -76, 34, 4).fillTriangle(-20, -76, 20, -76, 0, -88);
    for (const x of [-15, -6, 3, 12]) g.fillRect(x, -72, 3, 16);
    return g;
  }

  refresh() {
    const S = this.S, boss = this.isBossStage();
    this.ground.setFillStyle(this.rule().sky || 0x2b2620);
    const near = Math.min(1, this.trueBest() / 200);
    this.olympus.setVisible(!S.trial).setScale(0.25 + 0.75 * near).setAlpha(0.2 + 0.6 * near);
    this.goldTxt.setText('● ' + fmt(S.gold));
    this.stageTxt.setText('STAGE ' + S.stage + (boss ? '  BOSS' : '  ' + S.kills + '/' + this.killsNeeded()));
    this.progFill.scaleX = boss ? 1 : S.kills / this.killsNeeded();
    this.ring.setRadius(CFG.weapons.bow.range);
    this.refreshRome();
    this.refreshTrials();
    this.drawTeam();
    const automated = S.trial ? [] : this.automated();
    if (automated.length) this.tip('auto', 'Tap AUTO on a card to choose\nwhat gets bought first.');
    if (UP.some((u) => this.canBuy(u.k))) this.tip('buy', 'Tap a green card to upgrade.\nHold it to keep buying.');
    for (const b of this.uBtns) {
      const l = S.lv[b.u.k], cm = this.metaMul(b.u.k), cur = b.u.val(l) * cm, next = b.u.val(l + 1) * cm, maxed = next === cur;
      const ok = !maxed && S.gold >= this.cost(b.u.k);
      b.lv.setText('Lv ' + l);
      const mode = this.autoMode(b.u.k), auto = S.tab === 'hero' && automated.includes(b.u.k);
      b.auto.setVisible(auto).setFillStyle({ OFF: 0x3a2a2a, LOW: 0x2d3340, NORMAL: 0x2f5a3a, HIGH: 0x7a5f1c }[mode]);
      b.autoTxt.setVisible(auto).setText('AUTO ' + mode).setColor(mode === 'OFF' ? '#b09a9a' : '#ffffff');
      b.val.setText(maxed ? b.u.show(cur) + '  MAX' : b.u.show(cur) + ' → ' + b.u.show(next));
      b.cost.setText(maxed ? '' : '● ' + fmt(this.cost(b.u.k))).setColor(ok ? '#f2c94c' : '#7a6a3a');
      b.bg.setFillStyle(ok ? 0x34503a : 0x23272f);
      if (this.banned(b.u.k)) { b.cost.setText(this.shopClosed() ? 'CLOSED' : 'SEALED').setColor('#ff9a6b'); b.bg.setFillStyle(0x1b1d22); }
    }
  }

  canBuy(k) { const u = UP_BY[k], l = this.S.lv[k]; return u.val(l + 1) !== u.val(l) && this.S.gold >= this.cost(k) && !this.banned(k); }

  buy(k, bg) {
    const S = this.S, u = UP_BY[k], l = S.lv[k], c = this.cost(k);
    if (!this.canBuy(k)) {
      bg.setFillStyle(0x7a2a2a);
    } else {
      S.gold -= c;
      S.lv[k]++;
      if (k === 'hp') S.hp += (u.val(l + 1) - u.val(l)) * this.metaMul('hp');
      bg.setFillStyle(0x6fdc6f);
    }
    this.time.delayedCall(90, () => this.refresh());
  }

  // holding a card keeps buying it; stops when the run changes, so a trial ending can't spend your main gold
  holdTick() {
    const h = this.hold, now = performance.now();
    if (!h) return;
    if (!h.p.isDown || this.paused || this.S.tab !== 'hero' || h.run !== this.S.run) this.hold = null;
    else if (now >= h.at && this.canBuy(h.k)) { h.at = now + 110; this.buy(h.k, h.bg); }
  }

  // each tip shows once per save, one at a time
  tip(k, s) {
    if (JUMP || this.S.tips[k]) return;
    this.S.tips[k] = 1;
    this.tipQ.push(s);
    if (this.tipQ.length === 1) this.nextTip();
  }
  nextTip() {
    const t = this.add.text(CFG.W / 2, 106, this.tipQ[0], { fontFamily: 'Arial', fontStyle: 'bold', fontSize: '18px', color: '#ffffff', backgroundColor: '#26211a', padding: { x: 16, y: 10 }, align: 'center', resolution: 2 })
      .setOrigin(0.5).setDepth(16);
    this.time.delayedCall(5000, () => { t.destroy(); this.tipQ.shift(); if (this.tipQ.length) this.nextTip(); });
  }

  // settings and test tools
  openMenu() {
    if (this.paused) return;
    this.paused = true;
    const { W, H } = CFG, S = this.S, o = [];
    const close = () => { for (const x of o) x.destroy(); this.paused = false; };
    const t = (x, y, s, size, c) => { const r = this.txt(x, y, s, size, c).setOrigin(0.5).setDepth(42); o.push(r); return r; };
    const b = (x, y, w, s, color, cb) => {
      const bg = this.add.rectangle(x, y, w, 58, color).setDepth(41).setStrokeStyle(2, 0x6a7388).setInteractive(), l = t(x, y, s, 18, '#ffffff');
      o.push(bg);
      bg.on('pointerdown', () => cb(l, bg));
    };
    o.push(this.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setDepth(40).setInteractive(),
      this.add.rectangle(W / 2, 440, 480, 620, 0x1d2027).setDepth(40).setStrokeStyle(3, 0xe6c15a));
    t(W / 2, 162, 'MENU', 28, '#e6c15a');
    b(W / 2, 222, 420, 'BACK TO THE GAME', 0x3f7a48, close);
    t(W / 2, 282, 'TESTING', 18, '#9aa3b5');
    const stats = () => 'STATS: ' + (S.stats ? 'ON' : 'OFF'), speed = () => 'SPEED x' + SPEED;
    b(160, 332, 200, stats(), 0x2d3340, (l) => { S.stats = !S.stats; l.setText(stats()); });
    b(380, 332, 200, speed(), 0x2d3340, (l) => { SPEED = SPEED < 3 ? 3 : SPEED < 10 ? 10 : 1; this.tweens.timeScale = SPEED; l.setText(speed()); });
    t(W / 2, 384, 'Try a later stage (your save is kept)', 15, '#cfd6e4');
    Object.keys(JUMPS).forEach((n, i) => b(123 + i * 147, 428, 126, n, 0x2d3340, () => { location.search = '?jump=' + n; }));
    b(W / 2, 500, 420, 'PRETEND I WAS AWAY 8 HOURS', 0x2d3340, () => { close(); this.lastSeen = Date.now() - 28800e3; this.applyAway(); });
    if (JUMP) b(W / 2, 572, 420, 'BACK TO MY SAVE', 0x2d3340, () => { location.search = ''; });
    // two taps, so a stray thumb can't erase progress
    else {
      let armed = false;
      b(W / 2, 690, 420, 'ERASE MY SAVE', 0x5a2a2a, (l, bg) => {
        if (armed) return wipe();
        armed = true;
        l.setText('SURE? TAP AGAIN TO ERASE');
        bg.setFillStyle(0xb03030);
        this.time.delayedCall(2500, () => { armed = false; if (l.active) { l.setText('ERASE MY SAVE'); bg.setFillStyle(0x5a2a2a); } });
      });
    }
  }

  banner(s, color, size, hold) {
    const t = this.bannerTxt;
    this.tweens.killTweensOf(t);
    t.setText(s).setColor(color).setFontSize(size).setAlpha(1).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, delay: 260 + hold, duration: 300 });
  }

  // ---------- stages ----------
  enterStage() {
    const S = this.S;
    if (this.rule().waves) { S.wait = { wave: true }; S.kills = 0; S.sent = 0; S.spawnT = 0; }
    if (this.isBossStage()) {
      S.bossT = CFG.stage.bossDelay;   // spawn() announces him
    } else {
      this.banner('STAGE ' + S.stage, '#ffffff', 30, 350);
    }
    this.refresh();
  }

  nextStage() {
    const S = this.S, wasOpen = this.romeOpen();
    if (S.trial && S.stage >= this.rule().goal) return this.endTrial(true);
    if (S.stage === S.best && !S.trial) this.addGlory(this.isBossStage() ? R.glory.bossStep * S.stage / CFG.stage.bossEvery : R.glory.stage);
    if (this.isHydra()) {
      this.cheer('slain', 'HYDRA SLAIN!', CFG.W / 2, 290, 46, '#9be08a', 1800);
      this.addGlory(CFG.hydra.glory);
    }
    S.stage++;
    S.kills = 0;
    S.best = Math.max(S.best, S.stage);
    this.enterStage();
    if (!wasOpen && this.romeOpen()) this.cheer('god', 'ROME OPENS!', CFG.W / 2, 290, 46, '#f2c94c', 1800);
  }

  // who landed the last hit, and an upgrade that answers it
  whyDied(e) {
    const by = 'Killed by ' + { walker: 'a fighter', runner: 'a runner', brute: 'a giant', boss: 'the boss' }[e.type];
    if (this.S.trial) return by + '\n' + this.rule().hint;
    if (this.isHydra()) return 'Its heads bite until you kill them\nTry more DAMAGE and MAX HP\nor build Rome first';
    const crowded = this.S.enemies.filter((x) => !x.dead).length >= 6;
    const k = (crowded ? ['dmg', 'spd'] : ['hp', 'regen', 'dmg']).find((x) => !this.banned(x));
    return by + (crowded ? ', too many at once' : '') + '\nTry more ' + UP_BY[k].name;
  }

  die(e) {
    const S = this.S, why = this.whyDied(e);
    if (S.trial) return this.endTrial(false, why);
    S.deaths++;
    this.clearArena();
    S.stage = Math.max(1, S.stage - CFG.stage.deathDrop);
    S.hype = CFG.hype.onDeath; S.roar = 0; S.streak = 0; S.tier = this.hypeTier();
    S.kills = 0;
    S.hp = this.stat('hp');
    this.shake(1);
    this.enterStage();
    this.banner('DEFEATED: back to stage ' + S.stage + '\n' + why, '#ff8a7a', 24, 2600);
  }

  // ---------- enemies ----------
  spawn(dt) {
    const S = this.S, st = CFG.stage, m = CFG.mix, T = this.rule();
    if (this.isBossStage()) {
      if (S.bossT <= 0 || S.enemies.some((e) => !e.dead)) return;   // he waits until the last of the previous stage is dead
      if (S.bossT === CFG.stage.bossDelay) this.banner(this.isHydra() ? 'THE HYDRA' : 'BOSS INCOMING', '#ff5a4a', 42, 1100);
      if ((S.bossT -= dt) <= 0) S.boss = this.spawnEnemy('boss');
      return;
    }
    S.spawnT -= dt;
    if (S.spawnT > 0 || S.enemies.length >= (T.maxAlive || st.maxAlive) || (T.waves && S.sent >= this.killsNeeded())) return;
    S.sent++;
    S.spawnT = Math.max(st.spawnIntervalMin, st.spawnInterval * st.spawnIntervalDecay ** (S.stage - 1)) * (T.every || 1);
    const pb = clamp((S.stage - m.bruteFrom) * m.brutePer, 0, m.bruteMax);
    const pr = T.runners ?? clamp((S.stage - m.runnerFrom) * m.runnerPer, 0, m.runnerMax);
    const roll = () => { const r = Math.random(); return T.waves ? this.wave(S.stage).type : T.only || (r < pb ? 'brute' : r < pb + pr ? 'runner' : 'walker'); };
    if (!T.group) return this.spawnEnemy(roll());
    // a line that points at the hero, so it stays a line while everyone walks in
    const HC = CFG.hero, x = rnd(30, CFG.W - 30), d = Math.hypot(x - HC.x, HC.y), ux = (x - HC.x) / d, uy = -HC.y / d;
    for (let i = 0; i < T.group; i++) {
      const e = this.spawnEnemy(T.shield && !i ? 'walker' : roll(), !i);
      e.x = x + ux * i * 36; e.y = -e.r + uy * i * 36;
    }
  }

  shieldUp(e, hits) { e.shield = e.shieldMax = hits; e.ring = this.add.graphics(); this.world.add(e.ring); this.drawShield(e); }

  growHeads(b, n) {
    for (let i = 0; i < n; i++) {
      const h = this.spawnEnemy('head');
      h.x = clamp(b.x + (i - (n - 1) / 2) * 78, 24, CFG.W - 24); h.y = b.y + 66;
      h.atk = CFG.hydra.every * (1 + i / n);   // they bite in turn
      const dx = h.x - b.x, dy = h.y - b.y;
      h.ring = this.add.rectangle(b.x + dx / 2, b.y + dy / 2, Math.hypot(dx, dy), 11, CFG.hydra.color).setRotation(Math.atan2(dy, dx));   // the neck
      this.world.addAt(h.ring, 1);
      h.body.setPosition(h.x, h.y); h.bar.setPosition(h.x - h.r, h.y - h.r - 6);
    }
  }
  headTick(e, dt) {
    const HC = CFG.hero;
    if (e.flash > 0) e.flash -= dt;
    e.body.scale += (1 - e.body.scale) * Math.min(1, dt * 12);
    e.body.setFillStyle(e.flash > 0 ? 0xffffff : e.atk < 0.35 ? 0xffe08a : e.color);   // yellow just before a bite
    if ((e.atk -= dt) > 0) return;
    e.atk = CFG.hydra.every;
    e.body.setScale(1.6);
    const spit = this.add.circle(e.x, e.y, 6, 0xb6f06a);
    this.world.add(spit);
    this.tweens.add({ targets: spit, x: HC.x, y: HC.y, duration: 140, onComplete: () => spit.destroy() });
    this.hurtHero(e);
  }

  spawnEnemy(type, front = true) {
    const S = this.S, st = CFG.stage, t = CFG.types[type], boss = type === 'boss', n = S.stage - 1, m = this.rule();
    const e = {
      type, boss, r: t.r, color: t.color, speed: t.speed * (m.speed || 1),
      x: boss ? CFG.W / 2 : rnd(30, CFG.W - 30), y: -t.r,
      maxHp: CFG.enemy.baseHp * st.hpGrowth ** n * (boss ? st.bossHpMult : t.hp) * (m.hp || 1) * (m.grow || 1) ** n,
      dmg: CFG.enemy.baseDmg * st.dmgGrowth ** n * (boss ? st.bossDmgMult : t.dmg) * (m.dmg || 1),
      gold: CFG.enemy.baseGold * st.goldGrowth ** n * (boss ? st.bossGoldMult : (m.waves ? 1 : t.gold) * st.kills / this.killsNeeded()) * (m.gold || 1),
      atk: 0.4, kb: 0, flash: 0, dead: false, gates: boss && this.isHydra() ? [...CFG.hydra.at] : boss && !m.hearts ? [...CFG.boss.at] : m.charges ? [1] : [],   // with hearts, two sure hits per boss would be unwinnable immune: false, wind: 0, dash: false,
    };
    e.hp = e.maxHp;
    e.body = (type === 'walker' || type === 'head' || boss)
      ? this.add.circle(e.x, e.y, e.r, e.color)
      : this.add.rectangle(e.x, e.y, e.r * 2, e.r * 2, e.color);
    if (type === 'runner') e.body.setAngle(45);
    if (boss && this.isHydra()) e.body.setFillStyle(e.color = CFG.hydra.color);
    e.body.setStrokeStyle(2, 0x000000, 0.5);
    e.bar = this.add.rectangle(e.x - e.r, e.y - e.r - 6, e.r * 2, 3, 0x6fdc6f).setOrigin(0, 0.5).setVisible(false);
    this.world.add([e.body, e.bar]);
    const tier = CFG.armor.tiers.findLast((a) => S.stage >= a.from);
    if (m.shield && front) this.shieldUp(e, boss ? m.shieldBoss : Math.round(m.shield + m.shieldPer * (S.stage - 1)));
    else if (tier && !S.trial && !boss && type !== 'head' && Math.random() < CFG.armor.chance) {
      e.armor = true;
      this.shieldUp(e, e.maxHp * tier.share);
      this.tip('armor', 'A SHIELD must be broken first.\nThe bigger your DAMAGE, the faster it goes.');
    }
    S.enemies.push(e);
    return e;
  }

  moveEnemies(dt) {
    const S = this.S, HC = CFG.hero;
    for (const e of S.enemies) {
      if (e.dead) continue;
      if (e.type === 'head') { this.headTick(e, dt); continue; }
      if (e.boss && e.immune && this.isHydra()) {   // stands still behind its heads
        if (S.enemies.some((h) => h.type === 'head' && !h.dead)) { e.body.setFillStyle(e.color); continue; }
        e.immune = false; e.body.setStrokeStyle(2, 0x000000, 0.5);
      }
      const dx = HC.x - e.x, dy = HC.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const B = CFG.boss, rage = e.boss ? 1 + B.rage * (1 - e.hp / e.maxHp) : 1;
      if (e.wind > 0) {
        e.body.setFillStyle(Math.sin(S.shakeT * 1.5) > 0 ? 0xffe08a : e.color);
        if ((e.wind -= dt) <= 0) { e.dash = true; e.from = { x: e.x, y: e.y }; e.back = null; e.body.setFillStyle(e.color); }
      } else if (e.back) {
        const f = Math.min(1, B.back * dt);
        e.x += (e.back.x - e.x) * f; e.y += (e.back.y - e.y) * f;
        if (Math.hypot(e.back.x - e.x, e.back.y - e.y) < 4) e.back = null;
      } else if (e.kb > 1) {
        e.x -= ux * e.kb * dt;
        e.y = Math.max(-e.r, e.y - uy * e.kb * dt);
        e.kb *= Math.exp(-12 * dt);
      } else if (d > e.r + HC.r + 2) {
        const v = (e.dash ? B.dashSpeed : e.speed * rage) * (e.slow > 0 ? CFG.warriors.k.net.slow : 1) * dt;
        e.x += ux * v;
        e.y += uy * v;
      } else if (e.dash) {
        e.dash = false; e.immune = false; if (e.boss) e.back = e.from; else e.kb = B.recoil; e.body.setStrokeStyle(2, 0x000000, 0.5); e.atk = CFG.enemy.attackInterval;
        e.body.setScale(1.5);
        this.hurtHero(e, B.dmg * (this.rule().charge ?? 1) / (this.rule().dmg || 1));   // a trial's extra enemy damage doesn't stack on charges
        if (e.dead) continue;
      } else if ((e.atk -= dt * rage) <= 0) {
        e.atk = CFG.enemy.attackInterval;
        e.body.setScale(1.35);
        this.hurtHero(e);
        if (e.dead) continue;
      }
      if (e.flash > 0 && (e.flash -= dt) <= 0) e.body.setFillStyle(e.color);
      e.body.scale += (1 - e.body.scale) * Math.min(1, dt * 12);
      if (e.slow > 0 && (e.slow -= dt) <= 0) e.body.setStrokeStyle(2, 0x000000, 0.5);
      e.body.setPosition(e.x, e.y);
      e.bar.setPosition(e.x - e.r, e.y - e.r - 6);
      e.ring?.setPosition(e.x, e.y);
    }
  }

  hurtHero(e, mult = 1) {
    const S = this.S, HC = CFG.hero;
    if (this.rule().hearts) return this.loseHeart(e);
    const sh = CFG.warriors.k.shield, l = S.trial ? 0 : S.team.shield, dmg = e.dmg * mult * (l ? 1 - sh.block - sh.blockPer * (l - 1) : 1);
    S.hp -= dmg;
    if (this.rule().hitHype) this.addHype(this.rule().hitHype);
    this.shake(e.boss ? 0.5 : CFG.feel.heroHitTrauma);
    this.heroBody.setFillStyle(0xff5555);
    S.heroFlash = 0.08;
    this.dmgNumber(this.heroNum || (this.heroNum = {}), HC.x, HC.y - HC.r, dmg, false, '#ff6b6b', '-');
    if (S.hp <= 0) this.die(e);
  }

  loseHeart(e) {
    const S = this.S, HC = CFG.hero, T = CFG.trials;
    if (S.t < S.safeT) return;
    S.safeT = S.t + T.heartSafe;
    S.hearts--;
    this.shake(0.8);
    this.heroBody.setFillStyle(0xff5555);
    S.heroFlash = 0.08;
    this.number(HC.x, HC.y - HC.r, 'HEART LOST', true, '#ff6b6b');
    if (S.hearts <= 0) return this.die(e);
    for (const x of S.enemies) if (!x.dead) x.kb = T.heartPush;
  }

  closest(range) {
    const HC = CFG.hero;
    let best = null, bd = Infinity;
    for (const e of this.S.enemies) {
      if (e.dead || e.y < 0) continue;
      const d = Math.hypot(e.x - HC.x, e.y - HC.y) - e.r;
      const want = d + (e.immune ? 1e6 : 0);   // no arrows on someone who can't be hurt, if there is anyone else
      if (d <= range && want < bd) { bd = want; best = e; }
    }
    return best;
  }

  // ---------- hero attacks ----------
  attack(dt) {
    const S = this.S, w = CFG.weapons.bow;
    S.cd -= dt;
    if (S.cd > 0) return;
    const tgt = this.closest(w.range);
    if (!tgt) { S.cd = 0; return; }
    const rate = w.rate * this.stat('spd') * (S.roar > 0 ? CFG.hype.roarSpeed : 1), shots = Math.min(rate, w.maxRate), n = rate / shots;
    S.cd += 1 / shots;   // += keeps the time left over from this frame, so no speed is lost to the frame rate
    this.heroBody.setScale(1.2);
    this.fire_bow(w, tgt, this.stat('dmg') * w.dmg * n, n);
  }

  // n = how many hits this arrow stands for
  fire_bow(w, t, dmg, n) {
    const HC = CFG.hero;
    const ar = this.add.rectangle(HC.x, HC.y, 20, Math.min(8, 2 + n), 0xf5e6b8).setRotation(Math.atan2(t.y - HC.y, t.x - HC.x));
    this.world.add(ar);
    this.tweens.add({
      targets: ar, x: t.x, y: t.y, duration: CFG.feel.arrowMs,
      onComplete: () => { ar.destroy(); this.hit(t, dmg, w.knock, false, undefined, n); },
    });
  }

  // ---------- damage + juice ----------
  // everyone further away on the line from the hero through e
  behind(e) {
    const HC = CFG.hero, d = Math.hypot(e.x - HC.x, e.y - HC.y) || 1, ux = (e.x - HC.x) / d, uy = (e.y - HC.y) / d;
    return this.S.enemies.filter((o) => {
      const x = o.x - HC.x, y = o.y - HC.y;
      return o !== e && !o.dead && o.y >= 0 && x * ux + y * uy > d && Math.abs(x * uy - y * ux) <= o.r + 6;
    });
  }

  // the shield carrier who takes hits meant for e
  guardOf(e) {
    const g = this.rule().guard;
    return g && !(e.shield > 0) && this.S.enemies.find((o) => !o.dead && !o.boss && o.shield > 0 && Math.hypot(o.x - e.x, o.y - e.y) <= g);
  }

  hit(e, base, knock, noCrit, color, n = 1) {
    if (e.dead) return;
    const guard = this.guardOf(e);
    if (guard) return this.hit(guard, base, knock, noCrit, color, n);
    const S = this.S, F = CFG.feel;
    if (e.immune) {
      if (S.t >= (e.immT || 0)) { e.immT = S.t + 0.4; this.number(e.x, e.y - e.r, 'IMMUNE', false, '#9fd0ff'); }
      return;
    }
    if (e.shield > 0 && !e.armor) {   // Shield Wall: counts hits
      e.shield = Math.max(0, e.shield - n);
      this.drawShield(e);
      this.number(e.x, e.y - e.r, e.shield ? 'clank' : 'BROKEN', !e.shield, '#9fd0ff');
      if (!e.shield) this.burst(e.x, e.y, 0x9fd0ff, 12, 1.2);
      return;
    }
    const crit = !noCrit && Math.random() < this.stat('critC');
    const line = crit && this.rule().pierce ? this.behind(e) : [];
    let d = base * (crit ? this.stat('critD') : noCrit ? 1 : this.rule().plain || 1) * rnd(0.9, 1.1);
    if (e.shield > 0) {   // extra HP: soaks up damage, the rest goes through
      const soak = Math.min(d, e.shield);
      e.shield -= soak; d -= soak; S.dpsAcc += soak;
      this.drawShield(e);
      if (e.shield > 0) return this.dmgNumber(e, e.x, e.y - e.r, soak, crit, '#9fd0ff');
      this.number(e.x, e.y - e.r - 14, 'BROKEN', true, '#9fd0ff');
      this.burst(e.x, e.y, 0x9fd0ff, 14, 1.4);
      e.kb = CFG.armor.knock;
    }
    if (e.gates.length && e.hp - d <= e.maxHp * e.gates[0]) {   // stop at the mark and charge
      d = Math.max(0, e.hp - e.maxHp * e.gates.shift());
      e.immune = true;
      e.body.setStrokeStyle(5, 0x9fd0ff);
      if (e.boss && this.isHydra()) this.growHeads(e, CFG.hydra.heads.at(-1 - e.gates.length));
      else {
        e.wind = CFG.boss.windup;
        this.cheer('charge', 'CHARGE!', CFG.W / 2, 150, 30, '#ffe08a', 700);
      }
      if (e.wind && e.boss) this.tip('charge', 'At some health marks the boss\ncan\'t be hurt until it has charged you.');
    }
    if (e.boss) this.addHype(CFG.hype.bossFull * Math.min(d, e.hp) / e.maxHp);
    if (crit && !this.rule().drain && S.t >= S.critT) { S.critT = S.t + CFG.hype.critEvery; this.addHype(CFG.hype.crit); }
    e.hp -= d;
    S.dpsAcc += d;
    e.body.setFillStyle(0xffffff);
    e.flash = F.flashS;
    if (!e.boss && e.type !== 'brute' && e.type !== 'head') e.kb = Math.max(e.kb, knock * 10);   // heavy enemies can't be pushed out of range
    e.bar.setVisible(!e.boss).scaleX = Math.max(0, e.hp / e.maxHp);
    this.dmgNumber(e, e.x, e.y - e.r, d, crit, color);
    if (crit) this.shake(F.critTrauma);
    if (e.boss) this.shake(F.bossHitTrauma);
    if (e.hp <= 0) this.kill(e);
    if (!line.length) return;
    const HC = CFG.hero, a = Math.atan2(e.y - HC.y, e.x - HC.x), beam = this.add.rectangle(e.x, e.y, 520, 4, 0xffb020).setOrigin(0, 0.5).setRotation(a);
    this.world.add(beam);
    this.tweens.add({ targets: beam, alpha: 0, duration: 180, onComplete: () => beam.destroy() });
    for (const o of line) this.hit(o, base * this.stat('critD') * this.rule().pierce, knock, true, '#ffb020');   // no crit here, so it can't chain
  }

  kill(e) {
    const S = this.S, gift = this.rule().gift;
    e.dead = true;
    e.ring?.destroy();
    e.body.destroy();
    e.bar.destroy();
    this.burst(e.x, e.y, e.color, e.boss ? 34 : 8, e.boss ? 2.2 : 1);
    this.styleKill(e);
    const n = e.boss ? 10 : e.gold ? 1 : 0;
    for (let i = 0; i < n; i++) this.coin(e.x + rnd(-e.r, e.r), e.y + rnd(-e.r, e.r), e.gold * this.hypeMult(S.tier) * (1 + R.b.market.gold * S.b.market) / n, i * 45);
    if (e.boss) {
      S.boss = null;
      S.stopUntil = performance.now() + CFG.feel.bossHitStopMs;
      this.shake(1);
      this.nextStage();
    } else if (!this.isBossStage() && ++S.kills >= this.killsNeeded()) {
      this.nextStage();
    } else {
      this.refresh();
    }
    if (gift && !e.boss && S.trial) S.wait = { gold: e.gold * gift.gold };
  }

  // quick hits on the same target add up in one number instead of stacking
  dmgNumber(who, x, y, d, crit, color, pre = '') {
    const n = who.num, now = performance.now();
    if (!n || !n.t.active || now - n.at > 400) { who.num = { t: this.number(x, y, pre + fmt(d) + (crit ? '!' : ''), crit, color), sum: d, crit, at: now }; return; }
    n.sum += d;
    if (crit && !n.crit) { n.crit = true; n.t.setColor('#ffb020').setFontSize(22); }
    n.t.setText(pre + fmt(n.sum) + (n.crit ? '!' : ''));
  }

  // shortcut: a new Text per number, fine at prototype hit rates; pool them if phones stutter.
  number(x, y, s, crit, color) {
    const dur = crit ? 800 : 550;
    const t = this.add.text(x + rnd(-10, 10), y, s, {
      fontFamily: 'Arial', fontStyle: 'bold', fontSize: (crit ? 22 : 16) + 'px',
      color: color || (crit ? '#ffb020' : '#ffffff'), stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(14);
    this.tweens.add({ targets: t, y: y - (crit ? 60 : 34), duration: dur, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, delay: dur * 0.5, duration: dur * 0.5, onComplete: () => t.destroy() });
    if (crit) {
      t.setScale(0.4);
      this.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.easeOut' });
    }
    return t;
  }

  burst(x, y, color, n, scale) {
    for (let i = 0; i < n; i++) {
      const s = rnd(3, 7) * scale, a = rnd(0, Math.PI * 2), dist = rnd(20, 60) * scale;
      const p = this.add.rectangle(x, y, s, s, i % 3 ? color : 0xffffff);
      this.world.add(p);
      this.tweens.add({
        targets: p, x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist, alpha: 0, angle: rnd(-180, 180),
        duration: rnd(300, 600), ease: 'Quad.easeOut', onComplete: () => p.destroy(),
      });
    }
  }

  coin(x, y, amount, delay) {
    const run = this.S.run;
    const c = this.add.circle(x, y, 5, 0xf2c94c).setStrokeStyle(1, 0x8a6d1a).setDepth(20);
    this.tweens.add({
      targets: c, x: 30, y: CFG.ARENA_H + 24, delay, duration: 480, ease: 'Cubic.easeIn',
      onComplete: () => {
        c.destroy();
        if (run !== this.S.run) return;   // a coin from the other run
        this.S.gold += amount;
        this.goldTxt.setScale(1.25);
        this.refresh();
      },
    });
  }

  // ---------- hook: the crowd ----------
  buildCrowd() {
    const { W, ARENA_H: AH, hero: HC, hype: H } = CFG;
    this.roarGlow = this.add.rectangle(0, 0, W, AH, 0xffb020).setOrigin(0).setDepth(1).setAlpha(0);
    this.world.addAt(this.add.circle(HC.x, HC.y, H.closeZone, 0xff5a4a, 0.07).setStrokeStyle(2, 0xff5a4a, 0.4), 0);
    this.heads = [];
    for (let i = 0; i < 36; i++) this.heads.push(this.add.circle(8 + i * 15, 13, 6, 0x5a4a3a).setDepth(11));
    this.add.rectangle(10, 29, W - 20, 20, 0x14100c).setOrigin(0, 0.5).setDepth(11).setStrokeStyle(2, 0xe6c15a);
    this.hypeFill = this.add.rectangle(12, 29, W - 24, 16, 0xffffff).setOrigin(0, 0.5).setDepth(11);
    for (const t of H.tiers.slice(0, -1)) this.add.rectangle(12 + (W - 24) * t / 100, 29, 2, 16, 0xe6c15a).setDepth(11);
    this.hypeTxt = this.txt(W / 2, 29, '', 13, '#ffffff').setOrigin(0.5).setStroke('#000', 4);
    this.streakTxt = this.txt(18, 29, '', 12, '#ffd08a').setOrigin(0, 0.5).setStroke('#000', 4);
    this.cheers = {};
  }

  hypeMult(tier) {
    const g = CFG.hype.goldMult, top = g[g.length - 1];
    return +(1 + (g[tier] - 1) * (top * R.b.colosseum.hype ** this.S.b.colosseum - 1) / (top - 1)).toFixed(2);
  }

  hypeTier() { return CFG.hype.tiers.filter((t) => this.S.hype >= t).length; }

  addHype(n) {
    const S = this.S, H = CFG.hype;
    S.hypeIdle = 0;
    if (S.roar > 0) return;
    S.hype = Math.min(100, S.hype + n);
    this.tip('crowd', 'Kill fast to excite the CROWD.\nA fuller bar pays more gold.');
    S.hypePulse = Math.min(1, S.hypePulse + n / 10);
    const tier = this.hypeTier(), up = tier > S.tier;
    S.tier = tier;
    if (this.rule().drain) return;   // no roars or cheers there, the bar is your life
    if (S.hype >= 100) {
      S.roar = H.roarTime;
      S.roars++;
      if (!S.trial) this.addGlory(R.glory.roar);
      this.shake(0.8);
      this.cheer('roar', 'THE CROWD ROARS!', CFG.W / 2, 290, 46, '#ffb020', 1300);
    } else if (up) {
      this.cheer('tier', 'CROWD ' + H.tiers[tier - 1] + '!  GOLD x' + this.hypeMult(tier), CFG.W / 2, 100, 26, '#f2c94c', 800);
    }
  }

  styleKill(e) {
    const S = this.S, H = CFG.hype, HC = CFG.hero, m = this.rule();
    if (m.drain) {
      const near = Math.hypot(e.x - HC.x, e.y - HC.y) - e.r <= H.closeZone;
      if (near) this.cheer('close', 'THEY LOVE IT!', HC.x, HC.y - 95, 22, '#9be08a', 300);
      return e.boss || this.addHype(near ? m.closeHype : m.farHype);   // a boss pays through its HP
    }
    S.streak++;
    S.streakT = H.streakWindow;
    if (S.streak >= H.streakMin) {
      this.addHype(Math.min(H.streakMax, S.streak * H.streakPer));
    }
    if (Math.hypot(e.x - HC.x, e.y - HC.y) - e.r <= H.closeZone) {
      this.addHype(H.close);
      this.tip('close', 'Kills inside the red ring\nexcite the crowd even more.');
      this.cheer('close', 'CLOSE CALL!', HC.x, HC.y - 95, 22, '#ff6b6b', 300);
    }
  }

  // one reusable text per kind, so a 5-kill swing doesn't stack five labels
  cheer(kind, s, x, y, size, color, hold) {
    const t = this.cheers[kind] || (this.cheers[kind] = this.txt(x, y, '', size, color).setOrigin(0.5).setDepth(15).setStroke('#000', 6).setAlign('center'));
    this.tweens.killTweensOf(t);
    t.setText(s).setFontSize(size).setAlpha(1).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, delay: 200 + hold, duration: 250 });
  }

  crowdRules(dt) {
    const S = this.S, H = CFG.hype;
    if (this.isBossStage()) S.streakT = H.streakWindow * 2;   // a boss fight pauses the streak
    else if ((S.streakT -= dt) <= 0) S.streak = 0;
    if (S.roar > 0) {
      if ((S.roar -= dt) <= 0) S.hype = H.roarDropTo;
    } else if (!this.rule().drain && (S.hypeIdle += dt) > H.grace) {
      S.hype = Math.max(0, S.hype - H.decay * dt);
    }
    S.tier = this.hypeTier();
  }
  crowdTick(dt, rdt) {
    const S = this.S, H = CFG.hype;
    this.crowdRules(dt);
    const roar = S.roar > 0, f = S.hype / 100;
    S.hypePulse = Math.max(0, S.hypePulse - rdt * 4);
    this.hypeFill.setFillStyle([0x8a6f4a, 0xb8862f, 0xe0a030, 0xf08a28, 0xff5a2a][S.tier]);
    this.hypeFill.setScale(f, 1 + S.hypePulse * 0.6 + (roar ? 0.2 * Math.abs(Math.sin(S.shakeT / 4)) : 0));
    const losing = this.rule().drain && S.hype < 30;
    if (losing) this.hypeFill.setFillStyle(Math.sin(S.shakeT / 4) > 0 ? 0xff3030 : 0x8a1c1c);
    this.hypeTxt.setText((losing ? 'LOSING THEM! ' + Math.ceil(S.hype) : roar ? 'ROAR!  ATTACK SPEED x' + H.roarSpeed : 'CROWD ' + Math.floor(S.hype)) + '   GOLD x' + this.hypeMult(S.tier))
      .setScale(1 + S.hypePulse * 0.25);
    this.streakTxt.setText(S.streak >= H.streakMin ? 'STREAK ' + S.streak : '');
    this.roarGlow.setAlpha(roar ? 0.1 + 0.04 * Math.sin(S.shakeT / 4) : 0);
    this.heads.forEach((h, i) => {
      const on = (i + 0.5) / this.heads.length <= f;
      h.setFillStyle(on ? [0xe8b88a, 0xc98a5a, 0xf0d0a8][i % 3] : 0x5a4a3a);
      h.y = 13 - (on ? (roar ? 9 : 2 + 4 * f) * Math.abs(Math.sin(S.shakeT / 5 + i * 1.7)) : 0);
    });
  }

  showTab() {
    const hero = this.S.tab === 'hero';
    for (const b of this.uBtns) for (const o of [b.bg, b.name, b.lv, b.val, b.cost]) o.setVisible(hero);
    for (const t of this.tabs) t.bg.setFillStyle(this.S.tab === t.k ? 0x8a6a2a : 0x2d3340);
  }

  saveGame() {
    this.lastSeen = Date.now();
    writeSave({ ...this.saveData(), last: this.lastSeen });
  }

  applyAway() {
    const s = Math.min(CFG.save.offlineCapH * 3600, (Date.now() - this.lastSeen) / 1000);
    if (!(s >= CFG.save.minAwayS)) return;   // also covers a first visit (NaN) and a clock set backwards
    this.away(s);
    this.saveGame();
  }

  // ---------- meta: Rome ----------
  made(k, l) { return R.b[k].prod * l * 2 ** R.doubleAt.filter((x) => l >= x).length; }
  rates() { return Object.fromEntries(['farm', 'quarry', 'mint'].map((k) => [R.b[k].res, this.made(k, this.S.b[k])])); }
  produce(s) { const r = this.rates(); for (const k in r) this.S.res[k] += r[k] * s; return r; }
  gloryNeed(k) { const K = R.kind[R.b[k].kind], t = Math.floor(this.S.b[k] / K.tierEvery); return R.b[k].glory + K.tierGlory * t * (t + 1) / 2; }
  bCost(k) { return Object.entries(R.b[k].cost).map(([r, c]) => [r, Math.ceil(c * R.kind[R.b[k].kind].grow ** this.S.b[k])]); }
  canBuild(k) { return this.romeOpen() && this.S.glory >= this.gloryNeed(k) && this.bCost(k).every(([r, c]) => this.S.res[r] >= c); }

  addGlory(n) {
    const S = this.S, was = BK.filter((k) => S.glory >= this.gloryNeed(k));
    n *= R.b.arch.fame ** S.b.arch;
    S.glory += n;
    this.gloryTxt.setScale(1.5);
    this.tip('glory', 'New stages and crowd roars earn GLORY.\nIt unlocks buildings in Rome.');
    this.tweens.add({ targets: this.gloryTxt, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.number(430, CFG.ARENA_H - 30, '+' + fmt(+n.toFixed(1)) + ' GLORY', true, '#ff9a6b');
    const now = BK.find((k) => S.glory >= this.gloryNeed(k) && !was.includes(k));
    if (now && this.romeOpen()) this.cheer('unlock', R.b[now].name + (S.b[now] ? ': NEW TIER' : ' UNLOCKED'), CFG.W / 2, 350, 28, '#ff9a6b', 1400);
  }

  buildRome(btn) {
    const { W, H, ARENA_H: AH } = CFG, { extra, big, top } = this.lay;
    const y0 = top + 29 + Math.round(extra * 0.05), step = 57 + Math.round(extra * 0.2);
    this.gloryTxt = this.txt(W / 2 - 30, AH + 24, '', 18, '#ff9a6b').setOrigin(0.5);
    this.resTxt = Object.keys(RES).map((k, i) => ({
      k, amount: this.txt(20 + i * 174, top - 3, '', 16 * big, RES[k].color), rate: this.txt(20 + i * 174, top + 14 + extra * 0.02, '', 12 * big, '#9aa3b5'),
    }));
    this.bCards = BK.map((k, i) => {
      const x = 12 + (i % 3) * 174, y = y0 + Math.floor(i / 3) * step, h = step - 4;
      const c = {
        k,
        bg: btn(x, y, 168, h, () => { this.S.sel = k; this.refresh(); }),
        ground: this.add.rectangle(x + 4, y + h - 7, 54, 4, 0x4a4030).setOrigin(0).setDepth(11),
        g: this.add.graphics().setPosition(x + 31, y + h - 6).setDepth(11).setScale(R.look.scale),
        name: this.txt(x + 64, y + 4, R.b[k].name.replace(' ', '\n').replace('TEMPLE\nOF', 'TEMPLE OF\n').replace('\n ', '\n'), 12 * big, '#f0cf6a'),
        lv: this.txt(x + 64, y + h - 18 - extra * 0.02, '', 12 * big, '#8b95a8'),
      };
      c.all = [c.bg, c.ground, c.g, c.name, c.lv];
      return c;
    });
    // the selected building, with one big button
    const y = y0 + 3 * step + 2, h = H - 4 - y;
    this.det = {
      name: this.txt(16, y + 4, '', 16 * big, '#f0cf6a'), text: this.txt(16, y + 28 + extra * 0.04, '', 14 * big, '#ffffff').setLineSpacing(4),
      bg: btn(336, y, 192, h, () => this.build(this.S.sel, this.det.bg)),
      go: this.txt(432, y + h * 0.27, '', 20, '#ffffff').setOrigin(0.5), cost: this.txt(432, y + h * 0.67, '', 14 * big, '#f2c94c').setOrigin(0.5).setAlign('center'),
    };
    for (const k of BK) this.drawBuilding(k);
  }

  // two plain lines: what it does now, what the next level gives
  bText(k) {
    const b = R.b[k], l = this.S.b[k];
    const two = (pre, f, post = '') => pre + f(l || 1) + post + (l ? '\nNext level: ' + f(l + 1) : '');
    if (b.prod) return two('Makes ', (n) => fmt(+this.made(k, n).toFixed(2)), ' ' + RES[b.res].name.toLowerCase() + ' a second') + (l && R.doubleAt.includes(l + 1) ? '  DOUBLES!' : '');
    const pct = (per) => (n) => '+' + Math.round(per * n * 100) + '%', mul = (m, from = 1) => (n) => 'x' + (from * m ** n).toFixed(2);
    if (b.gold) return two('Gold from kills ', pct(b.gold));
    if (b.hp) return two('Hero max HP ', pct(b.hp));
    if (b.spd) return two('Hero attack speed ', pct(b.spd));
    if (b.dmg) return two('Hero damage ', mul(b.dmg));
    if (b.hype) return two('Gold when the crowd is full ', mul(b.hype, CFG.hype.goldMult.at(-1)));
    return two('All Glory you earn ', mul(b.fame));
  }

  refreshRome() {
    const S = this.S, on = S.tab === 'rome', r = this.rates();
    this.showTab();
    this.gloryTxt.setText('GLORY ' + fmt(Math.floor(S.glory)));
    for (const t of this.resTxt) {
      const n = Math.max(0, S.res[t.k] - this.flying[t.k]);
      t.amount.setVisible(on).setText(RES[t.k].name + ' ' + (n < 1000 ? Math.floor(n) : fmt(n)));
      t.rate.setVisible(on).setText('+' + fmt(+r[t.k].toFixed(1)) + ' / s');
    }
    let any = false;
    for (const c of this.bCards) {
      const l = S.b[c.k], need = this.gloryNeed(c.k), locked = S.glory < need, can = this.canBuild(c.k);
      any = any || can;
      for (const o of c.all) o.setVisible(on);
      c.lv.setText(locked ? fmt(need) + ' GLORY' : l ? 'Lv ' + l : 'NEW').setColor(locked ? '#ff9a6b' : '#cfd6e4');
      c.bg.setFillStyle(locked ? 0x1b1d22 : can ? 0x34503a : 0x23272f).setStrokeStyle(S.sel === c.k ? 3 : 2, S.sel === c.k ? 0xf0cf6a : 0x4a5368);
      c.g.setAlpha(locked && !l ? 0.4 : 1);
    }
    const d = this.det, k = S.sel, l = S.b[k], need = this.gloryNeed(k), locked = S.glory < need, can = this.canBuild(k);
    for (const o of Object.values(d)) o.setVisible(on);
    d.name.setText(R.b[k].name + (l ? '  Lv ' + l : ''));
    d.text.setText(this.bText(k));
    d.go.setText(locked ? 'LOCKED' : l ? 'UPGRADE' : 'BUILD').setColor(can ? '#ffffff' : '#8b95a8');
    d.cost.setText(locked ? 'Needs ' + fmt(need) + ' Glory\nYou have ' + fmt(Math.floor(S.glory)) : this.bCost(k).map(([r, n]) => fmt(n) + ' ' + RES[r].name.toLowerCase()).join('\n'))
      .setColor(locked ? '#ff9a6b' : can ? '#f2c94c' : '#b09a5a');
    d.bg.setFillStyle(locked ? 0x1b1d22 : can ? 0x3f7a48 : 0x23272f);
    const open = this.romeOpen();
    this.tabs[1].label.setText(!open ? 'ROME: stage ' + R.openBoss : any && !on ? 'ROME  ●' : 'ROME')
      .setColor(!open ? '#8b95a8' : any && !on ? '#f2c94c' : '#ffffff');
  }

  build(k, bg) {
    const S = this.S, c = this.bCards.find((x) => x.k === k);
    if (!this.canBuild(k)) {
      bg.setFillStyle(0x7a2a2a);
    } else {
      for (const [r, n] of this.bCost(k)) S.res[r] -= n;
      S.b[k]++;
      if (R.b[k].prod && R.doubleAt.includes(S.b[k])) this.cheer('double', R.b[k].name + ' DOUBLED!', CFG.W / 2, 290, 40, '#f2c94c', 1300);
      bg.setFillStyle(0x6fdc6f);
      this.drawBuilding(k);
      this.tweens.killTweensOf(c.g);
      c.g.setScale(1.35 * R.look.scale, 0.5 * R.look.scale);
      this.tweens.add({ targets: c.g, scaleX: R.look.scale, scaleY: R.look.scale, duration: 380, ease: 'Back.easeOut' });
      for (let i = 0; i < 10; i++) {
        const d = this.add.circle(c.g.x + rnd(-22, 22), c.g.y, rnd(3, 6), 0xc8b890, 0.8).setDepth(12);
        this.tweens.add({ targets: d, x: d.x + rnd(-20, 20), y: d.y - rnd(8, 34), alpha: 0, duration: rnd(300, 600), ease: 'Quad.easeOut', onComplete: () => d.destroy() });
      }
      this.saveGame();
    }
    this.time.delayedCall(90, () => this.refresh());
  }

  // Origin is the middle of the ground line. Size approaches a cap; colour and flags keep stepping.
  drawBuilding(k) {
    const n = this.S.b[k], K = R.look, g = this.bCards.find((c) => c.k === k).g;
    g.clear();
    if (!n) { g.lineStyle(2, 0x8a7a5a, 0.8).strokeRect(-28, -26, 56, 26); return; }
    const s = 1 - Math.exp(-n / K.growLevels), w = 28 + 46 * s, h = 14 + 28 * s, dark = 0x1e1810;
    const color = K.colors[Math.min(K.colors.length - 1, Math.floor((n - 1) / K.colorEvery))];
    const accent = { farm: 0x8fbf4a, quarry: 0x9ab0c8, mint: 0xf2c94c, mars: 0xd0453a, colosseum: 0xff9a3d, market: 0x4fb0a0, baths: 0x6fb7ff, barracks: 0xb04a7a, arch: 0xffe08a }[k];
    const flags = Math.min(K.maxFlags, 1 + Math.floor((n - 1) / K.flagEvery));
    for (let i = 0; i < flags; i++) {
      const x = (i - (flags - 1) / 2) * 15;
      g.fillStyle(0xcfc0a0).fillRect(x - 1, -h - 24, 2, 24);
      g.fillStyle(accent).fillTriangle(x + 1, -h - 24, x + 10, -h - 20, x + 1, -h - 16);
    }
    g.fillStyle(color);
    if (k === 'farm') {
      g.fillRect(-w / 2, -h, w * 0.5, h).fillTriangle(-w / 2 - 3, -h, 3, -h, -w / 4, -h - 9);
      for (let i = 0; i < 4; i++) g.fillStyle(i % 2 ? accent : 0xd8b84a).fillRect(3 + i * w / 8, -h * 0.5, w / 8 - 1, h * 0.5);
    } else if (k === 'quarry') {
      const rows = 2 + Math.min(3, Math.floor(n / 2)), bh = h / rows;
      for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) g.fillRect(-w / 2 + (r / 2 + i) * w / rows, -bh * (r + 1), w / rows - 2, bh - 2);
    } else if (k === 'mint') {
      g.fillRect(-w / 2, -h, w, h).fillRect(-w / 2 - 3, -h - 4, w + 6, 5);
      g.fillStyle(dark).fillCircle(0, -h / 2, h * 0.36);
      g.fillStyle(accent).fillCircle(0, -h / 2, h * 0.28);
    } else if (k === 'mars') {
      g.fillRect(-w / 2, -4, w, 4).fillRect(-w / 2, -h, w, 4).fillTriangle(-w / 2 - 3, -h, w / 2 + 3, -h, 0, -h - 10);
      const cols = 2 + Math.min(3, Math.floor(n / 2));
      for (let i = 0; i < cols; i++) g.fillRect(-w / 2 + 3 + i * (w - 11) / (cols - 1), -h, 5, h);
    } else if (k === 'market') {
      g.fillRect(-w / 2, -h, 3, h).fillRect(w / 2 - 3, -h, 3, h).fillRect(-w / 2, -h * 0.35, w, h * 0.35);
      for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? 0xf5ead0 : accent).fillRect(-w / 2 - 3 + i * (w + 6) / 6, -h - 4, (w + 6) / 6, 10);
    } else if (k === 'baths') {
      g.fillRect(-w / 2, -h * 0.6, w, h * 0.6).fillCircle(0, -h * 0.6, h * 0.42);
      g.fillStyle(accent).fillRect(-w / 2 + 5, -h * 0.3, w - 10, h * 0.3);
    } else if (k === 'barracks') {
      g.fillRect(-w / 2, -h * 0.7, w, h * 0.7).fillTriangle(-w / 2 - 4, -h * 0.7, w / 2 + 4, -h * 0.7, 0, -h - 4);
      const shields = 2 + Math.min(3, Math.floor(n / 2));
      for (let i = 0; i < shields; i++) g.fillStyle(accent).fillCircle(-w / 2 + (i + 0.5) * w / shields, -h * 0.35, 4);
    } else if (k === 'arch') {
      g.fillRect(-w / 2, -h - 4, w, h + 4);
      g.fillStyle(accent).fillRect(-w / 2 - 3, -h - 6, w + 6, 5);
      g.fillStyle(dark).fillRect(-w * 0.2, -h * 0.45, w * 0.4, h * 0.45).fillCircle(0, -h * 0.45, w * 0.2);
    } else {
      const floors = n > 2 ? 2 : 1, arches = 2 + Math.min(3, Math.floor(n / 2)), fh = h / floors, aw = w / arches;
      g.fillRect(-w / 2, -h, w, h);
      g.fillStyle(dark);
      for (let f = 0; f < floors; f++) for (let i = 0; i < arches; i++) {
        const ax = -w / 2 + (i + 0.5) * aw, r = aw * 0.3;
        g.fillRect(ax - r, -fh * f - fh * 0.5, r * 2, fh * 0.5).fillCircle(ax, -fh * f - fh * 0.5, r);
      }
    }
  }

  away(s) {
    const { W, H } = CFG, r = this.produce(s * CFG.save.offlineRate), full = s >= CFG.save.offlineCapH * 3600, push = this.pushAway(s);
    this.refresh();
    const got = Object.keys(r).filter((k) => r[k] > 0);
    if ((!got.length && !push) || this.paused) return;
    this.paused = true;
    const gain = Object.fromEntries(got.map((k) => [k, r[k] * s * CFG.save.offlineRate])), n = this.affordable();
    const row = (y, t, size, color) => this.txt(W / 2, y, t, size, color).setOrigin(0.5).setDepth(42);
    const o = [
      this.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setDepth(40).setInteractive(),
      this.add.rectangle(W / 2, 440, 450, 420, 0x26211a).setDepth(41).setStrokeStyle(4, 0xe6c15a),
      row(275, 'WHILE YOU WERE AWAY', 28, '#e6c15a'),
      row(312, 'Rome worked for ' + (s < 60 ? Math.round(s) + ' seconds' : s < 7200 ? Math.round(s / 60) + ' minutes' : +(s / 3600).toFixed(1) + ' hours') + (full ? ' (stores full)' : ''), 17, '#cfd6e4'),
      ...(push ? [row(486, 'Hero at STAGE ' + this.S.stage + (push.up ? ' (new best ' + this.S.best + ')' : '') + '  +' + fmt(push.gold) + ' gold', 19, '#f2c94c')] : []),
      row(518, n ? 'Enough for ' + n + (n > 1 ? ' upgrades!' : ' upgrade!') : 'Saving up for the next upgrade', 19, '#9be08a'),
      ...got.map((k, i) => row(368 + i * 42, '+' + fmt(Math.floor(gain[k])) + ' ' + RES[k].name, 28, RES[k].color)),
    ];
    const b = this.add.rectangle(W / 2, 580, 340, 76, 0xa8741c).setDepth(41).setStrokeStyle(3, 0xe6c15a).setInteractive();
    o.push(b, row(580, 'COLLECT', 28, '#ffffff'));
    b.on('pointerdown', () => {
      this.paused = false;
      this.S.tab = 'rome';
      for (const x of o) x.destroy();
      this.payout(gain);
    });
  }

  // how many buildings the stores can pay for right now, lowest level first
  affordable() {
    const S = this.S, { res, b } = S;
    S.res = { ...res }; S.b = { ...b };
    let n = 0, k;
    while (n < 99 && (k = BK.filter((x) => this.canBuild(x)).sort((x, y) => S.b[x] - S.b[y])[0])) {
      for (const [r, c] of this.bCost(k)) S.res[r] -= c;
      S.b[k]++; n++;
    }
    S.res = res; S.b = b;
    return n;
  }

  // The loot is already saved. This only shows it landing, then the crowd greets you with a free ROAR.
  payout(gain) {
    const keys = Object.keys(gain), N = 12;
    for (const k of keys) this.flying[k] = gain[k];
    this.refresh();
    keys.forEach((k, i) => {
      const t = this.resTxt.find((x) => x.k === k);
      for (let j = 0; j < N; j++) {
        const c = this.add.circle(CFG.W / 2, 368 + i * 42, 9, Phaser.Display.Color.HexStringToColor(RES[k].color).color).setStrokeStyle(2, 0x3a2a10).setDepth(43);
        this.tweens.chain({ targets: c, tweens: [
          { x: CFG.W / 2 + rnd(-190, 190), y: 368 + i * 42 + rnd(-70, 70), duration: 280, ease: 'Quad.easeOut' },
          { x: t.amount.x + 50, y: t.amount.y + 8, delay: i * 350 + j * 45, duration: 380, ease: 'Cubic.easeIn', onComplete: () => {
            c.destroy();
            this.flying[k] -= gain[k] / N;
            this.refreshRome();
            this.tweens.killTweensOf(t.amount);
            t.amount.setScale(1.3);
            this.tweens.add({ targets: t.amount, scale: 1, duration: 160, ease: 'Back.easeOut' });
          } },
        ] });
      }
    });
    this.time.delayedCall(280 + (keys.length - 1) * 350 + N * 45 + 400, () => {
      for (const k of keys) this.flying[k] = 0;
      const S = this.S;
      S.hype = 100; S.roar = CFG.hype.roarTime; S.tier = this.hypeTier();   // no Glory, so reopening can't farm it
      this.shake(0.8);
      this.cheer('roar', 'ROME WELCOMES YOU!', CFG.W / 2, 290, 42, '#ffb020', 1500);
      this.refresh();
    });
  }

  // ---------- the trials ----------
  trialsOpen() { return this.trueBest() > CFG.trials.t.string.at; }
  clearArena() {
    for (const e of this.S.enemies) { if (!e.dead) { e.dead = true; e.ring?.destroy(); e.body.destroy(); e.bar.destroy(); } }
    this.S.boss = null;
  }
  startTrial(k) {
    const S = this.S, { gold, stage, kills, best, deaths, lv } = S;
    S.main = { gold, stage, kills, best, deaths, lv };
    this.switchRun(k, { gold: 0, stage: 1, kills: 0, best: 1, deaths: 0, lv: Object.fromEntries(UP.map((u) => [u.k, 0])) });
    this.cheer('trial', CFG.trials.t[k].name, CFG.W / 2, 290, 42, '#c9a0ff', 1500);
  }
  endTrial(win, why) {
    const S = this.S, k = S.trial, t = CFG.trials.t[k], main = S.main, at = S.stage;
    S.main = null;
    if (!win && at < t.goal * 0.6) why = (why ? why + '\n' : '') + 'or grow Rome first';
    S.tried[k] = Math.max(S.tried[k] || 0, at);
    if (win) S.done[k] = true;
    this.switchRun(null, main);
    this.cheer(win ? 'trialWon' : 'trialLost', win ? 'TRIAL WON!\n' + t.win : 'TRIAL FAILED\nstage ' + at + ' of ' + t.goal + (why ? '\n' + why : ''), CFG.W / 2, 340, win ? 34 : 26, win ? '#9be08a' : '#ff9a6b', win ? 2200 : 5000);
    this.refresh();
  }
  switchRun(k, run) {
    const S = this.S;
    this.clearArena();
    Object.assign(S, run, { trial: k, run: S.run + 1, wait: null, sent: 0, hype: CFG.trials.t[k]?.drain ? CFG.trials.crowdStart : 0, hearts: CFG.trials.t[k]?.hearts || 0, safeT: 0, roar: 0, streak: 0, tab: 'hero', spawnT: 1 });
    S.tier = this.hypeTier();
    S.hp = this.stat('hp');
    this.enterStage();
    this.saveGame();
  }
  autoBuy(dt) {
    const S = this.S, T = CFG.trials;
    if (S.trial || (S.autoT -= dt) > 0) return;   // in a trial, spending the gold is the puzzle
    let bought = false;
    const share = this.automated().length >= UP.length ? 1 : T.autoShare;
    while (S.autoT <= 0) {
      const k = this.autoPick();
      if (!k || this.cost(k) > S.gold * share) { S.autoT = 0; break; }   // nothing saved up while it waits for gold
      S.gold -= this.cost(k);
      S.lv[k]++;
      S.autoT += T.autoEvery;
      bought = true;
    }
    if (bought) this.refresh();
  }
  autoPick() {
    const S = this.S, price = (k) => this.cost(k) * CFG.trials.autoPrice[this.autoMode(k)];
    return this.autos().filter((k) => UP_BY[k].val(S.lv[k] + 1) !== UP_BY[k].val(S.lv[k])).sort((x, y) => price(x) - price(y))[0];
  }
  cycleAuto(k) {
    const m = Object.keys(CFG.trials.autoPrice);
    this.S.auto[k] = m[(m.indexOf(this.autoMode(k)) + 1) % m.length];
    this.refresh();
    this.saveGame();
  }
  // Replays the fight with the real rules, just without drawing it. Coarser ticks than 0.1 s lose shots.
  pushAway(s) {
    const S = this.S, P = CFG.trials.push;
    if (!this.won('silent') || S.trial || (S.owed = Math.min(P.maxS, S.owed + s * P.share)) < P.minS) return null;   // short absences add up
    const { t, deaths, roars, best } = S, g = Object.assign(Object.create(this), NO_DRAW, { produce() {} });   // same state; Rome is paid separately
    let gold = 0;
    g.coin = (x, y, amount) => { S.gold += amount; gold += amount; };
    this.clearArena();
    g.enterStage();   // brings back the boss if you left during his fight
    for (let n = Math.round(S.owed / P.tick); n > 0; n--) { g.step(P.tick); g.crowdRules(P.tick); }
    g.clearArena();
    Object.assign(S, { t, deaths, roars, owed: 0, critT: 0, dpsAcc: 0, heroFlash: 0 });   // play time and stats count only what you saw
    this.enterStage();
    return { gold, up: S.best > best };
  }
  // the fight stands still until you tap: a gift after a giant, or the break before a wave
  choose(k) {
    const S = this.S, w = S.wait, m = this.rule();
    if (!w || this.paused) return;
    S.wait = null;
    if (w.wave) S.gold *= 1 + m.interest;
    else if (k === 'heal') S.hp += this.stat('hp') * m.gift.heal;   // step() caps it at the maximum
    else S.gold += w.gold;
    this.refresh();
  }
  buildWait() {
    const make = (x, w, color, k) => {
      const bg = this.add.rectangle(x, 335, w, 92, color).setDepth(12).setStrokeStyle(3, 0xe6c15a).setInteractive();
      bg.on('pointerdown', () => this.choose(k));
      return { bg, t: this.txt(x, 335, '', 19, '#ffffff').setOrigin(0.5).setAlign('center').setDepth(13) };
    };
    this.waitUi = { gold: make(143, 230, 0x7a5f1c, 'gold'), heal: make(397, 230, 0x2f6b3a, 'heal'), wave: make(270, 420, 0x7a3a24, 'wave') };
  }
  drawWait() {
    const S = this.S, w = S.wait, m = this.rule(), U = this.waitUi;
    for (const [k, o] of Object.entries(U)) { const on = !!w && (k === 'wave') === !!w.wave; o.bg.setVisible(on); o.t.setVisible(on); }
    if (!w) return;
    const name = (n) => { if (n > m.goal) return ''; const v = this.wave(n); return n % CFG.stage.bossEvery ? v.n + ' ' + v.name : 'BOSS'; };
    if (w.wave) U.wave.t.setText('NEXT: ' + name(S.stage) + (name(S.stage + 1) ? ', then ' + name(S.stage + 1) : '') + '\nSHOP IS OPEN: tap here to fight\nUnspent gold grows ' + Math.round(m.interest * 100) + '%');
    else { U.gold.t.setText('TAKE GOLD\n+' + fmt(w.gold)); U.heal.t.setText('HEAL\n+' + Math.round(m.gift.heal * 100) + '% HP'); }
  }
  buildTrials(btn) {
    this.buildWait();
    const { big, top, pitch } = this.lay, line = pitch / 97;
    this.trialTxt = this.txt(20, 64, '', 14, '#c9a0ff').setStroke('#000', 4);
    this.armed = null;
    this.tCards = Object.entries(CFG.trials.t).map(([k, t], i) => {
      const x = 12 + (i % 2) * 262, y = top + Math.floor(i / 2) * pitch;
      const c = { k, t, bg: btn(x, y, 254, pitch - 5, () => this.tapTrial(k)), name: this.txt(x + 10, y + 7 * line, t.name, 15 * big, '#c9a0ff'), rule: this.txt(x + 10, y + 28 * line, t.rule, 13 * big, '#ffffff'),
        win: this.txt(x + 10, y + 47 * line, t.win, 13 * big, '#9be08a'), st: this.txt(x + 10, y + 69 * line, '', 13 * big, '#f2c94c') };
      c.best = this.txt(x + 244, y + 8, '', 12, '#b0b8c8').setOrigin(1, 0);
      c.all = [c.bg, c.name, c.rule, c.win, c.st, c.best];
      return c;
    });
  }
  // two taps to start or leave
  tapTrial(k) {
    const S = this.S, t = CFG.trials.t[k];
    if (this.won(k) || (S.trial && S.trial !== k) || this.trueBest() <= t.at) return;
    else if (this.armed !== k) { this.armed = k; this.time.delayedCall(2500, () => { this.armed = null; this.refresh(); }); }
    else { this.armed = null; return S.trial ? this.endTrial(false) : this.startTrial(k); }
    this.refresh();
  }
  refreshTrials() {
    const S = this.S, on = S.tab === 'trials', open = this.trialsOpen();
    this.trialTxt.setText(S.trial ? this.rule().name + ': beat stage ' + this.rule().goal + (this.rule().hearts ? ', three hearts' : ', one life') : '');
    let any = false;
    for (const c of this.tCards) {
      const won = this.won(c.k), here = S.trial === c.k, locked = this.trueBest() <= c.t.at, ready = !won && !locked && !S.trial;
      any = any || ready;
      for (const o of c.all) o.setVisible(on);
      c.best.setText(!won && S.tried[c.k] ? 'best ' + S.tried[c.k] + '/' + c.t.goal : '');
      c.st.setText(won ? 'WON' : locked ? 'Opens after stage ' + c.t.at
        : this.armed === c.k ? (here ? 'TAP AGAIN TO GIVE UP' : 'TAP AGAIN TO START') : here ? 'IN PROGRESS: tap to give up' : S.trial ? 'Finish the other trial first' : 'TAP TO START: beat stage ' + c.t.goal)
        .setColor(won ? '#9be08a' : locked || (S.trial && !here) ? '#8b95a8' : '#f2c94c');
      c.bg.setFillStyle(here ? 0x4a3a80 : won ? 0x24382a : ready ? 0x3a3358 : 0x1b1d22);
    }
    this.tabs[2].label.setText(!open ? 'TRIALS: stage ' + CFG.trials.t.string.at : any && !on ? 'TRIALS  ●' : 'TRIALS').setColor(!open ? '#8b95a8' : any && !on ? '#f2c94c' : '#ffffff').setFontSize(open ? 15 : 13);
  }

  // ---------- side warriors ----------
  heroDps() { return this.stat('dmg') * CFG.weapons.bow.rate * this.stat('spd') * (1 + this.stat('critC') * (this.stat('critD') - 1)); }
  picksLeft() { const n = this.S.team; return CFG.warriors.picks.filter((x) => this.trueBest() > x).length - n.net - n.shield - n.wolf; }
  drawTeam() {
    const S = this.S;
    for (const k in this.allyArt) { const l = S.trial ? 0 : S.team[k], o = this.allyArt[k]; o.c.setVisible(l > 0); o.t.setVisible(l > 0).setText(CFG.warriors.k[k].short + ' ' + l); }
  }
  offerWarrior() {
    const S = this.S, W = CFG.W, o = [], t = (x, y, s, size, c) => { const r = this.txt(x, y, s, size, c).setOrigin(0.5).setDepth(32).setAlign('center'); o.push(r); return r; };
    this.paused = true;
    o.push(this.add.rectangle(0, 0, W, CFG.H, 0x000000, 0.7).setOrigin(0).setDepth(30).setInteractive());
    t(W / 2, 150, 'A WARRIOR JOINS YOU', 32, '#f2c94c'); t(W / 2, 190, 'Choose who fights in front of you', 17, '#ffffff');
    Object.entries(CFG.warriors.k).forEach(([k, a], i) => {
      const x = 96 + i * 174, l = S.team[k];
      const bg = this.add.rectangle(x, 350, 164, 250, 0x2d3340).setDepth(31).setStrokeStyle(3, a.color).setInteractive();
      o.push(bg, this.add.circle(x, 280, 26, a.color).setStrokeStyle(4, 0xe6c15a).setDepth(32));
      t(x, 330, a.name, 16, '#f0cf6a'); t(x, 378, l ? a.up : a.does, 13, '#ffffff'); t(x, 440, l ? 'LEVEL ' + (l + 1) : 'NEW', 17, '#9be08a');
      bg.on('pointerdown', () => {
        S.team[k]++;
        for (const q of o) q.destroy();
        this.paused = false;
        this.cheer('joined', a.short + (l ? ' LEVEL ' + (l + 1) + '!' : ' JOINS YOU!'), W / 2, 290, 40, '#9be08a', 1300);
        this.refresh();
        this.saveGame();
      });
    });
  }
  teamTick(dt) {
    const S = this.S, W = CFG.warriors;
    if (S.trial) return;
    for (const [k, a] of Object.entries(W.k)) {
      const l = S.team[k];
      if (!l || (this.allyCd[k] -= dt) > 0) continue;
      const dist = (e) => Math.hypot(e.x - a.x, e.y - a.y) - e.r + (e.immune ? 1e6 : 0);
      const near = S.enemies.filter((e) => !e.dead && e.y > 0 && dist(e) < (a.range || 1e7)).sort((p, q) => dist(p) - dist(q)).slice(0, k === 'net' ? 3 : 1);
      if (!near.length) continue;
      this.allyCd[k] = a.every;
      const d = this.heroDps() * a.dps * a.every * (1 + W.perLevel * (l - 1)) / near.length;
      for (const e of near) {
        if (k === 'net') { e.slow = a.slowS + a.slowPer * (l - 1); e.body.setStrokeStyle(4, 0x8ff0e0); }
        const p = k === 'net' ? this.add.circle(a.x, a.y, 14).setStrokeStyle(3, 0x8ff0e0) : this.add.circle(a.x, a.y, k === 'wolf' ? 9 : 12, a.color);
        this.world.add(p);
        this.tweens.add({ targets: p, x: e.x, y: e.y, duration: 140, yoyo: k !== 'net', onComplete: () => p.destroy() });
        this.hit(e, d, k === 'shield' ? 22 : 4, true, '#c8f0a0');
      }
    }
  }
  drawShield(e) {
    if (e.armor) {   // one solid ring that drains
      const f = e.shield / e.shieldMax, g = e.ring.clear().lineStyle(5, 0x9fd0ff, 0.25).strokeCircle(0, 0, e.r + 6);
      if (f > 0) g.lineStyle(5, 0x9fd0ff, 1).beginPath().arc(0, 0, e.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f).strokePath();
      else g.clear();
      return;
    }
    const g = e.ring.clear(), n = Math.min(12, e.shieldMax), gap = 0.12, a = Math.PI * 2 / n;
    for (let i = 0; i < e.shield / e.shieldMax * n; i++) g.lineStyle(5, 0x9fd0ff, 1).beginPath().arc(0, 0, e.r + 7, i * a + gap, (i + 1) * a - gap).strokePath();
  }

  // ---------- frame ----------
  step(dt) {
    const S = this.S;
    S.t += dt;
    this.produce(dt);
    if (S.wait) return;
    this.spawn(dt);
    this.moveEnemies(dt);
    this.attack(dt);
    this.autoBuy(dt);
    this.teamTick(dt);
    S.enemies = S.enemies.filter((e) => !e.dead);
    const maxHp = this.stat('hp');
    S.hp = Math.min(maxHp, S.hp + maxHp * this.stat('regen') * dt);
    const r = this.rule();
    if (r.drain && (S.hype -= (r.drain + r.drainPer * (S.stage - 1)) * dt) <= 0) this.endTrial(false, 'The crowd got bored\n' + r.hint);
  }

  update(_time, delta) {
    const S = this.S, F = CFG.feel;
    const rdt = Math.min(delta, 50) / 1000;

    // shake and UI pops run on real time, so they keep moving through hit-stop
    S.trauma = Math.max(0, S.trauma - F.traumaDecay * rdt);
    const sh = S.trauma * S.trauma * F.shake;
    S.shakeT += rdt * 30;
    this.world.setPosition(F.maxOffset * sh * Math.sin(S.shakeT * 1.7), F.maxOffset * sh * Math.sin(S.shakeT * 2.3));
    this.heroBody.scale += (1 - this.heroBody.scale) * Math.min(1, rdt * 14);
    this.goldTxt.scale += (1 - this.goldTxt.scale) * Math.min(1, rdt * 12);
    if (S.heroFlash > 0 && (S.heroFlash -= rdt) <= 0) this.heroBody.setFillStyle(0x3f7fd9);

    this.holdTick();
    if (!this.paused && !S.trial && this.picksLeft() > 0) this.offerWarrior();
    const dt = rdt * SPEED * (performance.now() < S.stopUntil ? F.hitStopScale : 1) * (this.paused ? 0 : 1);
    for (let n = Math.ceil(dt / 0.05), i = 0; i < n; i++) this.step(dt / n);
    this.crowdTick(S.wait ? 0 : dt, rdt);
    this.drawWait();

    const maxHp = this.stat('hp');
    const hearts = this.rule().hearts;
    this.hpFill.scaleX = hearts ? S.hearts / hearts : clamp(S.hp / maxHp, 0, 1);
    const b = S.boss;
    this.bossFill.setVisible(!!b); this.bossBg.setVisible(!!b); this.bossTxt.setVisible(!!b);
    if (b) this.bossTxt.setText(this.isHydra() ? (b.immune ? 'KILL THE HEADS' : 'HYDRA') : 'BOSS');
    if (b) this.bossFill.scaleX = clamp(b.hp / b.maxHp, 0, 1);

    // debug HUD: the numbers being judged
    S.dpsT += dt;
    if (S.dpsT >= 1) { S.dps = S.dps * 0.5 + (S.dpsAcc / S.dpsT) * 0.5; S.dpsAcc = 0; S.dpsT = 0; }
    if ((S.uiT -= rdt) <= 0) {
      S.uiT = 0.25;
      this.refreshRome();
      this.hpTxt.setText(hearts ? '♥ '.repeat(S.hearts).trim() : fmt(Math.max(0, Math.ceil(S.hp))) + ' / ' + fmt(Math.round(maxHp)));
      const m = Math.floor(S.t / 60), s = String(Math.floor(S.t % 60)).padStart(2, '0');
      this.dbg.setVisible(S.stats).setText(`${m}:${s}  dps ${fmt(Math.round(S.dps))}  best ${S.best}  deaths ${S.deaths}  roars ${S.roars}` + (SPEED !== 1 ? `  x${SPEED}` : ''));
    }
  }
}

// The game without drawing, for replaying time away and for tools/simulate.js
const BLANK = new Proxy({}, { get: (o, k) => (k === 'scale' ? 1 : () => BLANK), set: () => true });   // swallows every drawing call
const NO_DRAW = { add: BLANK, tweens: BLANK, time: BLANK, world: BLANK, heroBody: BLANK, gloryTxt: BLANK,
  coin(x, y, amount) { this.S.gold += amount; },
  fire_bow(w, target, dmg, n) { this.hit(target, dmg, w.knock, false, undefined, n); } };
for (const f of ['refresh', 'refreshRome', 'refreshTrials', 'banner', 'cheer', 'number', 'dmgNumber', 'tip', 'burst', 'shake', 'drawBuilding', 'drawTeam', 'drawShield', 'saveGame']) NO_DRAW[f] = () => {};

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: CFG.W,
  height: CFG.H,
  backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Play],
});
