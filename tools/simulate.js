// Balance simulator: plays the real game.js logic with drawing stubbed out. Needs only Node.
//   node tools/simulate.js pace                    how long stage 200 takes, with trials
//   node tools/simulate.js pace --no-trials        the same without trials
//   node tools/simulate.js trials [name,name]      win rate per trial, by Rome strength and spending habit
//   node tools/simulate.js jumps                   remakes jumps.js, the test saves behind the menu's "Jump to a stage"
//   node tools/simulate.js check                   quick tests of the trial rules and the number format
// Try a change without editing the game:  --set "C.stage.hpGrowth = 1.14"   (C is CFG)
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), mode = args[0];
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
if (!['pace', 'trials', 'jumps', 'check'].includes(mode)) {
  console.log('Usage: node tools/simulate.js pace [--no-trials] | trials [name,name] | jumps | check   [--set "C.stage.hpGrowth = 1.14"]');
  process.exit(1);
}

// ---------- load the game without a browser ----------
global.Phaser = { Scene: class {}, Game: class {}, Scale: {} };
global.location = { search: '' };
global.localStorage = { getItem: () => null, setItem() {} };
const JUMP_FILE = path.join(__dirname, '..', 'jumps.js');
(0, eval)('var JUMPS = {};' + fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8') + ';Object.assign(globalThis, { Play, CFG, BK, UP_BY, NO_DRAW, fmt });');
if (opt('--set')) new Function('C', opt('--set'))(CFG);

Object.assign(Play.prototype, NO_DRAW);
Play.prototype.crowdTick = Play.prototype.crowdRules;

const GAPS = [3, 3, 4, 12];   // hours away after each session
const DT = 1 / 20, every = (n, s) => n % Math.round(s / DT) === 0;
// spending habits: a higher weight means that upgrade is bought more eagerly
const HABITS = {
  even: {},
  damage: { dmg: 3, spd: 2, hp: 1, regen: 0.5, critC: 0.5, critD: 0.5 },
  tank: { hp: 3, regen: 2, dmg: 2, spd: 1, critC: 0.4, critD: 0.4 },
  mix: { dmg: 2.5, hp: 2, spd: 2, regen: 1, critC: 0.6, critD: 0.6 },
  crit: { critC: 2, critD: 2, dmg: 2, hp: 1.5, spd: 1.5, regen: 0.7 },
};

// the strategy each trial is built around. Stampede's changes with the wave you see coming
const INTENDED = { string: 'crit', giants: 'tank', glass: 'damage', stampede: 'plan', silent: 'tank', shields: 'speed' };
HABITS.speed = { spd: 3, dmg: 1.5, hp: 1.2, regen: 0.7, critC: 0.4, critD: 0.4 };
const PLANS = { walker: { dmg: 2, spd: 2, hp: 2, regen: 1 }, runner: { spd: 3, hp: 2, dmg: 1.5, regen: 1 }, brute: { dmg: 3, hp: 2, spd: 1.5, regen: 1 }, boss: { hp: 3, dmg: 2.5, spd: 1.5, regen: 1 } };
const habit = (p, h) => (h !== 'plan' ? HABITS[h] : PLANS[p.isBossStage() ? 'boss' : p.wave(p.S.stage).type]);
const SAVE = 0.3;   // the planner keeps this share of the gold for interest

function newGame() {
  const p = new Play();
  p.allyCd = { net: 1, shield: 1, wolf: 1 };
  p.init();
  return p;
}

// answers a gift or a break the way a sensible player would
function answer(p, h) {
  if (!p.S.wait) return;
  if (p.S.wait.wave) for (let i = 0, keep = h === 'plan' && !p.isBossStage() ? p.S.gold * SAVE : 0; i < 8; i++) spend(p, habit(p, h), keep);
  p.choose(p.S.hp < p.stat('hp') * 0.6 ? 'heal' : 'gold');
}

function spend(p, weights, keep = 0) {
  const S = p.S, want = (k) => p.cost(k) / (weights[k] || 1);
  for (let i = 0; i < 5; i++) {
    const k = Object.keys(S.lv).filter((x) => !p.banned(x) && UP_BY[x].val(S.lv[x] + 1) !== UP_BY[x].val(S.lv[x])).sort((a, b) => want(a) - want(b))[0];
    if (!k || S.gold - keep < p.cost(k)) return;
    S.gold -= p.cost(k);
    S.lv[k]++;
  }
}

function buildRome(p) {
  const S = p.S;
  for (let i = 0; i < 9; i++) {
    const k = BK.filter((x) => p.canBuild(x)).sort((a, b) => S.b[a] - S.b[b])[0];
    if (!k) return;
    for (const [r, c] of p.bCost(k)) S.res[r] -= c;
    S.b[k]++;
  }
}

// Plays to stage 200: four 10-minute sessions a day, with 3, 3, 4 and 12 hours in between. A failed trial is retried 10 stages later.
function playThrough(doTrials) {
  const p = newGame(), S = p.S, log = [], rome = {}, saves = {}, trials = {}, retryAt = {};
  let trial = null, next = 10;
  const best = () => p.trueBest();
  for (let n = 1; best() <= 200 && S.t < 12 * 3600; n++) {
    p.step(DT);
    p.crowdTick(DT);
    if (S.trial) answer(p, INTENDED[S.trial]);
    if (every(n, 1)) spend(p, S.trial ? habit(p, INTENDED[S.trial]) : HABITS.even);
    if (every(n, 10)) {
      if (trial && !S.trial) {
        (trials[trial] = trials[trial] || []).push((p.won(trial) ? 'won@' : 'lost@') + S.best);
        retryAt[trial] = S.best + 10;
        trial = null;
      }
      if (doTrials && !S.trial) {
        const t = Object.entries(CFG.trials.t).find(([k, x]) => !p.won(k) && S.best > x.at && S.best >= (retryAt[k] || 0));
        if (t) p.startTrial(trial = t[0]);
      }
      if (!S.trial && p.picksLeft() > 0) S.team[Object.keys(S.team).sort((a, b) => S.team[a] - S.team[b])[0]]++;
      buildRome(p);
    }
    if (every(n, 600)) { const s = Math.min(CFG.save.offlineCapH, GAPS[Math.round(n * DT / 600) % 4]) * 3600; p.produce(s * CFG.save.offlineRate); p.pushAway(s); }
    const snap = () => { const { kills, tips, stats, hype, hp, hearts, main, trial, auto, owed, opt, paid, tried, ...s } = p.saveData(); return JSON.parse(JSON.stringify({ ...s, stage: s.best, kills: 0, gold: Math.round(s.gold), glory: Math.round(s.glory), t: Math.round(s.t), res: Object.fromEntries(Object.entries(s.res).map(([k, v]) => [k, Math.floor(v)])) })); };
    if (!S.trial && S.best % 10 === 0 && S.best <= 200) saves[S.best] = saves[S.best] || snap();
    if (!S.trial && S.best > Math.max(...Object.values(CFG.trials.t).map((t) => t.at))) saves.open = saves.open || snap();
    if (!S.trial && S.best >= 120 && Object.keys(CFG.trials.t).every((k) => p.won(k))) saves.won = saves.won || snap();
    while (best() >= next) {
      rome[next] = { ...S.b };
      log.push({ stage: next, minutes: Math.round(S.t / 60), deaths: (S.main || S).deaths, glory: Math.round(S.glory), roars: S.roars });
      next += 10;
    }
  }
  return { log, rome, trials, saves };
}

function tryTrial(name, rome, h) {
  const p = newGame(), S = p.S;
  S.b = { ...rome };
  S.best = 200;
  p.startTrial(name);
  let at = 1;
  for (let n = 1; S.trial && n < 3600 / DT; n++) {
    p.step(DT);
    p.crowdTick(DT);
    if (S.trial) { at = S.stage; answer(p, h); if (S.trial && every(n, 0.5)) spend(p, habit(p, h)); }
  }
  return { won: p.won(name), at };
}

if (mode === 'pace') {
  const r = playThrough(!args.includes('--no-trials'));
  console.table(r.log);
  if (Object.keys(r.trials).length) console.log('Trials, by best stage at the time:', r.trials);
} else if (mode === 'jumps') {
  const { saves } = playThrough(false), out = { ...saves, won: playThrough(true).saves.won };
  fs.writeFileSync(JUMP_FILE, '// Made by "node tools/simulate.js jumps". Test saves: one per 10 stages, open = every trial unlocked, won = every trial won.\nconst JUMPS = {\n' + Object.entries(out).map(([k, s]) => '  ' + k + ': ' + JSON.stringify(s)).join(',\n') + '\n};\n');
  console.log('jumps: ' + Object.keys(out).join(', '));
} else if (mode === 'check') {
  check();
} else {
  const names = args[1] && !args[1].startsWith('--') ? args[1].split(',') : Object.keys(CFG.trials.t), RUNS = 12;
  const { rome } = playThrough(false);
  for (const name of names) {
    const t = CFG.trials.t[name], table = {}, first = {};
    if (!t) { console.error('No trial called "' + name + '". Try: ' + Object.keys(CFG.trials.t).join(', ')); process.exit(1); }
    const habits = Object.keys(HABITS).concat(t.waves ? 'plan' : []);
    for (const more of [0, 10, 20, 30, 40, 60]) {
      const st = Math.ceil(t.at / 10) * 10 + more, row = table['Rome at stage ' + st] = {};
      for (const h of habits) {
        const runs = Array.from({ length: RUNS }, () => tryTrial(name, rome[st], h)), wins = runs.filter((x) => x.won).length;
        if (wins >= RUNS / 2 && !first[h]) first[h] = st;
        row[h] = Math.round(wins / RUNS * 100) + '%' + (wins < RUNS ? ' (' + Math.round(runs.reduce((a, x) => a + x.at, 0) / RUNS) + ')' : '');
      }
    }
    console.log('\n' + t.name + ': beat stage ' + t.goal + '. Wins by spending habit (average stage reached)');
    console.table(table);
    console.log('Meant for "' + INTENDED[name] + '". First Rome stage that wins half the time:', first);
  }
}

// ---------- rule checks ----------
function check() {
  const assert = require('assert'), T = CFG.trials.t;
  const start = (name, stage = 1) => { const p = newGame(); p.S.best = 200; p.startTrial(name); p.S.stage = stage; p.enterStage(); return p; };
  const put = (p, type, x, y, front) => Object.assign(p.spawnEnemy(type, front), { x, y, hp: 1e9, maxHp: 1e9 });
  const random = Math.random, rolls = (v, f) => { Math.random = () => v; try { f(); } finally { Math.random = random; } };
  const tests = {
    'numbers read the same everywhere'() {
      for (const [n, down, up = down] of [[0, '0'], [1.15, '1.15'], [9.999, '9.99', '10'], [14.55, '14.55'], [99.96, '99.96'], [999.6, '999', '1,000'], [1005, '1,005'], [9999, '9,999'], [9999.5, '9,999', '10,000'], [12345, '12.3K', '12.4K'], [123456, '123K', '124K'],
        [999999, '999K', '1.00M'], [1234567, '1.23M', '1.24M'], [5e9, '5.00B'], [999.6e12, '999T', '1.00e15'], [1e15, '1.00e15'], [3.456e21, '3.45e21', '3.46e21'], [1e100, '1.00e100']]) { assert.strictEqual(fmt(n), down); assert.strictEqual(fmt(n, true), up); }
    },
    'crits pierce the line, normal hits do not'() {
      const p = start('string'), a = put(p, 'walker', 270, 300), b = put(p, 'walker', 272, 200), side = put(p, 'walker', 400, 200);
      rolls(0.99, () => p.hit(a, 10, 0)); assert(a.hp < 1e9 && b.hp === 1e9);
      rolls(0, () => p.hit(a, 10, 0)); assert(b.hp < 1e9 && side.hp === 1e9);
    },
    'a piercing kill that wins the trial leaves the main run alone'() {
      const p = start('string', 20), main = p.S.main, a = put(p, 'boss', 270, 300), b = put(p, 'walker', 270, 200);
      a.gates = []; a.hp = 1; p.S.boss = a;
      rolls(0, () => p.hit(a, 10, 0)); assert(p.won('string') && !p.S.trial && b.dead && p.S.kills === main.kills);
    },
    'giants come one at a time, then wait for a choice'() {
      const p = start('giants');
      for (let i = 0; i < 100; i++) p.step(DT);
      assert.strictEqual(p.S.enemies.length, 1);
      p.clearArena(); p.S.enemies = [];
      const e = p.spawnEnemy('brute');   // a fresh one: the hero may already have hit the first
      p.S.hp = 1e9; p.hit(e, 1e9, 0); assert(!e.dead && e.immune, 'the first hit starts a charge, whatever the damage');
      for (let i = 0; i < 200 && e.immune; i++) p.step(DT);
      assert(!e.immune && !e.dead);
      const hp = p.S.hp = 40;
      e.hp = 1; p.hit(e, 1e3, 0); assert(p.S.wait.gold > 0);
      p.step(1); assert.strictEqual(p.S.hp, hp, 'waiting must not heal');
      const gold = p.S.gold; p.choose('gold'); assert(p.S.gold > gold && !p.S.wait);
      p.S.wait = { gold: 5 }; p.choose('heal'); assert(p.S.hp > hp);
      p.S.wait = { gold: 5 }; p.endTrial(false); assert(!p.S.wait, 'giving up clears the choice');
    },
    'stampede shop is open only between waves, and savings grow'() {
      const p = start('stampede'); p.S.gold = 100;
      assert(p.S.wait.wave && p.canBuy('dmg'));
      p.choose('wave'); assert(!p.canBuy('dmg') && Math.abs(p.S.gold - 100 * (1 + T.stampede.interest)) < 1e-6);
      for (let i = 0; i < 400; i++) { p.S.hp = 1e9; p.S.enemies.forEach((e) => { e.hp = e.maxHp = 1e9; }); p.step(DT); }
      assert(p.S.sent <= p.killsNeeded());
      for (const e of [...p.S.enemies]) { e.hp = 1; p.hit(e, 1e3, 0); }
      while (p.S.stage === 1) { p.step(DT); p.S.enemies.forEach((e) => { e.hp = 1; }); }
      assert(p.S.stage === 2 && p.S.wait.wave);
    },
    'close kills please the silent crowd more, crits do not'() {
      const gain = (y) => { const p = start('silent'), e = put(p, 'walker', 270, y), h = p.S.hype; e.hp = 1; rolls(0, () => p.hit(e, 10, 0)); return p.S.hype - h; };
      for (const [y, want] of [[450, T.silent.closeHype], [100, T.silent.farHype]]) assert(Math.abs(gain(y) - want) < 1e-6);
    },
    'a carrier takes the hits for those near it'() {
      const p = start('shields'), c = put(p, 'walker', 270, 300, true), e = put(p, 'walker', 270, 250, false), far = put(p, 'walker', 40, 40, false), n = c.shield;
      p.hit(e, 10, 0); assert(e.hp === 1e9 && c.shield === n - 1);
      p.hit(far, 10, 0); assert(far.hp < 1e9);
      c.shield = 0; p.hit(e, 10, 0); assert(e.hp < 1e9);
    },
    'the lines point at the hero'() {
      const p = start('shields'); p.S.spawnT = 0; p.spawn(DT);
      const [a, ...rest] = p.S.enemies; assert(a.shield && rest.length === 3 && rest.every((e) => !e.shield));
      assert(rest.every((e) => e.y < a.y));
    },
    'attack speed is worth the same at any frame rate and level'() {
      for (const fps of [20, 30, 60, 144]) for (const lv of [0, 40, 108, 200]) {
        const p = newGame(), e = put(p, 'walker', 270, 400); p.S.lv.spd = lv;
        let arrows = 0, hits = 0; p.fire_bow = (w, t, dmg, n) => { arrows++; hits += dmg / p.stat('dmg'); assert(Math.abs(n - dmg / p.stat('dmg')) < 1e-9); };
        for (let i = 0; i < 20 * fps; i++) p.attack(1 / fps);
        const want = 20 * CFG.weapons.bow.rate * p.stat('spd');
        assert(Math.abs(hits / want - 1) < 0.03, fps + ' fps, level ' + lv + ': ' + hits + ' of ' + want); assert(arrows <= 20 * CFG.weapons.bow.maxRate + 1);
      }
    },
    'one strong arrow breaks as much shield as the hits it stands for'() {
      const p = start('shields'), c = put(p, 'walker', 270, 300, true), n = c.shield;
      p.hit(c, 10, 0, false, undefined, 2.5); assert.strictEqual(c.shield, n - 2.5);
      p.hit(c, 10, 0, false, undefined, 99); assert.strictEqual(c.shield, 0);
    },
    'auto-buy buys one upgrade per interval, the cheapest first, and never when off'() {
      const p = newGame(), S = p.S, E = CFG.trials.autoEvery, total = () => Object.values(S.lv).reduce((a, b) => a + b);
      for (const k in T) S.done[k] = true;
      S.gold = 1e9;
      for (let i = 0; i < (E * 5 - 1) / DT; i++) p.autoBuy(DT);
      assert.strictEqual(total(), 5);
      for (const k in S.lv) S.auto[k] = 'OFF';
      S.auto.regen = 'HIGH'; for (let i = 0; i < E * 3 / DT; i++) p.autoBuy(DT);
      assert(S.lv.regen >= 3 && total() <= 9);
      Object.assign(S.lv, { dmg: 9, hp: 0 }); Object.assign(S.auto, { regen: 'OFF', dmg: 'ON', hp: 'ON' });
      assert.strictEqual(p.autoPick(), 'hp');
      S.lv.hp = 20; assert.strictEqual(p.autoPick(), 'dmg');
      S.gold = 0; for (let i = 0; i < 100 / DT; i++) p.autoBuy(DT);
      const was = total(); S.gold = 1e9; p.autoBuy(DT); assert.strictEqual(total(), was + 1, 'waiting without gold must not save up purchases');
    },
    'auto-buy only covers upgrades whose trial is won; an old save keeps its off switch'() {
      const get = localStorage.getItem;
      localStorage.getItem = () => JSON.stringify({ best: 60, stage: 60, done: { string: false, giants: true } });
      try { const p = newGame(); assert.deepStrictEqual(p.autos().sort(), ['hp', 'regen']); p.switchAuto('critC'); assert(p.autos().includes('critC')); } finally { localStorage.getItem = get; }
    },
    'the Hydra grows heads, is safe behind them, and pays once'() {
      const p = newGame(), S = p.S, H = CFG.hydra;
      Object.assign(S, { stage: H.stage, best: H.stage, glory: 235, hp: 1e9 }); S.lv.hp = 200;
      const b = S.boss = p.spawnEnemy('boss'); b.y = 200;
      const heads = () => S.enemies.filter((e) => e.type === 'head' && !e.dead);
      for (const n of H.heads) {
        p.hit(b, 1e12, 0); assert(b.immune && !b.dead); assert.strictEqual(heads().length, n);
        const hp = b.hp; p.hit(b, 1e12, 0); assert.strictEqual(b.hp, hp);
        assert.strictEqual(p.closest(1e4).type, 'head');
        S.hp = p.stat('hp'); const full = S.hp; for (let i = 0; i < (H.every + 0.2) / DT; i++) p.moveEnemies(DT); assert(S.hp < full, 'heads bite from a distance');
        for (const h of heads()) p.hit(h, 1e12, 0);
        p.moveEnemies(DT); assert(!b.immune);
      }
      p.hit(b, 1e12, 0); assert(b.dead && S.stage === H.stage + 1);
      assert(S.glory >= 235 + H.glory && S.glory >= CFG.rome.b.mars.glory);
      S.stage = H.stage; assert(!p.isHydra(), 'a normal boss afterwards');
    },
    'the Hydra stays out of trials and later saves'() {
      const p = start('silent', CFG.hydra.stage); assert(!p.isHydra());
      const q = newGame(); q.S.best = 100; q.S.stage = CFG.hydra.stage; assert(!q.isHydra());
    },
    'shields are extra HP, start after stage 100 and stay out of trials'() {
      const A = CFG.armor, frac = (p, type) => { let n = 0, s = 0; for (let i = 0; i < 600; i++) { const e = p.spawnEnemy(type); if (e.shield > 0) { n++; s = e.shield / e.maxHp; } } return [n / 600, s]; };
      const p = newGame(); for (const stage of [1, 100]) { p.S.stage = stage; assert.strictEqual(frac(p, 'walker')[0], 0); }
      for (const t of A.tiers) { p.S.stage = t.from; const [n, s] = frac(p, 'brute'); assert(Math.abs(n - A.chance) < 0.1 && Math.abs(s - t.share) < 1e-9); }
      assert.strictEqual(A.tiers[0].from, 101);
      assert.strictEqual(frac(start('giants', 20), 'brute')[0], 0);
    },
    'damage goes through the shield first, the rest hits the enemy, and breaking it knocks them back'() {
      const p = newGame(), e = put(p, 'walker', 270, 200); e.armor = true; e.shield = e.shieldMax = 100;
      rolls(0.5, () => p.hit(e, 60, 4)); assert(Math.abs(e.shield - 40) < 1e-9 && e.hp === 1e9 && !e.kb, 'no knockback behind a shield');
      rolls(0.5, () => p.hit(e, 60, 4)); assert(e.shield === 0 && Math.abs(1e9 - e.hp - 20) < 1e-3 && e.kb >= CFG.armor.knock);
    },
    'everyone walks in through a gate, reaches the hero, and bosses use the top gate'() {
      const p = newGame(), S = p.S, A = CFG.arena; S.lv.hp = 300; S.hp = p.stat('hp'); p.attack = () => {};
      for (let i = 0; i < 60; i++) { const e = p.spawnEnemy('walker'), a = Math.atan2((e.y - A.y) / A.ry, (e.x - A.x) / A.r) * 180 / Math.PI; assert(!p.inside(e) && A.gates.some((g) => Math.abs(g - a) < 5), 'came from ' + a); }
      S.enemies = S.enemies.slice(0, 5);
      const b = p.spawnEnemy('boss'); assert(b.x === A.x && b.y < A.y - A.ry);
      for (let i = 0; i < 25 / DT; i++) p.moveEnemies(DT);
      for (const e of S.enemies) assert(p.inside(e) && Math.hypot(e.x - CFG.hero.x, e.y - CFG.hero.y) < 130, Math.round(e.x) + ',' + Math.round(e.y));
    },
    'nobody is shot, bitten or knocked outside the arena'() {
      const p = newGame(), S = p.S, A = CFG.arena, e = p.spawnEnemy('runner'); assert.strictEqual(p.closest(1e4), null);
      Object.assign(e, { x: 270, y: 60, kb: 5000 }); for (let i = 0; i < 40; i++) p.moveEnemies(DT);
      assert(p.inside(e, e.r + 1));
    },
    'enemies do not stand inside each other'() {
      const p = newGame(), S = p.S; S.lv.hp = 300; S.hp = p.stat('hp');
      for (let i = 0; i < 10; i++) put(p, 'walker', 270, 200);
      for (let i = 0; i < 12 / DT; i++) p.moveEnemies(DT);
      let near = 1e9; S.enemies.forEach((a, i) => S.enemies.slice(i + 1).forEach((b) => { near = Math.min(near, Math.hypot(a.x - b.x, a.y - b.y)); }));
      assert(near > 18, 'closest pair ' + near);
      assert(S.enemies.filter((e) => e.near).length >= 5, 'enough of them reach the hero');
    },
    'every Hydra head grows within reach of the bow'() {
      for (const y of [80, 200, 340]) { const p = newGame(), S = p.S; S.stage = S.best = CFG.hydra.stage; const b = S.boss = p.spawnEnemy('boss'); Object.assign(b, { x: 270, y });
        p.growHeads(b, 4); for (const h of S.enemies) if (h.type === 'head') assert(Math.hypot(h.x - CFG.hero.x, h.y - CFG.hero.y) - h.r <= CFG.weapons.bow.range); }
    },
    'every trial loss names a killer and a hint'() {
      for (const k in T) { const p = start(k), e = put(p, 'walker', 0, 0); assert(p.whyDied(e).includes(T[k].hint)); }
    },
    'rewards: every upgrade is automated once, the push belongs to the silent crowd'() {
      const p = newGame(); for (const k in T) p.S.done[k] = true;
      assert.deepStrictEqual(p.autos().sort(), Object.keys(p.S.lv).sort());
      p.S.done = { giants: true }; p.heroDps = () => 1e9; assert.strictEqual(p.pushAway(600), null);
      p.S.done = { silent: false }; assert(p.pushAway(1200));
    },
    'the boss waits until the arena is empty'() {
      const p = newGame(), S = p.S; S.stage = 20; S.best = 30; S.lv.hp = 200; S.hp = p.stat('hp');
      const e = put(p, 'walker', 270, 100); p.attack = p.teamTick = () => {}; p.enterStage();
      for (let i = 0; i < 5 / DT; i++) p.step(DT);
      assert(!S.boss, 'an enemy is still alive');
      e.dead = true; for (let i = 0; i < (CFG.stage.bossDelay + 0.2) / DT; i++) p.step(DT);
      assert(S.boss);
    },
    'after a charge the boss goes back to where he dashed from'() {
      for (const y of [120, 355]) {   // far away, and right next to the hero
        const p = newGame(), S = p.S; S.stage = 20; S.best = 30; S.lv.hp = 200; S.hp = p.stat('hp');
        const b = put(p, 'boss', 200, y); b.gates = [1]; p.hit(b, 1, 0); assert(b.immune);
        const full = S.hp; let n = 0; while (S.hp === full && n++ < 10 / DT) p.moveEnemies(DT);
        assert(S.hp < full && !b.immune); n = 0;
        do p.moveEnemies(DT); while (b.back && n++ < 5 / DT);
        assert(Math.hypot(b.x - 200, b.y - y) < 8, Math.round(b.x) + ',' + Math.round(b.y)); assert(n < 1.5 / DT);
        const d = b.y; if (y < 200) { p.moveEnemies(DT); assert(b.y > d, 'and walks in again'); }
      }
    },
    'time away: the hero fights a short real fight, never more than its share'() {
      const p = newGame(), S = p.S, P = CFG.trials.push; let t = 0;
      S.done = { silent: true }; S.t = 50; S.b.farm = 5;
      p.step = function (dt) { t += dt; return Play.prototype.step.call(this, dt); };
      const run = (s) => { t = 0; assert(p.pushAway(s)); return t; }, res = JSON.stringify(S.res);
      assert(Math.abs(run(1200) - 1200 * P.share) <= P.tick);
      assert(Math.abs(run(7200) - P.maxS) < 1e-6 && Math.abs(run(28800) - P.maxS) < 1e-6);
      assert.strictEqual(JSON.stringify(S.res), res, 'Rome is paid separately');
      assert(S.t === 50 && S.deaths === 0 && S.critT <= S.t && !S.boss && S.enemies.every((e) => e.dead));
      S.trial = 'giants'; assert.strictEqual(p.pushAway(7200), null);
    },
    'time away: short absences add up instead of paying each time or never'() {
      const p = newGame(), S = p.S, P = CFG.trials.push; let t = 0;
      S.done = { silent: true }; S.enemies = [{ dead: false, body: NO_DRAW.add, bar: NO_DRAW.add }];
      p.step = function (dt) { t += dt; return Play.prototype.step.call(this, dt); };
      assert.strictEqual(p.pushAway(20), null); assert(t === 0 && S.enemies.length === 1 && !S.enemies[0].dead, 'the live fight goes on');
      for (let i = 1; i < 180; i++) p.pushAway(20);
      assert(Math.abs(t + S.owed - 3600 * P.share) < 1, 'fought ' + t);
      assert(p.saveData().owed === S.owed);
    },
    'time away: a hero who would die does not climb'() {
      const p = newGame(), S = p.S;
      S.done = { silent: true }; S.stage = S.best = 100; S.lv.dmg = 90; S.lv.spd = 70; S.team = { net: 1, shield: 1, wolf: 0 };
      let died = 0; p.die = function (e) { died++; return Play.prototype.die.call(this, e); };
      p.pushAway(7200); assert(S.best <= 101 && died > 0, 'reached ' + S.best + ', died ' + died);
    },
    'Rome works for 8 hours while away'() {
      const p = newGame(); let s; p.away = (x) => { s = x; };
      p.lastSeen = Date.now() - 5 * 3600e3; p.applyAway(); assert(Math.abs(s - 5 * 3600) < 5);
      p.lastSeen = Date.now() - 48 * 3600e3; p.applyAway(); assert.strictEqual(s, 8 * 3600);
    },
    'reloading in a trial keeps your wounds'() {
      const p = start('giants'); p.S.hp = 12;
      const saved = JSON.stringify(p.saveData()), get = localStorage.getItem;
      localStorage.getItem = () => saved;
      try { assert.strictEqual(newGame().S.hp, 12); } finally { localStorage.getItem = get; }
    },
  };
  let bad = 0;
  for (const [name, f] of Object.entries(tests)) try { f(); console.log('ok    ' + name); } catch (e) { bad++; console.log('FAIL  ' + name + '\n' + e.stack.split('\n').slice(0, 4).join('\n')); }
  process.exitCode = bad ? 1 : 0;
}
