// Balance simulator: plays the real game.js logic with drawing stubbed out. Needs only Node.
//   node tools/simulate.js pace                    how long stage 200 takes, with trials
//   node tools/simulate.js pace --no-trials        the same without trials
//   node tools/simulate.js trials [name,name]      win rate per trial, by Rome strength and spending habit
// Try a change without editing the game:  --set "C.stage.hpGrowth = 1.14"   (C is CFG)
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), mode = args[0];
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
if (mode !== 'pace' && mode !== 'trials') {
  console.log('Usage: node tools/simulate.js pace [--no-trials] | trials [name,name]   [--set "C.stage.hpGrowth = 1.14"]');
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
Play.prototype.fire_bow = function (w, target, dmg) { this.hit(target, dmg, w.knock); };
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

function newGame() {
  const p = new Play();
  p.add = p.tweens = p.time = p.world = p.heroBody = p.gloryTxt = shape;
  p.allyCd = { net: 1, shield: 1, wolf: 1 };
  p.init();
  return p;
}

function spend(p, weights) {
  const S = p.S, want = (k) => p.cost(k) / (weights[k] || 1);
  for (let i = 0; i < 5; i++) {
    const k = Object.keys(S.lv).filter((x) => !p.banned(x) && UP_BY[x].val(S.lv[x] + 1) !== UP_BY[x].val(S.lv[x])).sort((a, b) => want(a) - want(b))[0];
    if (!k || S.gold < p.cost(k)) return;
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
    if (every(n, 1)) spend(p, S.trial ? HABITS.mix : HABITS.even);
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

function tryTrial(name, rome, weights) {
  const p = newGame(), S = p.S;
  S.b = { ...rome };
  S.best = 200;
  p.startTrial(name);
  let at = 1;
  for (let n = 1; S.trial && n < 3600 / DT; n++) {
    p.step(DT);
    p.crowdTick(DT);
    if (S.trial) { at = S.stage; if (every(n, 0.5)) spend(p, weights); }
  }
  return { won: p.won(name), at };
}

if (mode === 'pace') {
  const r = playThrough(!args.includes('--no-trials'));
  console.table(r.log);
  if (Object.keys(r.trials).length) console.log('Trials, by best stage at the time:', r.trials);
} else {
  const names = args[1] && !args[1].startsWith('--') ? args[1].split(',') : Object.keys(CFG.trials.t), RUNS = 8;
  const { rome } = playThrough(false);
  for (const name of names) {
    const t = CFG.trials.t[name], table = {};
    if (!t) { console.error('No trial called "' + name + '". Try: ' + Object.keys(CFG.trials.t).join(', ')); process.exit(1); }
    for (const at of [t.at, t.at + 10, t.at + 20, t.at + 40, t.at + 70]) {
      const st = Math.ceil(at / 10) * 10, row = table['Rome at stage ' + st] = {};
      for (const h in HABITS) {
        const runs = Array.from({ length: RUNS }, () => tryTrial(name, rome[st], HABITS[h])), wins = runs.filter((x) => x.won).length;
        row[h] = Math.round(wins / RUNS * 100) + '%' + (wins < RUNS ? ' (reaches ' + Math.round(runs.reduce((a, x) => a + x.at, 0) / RUNS) + ')' : '');
      }
    }
    console.log('\n' + t.name + ': beat stage ' + t.goal + '. Wins by spending habit');
    console.table(table);
  }
}
