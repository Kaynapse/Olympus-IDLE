Game development should always check if using game-dev skills would help the command


## Design rules

### Colour
- Blue = our side only (hero, allies, wolf). Red = enemies and danger. Gold = rewards and the crowd. Pale bronze = enemy shields, sparks, "Broken". The boss bar is red. One exception: the "something new" dot on the scroll seal and its rows is red.
- The hero's HP bar may be red (red = danger). Its missing part stays dark.

### Crowd (signature mechanic)
- The crowd bar is the clearest element in the top HUD; its gold multiplier is the clearest number in it.
- The stands react to hype in visible tiers. ROAR = gold edge glow + stands celebrating, never a red tint over the arena.
- The low-HP edge pulse overrides the ROAR glow on purpose: danger beats celebration.

### Arena readability
- The swarm stays a living clump that pushes into itself: visible overlap, roughly 15-40%, with a small jostle. No ring formations.
- Y-sort fighters by foot position with a stable tie-break (id). All shadows on their own layer under the fighters.
- The hero is always drawn on top with a gold ground ring; allies above enemies.
- Health bars only on damaged enemies, giants (elites) and bosses.
- Text is for information the player can't get elsewhere; feelings are shown with motion, colour and sound. No new arena text without removing one.
- Damage numbers, default "few": killing blows on giants, hydra heads and bosses, and boss damage merged per second. Never for damage the hero takes. Merged per target, fanned out, capped (about 25).
- Announcements share one slot in the upper arena: one at a time, 3 s apart, the more important one wins, the rest is dropped (`RANK` in `view.js`).
- Status is shown by effects, not words. At most one dashed circle style on screen.
- Nothing (coins, glory, popups, tips) flies or sits over panel text. No tips on boss stages or over the gate.

### Typography
- Two fonts for all text, bundled in `fonts/` with their licences. Marcellus: STAGE, section names, row titles, announcements. Barlow Semi Condensed (500/600/700): everything else. No other fonts anywhere, including the arena.
- The art stays pixel art on its 2 px grid. Text is smooth and crisp at the device's real resolution, never blurry or upscaled.
- No text textures made while the game runs: letters come from one atlas, made at start and when the screen size changes. Frame time under about 16 ms at `?jump=120&swarm=14`.
- One type scale in one place, `TYPE` in `view.js`; no ad-hoc sizes. Currency is largest, then header, then row title and body, close in size: the title differs by font, not by being much bigger. Levels and stat lines are small and muted.
- Calm: no heavy outlines on panel text. A thin outline only on labels on moving bars and on text over the arena.
- One number formatter for the whole game, `fmt`: 1,234 > 12.3K > 1.23M > B > T > 1.23e15 (scientific from there on). Three significant digits, uppercase K M B T. What you have rounds down, prices round up; the same in HUD, rows, buttons, bars and popups.
- The boss bar is quieter than STAGE.

### Bottom panel
- Sections come from one list, `SECTIONS` in `view.js`, shown in the imperial scroll. Settings is always the last one. A new section is one line there plus its rows.
- One row component for every list: icon box fully inside the row; line 1 = title with "Lv N" next to it, line 2 = effect in muted text; a fixed buy button.
- Rows are about 11% of the width tall, text block about 50% of the row height, centred.
- Every buy button is one fixed size in every section; its content never changes its size. Costs always show their resource icon, several costs side by side.
- Text never wraps: if it doesn't fit, shrink one step, then ellipsize. Leave about 30% room for longer text.
- Spacing comes from one small scale, multiples of the 2 px art grid.
- Slim side pillars.

### Before adding a feature
Write down first:
- Where its UI lives: scroll section, row type or HUD slot.
- Its feedback tier: none, small or big.

### Workflow
- Small patches. Plan first, wait for OK. One commit per step. Before/after phone screenshots.
- Run the existing tests once at the end, with no extra test passes. Push to origin when done.
