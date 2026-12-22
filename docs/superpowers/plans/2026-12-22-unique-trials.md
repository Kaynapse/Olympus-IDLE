# Unique Trials Implementation Plan

**Goal:** six trials with their own rule, intended strategy and reward.
**Architecture:** flags on `CFG.trials.t[k]` read through `rule()`; one shared "waiting for a tap" state `S.wait`; simulator extended with rule checks and strategy comparison.
**Tech stack:** plain JS, Phaser 4.3 (CDN), Node. **Spec:** docs/superpowers/specs/2026-12-22-unique-trials-design.md

**Constraints:** all tuning in `CFG`; no build step, no dependencies; old saves keep working.

**Review focus:** old save with won trials; reload during a choice, wave or fight; giving up during a choice; buying (tap and hold) while the shop is closed; a kill that ends the trial while an arrow is still piercing.

- [x] **1. Rules** (`game.js`): `behind(e)` for piercing, `spawnGroup()`, `guardOf(e)`, `S.wait` + `choose(k)`, wave table with `S.sent`, close/far crowd, `rule().hint` on loss, rewards moved (`pushAway` needs `silent`), HP in the save. Tests: `node tools/simulate.js check`, one assertion or more per rule and per review-focus line.
- [x] **2. Tuning** (`CFG`, `tools/simulate.js`): add `speed` and `plan` habits, run trials in parallel processes, print the first Rome stage where each habit wins at least half. Pass: intended is first in every trial, everyone wins by about +40.
- [x] **3. Screen**: gold/heal and next-wave buttons, closed shop cards, card text fits. Test in Chrome at phone size through real taps.
- [x] **4. Docs**: NOTES.md, README.md.
