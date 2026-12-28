// THE RULES. Nothing here draws: view.js does that, and tools/simulate.js plays these rules without a screen.
// ALL tuning numbers live in CFG. Edit, save, reload.
// Tip: add ?speed=4 to the URL to fast-forward the simulation while tuning.
const CFG = {
  W: 540, H: 1170,                // view.js sets H to fit the screen

  // ===== THE ARENA =====
  // An oval seen from above, in arena px: r wide, ry high, both from the middle; n above 2 makes its corners squarer. tools/bake-art.js draws the same shape. Enemies walk in through the gates (degrees, -90 = top); bosses always use the first.
  // spread = how close two enemies may stand, in shares of their size; push = how firmly they step apart
  enemySpeed: 1,   // walking speed of every enemy and boss, everywhere (not their charges). 1.2 = 20% faster
  arena: { x: 270, y: 262, r: 272, ry: 230, n: 2.5, h: 494, gates: [-90, -141, -39], spread: 1.05, push: 7 },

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
    look: { steady: [3, 10, 18, 30], big: [2, 3, 4, 6] },   // levels where a building turns to brick, stone, marble, gold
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
  },

  // ===== THE TRIALS =====
  // A separate run with one life: stage, gold and hero upgrades start over, Rome stays, warriors and auto-buy wait outside.
  // Gold is limited because you can't go back. Beat stage `goal` to win.
  trials: {
    autoEvery: 10, autoShare: 0.5,      // seconds per automatic purchase; it spends at most this share of your gold, until every upgrade is automatic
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
    // closeHype / farHype = crowd per kill inside / outside closeZone; hitHype = crowd when you are hit
    // shield = hits the first of each group takes for everyone within guard px, + shieldPer per stage
    t: {
      string:   { name: 'BROKEN STRING',   at: 30,  goal: 20, rule: 'Weak hits, but crits pierce', win: 'Auto-buys both crits', ban: ['spd'], auto: ['critC', 'critD'],
                  hint: 'Crits hit the whole line.\nTry more CRIT CHANCE and CRIT DAMAGE', pierce: 3, plain: 0.03, cheap: { critC: 0.1, critD: 0.2 }, group: 4, hp: 0.22, grow: 1.06, dmg: 0.15, charge: 0.3, every: 3.4, tint: 0xd8c4e8 },
      giants:   { name: 'GIANTS ONLY',     at: 40,  goal: 20, rule: 'Every giant charges you', win: 'Auto-buys HP and regen', auto: ['hp', 'regen'],
                  hint: 'Giants hit very hard.\nTry more MAX HP and REGEN', only: 'brute', kills: 2, maxAlive: 1, gift: { gold: 1, heal: 0.35 }, charges: true, charge: 0.7, speed: 1.8, hp: 0.42, grow: 1.05, dmg: 3, every: 1, gold: 0.35, tint: 0xf0c8b0 },
      glass:    { name: 'GLASS GLADIATOR', at: 50,  goal: 20, rule: 'Three hearts, many runners', win: 'Auto-buys attack speed', ban: ['hp', 'regen'], auto: ['spd'],
                  hint: 'Nothing may touch you.\nTry more DAMAGE and ATTACK SPEED', hearts: 3, runners: 0.7, hp: 0.5, grow: 1.06, dmg: 1.2, every: 1, tint: 0xbcd8e4 },
      stampede: { name: 'STAMPEDE',        at: 65,  goal: 25, rule: 'Shop only between waves', win: 'Auto-buys damage', auto: ['dmg'],
                  hint: 'Save some gold, and buy\nfor the wave you see coming', interest: 0.25, speed: 1.4, hp: 0.8, grow: 1.05, dmg: 1.5, every: 0.35, tint: 0xf4d09c,
                  waves: [{ type: 'walker', n: 12, name: 'FIGHTERS' }, { type: 'runner', n: 18, name: 'RUNNERS' }, { type: 'brute', n: 3, name: 'GIANTS' }] },
      silent:   { name: 'SILENT CROWD',    at: 80,  goal: 30, rule: 'They want close kills, wounds', win: 'Hero pushes while away',
                  hint: 'The crowd wants danger. Try more\nMAX HP and let enemies come close', drain: 1.6, drainPer: 0.02, closeHype: 10, farHype: 1.4, hitHype: 2, hp: 0.4, grow: 1.04, dmg: 7, charge: 1.2, every: 1, tint: 0xa8a4b4 },
      shields:  { name: 'SHIELD WALL',     at: 100, goal: 30, rule: 'Carriers shield those behind', win: '2 fewer kills per stage',
                  hint: 'Shields count hits, not damage.\nTry more ATTACK SPEED', group: 4, shield: 8, shieldPer: 0.6, guard: 150, shieldBoss: 20, fewer: 2, hp: 0.2, grow: 0.9, dmg: 0.4, charge: 0.2, every: 4, tint: 0xc4d8c4 },
    },
  },

  // ===== SIDE WARRIORS =====
  // Clearing these stages lets you pick 1 of 3. Picking the same one again levels him up.
  // dps = share of the hero's own damage per second, so they help at every stage without taking over.
  warriors: {
    picks: [20, 60, 110, 160], perLevel: 0.6,
    k: {
      net:    { name: 'NET FIGHTER',  short: 'NET',    does: 'Throws nets that\nslow 3 enemies',      up: 'Nets hit harder\nand last longer', x: 186, y: 396, every: 4,   dps: 0.06, slowS: 2.5, slowPer: 0.5, slow: 0.35 },
      shield: { name: 'SHIELD MAN',   short: 'SHIELD', does: 'Blocks 20% damage\nand bashes enemies',      up: 'Blocks 5% more\nand bashes harder', x: 270, y: 352, every: 1.5, dps: 0.08, block: 0.2, blockPer: 0.05, range: 150 },
      wolf:   { name: 'BEASTMASTER',  short: 'WOLF',   does: 'His wolf hunts\nenemies down',         up: 'The wolf bites\nmuch harder',      x: 354, y: 396, every: 1.3, dps: 0.15 },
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
    closeZone: 70, close: 6,        // px from the hero to the enemy's edge (a close call)
    bossFull: 40,                   // hype for 100% of a boss's HP, paid out as you damage it
    grace: 2, decay: 3,             // seconds without style before decay, then hype/s
    roarTime: 5, roarSpeed: 1.6, roarDropTo: 50,
    onDeath: 0,
  },

  hero: { x: 270, y: 426, r: 22 },

  // ===== BOSS CHARGE =====
  // Each time its HP falls to one of the `at` shares, the boss can't be hurt: it flashes for `windup` s,
  // dashes in for a hit worth `dmg` normal boss hits, returns to where he dashed from (`back` = how fast), and can be hurt again.
  // Giants in their trial bounce off by `recoil` instead. No amount of damage skips a charge.
  // rage: walks and hits faster as it loses HP, up to 1 + rage times as fast when almost dead.
  boss: { at: [0.7, 0.35], windup: 1, dashSpeed: 520, dmg: 6, back: 7, recoil: 2400, rage: 1.5 },

  // ===== THE HYDRA =====
  // Replaces this stage's boss until you beat it once. At each `at` share of HP it can't be hurt and grows `heads`,
  // which bite from a distance every `every` s until killed. Head HP and bite are under types.head. glory = extra for the win
  hydra: { stage: 50, at: [0.75, 0.5, 0.25], heads: [2, 3, 4], every: 1.5, glory: 100 },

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
    walker: { hp: 1,    speed: 55,  dmg: 1,   gold: 1,   r: 14 },
    runner: { hp: 0.45, speed: 125, dmg: 0.6, gold: 0.8, r: 10 },
    brute:  { hp: 7,    speed: 30,  dmg: 2.5, gold: 6,   r: 22 },
    head:   { hp: 10,   speed: 0,   dmg: 7,   gold: 0,   r: 17 },   // the Hydra's
    boss:   { speed: 22, r: 46 },
  },

  // chance of each harder type = clamp((stage - from) * per, 0, max)
  mix: { runnerFrom: 3, runnerPer: 0.04, runnerMax: 0.35,
         bruteFrom: 7,  brutePer: 0.012, bruteMax: 0.14 },

  // dmg = multiplier on hero Damage, rate = attacks/s before Attack speed, knock in px
  // range is short on purpose: range upgrades come later
  // maxRate = most arrows a second; attack speed beyond that makes each arrow count as more hits
  weapons: {
    bow:   { range: 200, dmg: 1,   rate: 2.2, maxRate: 10, knock: 4 },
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

  // ===== FEEL =====
  // Effects follow how big the event is. Small ones are frequent, so they never shake the screen or stop time.
  feel: {
    maxOffset: 10, traumaDecay: 1.8,        // screen shake: px at full strength, and how fast it fades per real second
    critTrauma: 0.1, bossHitTrauma: 0.05,
    hurtTrauma: [0.08, 0.55], hurtFull: 0.25,   // being hit shakes by the share of max HP lost: from .. to, full at hurtFull
    bigHit: 0.12, bigHitStopMs: 70, stopEvery: 0.6,   // a hit worth this share of max HP stops time for a moment, at most once per stopEvery s
    bossHitStopMs: 140, hitStopScale: 0.05,
    flashS: 0.06, strikeS: 0.16, arrowMs: 90,
    lowHp: 0.3,                             // below this share the screen edges pulse
  },
};

// ---------- the loop and the juice ----------
const QS = new URLSearchParams(location.search);
let SPEED = +QS.get('speed') || 1;
const FAKE_AWAY = +QS.get('away') || 0;   // ?away=120 pretends you left 120 minutes ago
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Every number in the game: 9.11, 145, 1,234, 12.3K, 1.23M, B, T, then 1.23e15. It rounds down, so you never see gold you don't have.
// Prices round up (up = true), so a price you can't pay never looks payable.
const fmt = (n, up) => {
  const cut = (v, digits) => { const p = 10 ** digits, q = v * p; return (up ? Math.ceil(q - q * 1e-12) : Math.floor(q + q * 1e-12)) / p; };   // the tiny part hides float dust: 1.15 is stored as 1.1499999
  if (n < 1e4) { const v = cut(n, n < 100 ? 2 : 0); return v < 1000 ? String(v) : Math.floor(v / 1000) + ',' + String(v % 1000).padStart(3, '0'); }
  let e = +n.toExponential().split('e')[1], v = cut(n / 10 ** e, 2);
  if (v >= 10) { v /= 10; e++; }
  return e >= 15 ? v.toFixed(2) + 'e' + e : (v * 10 ** (e % 3)).toFixed(2 - e % 3) + 'KMBT'[Math.floor(e / 3) - 1];
};
const times = (v) => 'x' + (v < 100 ? (Math.floor(v * 100 + 1e-6) / 100).toFixed(2) : fmt(v));   // always two decimals, so x9.10 > x9.19 is easy to compare

const U = CFG.up;
const UP = [
  { k: 'dmg',   name: 'DAMAGE',       val: (l) => U.dmg.base * U.dmg.mult ** l,                        show: fmt },
  { k: 'spd',   name: 'ATTACK SPEED', val: (l) => 1 + U.spd.per * l,                                   show: times },
  { k: 'critC', name: 'CRIT CHANCE',  val: (l) => Math.min(U.critC.cap, U.critC.base + U.critC.per * l), show: (v) => Math.round(v * 100) + '%' },
  { k: 'critD', name: 'CRIT DAMAGE',  val: (l) => U.critD.base + U.critD.per * l,                      show: times },
  { k: 'hp',    name: 'MAX HP', val: (l) => U.hp.base * U.hp.mult ** l,                        show: fmt },
  { k: 'regen', name: 'REGEN',        val: (l) => U.regen.base + U.regen.per * l,                      show: (v) => fmt(v * 100) + '%/s' },
];
const UP_BY = Object.fromEntries(UP.map((u) => [u.k, u]));

// ---------- save ----------
const KEY = 'odyssey-rome4';
// ?jump=50 starts from a save the simulator had at that stage (jumps.js). It never touches your real save.
// Any stage works: one without its own save borrows the nearest one.
const JUMP_TO = +QS.get('jump') || 0, JUMP_FROM = Object.keys(JUMPS).filter((k) => +k).sort((a, b) => Math.abs(a - JUMP_TO) - Math.abs(b - JUMP_TO))[0];
const JUMP = JUMPS[QS.get('jump')] || (JUMP_TO > 0 && JUMP_FROM ? { ...JUMPS[JUMP_FROM], stage: Math.round(JUMP_TO), best: Math.round(JUMP_TO) } : undefined);
// ?swarm=30 keeps 30 enemies alive to test how readable a crowd is: the hero can't die, the stage stands still, nothing is saved
const SWARM = +QS.get('swarm') || 0;
let wiped = !!JUMP || !!SWARM;
const loadSave = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const writeSave = (o) => { if (!wiped) try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private mode: play on without saving */ } };
const wipe = () => { wiped = true; if (!JUMP && !SWARM) try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } location.reload(); };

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
      hype: 0, tier: 0, roar: 0, hypeIdle: 0, critT: 0, streak: 0, streakT: 0, trial: null, main: null, done: {}, tried: {}, team: { net: 0, shield: 0, wolf: 0 }, tips: {}, stats: false, hearts: 0, safeT: 0, wait: null, sent: 0, paid: 0, run: 0, owed: 0, autoT: 0, auto: {}, hypePulse: 0, tab: 'hero',
      trauma: 0, shakeT: 0, stopUntil: 0, stopAt: 0, opt: { shake: 1, flash: 1, buzz: 1, hits: 1, music: 1, sfx: 1 },
      dpsAcc: 0, dps: 0, dpsT: 0, uiT: 0,
    };
    const s = JUMP || loadSave(), S = this.S;
    for (const k of ['gold', 'stage', 'kills', 'best', 'deaths', 'glory', 't', 'roars', 'trial', 'main', 'done', 'tried', 'tips', 'stats', 'owed', 'paid']) if (s[k] !== undefined) S[k] = s[k];
    for (const k of ['lv', 'res', 'b', 'team', 'auto', 'opt']) Object.assign(S[k], s[k]);
    if (S.opt.nums === 0) S.opt.hits = 0;   // older saves: numbers that were off stay off, everyone else gets the new default
    delete S.opt.nums;
    for (const [k, t] of Object.entries(CFG.trials.t)) if (S.done[k] === false) { S.done[k] = true; for (const u of t.auto || []) S.auto[u] = 'OFF'; }   // older saves kept the switch here
    if (SWARM) { S.trial = null; S.kills = 0; if (this.isBossStage()) S.stage++; for (const k in S.team) S.team[k] = Math.max(1, S.team[k]); }
    this.lastSeen = FAKE_AWAY ? Date.now() - FAKE_AWAY * 60e3 : s.last;
    if (this.rule().hearts) S.hearts = s.hearts || this.rule().hearts;
    if (this.rule().drain) S.hype = s.hype || CFG.trials.crowdStart;
    S.hp = S.trial && s.hp > 0 ? s.hp : this.stat('hp');   // reloading must not heal you in a trial
  }

  saveData() { const { gold, stage, kills, best, deaths, glory, t, roars, lv, res, b, trial, main, done, tried, team, tips, stats, hearts, hype, hp, auto, owed, paid, opt } = this.S; return { gold, stage, kills, best, deaths, glory, t, roars, lv, res, b, trial, main, done, tried, team, tips, stats, hearts, hype, hp, auto, owed, paid, opt }; }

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
  autoOn(k) { return this.S.auto[k] !== 'OFF'; }   // older saves also know LOW and HIGH; those count as on
  autos() { return this.automated().filter((k) => this.autoOn(k)); }
  isHydra() { return this.S.stage === CFG.hydra.stage && !this.S.trial && this.S.best <= CFG.hydra.stage; }   // gone once you are past it
  romeOpen() { return this.trueBest() > R.openBoss; }
  wave(stage) { const w = this.rule().waves; return w[(stage - 1) % w.length]; }
  killsNeeded() { const t = CFG.stage, m = this.rule(); if (m.waves) return this.wave(this.S.stage).n; if (m.kills) return m.kills; return Math.min(t.killsMax, t.kills + Math.floor(this.S.stage / t.killsEvery)) - ('shields' in this.S.done ? CFG.trials.t.shields.fewer : 0); }
  cost(k) { return Math.ceil(U[k].cost * (this.rule().cheap?.[k] || 1) * (U[k].grow || U.costGrowth) ** this.S.lv[k]); }
  isBossStage() { return this.S.stage % CFG.stage.bossEvery === 0; }

  // ---------- shop ----------
  canBuy(k) { const u = UP_BY[k], l = this.S.lv[k]; return u.val(l + 1) !== u.val(l) && this.S.gold >= this.cost(k) && !this.banned(k); }
  buy(k) {
    const S = this.S, u = UP_BY[k], l = S.lv[k];
    if (!this.canBuy(k)) return false;
    S.gold -= this.cost(k);
    S.lv[k]++;
    if (k === 'hp') S.hp += (u.val(l + 1) - u.val(l)) * this.metaMul('hp');
    return true;
  }
  build(k) {
    const S = this.S;
    if (!this.canBuild(k)) return false;
    for (const [r, n] of this.bCost(k)) S.res[r] -= n;
    S.b[k]++;
    return true;
  }

  // ---------- stages ----------
  enterStage() {
    const S = this.S;
    if (this.rule().waves) { S.wait = { wave: true }; S.kills = 0; S.sent = 0; S.spawnT = 0; }
    if (this.isBossStage()) {
      S.bossT = CFG.stage.bossDelay;   // spawn() announces him
    } else {
      this.banner('STAGE ' + S.stage, '#f4ecd4', 'shout', 350);
    }
    this.refresh();
  }

  nextStage() {
    const S = this.S, wasOpen = this.romeOpen();
    if (S.trial && S.stage >= this.rule().goal) return this.endTrial(true);
    if (S.stage === S.best && !S.trial) this.addGlory(this.isBossStage() ? R.glory.bossStep * S.stage / CFG.stage.bossEvery : R.glory.stage);
    if (this.isHydra()) {
      this.cheer('slain', 'HYDRA SLAIN!', CFG.W / 2, 200, 'shout', '#c8e08a', 1800);
      this.addGlory(CFG.hydra.glory);
    }
    S.stage++;
    S.kills = 0;
    S.best = Math.max(S.best, S.stage);
    this.enterStage();
    if (!wasOpen && this.romeOpen()) this.cheer('god', 'ROME OPENS!', CFG.W / 2, 200, 'shout', '#f2d27a', 1800);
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
    this.fxDeath();
    this.enterStage();
    this.defeat('DEFEATED: back to stage ' + S.stage, why);
  }

  // ---------- enemies ----------
  spawn(dt) {
    const S = this.S, st = CFG.stage, m = CFG.mix, T = this.rule();
    if (SWARM) return this.fillSwarm();
    if (this.isBossStage()) {
      if (S.bossT <= 0 || S.enemies.some((e) => !e.dead)) return;   // he waits until the last of the previous stage is dead
      if (S.bossT === CFG.stage.bossDelay) this.banner(this.isHydra() ? 'THE HYDRA' : 'BOSS INCOMING', '#ff5a3c', 'boss', 1040);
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
    const HC = CFG.hero, g = this.gateSpot(14), d = Math.hypot(g.x - HC.x, g.y - HC.y), ux = (g.x - HC.x) / d, uy = (g.y - HC.y) / d;
    for (let i = 0; i < T.group; i++) {
      const e = this.spawnEnemy(T.shield && !i ? 'walker' : roll(), !i);
      e.x = g.x + ux * i * 36; e.y = g.y + uy * i * 36;
    }
  }

  // the first ones stand all over the arena, later ones come through the gates
  fillSwarm() {
    const S = this.S, HC = CFG.hero, A = CFG.arena, first = !this.swarmed;
    this.swarmed = true;
    for (let n = S.enemies.filter((e) => !e.dead).length; n < SWARM; n++) {
      const e = this.spawnEnemy(['walker', 'runner', 'walker', 'brute', 'walker', 'runner'][S.sent++ % 6]);
      if (first) do { e.x = rnd(0, CFG.W); e.y = rnd(0, A.h); } while (!this.inside(e, -30) || Math.hypot(e.x - HC.x, e.y - HC.y) < 90);
    }
  }

  // a place just outside a gate, a little to the left or right of its middle
  gateSpot(r, n = Math.floor(Math.random() * CFG.arena.gates.length)) {
    const A = CFG.arena, a = A.gates[n] * Math.PI / 180, side = n || r < 40 ? rnd(-14, 14) : 0;
    const pow = (v, n) => Math.sign(v) * Math.abs(v) ** n, c = pow(+Math.cos(a).toFixed(9), 2 / A.n), s = pow(Math.sin(a), 2 / A.n);
    const nx = pow(c, A.n - 1) / A.r, ny = pow(s, A.n - 1) / A.ry, l = Math.hypot(nx, ny), ux = nx / l, uy = ny / l;   // straight out of the wall
    return { x: A.x + c * A.r + ux * r - uy * side, y: A.y + s * A.ry + uy * r + ux * side };
  }
  inside(e, more = 0) { const A = CFG.arena; return Math.abs((e.x - A.x) / (A.r + more)) ** A.n + Math.abs((e.y - A.y) / (A.ry + more)) ** A.n <= 1; }

  shieldUp(e, hits) { e.shield = e.shieldMax = hits; }

  growHeads(b, n) {
    const HC = CFG.hero, far = CFG.weapons.bow.range * 0.9;
    for (let i = 0; i < n; i++) {
      const h = this.spawnEnemy('head');
      h.x = clamp(b.x + (i - (n - 1) / 2) * 78, 24, CFG.W - 24); h.y = b.y + 66;
      const d = Math.hypot(h.x - HC.x, h.y - HC.y);   // the hero must be able to reach every head
      if (d > far) { h.x = HC.x + (h.x - HC.x) * far / d; h.y = HC.y + (h.y - HC.y) * far / d; }
      h.atk = CFG.hydra.every * (1 + i / n);   // they bite in turn
      h.neck = b;
    }
  }
  headTick(e, dt) {
    if ((e.atk -= dt) > 0) return;
    e.atk = CFG.hydra.every;
    e.strike = CFG.feel.strikeS;
    this.fxBite(e);
    this.hurtHero(e);
  }

  spawnEnemy(type, front = true) {
    const S = this.S, st = CFG.stage, t = CFG.types[type], boss = type === 'boss', n = S.stage - 1, m = this.rule();
    const e = {
      type, boss, r: t.r, speed: t.speed * (m.speed || 1), ...this.gateSpot(t.r, boss ? 0 : undefined),
      hydra: boss && this.isHydra(),
      maxHp: CFG.enemy.baseHp * st.hpGrowth ** n * (boss ? st.bossHpMult : t.hp) * (m.hp || 1) * (m.grow || 1) ** n,
      dmg: CFG.enemy.baseDmg * st.dmgGrowth ** n * (boss ? st.bossDmgMult : t.dmg) * (m.dmg || 1),
      gold: CFG.enemy.baseGold * st.goldGrowth ** n * (boss ? st.bossGoldMult : (m.waves ? 1 : t.gold) * st.kills / this.killsNeeded()) * (m.gold || 1),
      atk: 0.4, kb: 0, flash: 0, dead: false, strike: 0, gates: boss && this.isHydra() ? [...CFG.hydra.at] : boss && !m.hearts ? [...CFG.boss.at] : m.charges ? [1] : [],   // with hearts, two sure hits per boss would be unwinnable
    };
    e.hp = e.maxHp;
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
    const S = this.S, HC = CFG.hero, A = CFG.arena;
    for (const e of S.enemies) {
      if (e.dead) continue;
      if (e.flash > 0) e.flash -= dt;
      if (e.strike > 0) e.strike -= dt;
      if (e.type === 'head') { this.headTick(e, dt); continue; }
      e.go = false;
      if (e.immune && e.hydra) {   // stands still behind its heads
        if (S.enemies.some((h) => h.type === 'head' && !h.dead)) continue;
        e.immune = false;
      }
      const dx = HC.x - e.x, dy = HC.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, reach = e.r + HC.r + 2;
      const B = CFG.boss, rage = e.boss ? 1 + B.rage * (1 - e.hp / e.maxHp) : 1;
      if (e.wind > 0) {
        if ((e.wind -= dt) <= 0) { e.dash = true; e.from = { x: e.x, y: e.y }; e.back = null; }
      } else if (e.back) {
        const f = Math.min(1, B.back * dt);
        e.x += (e.back.x - e.x) * f; e.y += (e.back.y - e.y) * f;
        if (Math.hypot(e.back.x - e.x, e.back.y - e.y) < 4) e.back = null;
      } else if (e.kb > 1) {
        e.x -= ux * e.kb * dt;
        e.y -= uy * e.kb * dt;
        e.kb *= Math.exp(-12 * dt);
        const q = Math.hypot(e.x - A.x, e.y - A.y), far = A.r + e.r;   // never pushed further than the wall
        if (q > far) { e.x = A.x + (e.x - A.x) * far / q; e.y = A.y + (e.y - A.y) * far / q; }
      } else if (d > reach + (e.near && !e.dash ? 12 : 0)) {
        const v = Math.min(d - reach + 1, (e.dash ? B.dashSpeed : e.speed * CFG.enemySpeed * rage) * (e.slow > 0 ? CFG.warriors.k.net.slow : 1) * dt);
        e.x += ux * v;
        e.y += uy * v;
        e.go = true;
        e.near = d - v <= reach;
      } else if (e.dash) {
        e.dash = false; e.immune = false; if (e.boss) e.back = e.from; else e.kb = B.recoil; e.atk = CFG.enemy.attackInterval;
        e.strike = CFG.feel.strikeS * 1.6;
        this.hurtHero(e, B.dmg * (this.rule().charge ?? 1) / (this.rule().dmg || 1));   // a trial's extra enemy damage doesn't stack on charges
        if (e.dead) continue;
      } else if ((e.atk -= dt * rage) <= 0) {
        e.atk = CFG.enemy.attackInterval;
        e.strike = CFG.feel.strikeS;
        this.hurtHero(e);
        if (e.dead) continue;
      }
      if (e.slow > 0) e.slow -= dt;
    }
    this.spreadOut(dt);
  }

  // enemies step aside instead of standing inside each other; bosses and charging giants don't give way
  spreadOut(dt) {
    const A = CFG.arena, es = this.S.enemies.filter((e) => !e.dead && e.type !== 'head'), f = Math.min(0.5, A.push * dt);
    const firm = (e) => e.boss || e.wind > 0 || e.dash;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i], b = es[j], fa = firm(a), fb = firm(b);
      if (fa && fb) continue;
      const want = (a.boss || b.boss ? 0.75 : 1) * (a.r + b.r) * A.spread, dx = b.x - a.x || 0.01 * (j - i), dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= want) continue;
      const p = (want - d) / d * f, pa = fa ? 0 : fb ? 1 : 0.5;
      a.x -= dx * p * pa; a.y -= dy * p * pa;
      b.x += dx * p * (1 - pa); b.y += dy * p * (1 - pa);
    }
  }

  hurtHero(e, mult = 1) {
    const S = this.S, HC = CFG.hero, F = CFG.feel;
    if (this.rule().hearts) return this.loseHeart(e);
    const sh = CFG.warriors.k.shield, l = S.trial ? 0 : S.team.shield, dmg = e.dmg * mult * (l ? 1 - sh.block - sh.blockPer * (l - 1) : 1), share = dmg / this.stat('hp');
    S.hp -= dmg;
    if (this.rule().hitHype) this.addHype(this.rule().hitHype);
    this.shake(F.hurtTrauma[0] + (F.hurtTrauma[1] - F.hurtTrauma[0]) * Math.min(1, share / F.hurtFull), true);
    if (share >= F.bigHit) this.hitStop(F.bigHitStopMs);
    this.fxHurt(e, dmg, share);
    if (SWARM) S.hp = Math.max(1, S.hp);
    if (S.hp <= 0) this.die(e);
  }

  loseHeart(e) {
    const S = this.S, HC = CFG.hero, T = CFG.trials;
    if (S.t < S.safeT) return;
    S.safeT = S.t + T.heartSafe;
    S.hearts--;
    this.shake(0.8);
    this.hitStop(CFG.feel.bigHitStopMs);
    this.fxHurt(e, 0, 1);
    this.number(HC.x, HC.y - HC.r, 'HEART LOST', true, '#f08a68');
    if (S.hearts <= 0) return this.die(e);
    for (const x of S.enemies) if (!x.dead) x.kb = T.heartPush;
  }

  closest(range) {
    const HC = CFG.hero;
    let best = null, bd = Infinity;
    for (const e of this.S.enemies) {
      if (e.dead || !this.inside(e)) continue;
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
    S.shotT = 0;
    this.fire_bow(w, tgt, this.stat('dmg') * w.dmg * n, n);
  }

  // n = how many hits this arrow stands for
  fire_bow(w, t, dmg, n) { this.fxShot(t, n, () => this.hit(t, dmg, w.knock, false, undefined, n)); }

  // ---------- damage + juice ----------
  // everyone further away on the line from the hero through e
  behind(e) {
    const HC = CFG.hero, d = Math.hypot(e.x - HC.x, e.y - HC.y) || 1, ux = (e.x - HC.x) / d, uy = (e.y - HC.y) / d;
    return this.S.enemies.filter((o) => {
      const x = o.x - HC.x, y = o.y - HC.y;
      return o !== e && !o.dead && this.inside(o) && x * ux + y * uy > d && Math.abs(x * uy - y * ux) <= o.r + 6;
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
      if (S.t >= (e.immT || 0)) { e.immT = S.t + 0.4; this.number(e.x, e.y - e.r, 'IMMUNE', false, '#e0c49a'); }
      return;
    }
    if (e.shield > 0 && !e.armor) {   // Shield Wall: counts hits
      e.shield = Math.max(0, e.shield - n);
      if (e.shield) this.fxSign(e, 'hold');
      this.fxShield(e);
      return;
    }
    const crit = !noCrit && Math.random() < this.stat('critC');
    const line = crit && this.rule().pierce ? this.behind(e) : [];
    let d = base * (crit ? this.stat('critD') : noCrit ? 1 : this.rule().plain || 1) * rnd(0.9, 1.1);
    if (e.shield > 0) {   // extra HP: soaks up damage, the rest goes through
      const soak = Math.min(d, e.shield);
      e.shield -= soak; d -= soak; S.dpsAcc += soak;
      this.fxShield(e);
      if (e.shield > 0) return this.dmgNumber(e, e.x, e.y - e.r, soak, crit, '#e0c49a');
      e.kb = CFG.armor.knock;
    }
    if (e.gates.length && e.hp - d <= e.maxHp * e.gates[0]) {   // stop at the mark and charge
      d = Math.max(0, e.hp - e.maxHp * e.gates.shift());
      e.immune = true;
      if (e.boss && this.isHydra()) this.growHeads(e, CFG.hydra.heads.at(-1 - e.gates.length));
      else {
        e.wind = CFG.boss.windup;
        this.cheer('charge', 'CHARGE!', CFG.W / 2, 150, 'shout', '#f2d27a', 700);
      }
      if (e.wind && e.boss) this.tip('charge', 'At some health marks the boss\ncan\'t be hurt until it has charged you.');
    }
    if (e.boss) this.addHype(CFG.hype.bossFull * Math.min(d, e.hp) / e.maxHp);
    if (crit && !this.rule().drain && S.t >= S.critT) { S.critT = S.t + CFG.hype.critEvery; this.addHype(CFG.hype.crit); }
    e.hp -= d;
    S.dpsAcc += d;
    e.flash = F.flashS;
    if (!e.boss && e.type !== 'brute' && e.type !== 'head') e.kb = Math.max(e.kb, knock * 10);   // heavy enemies can't be pushed out of range
    this.dmgNumber(e, e.x, e.y - e.r, d, crit, color);
    this.fxHit(e, crit);
    if (crit) this.shake(F.critTrauma, true);
    if (e.boss) this.shake(F.bossHitTrauma, true);
    if (e.hp <= 0) this.kill(e);
    if (!line.length) return;
    this.fxPierce(e);
    for (const o of line) this.hit(o, base * this.stat('critD') * this.rule().pierce, knock, true, '#f2d27a');   // no crit here, so it can't chain
  }

  kill(e) {
    const S = this.S, gift = this.rule().gift;
    e.dead = true;
    this.fxKill(e);
    this.styleKill(e);
    const n = e.boss ? 10 : e.gold ? 1 : 0;
    for (let i = 0; i < n; i++) this.coin(e.x + rnd(-e.r, e.r), e.y + rnd(-e.r, e.r), e.gold * this.hypeMult(S.tier) * (1 + R.b.market.gold * S.b.market) / n, i * 45);
    if (e.boss) {
      S.boss = null;
      this.hitStop(CFG.feel.bossHitStopMs, true);
      this.shake(1);
      this.nextStage();
    } else if (!SWARM && !this.isBossStage() && ++S.kills >= this.killsNeeded()) {
      this.nextStage();
    } else {
      this.refresh();
    }
    if (gift && !e.boss && S.trial) S.wait = { gold: e.gold * gift.gold };
  }

  // ---------- hook: the crowd ----------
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
      this.cheer('roar', 'THE CROWD ROARS!', CFG.W / 2, 200, 'shout', '#f2d27a', 1300);
    } else if (up) {
      this.cheer('tier', 'CROWD ' + H.tiers[tier - 1] + '!  GOLD ' + times(this.hypeMult(tier)), CFG.W / 2, 116, 'word', '#f2d27a', 800);
    }
  }

  styleKill(e) {
    const S = this.S, H = CFG.hype, HC = CFG.hero, m = this.rule();
    if (m.drain) {
      const near = Math.hypot(e.x - HC.x, e.y - HC.y) - e.r <= H.closeZone;
      if (near) this.cheer('close', 'THEY LOVE IT!', CFG.W / 2, 84, 'say', '#c8e08a', 300);
      return e.boss || this.addHype(near ? m.closeHype : m.farHype);   // a boss pays through its HP
    }
    S.streak++;
    S.streakT = H.streakWindow;
    if (S.streak >= H.streakMin) {
      this.addHype(Math.min(H.streakMax, S.streak * H.streakPer));
    }
    if (Math.hypot(e.x - HC.x, e.y - HC.y) - e.r <= H.closeZone) {
      this.addHype(H.close);
      this.tip('close', 'Kills close to you\nexcite the crowd even more.');
      this.cheer('close', 'CLOSE CALL!', CFG.W / 2, 84, 'say', '#f08a68', 300);
    }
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
    this.tip('glory', 'New stages and crowd roars earn GLORY.\nIt unlocks buildings in Rome.');
    this.fxGlory(n);
    const now = BK.find((k) => S.glory >= this.gloryNeed(k) && !was.includes(k));
    if (now && this.romeOpen()) this.cheer('unlock', R.b[now].name + (S.b[now] ? ': NEW TIER' : ' UNLOCKED'), CFG.W / 2, 290, 'word', '#e0b872', 1400);
  }

  away(s) {
    const r = this.produce(s * CFG.save.offlineRate), push = this.pushAway(s), got = Object.keys(r).filter((k) => r[k] > 0);
    this.refresh();
    if ((!got.length && !push) || this.paused) return;
    this.showAway(s, push, Object.fromEntries(got.map((k) => [k, r[k] * s * CFG.save.offlineRate])));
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

  // ---------- the trials ----------
  trialsOpen() { return this.trueBest() > CFG.trials.t.string.at; }
  clearArena() {
    for (const e of this.S.enemies) e.dead = true;
    this.S.boss = null;
  }
  startTrial(k) {
    const S = this.S, { gold, stage, kills, best, deaths, lv } = S;
    S.main = { gold, stage, kills, best, deaths, lv };
    this.switchRun(k, { gold: 0, stage: 1, kills: 0, best: 1, deaths: 0, lv: Object.fromEntries(UP.map((u) => [u.k, 0])) });
    this.cheer('trial', CFG.trials.t[k].name, CFG.W / 2, 200, 'shout', '#cbb0e8', 1500);
  }
  endTrial(win, why) {
    const S = this.S, k = S.trial, t = CFG.trials.t[k], main = S.main, at = S.stage;
    S.main = null;
    if (!win && at < t.goal * 0.6) why = (why ? why + '\n' : '') + 'or grow Rome first';
    S.tried[k] = Math.max(S.tried[k] || 0, at);
    if (win) S.done[k] = true;
    this.switchRun(null, main);
    this.cheer(win ? 'trialWon' : 'trialLost', win ? 'TRIAL WON!\n' + t.win : 'TRIAL FAILED\nstage ' + at + ' of ' + t.goal + (why ? '\n' + why : ''), CFG.W / 2, 290, win ? 'shout' : 'word', win ? '#c8e08a' : '#ffb09a', win ? 2200 : 5000);
    this.refresh();
  }
  switchRun(k, run) {
    const S = this.S;
    this.clearArena();
    Object.assign(S, run, { trial: k, run: S.run + 1, wait: null, sent: 0, paid: 0, hype: CFG.trials.t[k]?.drain ? CFG.trials.crowdStart : 0, hearts: CFG.trials.t[k]?.hearts || 0, safeT: 0, roar: 0, streak: 0, tab: 'hero', spawnT: 1 });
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
      this.fxBuy(k, true);
    }
    if (bought) this.refresh();
  }
  autoPick() {
    const S = this.S, price = (k) => this.cost(k);   // the cheapest
    return this.autos().filter((k) => UP_BY[k].val(S.lv[k] + 1) !== UP_BY[k].val(S.lv[k])).sort((x, y) => price(x) - price(y))[0];
  }
  switchAuto(k) {
    this.S.auto[k] = this.autoOn(k) ? 'OFF' : 'ON';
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
    Object.assign(S, { t, deaths, roars, owed: 0, critT: 0, dpsAcc: 0, stopUntil: 0 });   // play time and stats count only what you saw
    this.enterStage();
    return { gold, up: S.best > best };
  }
  // the fight stands still until you tap: a gift after a giant, or the break before a wave
  choose(k) {
    const S = this.S, w = S.wait, m = this.rule();
    if (!w || this.paused) return;
    S.wait = null;
    if (w.wave) { if (S.paid !== S.stage) S.gold *= 1 + m.interest; S.paid = S.stage; }   // once per break, also after a reload
    else if (k === 'heal') S.hp += this.stat('hp') * m.gift.heal;   // step() caps it at the maximum
    else S.gold += w.gold;
    this.refresh();
  }

  // ---------- side warriors ----------
  heroDps() { return this.stat('dmg') * CFG.weapons.bow.rate * this.stat('spd') * (1 + this.stat('critC') * (this.stat('critD') - 1)); }
  picksLeft() { const n = this.S.team; return CFG.warriors.picks.filter((x) => this.trueBest() > x).length - n.net - n.shield - n.wolf; }
  teamTick(dt) {
    const S = this.S, W = CFG.warriors;
    if (S.trial) return;
    for (const [k, a] of Object.entries(W.k)) {
      const l = S.team[k];
      if (!l || (this.allyCd[k] -= dt) > 0) continue;
      const dist = (e) => Math.hypot(e.x - a.x, e.y - a.y) - e.r + (e.immune ? 1e6 : 0);
      const near = S.enemies.filter((e) => !e.dead && this.inside(e) && dist(e) < (a.range || 1e7)).sort((p, q) => dist(p) - dist(q)).slice(0, k === 'net' ? 3 : 1);
      if (!near.length) continue;
      this.allyCd[k] = a.every;
      const d = this.heroDps() * a.dps * a.every * (1 + W.perLevel * (l - 1)) / near.length;
      for (const e of near) {
        if (k === 'net') { e.slow = a.slowS + a.slowPer * (l - 1); }
        this.fxAlly(k, a, e);
        this.hit(e, d, k === 'shield' ? 22 : 4, true);
      }
    }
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

  shake(a, small) {   // frequent small shakes don't pile up into a big one
    const S = this.S;
    S.trauma = small ? Math.max(S.trauma, Math.min(1, a + S.trauma * 0.5)) : Math.min(1, S.trauma + a);
  }
  hitStop(ms, always) {
    const S = this.S, now = performance.now();
    if (!always && now < S.stopAt) return;
    S.stopAt = now + CFG.feel.stopEvery * 1000;
    S.stopUntil = Math.max(S.stopUntil, now + ms);
  }
}

// The rules without any drawing, for replaying time away and for tools/simulate.js.
// Everything the rules tell the picture goes through these, so each needs an empty version here and a real one in view.js.
const NO_DRAW = {
  coin(x, y, amount) { this.S.gold += amount; },
  fxShot(t, n, land) { land(); },
};
for (const f of ['refresh', 'banner', 'defeat', 'cheer', 'number', 'dmgNumber', 'tip', 'shake', 'hitStop', 'saveGame', 'showAway',
  'fxHit', 'fxKill', 'fxHurt', 'fxDeath', 'fxBite', 'fxShield', 'fxSign', 'fxPierce', 'fxAlly', 'fxGlory', 'fxBuy']) NO_DRAW[f] = () => {};
