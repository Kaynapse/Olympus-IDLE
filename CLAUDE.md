Game development should always check if using game-dev skills would help the command


## Design rules

### Colour
- Blue = our side only (hero, allies, wolf). Red = enemies and danger. Gold = rewards and the crowd. Pale bronze = enemy shields, sparks, "Broken". The boss bar is red.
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
- Damage numbers: normal = small white, crits = gold with pop, huge hits = biggest. Merged per target, fanned out, capped (about 25).
- Status words (e.g. "Broken") small. At most one dashed circle style on screen.
- Nothing (coins, glory, popups, tips) flies or sits over panel text. No tips on boss stages or over the gate.

### Typography
- Calm, never in your face. One named type scale (font + whole-number scale) in one place, `TYPE` in `view.js`; no ad-hoc sizes.
- All text is baked letters (`PixText`, baked by `tools/bake-art.js`). Never browser canvas text or per-pixel work while the game runs: it is slow and breaks on phones.
- Two fonts at most: Jersey for STAGE, currencies, titles, tabs and banners; m6x11 (16 px, or 32) for everything else.
- Hierarchy through size, weight and a muted secondary colour; title and stat line close in size.
- Outlines only on text drawn over the arena. Exception: labels on moving bars (crowd, boss, HP) may have a thin outline.
- Pixel fonts only at whole-number scales of their native size, smoothing off. The glyphs 1 i l I ! 0 O must stay distinct.
- The boss bar is quieter than STAGE.

### Bottom panel
- Compact rows: about 11% of the width tall, text block about 50% of the row height, centred.
- Icons fit fully inside their row. Levels ("Lv 47") stand next to the name.
- Every buy button is one fixed size in every tab; its content never changes its size. Costs always show their resource icon.
- Slim side pillars.

### Workflow
- Small patches. Plan first, wait for OK. One commit per step. Before/after phone screenshots.
- Run the existing tests once at the end, with no extra test passes. Push to origin when done.
