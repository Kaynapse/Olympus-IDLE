# New look

Approved mockup: `docs/design/big-arena-look.html`.

## Screen, top to bottom
- Stage number with its progress, and nothing else. Below it the crowd bar.
- Wide, slightly oval arena, full width (494 px high). Three gates at the top, hero near the bottom, thin dashed range ring (200), red ring for close kills.
- Red HP bar. Lost health stays pale for a moment.
- Coins left, Glory right. Tabs and the menu button.
- One list per tab, 5 rows or more visible, scrolls. Two marble pillars frame only this part.

## Parts
- `game.js` holds the rules. It talks to the picture only through hooks (`fxHit`, `fxKill`, `fxHurt`, `fxBuy`, `refresh`...). `NO_DRAW` has an empty version of each, used for time away and by the simulator.
- `view.js` reads the state every frame and draws it. It never changes the rules' numbers, except gold when a coin lands.
- `art.js` is one picture sheet, made in advance, because drawing by code every frame cost about 15 ms.

## Feel
- Size follows importance: small hits get sparks and a recoil, crits a gold star, giants and bosses shake and freeze the picture for a moment.
- Being hit: strike pose, slash, hero knocked back, red edges as strong as the share of health lost.
- Buying: button sinks, row lights up, icon acts out the upgrade, icon rises from the hero. Refused: button shakes, money turns red.
- Large flashes stay under three a second. The menu can turn down shake, flashes and vibration.
