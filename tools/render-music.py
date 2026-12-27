# Renders the music loop to an OGG file that loops without a seam.
# Needs: FluidSynth, the FluidR3_GM soundfont (MIT license), and `pip install soundfile`.
# Run:  python tools/render-music.py <fluidsynth.exe> <FluidR3_GM.sf2> <work folder>
#
# How the seam is avoided: the song is played three times in a row and the MIDDLE pass is cut out.
# Its start already holds the ringing end of the pass before, and its end runs into an identical start.
import os, subprocess, sys
import numpy as np
import soundfile as sf

fluidsynth, soundfont, work = sys.argv[1:4]
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'music', 'roman-march.ogg')
BPM, BARS, RATE = 116, 64, 44100  # keep in step with make-music.js

subprocess.run(['node', os.path.join(here, 'make-music.js'), work], check=True)
wav = os.path.join(work, 'roman-march-x3.wav')
subprocess.run([fluidsynth, '-ni', '-q', '-g', '0.6', '-r', str(RATE), '-F', wav, soundfont,
                os.path.join(work, 'roman-march-x3.mid')], check=True)

audio, rate = sf.read(wav, dtype='float32')
n = round(BARS * 4 * 60 / BPM * RATE)
loop, after = audio[n:2 * n], audio[2 * n:3 * n]

db = lambda x: 20 * np.log10(max(float(x), 1e-9))
rms = lambda a: np.sqrt(np.mean(a.astype('float64') ** 2))
print('loop %.2f s, peak %.1f dB, rms %.1f dB' % (n / rate, db(np.abs(loop).max()), db(rms(loop))))
print('by section (8 bars):', ' '.join('%.1f' % db(rms(part)) for part in np.array_split(loop, 8)))
# the pass after it must sound the same, or the loop point would be heard. Compared as loudness in 50 ms steps,
# not sample by sample: FluidSynth places notes on a 64-sample grid, so the passes are never sample-identical.
steps = lambda a: np.array([db(rms(p)) for p in np.array_split(a[:rate * 4], 80)])
print('first 4 s of the middle pass vs the next pass: largest loudness difference %.2f dB' % np.abs(steps(loop) - steps(after)).max())

with sf.SoundFile(out, 'w', samplerate=rate, channels=2, format='OGG', subtype='VORBIS') as f:
    for i in range(0, n, rate):  # in small pieces: one big write can crash the encoder
        f.write(loop[i:i + rate])
back, _ = sf.read(out, dtype='float32')
jump = np.abs(back[0] - back[-1]).max()
print('ogg: %d samples (cut was %d), %.0f kB, jump at the loop point %.4f (largest step inside the file %.4f)'
      % (len(back), n, os.path.getsize(out) / 1024, jump, np.abs(np.diff(back, axis=0)).max()))
