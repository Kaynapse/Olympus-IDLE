# Olympus Idle: design document

First draft. The live version, with more detail, is in Codecks (project OlympusIDLE): each `##` is a deck, each `###` is a card.
Numbers are from `CFG` in `game.js` on 2026-12-22. Pacing comes from the simulator, not from real players.

Labels: **Built** = in the game. **Decided** = agreed, not built. **Idea** = noted, not agreed. **Open** = needs an answer.

## 1. Vision

### Game in one minute
- **Built**
- An idle arena game set in the gladiator world.
- One hero with a bow fights on his own at the bottom of the screen.
- You spend gold on the right upgrade.
- The crowd rewards exciting fights with more gold.
- Glory from the arena unlocks buildings in Rome.
- Rome makes the hero stronger, so he gets further.
- Stage 200 is the first big goal.
- Plays on a phone in the browser, held upright.

### Design rules
- **Decided**
- The first run should be hard. Rebirth is what makes it easier.
- No hand-holding. Players should sense what is ahead.
- Few systems, each one polished.
- Add new things slowly, never many at once.
- Don't soften the game for slow buyers.
- Not everything has to arrive before rebirth.
- Judge pace in days and sessions, not only minutes.

### Inspiration
- Antimatter Dimensions: challenge runs that reward automation, and parts of its pacing.
- Gladiator pits: the crowd reacts to how you fight.
- Rejected: arrow evolutions. They felt generic, like an archer.io game.

## 2. Core loop

### The loop
- **Built**
- Hero kills enemies and earns gold.
- Gold buys hero upgrades.
- New stages and crowd roars earn Glory.
- Glory unlocks buildings. Rome's resources pay for them.
- Buildings boost the hero.
- Trials give automation, so there is less to tap.

### Stages
- **Built**
- 10 kills clear a stage at first. One more every 10 stages, up to 20.
- Every 10th stage is a boss.
- Per stage: enemy HP +14%, enemy damage +9%, gold +10%.
- HP grows faster than gold, so the hero always hits a wall in the end.
- Dying costs 2 stages. Nothing else is lost.

### Currencies
- **Built**
- Gold: from kills. Buys hero upgrades.
- Glory: from new stages, bosses and roars. Unlocks buildings. Never spent.
- Grain, stone, denarii: made by Rome. Pay for buildings.

### Time away
- **Built**
- Rome works up to 8 hours at 25% speed.
- The hero also fights while you are away, after you win Silent Crowd.
- 2 hours away = 5 minutes of real fighting. That is the most per absence.
- The game replays that fight with the real rules, so he can die.
- Short absences add up.

## 3. Hero

### Upgrades
- **Built**
- Damage: x1.12 per level.
- Attack Speed: +6% per level.
- Crit Chance: +1% per level, up to 75%.
- Crit Damage: +15% per level.
- Max HP: x1.12 per level.
- Regen: +0.1% of max HP per second per level.
- Most prices grow 15% per level. Crit Chance and Regen grow 25%.

### Bow
- **Built**
- The only weapon at the start.
- At most 10 arrows a second.
- Speed beyond that makes each arrow count as more hits.

### Auto-buy
- **Built**
- Won upgrade by upgrade in the trials.
- Buys one upgrade every 10 seconds.
- Buys the cheapest. Each upgrade can be OFF, LOW, NORMAL or HIGH.
- Spends at most half your gold until every upgrade is automatic.

### Side warriors
- **Built**
- Pick 1 of 3 after stages 20, 60, 110 and 160.
- Picking the same one again levels him up.
- Net Fighter: slows 3 enemies.
- Shield Man: blocks 20% of damage and bashes.
- Beastmaster: his wolf hunts enemies.
- They help, but should never take over. They stay out of trials.

## 4. The crowd

### Crowd bar
- **Built**
- Fills from kill streaks, close kills, crits and hurting bosses.
- Kills inside the red ring excite the crowd more.
- Drains when nothing exciting happens.
- A fuller bar pays more gold, up to x3.
- The Colosseum raises that further.

### Roar
- **Built**
- Happens when the bar is full.
- Lasts 5 seconds. The hero attacks 1.6 times as fast.
- Earns 1 Glory.

## 5. Rome

### How Rome works
- **Built**
- Opens after the stage 10 boss.
- Glory unlocks a building. Resources pay for its levels.
- Every few levels a building needs more Glory.
- Production buildings double at levels 10, 25 and 50.

### Production buildings
- **Built**
- Farm: grain. Open from the start.
- Quarry: stone. Open from the start.
- Mint: denarii. 45 Glory.

### Steady buildings
- **Built**
- Market: +5% gold per level. 70 Glory.
- Baths: +5% max HP per level. 110 Glory.
- Barracks: +3% attack speed per level. 160 Glory.

### Big buildings
- **Built**
- Temple of Mars: x1.25 damage per level. 240 Glory. The Hydra win unlocks it.
- Colosseum: x1.2 gold from a full crowd per level. 520 Glory, about stage 95.
- Triumphal Arch: x1.2 Glory per level. 850 Glory, about stage 115.
- These are the big boosts of the first run.

## 6. Enemies and bosses

### Enemy types
- **Built**
- Fighter: the normal enemy.
- Runner: fast and weak. From stage 4.
- Giant: slow, 7 times the HP, hits hard. From stage 8. Can't be pushed back.

### Shielded enemies
- **Built**
- From stage 101, half of all enemies carry a shield.
- The shield is extra HP, as much as their own.
- All damage counts, crits too. What is left over hits the enemy.
- They can't be pushed back while it holds.
- Breaking it throws them back.
- Always the same look. Not on bosses, not in trials.

### Boss charge
- **Built**
- At 70% and 35% HP the boss can't be hurt.
- He flashes for a second, then dashes in. It hits as hard as 6 normal boss hits.
- Then he goes back to where he dashed from.
- No amount of damage skips a charge.
- He walks and hits faster as he loses HP, up to 2.5 times.
- He only enters once the arena is empty.

### The Hydra (stage 50)
- **Built**
- Replaces the normal boss until beaten once.
- At 75%, 50% and 25% HP it grows 2, 3, then 4 heads.
- Heads bite from a distance. The body is safe until they are dead.
- Win: 100 extra Glory, enough for the Temple of Mars.
- When first built, simulated players needed about 7 tries.

## 7. Trials

### How trials work
- **Built**
- A separate run with one life. Lose and you are out.
- Stage, gold and hero upgrades start over. Rome's bonuses stay.
- Each trial is built around one strategy.
- After a loss you see what killed you and a hint.
- Rewards go from the weakest automation to the strongest.

### Broken String
- **Built.** Opens after stage 30. Beat stage 20.
- Rule: normal hits are weak, crits pierce the whole line.
- Strategy: crits.
- Reward: auto-buys both crit upgrades.

### Giants Only
- **Built.** Opens after stage 40. Beat stage 20.
- Rule: one giant at a time, and each one charges you. After each kill pick gold or healing.
- Strategy: HP and regen.
- Reward: auto-buys HP and regen.

### Glass Gladiator
- **Built.** Opens after stage 50. Beat stage 20.
- Rule: three hearts, many runners. HP and regen are locked.
- Strategy: damage and attack speed.
- Reward: auto-buys attack speed.

### Stampede
- **Built.** Opens after stage 65. Beat stage 25.
- Rule: the shop is only open between waves. Unspent gold grows 25% per wave.
- Strategy: save, and buy for the wave you see coming.
- Reward: auto-buys damage.

### Silent Crowd
- **Built.** Opens after stage 80. Beat stage 30.
- Rule: the crowd bar drains. Empty means you lose. The crowd wants close kills and wounds.
- Strategy: max HP, let enemies come close.
- Reward: the hero fights while you are away.

### Shield Wall
- **Built.** Opens after stage 100. Beat stage 30.
- Rule: shield carriers protect those behind. These shields count hits, not damage.
- Strategy: attack speed.
- Reward: 2 fewer kills per stage.

### Problem: three trials are too easy
- **Open**
- Stampede, Silent Crowd and Shield Wall can be won with almost any strategy.
- Cause: Rome now works 8 hours while you are away.
- Proposed fix: stronger enemies in those three trials.

## 8. Pacing to stage 200

### The curve we want
- **Decided**
- Easy start.
- Slows down until the next upgrade, then speeds up.
- Auto-buy zone: each automation takes weight off your shoulders.
- Slightly faster once every automation is won.
- Slows again until a few bigger boosts.
- Slower, moderate pace to stage 200.

### Where we are
- Simulator, 9 runs, four 10-minute sessions a day.
- Stage 200 after about 138 minutes of play, or 3.5 days. About 59 deaths.
- Stages 10-60: hard, 6-11 minutes per 10 stages.
- Stages 60-110: easier, 2-6 minutes.
- Stages 110-140: very easy, 2-3 minutes.
- Stages 180-200: the steepest part, 16 and 22 minutes.

### Is 110-140 too easy?
- **Open**
- Almost no deaths there. It comes right after the Colosseum and the Arch.
- Stronger shields did not fix it. They mostly slowed 180-200.
- Is it a welcome speed-up, or does it feel empty?

### Showing the goal
- **Built**
- Mount Olympus stands on the horizon with a glowing temple.
- It grows and brightens up to stage 200.
- No text and no progress bar explain it.

## 9. Before rebirth: to do

### Remaining gameplay issues
- **Decided:** solve these first.
- Make the three easy trials hard again.
- Playtest the Hydra, shields, boss charge and time away.
- Decide about stages 110-140.

### Art direction
- **Decided** that it comes before rebirth. Nothing chosen yet.
- Everything on screen is a placeholder shape.
- Style:
- Colors:
- Hero:
- Enemies and bosses:
- Rome:
- Olympus:

### UI
- **Decided** that it comes before rebirth.
- Built: hero, Rome and trials tabs, hold to buy, menu, one-time tips.
- What feels unclear or crowded:
- What should be visible at all times:

### Sound
- **Decided** that it comes before rebirth.
- Arrows, hits and crits:
- Crowd and roar:
- Boss charge and Hydra:
- Rome and collecting:
- Music:

## 10. After stage 200: rebirth

### Rebirth
- **Decided:** first rebirth around stage 200. Not designed yet.
- Glory is lost on rebirth. This opens new ways to grow.
- It should ease the challenges of the first run.
- What exactly resets:
- What you keep:
- What you earn:
- How it is shown, and how Olympus fits in:

### What a second run must solve
- When measured, even an endlessly strong hero needed about 29 minutes to stage 200.
- 25 of those minutes were waiting for enemies to appear.
- So rebirth needs a way to skip or speed up early stages.

### Rebirth upgrades
- **Idea**
- Faster auto-buy.
- Fewer enemies per stage, a fixed number per upgrade.
- Faster enemies, so they reach the hero sooner.
- Longer or faster Rome production while away.
- Longer hero fights while away.
- Which come first, and what they cost:

### Stronger shields
- **Decided:** shields come in tiers, for development only. They always look the same.
- Stronger tiers can wait for after rebirth.
- When each tier starts:
- How strong each tier is:

### Special attacks
- **Decided:** not before rebirth.
- Zeus, spear and sword were in early versions and may return here.
- How you unlock them:
- Tapped or automatic:

## 11. Parked ideas

### More wall bosses
- **Idea:** Birds at stage 100, Hind at stage 150. Off the list for now.

### Livelier fights
- **Idea:** enemies with smarter movement.
- **Idea:** arrows that can miss.
- **Idea:** if you are too strong, the organizers send more chaos.

### Rome in the long run
- **Decided:** Rome keeps scaling, but never out of control early.
- It scales much harder once more systems exist.
- New buildings or uses for resources:

### Tried and dropped
- City, Labours, Patrons, Ludus: early prototypes. Rome was the favourite.
- Organizers and The Pit: other fight experiments. Trials won.
- The Verdict: its idea of choosing an ally became the side warriors.
