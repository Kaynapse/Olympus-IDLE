# Olympus Idle

Idle arena defence prototype ("Rome 4"). Plain JavaScript and Phaser 4.3.0 from a CDN, with no build step.

**Run it:** open `index.html` in a browser (needs internet for Phaser). To play on a phone on the same Wi-Fi, run `python -m http.server 8765` here and open `http://<computer's IP>:8765`.

- `game.js`: the whole game. All tuning numbers are in `CFG` at the top.
- `tools/simulate.js`: balance simulator that plays the real game rules in seconds (needs Node). `node tools/simulate.js pace` shows how long stage 200 takes; `node tools/simulate.js trials` shows how hard each trial is and which strategy wins first; `node tools/simulate.js check` tests the trial rules.
- `NOTES.md`: design history, playtest feedback and open questions. It mentions earlier prototypes that are not in this repo.

Handy addresses: `?speed=5` fast-forwards, `?jump=50`, `?jump=100` or `?jump=150` starts later without touching your save, `?away=120` pretends you left for 120 minutes.

Saves live in each browser, so progress does not move between devices.
