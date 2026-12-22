"""E023 · Find One Crack (Qur'an 67:3-4): procedural score (no voice) on the 120 BPM grid; events mirror src/e023/timeline.ts and the camera in
tools/e023/world/path.js. A heartbeat every second while we look at the eye (the pupil pulses on it); the word cracks at 0.5; the dive (2.5-4.35);
a Shepard tone that never stops rising while the gaze goes out (4.3-25.5) and falls while it comes back (25.5-29.3); an ostinato that climbs with
every step of the ladder; near silence at the farthest point (23.3). The drone is phase-locked to the 40 s loop.
Run from the repo root: PYTHONPATH=tools python3 tools/e023_audio.py  ->  timing/mix.wav   then: python3 tools/master.py E023 40.0"""
import os
import numpy as np
from scipy.signal import fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
import soundfile as sf
import pyloudnorm as pyln
from sfxlib import *

TOTAL = 40.0          # 37.0 s content + 3.0 s brand outro (1200 frames)
EP = 37.0
N = int(round(TOTAL * SR))
MIX = np.zeros((2, N)); REV = np.zeros((2, N))
R = np.random.default_rng(6734)

def put(sig, t, gain_db=0.0, pan=0.0, send=0.0):
    sig = np.asarray(sig)
    if sig.ndim == 1:
        sig = np.stack([sig * np.cos((pan + 1) * np.pi / 4), sig * np.sin((pan + 1) * np.pi / 4)])
    k = int(round(t * SR)); a, b = max(k, 0), min(k + sig.shape[1], N)
    if b <= a: return
    seg = sig[:, a - k:b - k] * db(gain_db)
    MIX[:, a:b] += seg
    if send: REV[:, a:b] += seg * send

tt = np.arange(N) / SR
def curve(points_db, floor=-90.0):
    xs = [p[0] for p in points_db]; ys = [p[1] for p in points_db]
    return db(np.interp(tt, xs, ys, left=floor, right=floor))

def under(sig, t0, pts, floor=-90.0):
    """Local dB envelope for a layer that starts at t0 (points are absolute seconds)."""
    t = t0 + np.arange(len(sig)) / SR
    return sig * db(np.interp(t, [p[0] for p in pts], [p[1] for p in pts], left=floor, right=floor))

# ---------------------------------------------------------------- generators
def ping(name, amp=1.0, dur=2.4):
    return bell(hz(name), dur, (1, 2.76, 5.4), (1, .3, .1)) * amp

def slam(size='mid'):
    """A soft dry hit for a text beat: 150-600 Hz body + 3 kHz+ tick, so a phone speaker still plays it."""
    n = int(0.45 * SR); t = np.arange(n) / SR
    k = {'big': (1.0, 1.0, 1.0), 'mid': (0.75, 0.9, 0.8), 'soft': (0.45, 0.8, 0.55)}[size]
    body = np.sin(2 * np.pi * (88 + 100 * np.exp(-t / 0.035)) * t) * np.exp(-t / (0.09 * k[0] + 0.04))
    knock = np.sin(2 * np.pi * 330 * t) * np.exp(-t / 0.035) * 0.55 + bp(R.standard_normal(n), 200, 800) * np.exp(-t / 0.025) * 0.8
    tick_ = hp(R.standard_normal(n), 3400) * np.exp(-t / 0.006) * 1.1
    x = 0.9 * k[0] * body + 0.8 * knock * k[1] + 0.6 * tick_ * k[2]
    x[:int(0.001 * SR)] *= np.linspace(0, 1, int(0.001 * SR))
    return norm(x)

def thump(f=48, big=1.0):
    """A heartbeat / contraction: low body + a 150-500 Hz knock so it survives a phone speaker."""
    n = int(0.6 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(f + 40 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.14)
    x += 0.9 * bp(R.standard_normal(n), 150, 520) * np.exp(-t / 0.05) + 0.5 * np.sin(2 * np.pi * 210 * t) * np.exp(-t / 0.06)
    x += 0.25 * hp(R.standard_normal(n), 3200) * np.exp(-t / 0.004)
    return norm(x) * big

def lock(f, loop=40.0):
    """Nearest frequency whose period divides the loop length: no click at the wrap."""
    return round(f * loop) / loop

def drone(dur, notes_hz, amps):
    t = np.arange(int(dur * SR)) / SR; x = np.zeros_like(t)
    for f, a in zip(notes_hz, amps):
        f = lock(f)
        for h, ha in ((1, 1.0), (2, 0.35), (3, 0.18), (4, 0.08)):
            x += a * ha * np.sin(2 * np.pi * f * h * t + h)
    return x



BELL = (1, 2.76, 5.4), (1, .3, .1)
def ring_bell(name, t, g=-20, dur=3.4, pan=0.0): put(bell(hz(name), dur, *BELL), t, g, pan=pan, send=0.6)

def shepard(dur, rate, f0=27.5, octs=9, centre=520.0, width=1.35, phase=0.0):
    """Octave-stacked partials under a fixed spectral bell: it rises (rate octaves/s, may be an array) and never arrives."""
    n = int(dur * SR); r = np.broadcast_to(np.asarray(rate, float), (n,)); pos = phase + np.cumsum(r) / SR; x = np.zeros((2, n))
    for k in range(octs):
        o = (k + pos) % octs; f = f0 * 2 ** o; w = np.exp(-(np.log2(f / centre)) ** 2 / (2 * width ** 2)) * np.clip(np.minimum(o, octs - o) * 3, 0, 1)
        ph = 2 * np.pi * np.cumsum(f) / SR; s = np.sin(ph + k) + 0.18 * np.sin(2 * ph)
        p = 0.35 * np.sin(k * 1.7); x += np.stack([s * w * (1 - p), s * w * (1 + p)])
    return x / np.abs(x).max()

def organ(f, dur=0.42):
    """One note of the ostinato: a small organ pipe with a felt attack."""
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for h, a in ((1, 1), (2, .55), (3, .22), (4, .16), (6, .07), (8, .04)): x += a * np.sin(2 * np.pi * f * h * t + h)
    x *= np.minimum(1, t / 0.008) * np.exp(-t / (dur * 0.42)) * np.minimum(1, (dur - t) / 0.03)
    m = int(0.01 * SR); x[:m] += 0.3 * bp(R.standard_normal(m), 900, 5200) * np.exp(-np.arange(m) / SR / 0.003)
    return norm(x)

def rise(a, b, g=-19, lo=180, hi=7200):
    """A riser that ends exactly at b."""
    put(sweep_noise(b - a, lo, hi, width=0.30, bands=18, reverse=True), a, g, send=0.25)

# ---------------------------------------------------------------- 0. drone (D1, D2, A2), the same level at 0 and at 40
put(drone(TOTAL, [36.708, 73.416, 110.0], [0.8, 1.0, 0.5]) * curve([(0, -34), (2.4, -33), (4.3, -28), (8, -31), (15, -29), (23, -33), (25.5, -33), (28.5, -29), (29.4, -34), (37, -34), (40, -34)], floor=-34), 0.0, 0, send=0.12)

# ---------------------------------------------------------------- 1. the eye: heartbeat, the crack (0-4.3)
put(slam('big'), 0.0, -3, send=0.14); put(boom(62, 36, 1.4, 1.2, 0.3), 0.0, -8, send=0.2)
for k in range(4):                                                                        # one beat a second: the pupil pulses with it
    put(thump(50, 1.0), k * 1.0, [-14, -11, -10, -9][k]); put(thump(43, 0.7), k * 1.0 + 0.24, [-19, -16, -15, -14][k])
put(wax_crack(), 0.5, -5, send=0.22); put(wax_crack(), 0.56, -13, pan=0.5, send=0.3); put(slam('mid'), 0.5, -8, send=0.12)
put(crackle(0.9, lambda t: 60 * np.exp(-t / 0.18) + 2), 0.52, -15, pan=-0.3, send=0.25)
put(slam('mid'), 1.2, -10, send=0.12); ring_bell('A4', 1.2, -25)
put(pad([hz('D3'), hz('A3'), hz('F4')], 3.9, a=0.8, r=1.0, cutoff=2200), 0.2, -19, send=0.4)
rise(2.2, 4.3, -13, 140, 6800)
put(whoosh(1.5, True, 120, 2600), 3.0, -16, send=0.25)

# ---------------------------------------------------------------- 2. the endless rise (4.3-25.5) and the fall back (25.5-29.3)
sh = shepard(21.4, 0.16); n = sh.shape[1]; ts = 4.2 + np.arange(n) / SR
put(sh * db(np.interp(ts, [4.2, 5.5, 8, 13, 15.2, 18, 22.5, 23.3, 25.6], [-60, -33, -30, -27, -29, -27, -23, -33, -60])), 4.2, 0, send=0.3)
nf = int(3.9 * SR); uf = np.arange(nf) / nf
put(shepard(3.9, -(0.35 + 2.1 * uf ** 0.8), centre=700.0, phase=3.4) * db(np.interp(uf, [0, .12, .75, .97, 1], [-60, -25, -16, -14, -60])), 25.45, 0, send=0.25)

# ---------------------------------------------------------------- 3. night side of the Earth, 67:3 (4.3-7.4)
put(boom(56, 30, 2.6, 1.3, 0.3), 4.3, -4, send=0.25); put(slam('big'), 4.3, -9, send=0.2)
put(choir(4.6, [hz('D3'), hz('A3'), hz('D4'), hz('F4')], a=0.7, r=1.6, bright=1.0), 4.2, -20, send=0.5)
put(slam('soft'), 5.0, -15, send=0.1); put(slam('soft'), 5.5, -14, send=0.1)
put(choir(3.0, [hz('D4'), hz('F#4'), hz('A4')], a=1.0, r=1.4, bright=1.2), 5.6, -23, send=0.55)                  # sunrise
put(shimmer(2.4, 2400, 8200, a=1.0, r=1.2), 5.7, -26, send=0.45); ring_bell('F#5', 6.2, -22)

# ---------------------------------------------------------------- 4. the ostinato: eighths from the Moon on, sixteenths in the galaxies
CH = [(8.0, ['D4', 'A4', 'E5', 'A4']), (10.0, ['Bb3', 'F4', 'D5', 'F4']), (12.0, ['F4', 'C5', 'G5', 'C5']), (14.0, ['C4', 'G4', 'E5', 'G4']), (15.0, ['D4', 'A4', 'F#5', 'A4']), (17.0, ['G4', 'D5', 'B5', 'D5']),
      (18.0, ['D4', 'A4', 'F5', 'A4']), (19.5, ['Bb4', 'D5', 'F5', 'D5']), (21.0, ['F4', 'C5', 'A5', 'C5']), (22.0, ['C5', 'E5', 'G5', 'E5']), (23.0, None)]
t0, i = 8.0, 0
while t0 < 23.0:
    st = 0.25 if t0 < 18 else 0.125; ch = [c for c in CH if c[0] <= t0 + 1e-6][-1][1]
    if ch:
        g = np.interp(t0, [8, 10, 13, 15, 18, 21, 23], [-29, -27, -25, -21, -22, -18, -16]); f = hz(ch[i % 4]) * (2 if t0 >= 18 and (i // 4) % 2 else 1)
        put(organ(f, 0.5 if st > .2 else 0.3), t0, g - (0 if i % 4 == 0 else 2.5), pan=0.45 * np.sin(i * 1.9), send=0.4)
    t0 = round(t0 + st, 4); i += 1
for a, b, ns, g in [(8.0, 10.2, ['D2', 'D3', 'A3'], -23), (10.0, 12.2, ['Bb2', 'F3', 'Bb3'], -22), (12.0, 14.2, ['F2', 'F3', 'C4'], -21), (14.0, 15.2, ['C2', 'C3', 'G3'], -21), (15.0, 17.2, ['D2', 'D3', 'F#3', 'A3'], -17), (17.0, 18.2, ['G2', 'G3', 'B3'], -18), (18.0, 19.7, ['D2', 'D3', 'F3'], -19), (19.5, 21.2, ['Bb2', 'F3', 'D4'], -18), (21.0, 22.2, ['F2', 'C3', 'A3'], -17), (22.0, 23.3, ['C2', 'G3', 'E4'], -15)]:
    put(pad([hz(x) for x in ns], b - a + 0.5, a=0.25, r=0.5, cutoff=1900), a, g, send=0.35)

# ---------------------------------------------------------------- 5. the ladder of light: flight, hit, counter ticks, bell when the number lands
def rung(at, bell_n, g=0, fly=0.85):
    rise(at - fly, at + 0.02, -15 + g, 200, 7000); put(whoosh(fly * 0.9, True, 160, 3200), at - fly * 0.8, -18 + g, send=0.25)
    put(slam('big'), at, -5 + g, send=0.16); put(boom(58, 34, 1.3, 1.2, 0.3), at, -9 + g, send=0.2)
    for k in range(10): put(tick(k % 2), at + 0.1 + 0.5 * (k / 10) ** 0.8, -24 + g + 0.6 * k, pan=0.3 * (-1) ** k, send=0.1)
    put(slam('mid'), at + 0.6, -10 + g, send=0.12); ring_bell(bell_n, at + 0.6, -18 + g)
rung(8.05, 'D5'); rung(10.5, 'F5')
put(under(sparkles(2.0, 20, 60, 3400, 11000, 0.02), 12.0, [(12.0, -60), (12.75, -24), (13.1, -20), (13.7, -60)]), 12.0, 0, send=0.35)     # through the ice of the rings
put(under(hp(R.standard_normal(int(1.6 * SR)), 3000), 12.2, [(12.2, -70), (12.9, -33), (13.1, -31), (13.8, -70)]), 12.2, 0, send=0.3)
put(whoosh(1.3, True, 140, 5200), 12.4, -15, send=0.25)
rise(13.0, 15.12, -10, 160, 8200); put(under(np.sin(2 * np.pi * np.cumsum(np.linspace(38, 92, int(2.0 * SR))) / SR), 13.1, [(13.1, -60), (14.9, -16), (15.1, -60)]), 13.1, 0)
rung(15.1, 'A5', 2, 0.6)                                                                                                         # the Galaxy: the widest chord
put(choir(4.0, [hz('D3'), hz('A3'), hz('D4'), hz('F#4'), hz('A4')], a=0.25, r=2.0, bright=1.25), 15.05, -16, send=0.55)
put(boom(50, 28, 2.8, 1.4, 0.3), 15.1, -5, send=0.25)
rung(18.2, 'D5', 0, 0.7)
put(sparkles(4.6, 24, 90, 2600, 9500, 0.03) * np.linspace(1, 0.9, int(4.6 * SR)), 18.6, -24, send=0.4)                           # galaxies going by
put(slam('mid'), 21.15, -7, send=0.14); put(slam('mid'), 21.5, -6, send=0.14); ring_bell('A5', 21.5, -20)
rise(21.6, 23.28, -11, 180, 8800)

# ---------------------------------------------------------------- 6. the farthest point, 67:4a (23.3-25.8): almost nothing
put(boom(48, 26, 3.2, 1.2, 0.2), 23.3, -5, send=0.3)
put(choir(3.6, [hz('D4'), hz('A4'), hz('D5')], a=0.5, r=1.6, bright=1.0), 23.25, -19, send=0.7)
ring_bell('D6', 23.9, -26); ring_bell('A5', 24.45, -26); ring_bell('E6', 25.0, -30)
put(under(wind(3.2, 180, 900), 23.2, [(23.2, -60), (24, -38), (25.6, -38), (26.2, -60)]), 23.2, 0, send=0.3)

# ---------------------------------------------------------------- 7. the way back, 67:4b (25.5-29.3): everything passes in reverse
put(sweep_noise(3.8, 7600, 130, width=0.34, bands=20, reverse=True), 25.5, -9, send=0.2)
for t1, g in [(26.35, -17), (27.0, -14), (27.55, -13), (28.0, -12), (28.45, -12)]: put(whoosh(0.7, False, 150, 4200), t1 - 0.35, g, pan=0.6 * np.sin(t1 * 9), send=0.2)     # galaxies, Galaxy, Saturn, Moon, Earth
put(accel_travel(3.3, 1.6, 26.0), 25.95, -17)
put(slam('soft'), 26.5, -13, send=0.1); put(slam('soft'), 26.9, -13, send=0.1)

# ---------------------------------------------------------------- 8. the eye again, 67:4c (29.3-37): the heartbeat, slower breath, the lesson
put(boom(54, 30, 2.4, 1.3, 0.35), 29.3, -3, send=0.25); put(slam('big'), 29.3, -6, send=0.18)
for k in range(30, 40): put(thump(50, 1.0), float(k), -12 - 0.35 * (k - 30)); put(thump(43, 0.7), k + 0.24, -17 - 0.35 * (k - 30))
put(pad([hz('D3'), hz('A3'), hz('F4')], 2.6, a=0.6, r=1.0, cutoff=2200), 29.4, -18, send=0.45)
put(slam('soft'), 29.75, -13, send=0.1); put(slam('soft'), 30.1, -12, send=0.1); ring_bell('F4', 30.1, -23)
put(slam('mid'), 31.4, -8, send=0.12); put(slam('soft'), 31.62, -11, send=0.1)
put(slam('big'), 32.4, -5, send=0.16); put(boom(56, 32, 1.8, 1.2, 0.3), 32.4, -8, send=0.22); ring_bell('D5', 32.4, -17)
put(choir(5.0, [hz('D3'), hz('A3'), hz('D4'), hz('F#4'), hz('A4')], a=0.4, r=2.4, bright=1.2), 32.3, -17, send=0.55)
put(pad([hz('D2'), hz('D3'), hz('A3'), hz('F#4')], 5.0, a=0.6, r=1.6, cutoff=2400), 32.4, -17, send=0.4)
put(slam('soft'), 34.45, -13, send=0.1); put(slam('soft'), 35.1, -12, send=0.1); ring_bell('A5', 35.1, -24)

# ---------------------------------------------------------------- 9. brand sting (37-40), then a swell into frame 0
put(whoosh(0.7, True, 250, 3600), EP + 0.08, -19, send=0.2); put(reverse_swell(1.6, 300, 6000), EP + 0.86 - 1.6, -22, send=0.2)
put(boom(60, 36, 1.4, 1.2, 0.3), EP + 0.83, -10, send=0.25); put(shimmer(2.3, 2200, 7600, a=0.05, r=1.7), EP + 0.84, -22, send=0.45)
put(pad([hz('D2'), hz('A2'), hz('D3')], 2.0, a=0.7, r=1.1), EP + 1.02, -19, send=0.3); put(reverse_swell(0.95, 400, 6500), 39.05, -20, send=0.2)

# ================================================================ MIX
def ir(sec=2.6):
    n = int(sec * SR); t = np.arange(n) / SR
    Lc = lp(R.standard_normal(n) * np.exp(-t / 0.55), 5200); Rc = lp(R.standard_normal(n) * np.exp(-t / 0.55), 5200)
    pre = int(0.02 * SR); Lc = np.concatenate([np.zeros(pre), Lc])[:n]; Rc = np.concatenate([np.zeros(pre), Rc])[:n]
    return np.stack([Lc, Rc]) / np.sqrt(n) * 3.0
I = ir()
mix = MIX + np.stack([fftconvolve(REV[c], I[c])[:N] for c in range(2)])
mix = np.stack([hp(mix[c], 30, 2) for c in range(2)])
m0 = pyln.Meter(SR); mix = mix * db(-14.5 - m0.integrated_loudness(mix.T))
pk = np.abs(mix).max(0); win = int(0.005 * SR)
mix = mix * np.minimum(1, db(-1.6) / np.maximum(uniform_filter1d(maximum_filter1d(pk, win), win), 1e-9))[None, :]
f = int(0.004 * SR); mix[:, :f] *= np.linspace(0, 1, f); mix[:, -f:] *= np.linspace(1, 0, f)
os.makedirs('timing', exist_ok=True)
sf.write('timing/mix.wav', mix.T.astype(np.float32), SR, subtype='FLOAT')
m = pyln.Meter(SR)
print('mix LUFS', round(m.integrated_loudness(mix.T), 1), 'peak dBFS', round(20 * np.log10(np.abs(mix).max()), 1))
mono = mix.mean(0)
print('rms per 2 s:', [int(round(20 * np.log10(np.sqrt((mono[int(a * SR):int((a + 2) * SR)] ** 2).mean()) + 1e-9))) for a in np.arange(0, TOTAL - 2 + 1e-6, 2)])
