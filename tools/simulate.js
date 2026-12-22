// Balance simulator: plays the real game.js logic with drawing stubbed out. Needs only Node.
//   node tools/simulate.js pace                    how long stage 200 takes, with trials
//   node tools/simulate.js pace --no-trials        the same without trials
//   node tools/simulate.js trials [name,name]      win rate per trial, by Rome strength and spending habit
//   node tools/simulate.js check                   quick tests of the trial rules
// Try a change without editing the game:  --set "C.stage.hpGrowth = 1.14"   (C is CFG)
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), mode = args[0];
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
if (!['pace', 'trials', 'check'].includes(mode)) {
  console.log('Usage: node tools/simulate.js pace [--no-trials] | trials [name,name] | check   [--set "C.stage.hpGrowth = 1.14"]');
  process.exit(1);
}

// ---------- load the game without a browser ----------
global.Phaser = { Scene: class {}, Game: class {}, Scale: {} };
global.location = { search: '' };
global.localStorage = { getItem: () => null, setItem() {} };
(0, eval)(fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8') + ';Object.assign(globalThis, { Play, CFG, BK, UP_BY });');
if (opt('--set')) new Function('C', opt('--set'))(CFG);

const shape = new Proxy({}, { get: (o, k) => (k === 'scale' ? 1 : () => shape), set: () => true });   // swallows every drawing call
for (const f of ['refresh', 'refreshRome', 'refreshTrials', 'banner', 'cheer', 'number', 'dmgNumber', 'tip', 'burst', 'shake', 'drawBuilding', 'drawTeam', 'drawShield', 'saveGame']) Play.prototype[f] = () => {};
Play.prototype.coin = function (x, y, amount) { this.S.gold += amount; };
Play.prototype.fire_bow = function (w, target, dmg, n) { this.hit(target, dmg, w.knock, false, undefined, n); };
// the rules half of crowdTick in game.js: keep the two in step
Play.prototype.crowdTick = function (dt) {
  const S = this.S, H = CFG.hype;
  if (this.isBossStage()) S.streakT = H.streakWindow * 2;
  else if ((S.streakT -= dt) <= 0) S.streak = 0;
  if (S.roar > 0) { if ((S.roar -= dt) <= 0) S.hype = H.roarDropTo; }
  else if (!this.rule().drain && (S.hypeIdle += dt) > H.grace) S.hype = Math.max(0, S.hype - H.decay * dt);
  S.tier = this.hypeTier();
};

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
  p.add = p.tweens = p.time = p.world = p.heroBody = p.gloryTxt = shape;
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

// Plays to stage 200: 10-minute sessions with 2 hours away in between. A failed trial is retried 10 stages later.
function playThrough(doTrials) {
  const p = newGame(), S = p.S, log = [], rome = {}, trials = {}, retryAt = {};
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
    if (every(n, 600)) { p.produce(7200 * CFG.save.offlineRate); p.pushAway(7200); }
    while (best() >= next) {
      rome[next] = { ...S.b };
      log.push({ stage: next, minutes: Math.round(S.t / 60), deaths: (S.main || S).deaths, glory: Math.round(S.glory), roars: S.roars });
      next += 10;
    }
  }
  return { log, rome, trials };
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
        const p = newGame(), e = put(p, 'walker', 270, 300); p.S.lv.spd = lv;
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
    'every trial loss names a killer and a hint'() {
      for (const k in T) { const p = start(k), e = put(p, 'walker', 0, 0); assert(p.whyDied(e).includes(T[k].hint)); }
    },
    'rewards: every upgrade is automated once, the push belongs to the silent crowd'() {
      const p = newGame(); for (const k in T) p.S.done[k] = true;
      assert.deepStrictEqual(p.autos().sort(), Object.keys(p.S.lv).sort());
      p.S.done = { giants: true }; p.heroDps = () => 1e9; assert.strictEqual(p.pushAway(600), null);
      p.S.done = { silent: false }; assert(p.pushAway(600));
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
