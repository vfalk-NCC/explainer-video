#!/usr/bin/env python3
"""All sound for a toon video: script.json -> out/<slug>/narration.wav (voices), soundbed.wav (SFX + music), timings.json.

    .venv/bin/python tools/toon_audio.py videos/<slug>            # everything (voices are cached per line)
    .venv/bin/python tools/toon_audio.py videos/<slug> --check    # only the script rules, no sound
    .venv/bin/python tools/toon_audio.py --sfx-list

Voices: Kokoro (local, free) + per-character pitch from engine/toon-cast.json. SFX and music are synthesised here, so there is
nothing to license and nothing that can trigger a copyright claim.
"""
import argparse, hashlib, json, os, re, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
SR = 24000
FPS = 30
CAST = json.load(open(os.path.join(ROOT, "engine", "toon-cast.json")))
from toon_voice import FEELS, available
HEROES = [k for k, v in CAST.items() if v.get("signature") and not v.get("tale")]  # the four of Wobbleton; a fairy tale ("tale": "<name>" in the script) has its own cast


# ---------------------------------------------------------------- sound effects (all deterministic)
def tt(d): return np.arange(int(d * SR)) / SR
def sweep(f, d):  # f: function of 0..1 -> Hz
    n = int(d * SR); return np.sin(2 * np.pi * np.cumsum(f(np.linspace(0, 1, n))) / SR)
def noise(d, seed=1): return np.random.default_rng(seed).uniform(-1, 1, int(d * SR))
def lowpass(x, k):  # moving average, k samples
    return np.convolve(x, np.ones(k) / k, mode="same")
def dec(d, rate): return np.exp(-tt(d) * rate)
def edges(x, a=0.004, b=0.02):
    na, nb = int(a * SR), int(b * SR); x = x.copy(); x[:na] *= np.linspace(0, 1, na); x[-nb:] *= np.linspace(1, 0, nb); return x
def bell(f, d, r): return sum(a * np.sin(2 * np.pi * f * m * tt(d)) * dec(d, r * m ** .5) for m, a in [(1, .6), (2.76, .25), (5.4, .12)])
def seq(parts):  # [(sound, at)]
    out = np.zeros(max(int(a * SR) + len(s) for s, a in parts))
    for s, a in parts: i = int(a * SR); out[i:i + len(s)] += s
    return out

SFX = {
    "boom": lambda: sweep(lambda u: 130 * np.exp(-2.2 * u) + 42, .5) * dec(.5, 8) + .3 * lowpass(noise(.5), 12) * dec(.5, 25),
    "bigboom": lambda: 1.2 * sweep(lambda u: 120 * np.exp(-3 * u) + 32, 1.1) * dec(1.1, 3.6) + .5 * lowpass(noise(1.1, 2), 25) * dec(1.1, 6),
    "zip": lambda: .5 * sweep(lambda u: 500 + 1900 * u ** 2, .16),
    "zap": lambda: .5 * np.sign(sweep(lambda u: 2200 - 1800 * u + 300 * np.sin(u * 160), .4)) * dec(.4, 7) + .25 * noise(.4, 3) * dec(.4, 14),
    "clonk": lambda: bell(310, .28, 18) + .4 * bell(485, .28, 26),
    "ding": lambda: .9 * bell(1568, 1.2, 4),
    "stretch": lambda: .35 * sweep(lambda u: 180 + 420 * u ** 1.6 + 14 * np.sin(u * 190), .9),
    "boing": lambda: .6 * sweep(lambda u: 210 + 150 * np.sin(u * 2 * np.pi * 9) * np.exp(-2.4 * u) + 90 * u, .7) * dec(.7, 4),
    "pop": lambda: .8 * sweep(lambda u: 300 + 900 * u, .07) * dec(.07, 20),
    "whoosh": lambda: 1.6 * lowpass(noise(.5, 4), 9) * np.sin(np.pi * np.linspace(0, 1, int(.5 * SR))) ** 2,
    "slideup": lambda: .4 * sweep(lambda u: 380 + 900 * u + 10 * np.sin(u * 90), .7),
    "slidedown": lambda: .4 * sweep(lambda u: 1250 - 950 * u + 10 * np.sin(u * 90), .9),
    "splat": lambda: 1.1 * lowpass(noise(.35, 5), 6) * dec(.35, 14) + .5 * sweep(lambda u: 240 - 160 * u, .35) * dec(.35, 12),
    "squeak": lambda: .35 * sweep(lambda u: 1300 + 600 * np.sin(np.pi * u), .18),
    "step": lambda: .5 * sweep(lambda u: 160 - 70 * u, .09) * dec(.09, 30),
    "thud": lambda: .9 * sweep(lambda u: 110 - 60 * u, .25) * dec(.25, 14),
    "bounce": lambda: .7 * sweep(lambda u: 170 + 60 * u, .16) * dec(.16, 18),
    "gulp": lambda: .5 * sweep(lambda u: 320 - 210 * u + 160 * (u > .6), .28),
    "crickets": lambda: .16 * np.sin(2 * np.pi * 4300 * tt(1.8)) * (np.sin(2 * np.pi * 28 * tt(1.8)) > 0) * (np.sin(2 * np.pi * 1.7 * tt(1.8)) > .1),
    "drumroll": lambda: lowpass(noise(1.4, 6), 4) * (.35 + .65 * np.linspace(0, 1, int(1.4 * SR))) * (.5 + .5 * np.sin(2 * np.pi * 23 * tt(1.4))),
    "tada": lambda: seq([(.4 * bell(523, .3, 9), 0), (.4 * bell(659, 1.1, 3), .16), (.4 * bell(784, 1.1, 3), .16), (.4 * bell(1046, 1.1, 3), .16)]),
    "sadhorn": lambda: seq([(.28 * np.sign(sweep(lambda u, f=f: f * (1 + .012 * np.sin(u * 30)), d)) * .6, a) for f, d, a in [(233, .3, 0), (220, .3, .34), (207, .3, .68), (196, .8, 1.02)]]),
    "cheer": lambda: lowpass(noise(1.8, 7), 5) * np.sin(np.pi * np.linspace(0, 1, int(1.8 * SR))) * .9,
    "pfft": lambda: 1.1 * lowpass(noise(1.8, 8), 3) * (.55 + .45 * np.sign(np.sin(2 * np.pi * np.cumsum(38 + 26 * np.sin(tt(1.8) * 9)) / SR))) * np.linspace(1, .25, int(1.8 * SR)),
    "pour": lambda: edges(.5 * lowpass(noise(1.4, 11), 5) * (.6 + .4 * np.sin(2 * np.pi * np.cumsum(9 + 5 * np.sin(tt(1.4) * 7)) / SR)) + .16 * sweep(lambda u: 420 + 260 * u + 90 * np.sin(u * 95), 1.4), .05, .25),
    "flush": lambda: edges(1.3 * lowpass(noise(1.9, 12), 7) * np.interp(tt(1.9), [0, .15, .9, 1.5, 1.9], [.2, 1, .8, .35, .1]) + .3 * sweep(lambda u: 520 - 380 * u + 60 * np.sin(u * 60 * (1 + u)), 1.9) * np.interp(tt(1.9), [0, .4, 1.4, 1.9], [0, .3, 1, .2]), .03, .3),
    "crunch": lambda: 1.2 * lowpass(noise(.3, 13), 2) * (np.sin(2 * np.pi * 34 * tt(.3)) > 0) * dec(.3, 9),
    "snore": lambda: edges(np.concatenate([.5 * np.sign(sweep(lambda u: 62 + 26 * u, .8)) * np.sin(np.pi * np.linspace(0, 1, int(.8 * SR))) * .5, np.zeros(int(.1 * SR)), .3 * sweep(lambda u: 900 - 420 * u, .8) * np.sin(np.pi * np.linspace(0, 1, int(.8 * SR)))])),
    "sniff": lambda: edges(np.concatenate([1.3 * (noise(d, 14 + i) - lowpass(noise(d, 14 + i), 6)) * np.sin(np.pi * np.linspace(0, 1, int(d * SR))) ** 2 * .7 if d > .08 else np.zeros(int(d * SR)) for i, d in enumerate([.16, .05, .2])])),
    "knock": lambda: seq([(.9 * sweep(lambda u: 230 - 70 * u, .1) * dec(.1, 34) + .25 * lowpass(noise(.1, 15), 5) * dec(.1, 60), i * .2) for i in range(3)]),
    "buzz": lambda: edges(.3 * np.sign(np.sin(2 * np.pi * np.cumsum(185 + 30 * np.sin(tt(1.6) * 19) + 16 * np.sin(tt(1.6) * 47)) / SR)) * (.6 + .4 * np.sin(tt(1.6) * 31)), .1, .3),
    "splash": lambda: 1.3 * lowpass(noise(.9, 16), 3) * dec(.9, 5) * (.7 + .3 * np.sin(tt(.9) * 60)) + .4 * sweep(lambda u: 260 + 500 * u, .9) * dec(.9, 9),
    "slam": lambda: 1.1 * sweep(lambda u: 150 - 90 * u, .5) * dec(.5, 11) + .8 * lowpass(noise(.5, 17), 4) * dec(.5, 22),
    "rustle": lambda: edges((noise(.7, 18) - lowpass(noise(.7, 18), 4)) * (.25 + .5 * (np.sin(tt(.7) * 44) > .2)) * .55, .03, .2),
    "whistle": lambda: edges(.34 * np.sin(2 * np.pi * np.cumsum(2350 + 90 * np.sign(np.sin(2 * np.pi * 34 * tt(.55)))) / SR) * np.minimum(1, dec(.55, 1.5) * 1.6) + .05 * noise(.55, 21) * dec(.55, 3)),
    "burp": lambda: edges(.6 * np.tanh(3 * np.sin(2 * np.pi * np.cumsum(95 - 32 * tt(1.3) / 1.3 + 14 * np.sin(2 * np.pi * 21 * tt(1.3))) / SR)) * (.6 + .4 * np.sin(2 * np.pi * 24 * tt(1.3))) * np.sin(np.pi * np.minimum(1, tt(1.3) / 1.3 + .08)) + .12 * lowpass(noise(1.3, 22), 8)),
    "sneeze": lambda: seq([(1.6 * lowpass(noise(1.1, 23), 3) * dec(1.1, 3.2), 0), (.9 * sweep(lambda u: 420 - 330 * u, .5) * dec(.5, 5), 0), (1.0 * sweep(lambda u: 90 - 45 * u, .9) * dec(.9, 4), .02)]),
    "growl": lambda: edges(.55 * np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(78 + 16 * np.sin(2 * np.pi * 5 * tt(.5)) + 9 * np.sin(2 * np.pi * 33 * tt(.5))) / SR)) * (.65 + .35 * np.sin(2 * np.pi * 31 * tt(.5))) * dec(.5, 2)),
    "crack": lambda: seq([(.9 * noise(.05, 31) * dec(.05, 40), 0), (.8 * noise(.06, 32) * dec(.06, 34), .09), (.9 * noise(.05, 33) * dec(.05, 40), .15), (1.1 * lowpass(noise(.5, 34), 5) * dec(.5, 8), .26), (.6 * sweep(lambda u: 240 - 150 * u, .4) * dec(.4, 7), .26)]),
    "tweet": lambda: seq([(.22 * sweep(lambda u: 2600 + 900 * np.sin(u * 9), .13), 0), (.22 * sweep(lambda u: 3100 - 700 * u, .12), .19), (.2 * sweep(lambda u: 2500 + 1200 * u, .1), .36)]),
    "twinkle": lambda: seq([(.25 * bell(f, .5, 7), i * .07) for i, f in enumerate([1047, 1319, 1568, 2093, 2637])]),
}
sfx_cache = {}
def sfx(name):
    if name not in SFX: sys.exit(f'unknown sfx "{name}" - available: {", ".join(SFX)}')
    if name not in sfx_cache: sfx_cache[name] = edges(np.asarray(SFX[name](), dtype=np.float64))
    return sfx_cache[name]


# ---------------------------------------------------------------- music: bouncy pluck bass + xylophone + hat, one mood per chapter
MOODS = {  # bpm, root midi, scale, chord roots per bar (scale degrees), melody density
    "bouncy": (124, 48, [0, 2, 4, 5, 7, 9, 11], [0, 3, 4, 0], .62),
    "sunny": (104, 53, [0, 2, 4, 5, 7, 9, 11], [0, 5, 3, 4], .5),
    "sneaky": (92, 45, [0, 2, 3, 5, 7, 8, 11], [0, 0, 3, 4], .34),
    "chase": (158, 50, [0, 2, 3, 5, 7, 8, 10], [0, 5, 6, 0], .8),
    "dreamy": (80, 55, [0, 2, 4, 7, 9], [0, 2, 3, 1], .4),
}
def music(mood, dur, seed):
    if mood == "none": return np.zeros(int(dur * SR))
    if mood not in MOODS: sys.exit(f'unknown music mood "{mood}" - available: none, {", ".join(MOODS)}')
    bpm, root, scale, chords, dens = MOODS[mood]
    rng = np.random.default_rng(seed); e8 = 30 / bpm
    out = np.zeros(int((dur + 2) * SR))
    hz = lambda deg, octv=0: 440 * 2 ** ((root + 12 * (octv + deg // len(scale)) + scale[deg % len(scale)] - 69) / 12)
    def put(s, t): i = int(t * SR); m = min(len(s), len(out) - i); out[i:i + m] += s[:m] if m > 0 else 0
    motif = [int(rng.integers(0, 5)) if rng.random() < dens else None for _ in range(16)]  # 2 bars, repeated so it is hummable
    hat = lowpass(noise(.04, 9), 2) * dec(.04, 90)
    for k in range(int(dur / e8) + 1):
        bar, step, c = k // 8, k % 8, chords[(k // 8) % len(chords)]
        t = k * e8
        if step in (0, 4): f = hz(c + (0 if step == 0 else 4), -1); put(.34 * np.sin(2 * np.pi * f * tt(.3)) * dec(.3, 9) + .1 * np.sin(4 * np.pi * f * tt(.3)) * dec(.3, 14), t)
        if step in (2, 6):
            for d in (0, 2, 4): put(.055 * np.sin(2 * np.pi * hz(c + d, 1) * tt(.16)) * dec(.16, 20), t)
        n = motif[k % 16]
        if n is not None: put(.11 * bell(hz(c + n, 2), .4, 11), t)
        if step % 2: put(.05 * hat, t)
    out = out[:int(dur * SR)]
    return edges(out, .05, min(.35, dur / 3))


# ---------------------------------------------------------------- voices
def resample(x, k): return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)

def voice_line(kokoro, who, text, speed, trim):
    """Kokoro -> pitch by resampling (moves the formants too: small = tiny character, low = giant); speaking rate is compensated."""
    c = CAST[who]; p = c["pitch"]
    x, sr = kokoro().create(text, voice=c["voice"], speed=float(np.clip(speed / p, .5, 2)), lang="en-us")
    assert sr == SR
    x = trim(np.asarray(x, dtype=np.float32)).astype(np.float64)
    if p != 1: x = resample(x if p < 1 else lowpass(x, 2), p)
    if c.get("robot"):
        t = np.arange(len(x)) / SR; x = (1 - c["robot"]) * x + c["robot"] * x * np.sign(np.sin(2 * np.pi * 68 * t)) + .25 * np.concatenate([np.zeros(170), x[:-170]])
    rms = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) if np.any(np.abs(x) > .01) else 1
    return np.tanh(x * .13 / rms * 1.2) * c.get("gain", 1)


# ---------------------------------------------------------------- script rules
def expand(script):
    """Fill in signature beats from the cast."""
    for ch in script["chapters"]:
        for b in ch["beats"]:
            b.setdefault("who", "narrator")
            if b["who"] not in CAST: sys.exit(f'beat "{b["id"]}": unknown who "{b["who"]}" - use {", ".join(CAST)}')
            if b.get("signature"):
                s = CAST[b["who"]].get("signature") or sys.exit(f'beat "{b["id"]}": {b["who"]} has no signature sound')
                b.setdefault("say", s["pop"]); b["spoken"] = s["spoken"]; b["speed"] = s["speed"]; b["recorded"] = os.path.join(ROOT, "engine", "catchphrases", b["who"] + ".wav"); b["sfx"] = [[n, f"{at}x", *g] for n, at, *g in s["sfx"]] + b.get("sfx", [])  # "0.4x" = 40 % into the line

def check(script):
    err, warn = [], []
    beats = [b for c in script["chapters"] for b in c["beats"]]
    ids = [b["id"] for b in beats]
    err += [f'duplicate beat id "{i}"' for i in sorted({i for i in ids if ids.count(i) > 1})]
    if script.get("style") != "toon": err.append('script.json needs "style": "toon"')
    done = {b["who"] for b in beats if b.get("signature")}
    err += [f'{CAST[h]["name"]} never makes the signature sound ({CAST[h]["signature"]["pop"]})' for h in ([k for k, v in CAST.items() if v.get("signature") and script["tale"] in v.get("tale", [])] if script.get("tale") else HEROES) if h not in done]
    for b in beats:
        if not b.get("say") and not b.get("dur"): err.append(f'beat "{b["id"]}" needs "say" or "dur" (silent action)')
        n = len(re.sub(r"[*_]", "", b.get("say") or "").split())
        if n > 12 and not b.get("signature"): warn.append(f'beat "{b["id"]}": {n} words - keep lines to 12 or fewer for young ears')
        if b.get("feel", "normal") not in FEELS: err.append(f'beat "{b["id"]}": unknown feel "{b["feel"]}" - use {", ".join(FEELS)}')
        if b.get("sfx"): [sfx(s[0]) for s in b["sfx"]]
    if not (script.get("youtube") or {}).get("title"): err.append('youtube.title is missing')
    if script.get("format") != "short" and not any(c.get("short") for c in script["chapters"]): warn.append('no chapter has "short" - no Shorts will be cut')
    return err, warn


_actor = None
def _start():
    """one worker = one actor with its own copy of the voice models"""
    global _actor
    from tts import load_kokoro, trim
    from toon_voice import Actor
    k = []; _actor = Actor(CAST, lambda: k[0] if k else (k.append(load_kokoro()) or k[0]), trim)

def _act(job):
    import soundfile as sf
    f, who, text, feel, takes = job; x, info = _actor.line(who, text, feel, takes); sf.write(f + ".part.wav", x, SR); os.replace(f + ".part.wav", f)
    return f'  {who:<9}{feel:<10}{text[:56]:<58}{info}'

def act_all(jobs):
    """perform all new lines, two at a time"""
    from concurrent.futures import ProcessPoolExecutor
    import multiprocessing as mp
    n = min(2, len(jobs)); os.environ["VOICE_THREADS"] = str(max(1, (os.cpu_count() or 4) // n)); print(f"  acting {len(jobs)} lines (about 15 s each) ...", flush=True)
    with ProcessPoolExecutor(n, mp_context=mp.get_context("spawn"), initializer=_start) as ex:
        for r in ex.map(_act, sorted(jobs, key=lambda j: "[" in j[2])): print(r, flush=True)

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video_dir", nargs="?"); ap.add_argument("--check", action="store_true"); ap.add_argument("--sfx-list", action="store_true")
    a = ap.parse_args()
    if a.sfx_list or not a.video_dir: return print("sfx:  ", ", ".join(SFX), "\nmusic:", ", ".join(MOODS), "none")
    vdir = os.path.abspath(a.video_dir); slug = os.path.basename(vdir)
    script = json.load(open(os.path.join(vdir, "script.json"))); expand(script)
    err, warn = check(script)
    for w in warn: print("  note:", w)
    if err: sys.exit("\n".join("  !! " + e for e in err))
    print("  script rules: ok (every signature sound present)")
    if a.check: return

    import soundfile as sf
    from tts import load_kokoro, trim
    out = os.path.join(ROOT, "out", slug); bdir = os.path.join(out, "beats"); os.makedirs(bdir, exist_ok=True)
    model = []
    def kokoro():
        if not model: model.append(load_kokoro())
        return model[0]

    acted = available()
    if not acted: print("  !! the acting voices are missing: run ./setup.sh - using flat Kokoro voices for now")
    text = lambda b: b.get("spoken") or re.sub(r"[*_]", "", b.get("say") or "")
    def voice_file(b):
        if b.get("recorded") and os.path.exists(b["recorded"]) and "act" in CAST[b["who"]]: return b["recorded"]  # catchphrase: the same recording in every video
        c = CAST[b["who"]]; key = [text(b), b.get("feel", "normal"), b.get("takes", 3), c["act"]] if acted else [text(b), b.get("speed", c["speed"]), c]
        return os.path.join(bdir, hashlib.sha1(json.dumps(key, sort_keys=True).encode()).hexdigest()[:12] + ".wav")
    if acted:
        jobs = {}
        for b in (b for c in script["chapters"] for b in c["beats"] if text(b)):
            f = voice_file(b)
            if not os.path.exists(f): jobs[f] = (f, b["who"], text(b), b.get("feel", "normal"), b.get("takes", 3))
        if jobs: act_all(list(jobs.values()))

    lead, gap, cgap, tail = (script.get(k, d) for k, d in [("leadIn", .15), ("gap", .16), ("chapterGap", .5), ("tail", 1.0)])
    T = {"beats": [], "chapters": []}; t = lead; voices, fx = [], []
    for ci, ch in enumerate(script["chapters"]):
        cs = t
        for bi, b in enumerate(ch["beats"]):
            say = b.get("say") or ""; spoken = text(b); env = []; dur = b.get("dur", 0)
            if spoken:
                speed = b.get("speed", CAST[b["who"]]["speed"])
                f = voice_file(b)
                if os.path.exists(f): x = sf.read(f, dtype="float64")[0]
                else: x = voice_line(kokoro, b["who"], spoken, speed, trim); sf.write(f, x, SR)
                dur = max(dur, len(x) / SR); voices.append((t, x))
                h = SR // FPS; e = np.sqrt(np.convolve(x ** 2, np.ones(h) / h, mode="same"))[::h]
                env = [round(float(v), 2) for v in np.clip(e / (np.percentile(e, 92) or 1), 0, 1)]
            for s in b.get("sfx", []):
                name, at = s[0], s[1] if len(s) > 1 else 0
                at = dur if at == "end" else float(at[:-1]) * dur if isinstance(at, str) else at
                fx.append((t + at, sfx(name), s[2] if len(s) > 2 else 1))
            T["beats"].append({"id": b["id"], "who": b["who"], "chapter": ci, "start": round(t, 3), "end": round(t + dur, 3), "say": say, "env": env})
            t += dur + b.get("pause", cgap if bi == len(ch["beats"]) - 1 else gap)
            print(f'  {b["id"]:<14}{b["who"]:<9}{dur:5.2f}s  {say[:60]}')
        T["chapters"].append({"title": ch["title"], "start": round(cs, 3), "end": round(t, 3)})
    t += tail; T["duration"] = round(t, 3)

    n = int(t * SR); V, B, M = np.zeros(n), np.zeros(n), np.zeros(n)
    def put(dst, at, x, g=1): i = max(0, int(at * SR)); m = min(len(x), n - i); dst[i:i + m] += g * x[:m] if m > 0 else 0
    for at, x in voices: put(V, at, x)
    for at, x, g in fx: put(B, at, x, .42 * g)
    for ci, (ch, tc) in enumerate(zip(script["chapters"], T["chapters"])):
        end = t if ci == len(script["chapters"]) - 1 else tc["end"]; s0 = 0 if ci == 0 else tc["start"]
        put(M, s0, music(ch.get("music", script.get("music", "bouncy")), end - s0, seed=int(hashlib.sha1(f"{slug}{ci}".encode()).hexdigest()[:6], 16)))
    k = int(.12 * SR); duck = 1 - .6 * np.clip(np.convolve((np.abs(V) > .02).astype(float), np.ones(k) / k, mode="same") * 2, 0, 1)
    bed = B + .55 * M * duck
    sf.write(os.path.join(out, "narration.wav"), np.clip(V * .8, -1, 1), SR)
    sf.write(os.path.join(out, "soundbed.wav"), np.tanh(bed), SR)
    json.dump(T, open(os.path.join(out, "timings.json"), "w"))
    print(f"\n{len(T['beats'])} beats, {t:.1f}s -> {out}/narration.wav, soundbed.wav, timings.json")
    if script.get("format") == "short" and t > 59: print("  !! a stand-alone Short should stay under 59 s")


if __name__ == "__main__":
    main()
