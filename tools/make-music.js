// THE MUSIC, as MIDI. This writes the songs as .mid files; FluidSynth + a General MIDI soundfont turn them into sound.
// Run: node tools/make-music.js   -> music/roman-march.mid
// Then: python tools/render-music.py (see there) -> roman-march.ogg, a loop without a seam
// Nothing here runs in the game. The game will only play the rendered OGG files.
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'music');
const PPQ = 480; // ticks per beat

// ---- small helpers ----
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// 'D4' -> 62, 'Bb4' -> 70, 'F#5' -> 78. C4 = 60.
function n(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1);
}
// chords: root pitch class + minor/major
const CH = {
  Dm: [2, 3], D: [2, 4], F: [5, 4], G: [7, 4], Gm: [7, 3], A: [9, 4], Bb: [10, 4], C: [0, 4],
};
// the chord's root near D3 (low strings) and its triad
function root(c, base = 48) { const pc = CH[c][0]; return (pc > 7 ? base - 12 : base) + pc; }
function triad(c, base = 60) { const r = root(c, base); return [r, r + CH[c][1], r + 7]; }

function Song(bpm) {
  const ev = []; // [beat, order, bytes]
  const s = {
    bpm,
    // set up a channel: GM program, volume, pan (0 left .. 127 right), reverb send
    inst(ch, program, vol, pan = 64, reverb = 50) {
      ev.push([0, 0, [0xC0 | ch, program]], [0, 0, [0xB0 | ch, 7, vol]], [0, 0, [0xB0 | ch, 10, pan]], [0, 0, [0xB0 | ch, 91, reverb]]);
    },
    note(ch, beat, dur, pitch, vel) {
      ev.push([beat, 2, [0x90 | ch, pitch, Math.max(1, Math.min(127, Math.round(vel)))]]);
      ev.push([beat + dur, 1, [0x80 | ch, pitch, 0]]);
    },
    // a line: 'D4 1.5, E4 .5, - 1' (name beats, '-' = rest). gate = how much of each note sounds
    line(ch, beat, text, vel, gate = 0.92) {
      for (const part of text.split(',')) {
        const [name, d] = part.trim().split(/\s+/);
        const dur = +d;
        if (name !== '-') s.note(ch, beat, dur * gate, n(name), vel + (Number.isInteger(beat) && beat % 4 === 0 ? 6 : 0));
        beat += dur;
      }
      return beat;
    },
    chord(ch, beat, dur, pitches, vel) { for (const p of pitches) s.note(ch, beat, dur, p, vel); },
    // repeats > 1 plays the song several times in a row: the renderer cuts one middle pass out of that, which loops without a seam
    write(file, endBeat, repeats = 1, dir = OUT) {
      const one = ev.slice();
      for (let k = 1; k < repeats; k++) for (const [beat, order, data] of one) ev.push([beat + k * endBeat, order, data]);
      endBeat *= repeats;
      ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const bytes = [];
      const vlq = (v) => { const o = [v & 127]; while ((v >>= 7)) o.unshift((v & 127) | 128); return o; };
      const us = Math.round(60e6 / bpm);
      bytes.push(0, 0xFF, 0x51, 3, us >> 16, (us >> 8) & 255, us & 255);
      let last = 0;
      for (const [beat, , data] of ev) {
        const t = Math.round(beat * PPQ);
        bytes.push(...vlq(t - last), ...data);
        last = t;
      }
      bytes.push(...vlq(Math.max(0, Math.round(endBeat * PPQ) - last)), 0xFF, 0x2F, 0);
      const head = Buffer.from([0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, PPQ >> 8, PPQ & 255, 0x4D, 0x54, 0x72, 0x6B, 0, 0, 0, 0]);
      head.writeUInt32BE(bytes.length, 18);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, file), Buffer.concat([head, Buffer.from(bytes)]));
      console.log(file, (endBeat * 60 / bpm).toFixed(1) + ' s');
    },
  };
  return s;
}

// ---- the tunes ----
// The legion march: 8 bars, D minor with the bright Dorian G in bar 6, ends open on A.
const MARCH_CHORDS = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'G', 'C', 'A'];
const MARCH = [
  'D4 1.5, E4 .5, F4 1, A4 1',
  'G4 1.5, F4 .5, E4 1, D4 1',
  'F4 1.5, G4 .5, A4 1, Bb4 1',
  'A4 1, G4 1, E4 2',
  'D5 1.5, C5 .5, A4 1, F4 1',
  'G4 1.5, A4 .5, B4 1, D5 1',
  'C5 1, B4 .5, A4 .5, G4 1, E4 1',
  'A4 3, - 1',
];
// The march again, but it comes home to D.
const HOME_CHORDS = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Gm', 'A', 'Dm'];
const HOME = MARCH.slice(0, 5).concat([
  'G4 1.5, A4 .5, Bb4 1, G4 1',
  'A4 1, G4 .5, F4 .5, E4 1, C#4 1',
  'D4 3, - 1',
]);
// The lighter tune for the flute; the horn answers in the gaps.
const FLUTE_CHORDS = ['Dm', 'C', 'Bb', 'A', 'Dm', 'G', 'C', 'Dm'];
const FLUTE_TUNE = [
  'D5 .5, F5 .5, A5 1, G5 .5, F5 .5, E5 1',
  'E5 1, C5 .5, E5 .5, G5 1, - 1',
  'F5 .5, G5 .5, A5 .5, Bb5 .5, A5 1, F5 1',
  'E5 2, - 2',
  'D5 .5, F5 .5, A5 1, D6 1, A5 1',
  'B5 .5, A5 .5, G5 1, B5 .5, D6 .5, B5 1',
  'C6 .5, B5 .5, A5 .5, G5 .5, E5 1, G5 1',
  'D5 2, - 2',
];
const ANSWERS = { 1: 'C4 .5, E4 .5, G4 1', 3: 'A3 .5, C#4 .5, E4 1', 7: 'D4 .5, F4 .5, A4 1' };
// The big moment: Bb - C - D major, twice. The one fanfare of the loop.
const PEAK_CHORDS = ['Bb', 'C', 'D', 'D', 'Bb', 'C', 'D', 'D'];
const PEAK = [
  'D5 .75, D5 .25, D5 1, F5 2',
  'E5 .75, E5 .25, E5 1, G5 2',
  'F#5 1.5, G5 .5, A5 1, F#5 1',
  'D5 3, - 1',
  'D5 1, F5 1, Bb5 2',
  'E5 1, G5 1, C6 2',
  'A5 .75, A5 .25, D6 3',
  '- 4',
];
const up = (text, oct) => text.replace(/(-?\d)(?= )/g, (d) => String(+d + oct)); // move a line by octaves

// ---- the loop: 64 bars at 116, about 2:12 ----
// intro (drums + brass call) -> legion march (trumpet, then horn) -> lighter part (lute, flute, harp)
// -> march with choir -> the fanfare in D major -> drums carry it back to the start
const BPM = 116, BARS = 64;
function march() {
  const s = Song(BPM);
  const TRP = 0, HRN = 1, BRS = 2, STR = 3, TUBA = 4, TIMP = 5, CHOIR = 6, TAIKO = 7, FLUTE = 8, DR = 9, LUTE = 10, HARP = 11, PIZZ = 12;
  s.inst(TRP, 56, 100, 70, 55);
  s.inst(HRN, 60, 96, 52, 60);
  s.inst(BRS, 61, 70, 76, 55);
  s.inst(STR, 48, 84, 44, 50);
  s.inst(TUBA, 58, 92, 64, 40);
  s.inst(TIMP, 47, 100, 64, 55);
  s.inst(CHOIR, 52, 92, 64, 70);
  s.inst(TAIKO, 116, 88, 64, 45);
  s.inst(FLUTE, 73, 84, 58, 60);
  s.inst(DR, 48, 100, 64, 45); // orchestra kit: 36 concert bass drum, 38 concert snare, 54 tambourine, 49 cymbal
  s.inst(LUTE, 24, 116, 50, 45); // GM has no lute: the nylon guitar stands in
  s.inst(HARP, 46, 92, 78, 55);
  s.inst(PIZZ, 45, 84, 64, 40);

  const timp = (c) => (root(c) - 12 < 38 ? root(c) : root(c) - 12);
  const roll = (beat, from = 40) => { for (let i = 0; i < 8; i++) s.note(DR, beat + i * 0.25, 0.15, 38, from + i * 5); }; // snare roll, 2 beats

  // the march under everything: war drum on the beat, snare, timpani, tuba, short string notes
  function bed(bar, chord, level = 1, chord2) {
    const b = bar * 4;
    for (let i = 0; i < 4; i++) {
      s.note(DR, b + i, 0.4, 36, (i === 0 ? 100 : i === 2 ? 92 : 80) * level);
      if (i % 2 === 0 || level > 1) s.note(TAIKO, b + i, 0.5, 45, (i === 0 ? 96 : 84) * level);
    }
    for (const [t, v] of [[0, 62], [1, 54], [1.5, 46], [2, 62], [3, 54], [3.5, 48], [3.75, 44]]) s.note(DR, b + t, 0.2, 38, v * level);
    for (let half = 0; half < 2; half++) {
      const c = half && chord2 ? chord2 : chord;
      const r = root(c), hb = b + half * 2;
      s.note(TIMP, hb, 0.9, timp(c), (half ? 78 : 92) * level);
      s.note(TUBA, hb, 0.9, r - 12, 86 * level);
      s.note(TUBA, hb + 1, 0.8, r - 12 + (half ? 7 : 0), 76 * level);
      [r, r, r + 7, r].forEach((p, i) => s.note(STR, hb + i * 0.5, 0.36, p + 12, (i === 0 ? 80 : 68) * level));
    }
  }
  // the light version: soft drum on the beat, tambourine on 2 and 4, plucked bass
  function lightBed(bar, chord, level = 1) {
    const b = bar * 4, r = root(chord) - 12;
    for (let i = 0; i < 4; i++) s.note(DR, b + i, 0.4, 36, (i % 2 ? 62 : 82) * level);
    for (const [t, v] of [[1, 56], [3, 56], [3.5, 40]]) s.note(DR, b + t, 0.2, 54, v * level);
    for (let half = 0; half < 2; half++) { s.note(PIZZ, b + half * 2, 0.8, r, 92); s.note(PIZZ, b + half * 2 + 1, 0.8, r + 7, 78); }
  }
  // plucked chord, eighth notes
  function pluck(ch, bar, chord, vel) {
    const r = root(chord), t = CH[chord][1];
    [r, r + 7, r + 12, r + 12 + t, r + 12, r + 7, r + 12 + t, r + 7].forEach((p, i) => s.note(ch, bar * 4 + i * 0.5, 0.7, p, vel + (i % 4 === 0 ? 8 : 0)));
  }

  // bars 0-3: war drums and the brass call
  for (let bar = 0; bar < 2; bar++) {
    const b = bar * 4;
    for (let i = 0; i < 4; i++) { s.note(DR, b + i, 0.4, 36, i === 0 ? 100 : 86); s.note(TAIKO, b + i, 0.5, 45, i % 2 ? 78 : 94); }
    for (const [t, p] of [[0, 'D2'], [1.5, 'D2'], [2, 'A2'], [3, 'D2']]) s.note(TIMP, b + t, 0.6, n(p), 88);
  }
  bed(2, 'Dm', 0.92); bed(3, 'A', 0.92);
  s.line(HRN, 0, 'D4 .75, D4 .25, A4 2, - 1, A4 .75, A4 .25, D5 2, - 1, F4 .75, F4 .25, A4 2, - 1, E4 .75, E4 .25, A4 2, - 1', 92);
  roll(14);

  // bars 4-11: the legion march, trumpet leads; horns hold the chord quietly in the second half
  MARCH.forEach((m, i) => {
    bed(4 + i, MARCH_CHORDS[i]);
    s.line(TRP, (4 + i) * 4, m, 92, 0.9);
    if (i >= 4) s.chord(HRN, (4 + i) * 4, 3.8, triad(MARCH_CHORDS[i], 48).slice(1), 58);
  });
  // bars 12-19: the horn takes it and brings it home
  HOME.forEach((m, i) => { bed(12 + i, HOME_CHORDS[i], 0.96); s.line(HRN, (12 + i) * 4, m, 96, 0.92); });

  // bars 20-23: the lute alone, the soft drum keeps the step
  ['Dm', 'F', 'Bb', 'A'].forEach((c, i) => {
    const bar = 20 + i;
    pluck(LUTE, bar, c, 78);
    if (i < 2) for (let k = 0; k < 4; k++) s.note(DR, bar * 4 + k, 0.4, 36, k % 2 ? 56 : 76);
    else lightBed(bar, c, 0.92);
  });
  // bars 24-31: the flute tune; the horn answers at the end of every second bar
  FLUTE_TUNE.forEach((m, i) => {
    const bar = 24 + i, c = FLUTE_CHORDS[i];
    lightBed(bar, c); pluck(LUTE, bar, c, 70);
    s.line(FLUTE, bar * 4, m, 88, 0.9);
    if (ANSWERS[i]) s.line(HRN, bar * 4 + 2, ANSWERS[i], 80, 0.9);
    if (i >= 4) s.chord(STR, bar * 4, 3.9, triad(c, 48), 50);
  });
  // bars 32-39: the lute plays the march, harp underneath
  HOME.forEach((m, i) => {
    const bar = 32 + i, c = HOME_CHORDS[i];
    lightBed(bar, c, 0.92); pluck(HARP, bar, c, 60);
    s.line(LUTE, bar * 4, up(m, 1), 98, 0.95);
    s.chord(STR, bar * 4, 3.9, triad(c, 48), 48);
  });
  roll(39 * 4 + 2, 36);

  // bars 40-47: the march again, now with the choir behind the trumpet
  MARCH.forEach((m, i) => {
    const bar = 40 + i, c = MARCH_CHORDS[i];
    bed(bar, c);
    s.line(TRP, bar * 4, m, 94, 0.9);
    s.chord(CHOIR, bar * 4, 3.9, triad(c, 48), 64);
  });
  // bars 48-51: the choir alone carries the tune up to the fanfare
  ['Dm', 'F', 'Gm', 'A'].forEach((c, i) => { bed(48 + i, c, 0.84); s.chord(CHOIR, (48 + i) * 4, 3.9, triad(c, 48), 62); });
  s.line(CHOIR, 48 * 4, 'A4 2, D5 2, C5 3, A4 1, Bb4 2, D5 2, E5 3, - 1', 90, 0.98);
  roll(51 * 4 + 2, 44);

  // bars 52-59: the fanfare. Major lift, trumpet leads, choir and brass fill the chord
  PEAK_CHORDS.forEach((c, i) => {
    const bar = 52 + i, b = bar * 4;
    bed(bar, c, 1.1);
    if (i === 7) return; // the last D is held over two bars
    const hold = i === 6 ? 7.7 : 3.9;
    s.chord(CHOIR, b, hold, triad(c), 90);
    s.chord(BRS, b, hold, triad(c, 48), 84);
    s.line(TRP, b, PEAK[i], 108, i === 6 ? 1.2 : 0.92);
  });
  s.note(DR, 52 * 4, 2, 49, 70); s.note(DR, 58 * 4, 2, 49, 64); // two soft cymbals
  for (let i = 0; i < 16; i++) s.note(TIMP, 59 * 4 + i * 0.25 + 0.125, 0.2, n('D2'), 50 + i * 2); // timpani roll under the held chord

  // bars 60-63: the drums carry it back to the start; the choir fades on an open fifth
  [0.92, 0.88, 0.84, 0.84].forEach((level, i) => bed(60 + i, 'Dm', level));
  s.chord(CHOIR, 60 * 4, 7.5, [n('D4'), n('A4')], 50);

  const renderDir = process.argv[2];
  if (renderDir) s.write('roman-march-x3.mid', BARS * 4, 3, renderDir); // for the renderer only
  else s.write('roman-march.mid', BARS * 4);
}

march();
