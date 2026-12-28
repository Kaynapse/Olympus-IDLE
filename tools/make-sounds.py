# Makes the sound effects from scratch and writes sounds/*.ogg. Run after changing anything here:  python tools/make-sounds.py
# Needs numpy and soundfile (pip install numpy soundfile).
import os
import numpy as np, soundfile as sf

RATE = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sounds')
rng = np.random.default_rng(7)


def shape(x, curve):   # filters a sound: curve(frequencies) says how loud each pitch stays
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(np.fft.rfft(x) * curve(f), len(x))


def bump(f, middle, width):
    return np.exp(-((f - middle) / width) ** 2)


def cheer(seconds=1.3, people=46):
    """A small crowd shouting 'yeah': many voices, each with its own pitch, start and vowel, plus breath and a few claps."""
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    out = np.zeros(n)
    for _ in range(people):
        base = rng.choice([rng.uniform(115, 190), rng.uniform(200, 330)])
        start, length = rng.uniform(0, 0.16), rng.uniform(0.5, 0.95)
        q = np.clip((t - start) / length, 0, 1)
        pitch = base * (1 + 0.28 * np.sin(np.pi * q ** 0.7)) * (1 + 0.012 * np.sin(2 * np.pi * rng.uniform(4, 7) * t + rng.uniform(0, 6)))
        phase = np.cumsum(pitch) / RATE + rng.uniform()
        voice = 2 * (phase % 1) - 1 + 0.25 * rng.normal(size=n)
        a, e = rng.uniform(0.9, 1.12), rng.uniform(0.9, 1.1)   # everyone's mouth is a little different
        voice = shape(voice, lambda f: bump(f, 680 * a, 170) + 0.75 * bump(f, 1500 * e, 260) + 0.3 * bump(f, 2600 * e, 380))
        loud = np.clip((t - start) / 0.07, 0, 1) * np.clip(1 - (t - start) / length, 0, 1) ** 0.8
        out += voice / np.abs(voice).max() * loud * rng.uniform(0.4, 1)
    out /= np.abs(out).max()
    breath = shape(rng.normal(size=n), lambda f: bump(f, 1300, 900))
    out += 0.22 * breath / np.abs(breath).max() * np.clip(t / 0.1, 0, 1) * np.exp(-3.2 * t)
    for _ in range(22):
        i, m = int(rng.uniform(0.12, 0.85) * RATE), int(0.03 * RATE)
        clap = shape(rng.normal(size=m), lambda f: bump(f, rng.uniform(1100, 1900), 700)) * np.exp(-np.arange(m) / (0.006 * RATE))
        out[i:i + m] += clap / np.abs(clap).max() * rng.uniform(0.04, 0.12)
    # the stone walls of the arena answer
    room = rng.normal(size=int(0.35 * RATE)) * np.exp(-np.arange(int(0.35 * RATE)) / (0.09 * RATE))
    size = 2 * n
    wet = np.fft.irfft(np.fft.rfft(out, size) * np.fft.rfft(room, size), size)[:n]
    out = shape(out / np.abs(out).max() + 0.35 * wet / np.abs(wet).max(), lambda f: 1 / (1 + (f / 4200) ** 4) * np.clip(f / 160, 0, 1))
    return out * np.clip((seconds - t) / 0.15, 0, 1)


def unroll(seconds=0.3):
    """Paper sliding open: soft noise that gets brighter, with small crackles."""
    n = int(seconds * RATE)
    t = np.arange(n) / n
    low, high = (shape(rng.normal(size=n), lambda f, m=m: bump(f, m, m * 0.5)) for m in (1500, 3600))
    out = low / np.abs(low).max() * (1 - t) + high / np.abs(high).max() * t
    crackle = np.zeros(n)
    for i in rng.integers(0, n - 200, 26):
        crackle[i:i + 200] += rng.uniform(0.2, 0.7) * rng.normal(size=200) * np.exp(-np.arange(200) / 30)
    return (out + 0.5 * shape(crackle, lambda f: bump(f, 3000, 2200))) * np.sin(np.pi * t ** 0.6) ** 1.2


def thump(seconds=0.2):
    """The roll closing: a low knock with a little paper on top."""
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    knock = np.sin(2 * np.pi * np.cumsum(90 + 90 * np.exp(-t / 0.02)) / RATE) * np.exp(-t / 0.04)
    paper = shape(rng.normal(size=n), lambda f: bump(f, 1100, 700))
    out = knock + 0.25 * paper / np.abs(paper).max() * np.exp(-t / 0.018)
    return out * np.clip(t / 0.002, 0, 1) * np.clip((seconds - t) / 0.03, 0, 1)


for name, (sound, peak) in {'cheer': (cheer(), 0.7), 'unroll': (unroll(), 0.3), 'thump': (thump(), 0.45)}.items():
    sf.write(os.path.join(OUT, name + '.ogg'), (sound / np.abs(sound).max() * peak).astype(np.float32), RATE, format='OGG', subtype='VORBIS')
    print(name, round(len(sound) / RATE, 2), 's')
