# Idle TD: which game-loop hook?

QUESTION:   Which one hook makes the base loop worth coming back to?
CORE VERB:  Spend gold on the right upgrade (and pick a weapon) while the hero auto-fights.
THROWAWAY:  yes. Four separate copies, no shared code. Tuning is the CFG object at the top of each game.js.

| Variant   | Question | Keep if | Kill if |
|-----------|----------|---------|---------|
| /base/    | Is the plain loop fun for 5-10 min? | you play past the first boss unasked | you stop watching the arena |
| /crowd/   | Does hype make you let the swarm get close on purpose? | you switch weapon or hold off HP to chase x3 gold | hype fills by itself and you ignore the bar |
| /city/    | Is a second, visible gold sink satisfying? | you hesitate between HERO and CITY, and look at the strip | it feels like four more upgrade buttons |
| /labours/ | Do rule twists beat a big HP boss? | you change weapon or save gold because of the rule | you play every Labour the same way |

RESULT:     2026-12-19 provisional: built and run by script only; needs your playtest.

# Round 2: which meta loop? (2026-12-19, all built on /crowd/)

QUESTION:   Which loop makes you want to open the game again after 10-15 minutes?

| Variant   | Question | Keep if | Kill if |
|-----------|----------|---------|---------|
| /patrons/ | Do contracts change how you play a run? | you pick a contract for its patron or twist and start another Games at once | you always take the same one, or forget it mid-run |
| /ludus/   | Do you care about a roster? | you swap before you have to, and have a favourite | you let auto-swap do everything |
| /rome/    | Do the two economies pull on each other? | you push the arena for Glory to unlock a building | you only ever look at one tab |

RESULT:     2026-12-19 playtest: /rome/ is the favourite ("loved rome the most, great potential"). What made it work, and the fate of /patrons/ and /ludus/, not yet stated.
Round 2 feedback: reached stage 50, fun. Liked new buildings and filling the crowd bar. Vague building text, Zeus too early, wants bow only at start, collecting not satisfying yet. Wants few systems, so the game can be polished.

# Round 3: /rome2/ (2026-12-19, copy of /rome/, no new systems)

QUESTION:   Do earned weapons and a better homecoming make Rome stronger without adding a system?
KEEP IF:    you look forward to the spear, sword and Zeus, and after COLLECT you go straight to spending.
KILL IF:    bow-only feels slow, or you still tap COLLECT without reading it.
RESULT:     provisional: built and run by script only; needs your playtest.
Round 3 feedback: Zeus, spear and sword out for now (they return with a later special-attacks feature). Early Glory too fast, Rome should start slow and scale, resources need more uses, crit cap reached too soon.

# Round 4: /rome3/ (2026-12-19, bar: first rebirth around stage 200 in 2-3 days)

QUESTION:   Does a slow-starting Rome with nine buildings keep pulling you towards stage 200?
KEEP IF:    you always have a next building or doubling you want, and Glory feels earned.
KILL IF:    bow-only gets dull, or Rome feels like a second list of the same buttons.
RESULT:     provisional: simulated and run by script only; needs your playtest.

# Next: /rome4/ (agreed direction, not built; waiting for the /rome3/ playtest)

- Walls at stages 50, 100, 150 that nudge you into a break; coming back gives a burst. Wall bosses: Hydra, Birds, Hind (proposed).
- User: more enemy variety, and shields that take a few hits to break whatever the damage, starting at certain breakpoints.
- User: a very slight slowdown just before each big breakpoint, so the breakpoint feels more rewarding.

/rome3/ playtest, 2026-12-19: 30 minutes, reached stage 70 (simulator predicted 75 at 32 min). Stages 1-50 "okay".
- Fixed in /rome3/: purple enemies now rarer and tankier; bosses and purple enemies can no longer be knocked back out of bow range.
- Open, the main problem: "Just seeing one attack get faster and stronger for 3 hours isnt very fun or engaging". Needs something more fun until stage 200.
- User's vision: gladiator pits; the crowd reacts; if you are too strong, the organizers send more chaos and harder fights. Glory is the main resource: shows progress, unlocks systems and purchases, and is lost on rebirth, which opens new ways to grow. Bow only at the start, no Zeus at the start.

# Round 5 (2026-12-19): /organizers/, /verdict/, /pit/, all on /rome3/

Bow evolutions rejected: "turns the game into sort of archer io style, and very generic". User wants several builds exploring different directions.

QUESTION:   Which one makes the fight itself worth watching for 3 hours?

| Variant       | Question | Keep if | Kill if |
|---------------|----------|---------|---------|
| /organizers/  | Is choosing a harder fight exciting? | you accept dares before you are sure you can win | you always press the same button |
| /verdict/     | Do you care who you spare? | you hesitate between an ally and Glory | one answer is always right |
| /pit/         | Is tapping traps fun without feeling like work? | you wait for a bigger catch | you stop tapping after 10 minutes |
| /trials/      | Are challenge runs worth it for automation? (user idea, after Antimatter Dimensions) | you start one as soon as it opens, and enjoy the reward afterwards | replaying early stages feels like a chore |

RESULT:     provisional: simulated and run by script only; needs your playtest.

Round 5 feedback, 2026-12-19: "really loved the trials idea". Wanted: failing a trial throws you out; each trial has its own tuned enemies; the challenge is choosing when to go in (enough Rome?) and how to spend limited gold; strong Rome can brute-force, but not always. From The Verdict: at milestones choose 1 of 3 side warriors, helpful but not too powerful.

# Round 6: /rome4/ = /rome3/ + trials + side warriors

QUESTION:   Do trials feel like a puzzle worth planning for?
KEEP IF:    after failing you change your spending or go back to build Rome, then try again.
KILL IF:    you fail without knowing why, or win first time every time.
RESULT:     provisional: simulated and run by script only; needs your playtest.

Round 6 feedback, 2026-12-20: deaths are fine, they only cost a few stages. Streak pop-ups were far too big and frequent (now a small label in the crowd bar). Rome must keep scaling, but not uncontrollably at first; it scales much harder once more systems exist. Each trial should feel unique and special (ideas proposed, none chosen).

UI pass, 2026-12-20: panel grows on tall phones, hold to buy, MENU button with settings and test tools, merged damage numbers, defeat reasons, one-time tips. No balance changes.

Unique trials, 2026-12-20: GLASS GLADIATOR now has three hearts (any hit costs one, HP and regen stay sealed); SILENT CROWD has a crowd bar that drains and loses the trial at zero. Tuned by simulator, needs a playtest. Ideas not built yet: Broken String piercing arrows, Giants one at a time with a gold-or-heal choice, Stampede waves with breaks, Shield Wall carriers protecting those behind.

Open ideas from the user, 2026-12-20 (undecided): bosses are walking bullet sponges with no real risk, maybe faster or more dangerous; enemies with dynamic movement; arrows that can miss instead of always hitting.

Boss charge, 2026-12-20: bosses stop, flash, then dash in for a triple hit and bounce back; dealing 8% of their HP during the flash staggers them (CFG.boss). Simulator: boss deaths did not rise (about 5 of 70 with or without it, even with 2-3x boss HP), because the hero usually arrives at a boss overpowered after dying on the stages before it. Making bosses a real risk needs a bigger change. index.html now loads game.js with the time in its address, so browsers stop showing an old copy.

Boss charge v2, 2026-12-20 (user idea: immunity at thresholds): the timed charge never fired in real play. Now at 70% and 35% HP the boss can't be hurt, flashes 1 s, dashes in for 6 normal boss hits and bounces back (CFG.boss). No stagger. Off in Glass Gladiator (two sure hits per boss would cost 4 of 3 hearts); a trial's enemy damage multiplier does not apply to charges. Simulator: boss-stage deaths went from about 5 to 11 of 74 for balanced spending and 38 of 92 for damage-only, stage 200 at about 150 min. Needs a playtest.

Playtest feedback, 2026-12-22: the boss charge makes bosses much scarier, but it is the only scary thing about them. User decisions: make every trial unique, starting from the strategy we want players to use, with enemy stats buffed to fit; trial rewards go from worst to best automation, the hardest giving the best; sound before rebirth; no special attacks before rebirth for now, to keep things to add after it.

Boss rage, 2026-12-22: bosses walk and hit faster as they lose HP, up to 2.5x (CFG.boss.rage). Simulator: about the same boss deaths with it off, at 1.5 or at 3 (7-10 per run), so it adds feeling, not real danger. Trial difficulty stayed close. Boss fights at stages 50-140 last 12-22 s and mostly end with over half HP left. Needs a playtest.

Unique trials built, 2026-12-22 (docs/superpowers/specs/2026-12-22-unique-trials-design.md). Each has one intended strategy, its own rule, a hint after a loss, and rewards from worst to best. Added while tuning, because numbers alone did not favour the strategy: Broken String has weak normal hits and cheap crits; every giant charges you once; the silent crowd also cheers when you are hit; Shield Wall enemies stay fragile so extra damage is wasted; boss charge strength is set per trial.
Simulator, first Rome stage where a strategy usually wins: crits 40 (others 40-60), tank 50, offence 60, plan 80 (tank, crit and speed 100), tank 80 (without HP 100-110), attack speed 100 (others 110+). Known gaps: balanced spending still keeps up in Giants, Stampede and Silent Crowd, since it buys HP too; pure damage never wins Giants and rarely Silent Crowd or Stampede, even with a much stronger Rome. Stage 200 at about 130 min. Needs a playtest.
Next: wall bosses (Hydra 50, Birds 100, Hind 150) and shielded enemies for stages 60-150, then sound, then rebirth.

Attack speed fix, 2026-12-22: the hero fired at most once per screen update, so speed was lost (stage 150 save: 20 of 24 shots a second at 60 fps, 15 at 30 fps). Now at most 10 arrows a second (CFG.weapons.bow.maxRate); extra speed makes each arrow count as more hits, also against shields. Same strength at any frame rate. Shield Wall retuned (shield 8, +0.6 per stage, hp 0.2). Stage 200 at about 110 min active, 11 sessions of 10 min.
User decisions: no softening for slow buyers. Judge pace in days and sessions, not only active minutes. Wants pacing close to Antimatter Dimensions (AD) in some aspects.

Compared with AD (antimatterdimensions.wiki.gg; player times come from guides, not the wiki): AD's first Infinity takes hours to a few days, later ones have goals of 2 h, 10 min, 1 min and 250 ms. Our runs can't shrink like that: even with endless power stage 200 takes about 29 min, 25 of them waiting for enemies to appear. Rebirth needs a way to skip or speed up early stages. Stat boosts stay controllable: in 120 min, x10 on Rome, gold or damage adds about 50-60 stages (measured before the attack speed fix).

User decisions, 2026-12-22: no rebirth work until the remaining issues, UI, art and sound are done. Add new elements slowly, never many at once.
Rebirth ideas for later, user: upgrades that each remove a fixed number of enemies per stage; faster enemies, so they reach the hero sooner. These only speed up stages; making the hero stronger is separate. The 29-minute minimum above only holds for today's rules, not for what rebirth may add.
Note for then: most of that minimum is the gap between enemies appearing, so fewer enemies cuts it directly, while faster walking needs a shorter gap too.
