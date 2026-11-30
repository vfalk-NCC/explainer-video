#!/usr/bin/env python3
"""Synthesised sound bed for dywidag-stag: quiet rhythmic music + jack / pump / slipform effects.
No samples, nothing licensed - everything is generated here from timings.json.

    .venv/bin/python videos/dywidag-stag/soundbed.py   ->  out/dywidag-stag/soundbed.wav
render.mjs mixes out/<slug>/soundbed.wav under the narration when it exists.
"""
import json, os
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "out", "dywidag-stag")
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
cuts = [S("parts") - .3, S("climb") - .3, S("vert") - .3, S("insert") - .3, S("order") - .15, S("grout") - .3, S("end") - .3]
for c in cuts:  # soft air whoosh into each cut
    nn = int(0.8 * SR); tp = np.arange(nn) / SR
    w = lp_fast(rng.standard_normal(nn), 1500) * np.sin(np.pi * tp / 0.8) ** 2 * 0.12
    place(fx, w, c - 0.5)
# slipform climbing: hydraulic stroke every 1.6 s (hiss + thunk)
t_c0, t_c1 = S("climb") + 0.4, E("pocket") + 0.8
for k, a in enumerate(np.arange(t_c0, t_c1, 1.6)):
    nn = int(0.5 * SR); tp = np.arange(nn) / SR
    hiss = lp_fast(rng.standard_normal(nn), 2500) * np.exp(-tp * 9) * 0.05
    thunk = np.sin(2 * np.pi * 90 * tp) * np.exp(-tp * 25) * 0.12
    place(fx, hiss + thunk, a)
# stressing jack: motor hum whose pitch rises with the pressure, then the nut locks
a, b = S("jack") + 1.0, E("measure") - 0.6
pr = np.clip((t - a) / (b - a), 0, 1)
ph = np.cumsum(2 * np.pi * (70 + 55 * pr) / SR)
hum = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sign(np.sin(3 * ph)) * 0.3)
fx += hum * env_at(a - 0.2, b + 0.3, 0.25) * 0.07
fx += lp_fast(noise, 3000) * env_at(a, b, 0.2) * 0.01
for at in (E("measure") - 0.35, E("measure") - 0.1):
    nn = int(0.12 * SR); tp = np.arange(nn) / SR
    place(fx, (rng.standard_normal(nn) * 0.5 + np.sin(2 * np.pi * 1800 * tp)) * np.exp(-tp * 60) * 0.12, at)
# grout pump: piston thumps + motor
a, b = S("grout") + 0.5, S("grout") + (E("grout") - S("grout")) * 0.85
for at in np.arange(a, b, 0.45):
    nn = int(0.3 * SR); tp = np.arange(nn) / SR
    place(fx, np.sin(2 * np.pi * (60 + 30 * np.exp(-tp * 20)) * tp) * np.exp(-tp * 14) * 0.16, at)
ph = np.cumsum(2 * np.pi * 48 / SR * np.ones(N))
fx += (np.sin(ph) + 0.4 * np.sin(3 * ph)) * env_at(a - 0.3, b + 0.4, 0.3) * 0.035

bed = 0.28 * music + 0.6 * fx
bed = np.clip(bed, -0.95, 0.95).astype(np.float32)
sf.write(os.path.join(OUT, "soundbed.wav"), np.stack([bed, bed], 1), SR)
print(f"-> {OUT}/soundbed.wav  ({DUR:.1f}s, peak {np.max(np.abs(bed)):.2f})")
