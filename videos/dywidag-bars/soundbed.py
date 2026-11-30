#!/usr/bin/env python3
"""Synthesised sound bed for dywidag-stag: quiet rhythmic music + jack / pump / slipform effects.
No samples, nothing licensed - everything is generated here from timings.json.

    .venv/bin/python videos/dywidag-bars/soundbed.py   ->  out/dywidag-stag/soundbed.wav
render.mjs mixes out/<slug>/soundbed.wav under the narration when it exists.
"""
import json, os
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "out", "dywidag-bars")
SR = 48000
tim = json.load(open(os.path.join(OUT, "timings.json")))
B = {b["id"]: b for b in tim["beats"]}
S = lambda i: B[i]["start"]
E = lambda i: B[i]["end"]
DUR = tim["duration"]
N = int(DUR * SR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)


def env_at(a, b, fade=0.3):
    """0 outside [a,b], smooth fades at the edges."""
    e = np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)
    return e * e * (3 - 2 * e)


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):  # small signals only
        acc = (1 - a) * x[i] + a * acc; y[i] = acc
    return y


def lp_fast(x, fc, passes=2):
    # cheap low-pass via moving average (good enough for noise shaping)
    k = max(1, int(SR / fc / 2))
    ker = np.ones(k) / k
    for _ in range(passes):
        x = np.convolve(x, ker, mode="same")
    return x


def place(buf, sig, at):
    i = int(at * SR)
    if i >= len(buf) or i + len(sig) <= 0: return
    j = min(len(buf), i + len(sig)); s0 = max(0, -i)
    buf[max(0, i):j] += sig[s0:s0 + j - max(0, i)]


# ---------------------------------------------------------------- music: A minor, 80 bpm, Am F C G
bpm = 80; beat = 60 / bpm; bar = 4 * beat
chords = [[57, 60, 64], [53, 57, 60], [48, 55, 60], [55, 59, 62]]
f = lambda m: 440 * 2 ** ((m - 69) / 12)
music = np.zeros(N)
nb = int(DUR / bar) + 1
for k in range(nb):
    ch = chords[k % 4]; t0 = k * bar
    n = int(bar * 1.15 * SR); tt = np.arange(n) / SR
    pad_env = np.minimum(1, tt / 0.8) * np.minimum(1, (bar * 1.15 - tt) / 0.6)
    pad = sum(np.sin(2 * np.pi * f(m) * tt * (1 + d)) for m in ch for d in (-0.002, 0.002)) / 6
    pad += 0.25 * np.sin(2 * np.pi * f(ch[0] - 12) * tt)
    place(music, 0.16 * pad * pad_env, t0)
    for e8 in range(8):  # soft plucked arpeggio on eighths
        m = ch[[0, 1, 2, 1, 0, 2, 1, 2][e8]] + 12
        nn = int(0.6 * SR); tp = np.arange(nn) / SR
        pl = np.sin(2 * np.pi * f(m) * tp) * np.exp(-tp * 7) * (0.07 if e8 % 2 == 0 else 0.045)
        place(music, pl, t0 + e8 * beat / 2)
    for q in (0, 2):  # muted low pulse
        nn = int(0.35 * SR); tp = np.arange(nn) / SR
        kick = np.sin(2 * np.pi * (55 + 40 * np.exp(-tp * 30)) * tp) * np.exp(-tp * 12) * 0.22
        place(music, kick, t0 + q * beat)
music *= np.clip(t / 2.5, 0, 1) * np.clip((DUR - t) / 3.0, 0, 1)

# duck under the voice
voice, vsr = sf.read(os.path.join(OUT, "narration.wav"), dtype="float32")
if voice.ndim > 1: voice = voice.mean(1)
venv = np.abs(np.interp(t, np.arange(len(voice)) / vsr, voice))
venv = lp_fast(venv, 4, 1)
duck = 1 - 0.55 * np.clip(venv / 0.05, 0, 1)
music *= lp_fast(duck, 3, 1)

# ---------------------------------------------------------------- effects
fx = np.zeros(N)
noise = rng.standard_normal(N)
D = lambda i: E(i) - S(i)


def burst(at, dur, fc, decay, amp):
    nn = int(dur * SR); tp = np.arange(nn) / SR
    place(fx, lp_fast(rng.standard_normal(nn), fc) * np.exp(-tp * decay) * amp, at)


def thump(at, f0, decay, amp, dur=0.4):
    nn = int(dur * SR); tp = np.arange(nn) / SR
    place(fx, np.sin(2 * np.pi * (f0 + f0 * 0.7 * np.exp(-tp * 25)) * tp) * np.exp(-tp * decay) * amp, at)


cuts = [S("how") - .3, S("parts") - .3, S("insert") - .3, S("oneside") - .3, S("hollow") - .3, S("outro1") - .3]
for c in cuts:  # soft air whoosh into each cut
    nn = int(0.8 * SR); tp = np.arange(nn) / SR
    place(fx, lp_fast(rng.standard_normal(nn), 1500) * np.sin(np.pi * tp / 0.8) ** 2 * 0.12, c - 0.5)
# slipforming (ch1 rise + ch2 climb): hydraulic strokes
for a, b in ((S("slip") + 0.6, E("slip")), (S("lay") + 0.8, S("term2") + 0.6)):
    for at in np.arange(a, b, 1.4):
        burst(at, 0.5, 2500, 9, 0.05); thump(at, 90, 25, 0.12)
# walls bulge and crack: low groan + sharp cracks
a = S("crack") - 0.2
ph = np.cumsum(2 * np.pi * (40 + 8 * np.sin(t * 3)) / SR)
fx += np.sin(ph) * env_at(a, S("crack") + 2.4, 0.4) * 0.08
for k, at in enumerate([S("crack") + 0.95, S("crack") + 1.2, S("crack") + 1.55, S("crack") + 1.8]):
    burst(at, 0.25, 6000, 30, 0.35 - 0.05 * k); thump(at, 70, 20, 0.15)
# drill: whine + grinding when it bites the rebar
a, b = S("drill") + 0.1, E("drill") - 0.1
ph = np.cumsum(2 * np.pi * (180 + 20 * np.sin(t * 7)) / SR)
fx += (np.sin(ph) * 0.5 + np.sign(np.sin(ph)) * 0.15) * env_at(a, b, 0.2) * 0.06
fx += lp_fast(noise, 5000) * env_at(a + 0.3, b, 0.15) * (0.6 + 0.4 * np.sin(t * 2 * np.pi * 2.5) ** 2) * 0.05
# rain on the facade anchors
fx += lp_fast(noise, 7000, 1) * env_at(S("stick") + 0.6, S("recess") + 0.4, 0.5) * 0.03
# stressing jack hum, rising with pressure; nut locks
a, b = S("jack") + 1.6, E("record") - 0.5
pr = np.clip((t - a) / (b - a), 0, 1)
ph = np.cumsum(2 * np.pi * (70 + 55 * pr) / SR)
fx += (np.sin(ph) + 0.5 * np.sin(2 * ph)) * env_at(a - 0.2, b + 0.3, 0.25) * 0.07
for at in (E("record") - 0.45, E("record") - 0.2):
    burst(at, 0.12, 6000, 60, 0.15)
# one-sided stressing: building creaks as it bends
a = S("oneside") + 1.2
ph = np.cumsum(2 * np.pi * (55 + 25 * np.clip((t - a) / 2.2, 0, 1)) / SR)
fx += np.sign(np.sin(ph)) * lp_fast(np.abs(noise), 800, 1) * env_at(a, S("oneside") + 3.6, 0.3) * 0.05
burst(S("oneside") + 2.5, 0.4, 3000, 12, 0.2); thump(S("oneside") + 2.5, 60, 10, 0.2, 0.6)
# order: soft ticks as pockets light up
sq0, sq1 = S("order") + 1.0, E("order") + 0.2
for k in range(8):
    nn = int(0.15 * SR); tp = np.arange(nn) / SR
    place(fx, np.sin(2 * np.pi * 880 * tp) * np.exp(-tp * 30) * 0.05, sq0 + k * (sq1 - sq0) / 8)
# water trickle, then the bar snaps
fx += lp_fast(noise, 2500) * env_at(S("rust") - 0.2, S("rust") + D("rust") * 0.65, 0.4) * (0.5 + 0.5 * np.sin(t * 13) ** 2) * 0.025
snap = S("rust") + D("rust") * 0.68
burst(snap, 0.3, 9000, 25, 0.4); thump(snap, 120, 18, 0.2)
# grout pump
a, b = S("pump") + 0.7, S("pump") + D("pump") * 0.9
for at in np.arange(a, b, 0.45):
    thump(at, 60, 14, 0.16, 0.3)
ph = np.cumsum(2 * np.pi * 48 / SR * np.ones(N))
fx += (np.sin(ph) + 0.4 * np.sin(3 * ph)) * env_at(a - 0.3, b + 0.4, 0.3) * 0.035

bed = 0.28 * music + 0.6 * fx
bed = np.clip(bed, -0.95, 0.95).astype(np.float32)
sf.write(os.path.join(OUT, "soundbed.wav"), np.stack([bed, bed], 1), SR)
print(f"-> {OUT}/soundbed.wav  ({DUR:.1f}s, peak {np.max(np.abs(bed)):.2f})")
