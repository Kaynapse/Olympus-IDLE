# Olympus Idle

Idle arena defence prototype ("Rome 4"). Plain JavaScript and Phaser 4.3.0 (`lib/`, MIT license), with no build step.

**Run it:** open `index.html` in a browser; it works without internet. To play on a phone on the same Wi-Fi, run `python -m http.server 8765` here and open `http://<computer's IP>:8765`.

- `game.js`: the rules, without any drawing. All tuning numbers are in `CFG` at the top.
- `view.js`: everything you see and tap: arena, lists, windows, effects.
- `art.js`: all pictures, generated. Don't edit it: change `tools/bake-art.js` or `tools/art/draw.js` and run `node tools/bake-art.js`. `tools/art/preview.html` shows the pictures.
- `tools/simulate.js`: balance simulator that plays the real game rules in seconds (needs Node). `node tools/simulate.js pace` shows how long stage 200 takes; `node tools/simulate.js trials` shows how hard each trial is and which strategy wins first; `node tools/simulate.js check` tests the trial rules.
- `jumps.js`: the test saves behind those jumps, generated. After balance changes, remake them with `node tools/simulate.js jumps`.
- `fonts/`: Marcellus by Astigmatic (stage, section names, row titles, announcements) and Barlow Semi Condensed by Jeremy Tribby (everything else), both Open Font License, see the `-OFL.txt` files. At start the game draws all letters once into one picture, at the exact size of this screen; the sizes are in `TYPE` in `view.js`.
- `music/roman-march.ogg`: the music, a 2:12 loop without a seam. `tools/make-music.js` holds the notes and writes `music/roman-march.mid`; `tools/render-music.py` turns that into the OGG (needs FluidSynth, the soundfont and Python; see the top of the file). Sounds: FluidR3_GM soundfont by Frank Wen, MIT license.
- `sounds/`: the sound effects, made from scratch by `tools/make-sounds.py` (needs Python with numpy and soundfile).
- Arena shape: `CFG.arena` in `game.js` and `R, RY, CY, N` in `tools/bake-art.js` must match.
- `NOTES.md`: design history, playtest feedback and open questions. It mentions earlier prototypes that are not in this repo.

Handy addresses: `?speed=5` fast-forwards, `?jump=98` (any stage; saves exist for every 10th up to 200, others use the nearest), `?jump=open` (all trials unlocked) or `?jump=won` (all trials won) starts later without touching your save. The menu has these too, under "Jump to a stage", `?swarm=30` keeps 30 enemies alive to test readability (works with `?jump=`, saves nothing), `?away=120` pretends you left for 120 minutes.

Saves live in each browser, so progress does not move between devices.
