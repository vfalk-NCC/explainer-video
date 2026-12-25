"""Acted voices for the toons: Chatterbox (Resemble AI, MIT licence) in ONNX, local and free, on the CPU.

Each character has its own invented voice: a Kokoro voice, re-pitched, reads a lively audition text once, and that recording is what
Chatterbox imitates (never a recording of a real person). Every line is performed `takes` times; speech recognition throws away takes where
words are wrong, and the liveliest of the rest wins. Lines with a [tag] ([laugh] [chuckle] [gasp] [sigh] [groan] [sniff] [shush]) go to the
Turbo model, which can make those noises. Same text + settings = same sound (seeded), so a re-run changes nothing.
Test:  .venv/bin/python tools/toon_voice.py zinka "We did it!" excited /tmp/test.wav
"""
import os, re, sys, json, difflib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 24000
MODELS = os.path.join(ROOT, "models"); START, STOP, SILENCE = 6561, 6562, 4299
TAG = re.compile(r"\[(\w[\w ]*)\]")
# how to act a line: ex = exaggeration (0.3 flat .. 1.3 over the top), temp = how unpredictable, speed, pitch and gain relative to the character
FEELS = {
    "normal":    dict(ex=.7, temp=.8),                              "excited":  dict(ex=1.05, temp=.9, speed=1.05, pitch=1.04, gain=1.08),
    "shout":     dict(ex=1.2, temp=.85, pitch=1.05, gain=1.2),      "scared":   dict(ex=1.1, temp=.95, speed=1.06, pitch=1.08),
    "sad":       dict(ex=.8, temp=.8, speed=.88, pitch=.96, gain=.9), "angry":  dict(ex=1.1, temp=.8, pitch=.97, gain=1.12),
    "sly":       dict(ex=.75, temp=.85, speed=.9, pitch=.97, gain=.92), "whisper": dict(ex=.45, temp=.7, speed=.92, gain=.62),
    "deadpan":   dict(ex=.35, temp=.65, speed=.92, pitch=.97),      "proud":    dict(ex=.95, temp=.85, speed=.95),
    "falsetto":  dict(ex=.9, temp=.85, pitch=1.32, speed=1.0),        # somebody big pretending to be somebody small
    "surprised": dict(ex=1.15, temp=.95, pitch=1.07),               "sleepy":   dict(ex=.4, temp=.75, speed=.8, pitch=.94, gain=.8),
}

def available(): return all(os.path.exists(os.path.join(MODELS, d, "language_model_q4.onnx_data")) for d in ("chatterbox", "chatterbox-turbo")) and os.path.exists(os.path.join(MODELS, "whisper", "model.bin"))

class Model:
    def __init__(s, turbo):
        import onnxruntime as ort
        from tokenizers import Tokenizer
        o = ort.SessionOptions(); o.log_severity_level = 3; o.intra_op_num_threads = int(os.environ.get("VOICE_THREADS", os.cpu_count() or 4))
        d = os.path.join(MODELS, "chatterbox-turbo" if turbo else "chatterbox"); q = "_q4" if turbo else ""
        load = lambda n: ort.InferenceSession(os.path.join(d, n + ".onnx"), o, providers=["CPUExecutionProvider"])
        s.turbo = turbo; s.enc, s.emb, s.dec, s.lm = load("speech_encoder" + q), load("embed_tokens" + q), load("conditional_decoder" + q), load("language_model_q4")
        s.tok = Tokenizer.from_file(os.path.join(d, "tokenizer.json")); s.refs = {}
        if not turbo: d = os.path.join(MODELS, "chatterbox-turbo"); s.enc2, s.dec2 = load("speech_encoder_q4"), load("conditional_decoder_q4")  # quick decoder for judging takes: 4 times faster, same words and melody
    def perform(s, text, ref, ex=.7, temp=.8, seed=0, limit=700):
        """-> the performance as speech tokens; sound() turns it into audio"""
        rng = np.random.default_rng(seed); key = ref.tobytes()[:4096]
        if key not in s.refs:
            a = {"audio_values": ref[None].astype(np.float32)}; s.refs[key] = s.enc.run(None, a), None if s.turbo else s.enc2.run(None, a)
        cond = s.refs[key][0][0]; ids = np.array([s.tok.encode(text).ids], np.int64); gen = [START]
        for i in range(limit):
            f = {"input_ids": ids}
            if not s.turbo: f |= {"position_ids": np.where(ids >= START, 0, np.arange(ids.shape[1])[None] - 1) if i == 0 else np.array([[i]], np.int64), "exaggeration": np.array([ex], np.float32)}
            e = s.emb.run(None, f)[0]
            if i == 0:
                e = np.concatenate([cond, e], 1); n = e.shape[1]; mask = np.ones((1, n), np.int64); pos = np.arange(n)[None]
                past = {x.name: np.zeros((1, 16, 0, 64), np.float32) for x in s.lm.get_inputs() if "past" in x.name}
            f = dict(inputs_embeds=e, attention_mask=mask, **past)
            if s.turbo: f["position_ids"] = pos
            lg, *present = s.lm.run(None, f); lg = lg[0, -1].astype(np.float64); u = np.unique(gen); lg[u] = np.where(lg[u] < 0, lg[u] * 1.2, lg[u] / 1.2)
            p = np.exp((lg - lg.max()) / temp); p[p < .05 * p.max()] = 0; o = np.argsort(-p); c = np.cumsum(p[o]) / p.sum(); p[o[1:][c[:-1] > .95]] = 0; p /= p.sum()
            k = int(rng.choice(len(p), p=p)); gen.append(k)
            if k == STOP: break
            ids = np.array([[k]], np.int64); mask = np.ones((1, mask.shape[1] + 1), np.int64); pos = pos[:, -1:] + 1
            for a, b in zip(past, present): past[a] = b
        return key, [x for x in gen[1:] if x < START]
    def sound(s, performance, quick=False):
        key, speech = performance; quick = quick and not s.turbo; _, prompt, xvec, feat = s.refs[key][quick]
        speech = np.array([speech + ([SILENCE] * 3 if quick or s.turbo else [])], np.int64)
        return (s.dec2 if quick else s.dec).run(None, {"speech_tokens": np.concatenate([prompt, speech], 1), "speaker_embeddings": xvec, "speaker_features": feat})[0].squeeze().astype(np.float64)
    def say(s, *a, **k): return s.sound(s.perform(*a, **k))

def f0(x):
    """pitch per 20 ms (Hz), voiced frames only"""
    n, h, out = 1024, 480, []
    for i in range(0, len(x) - n, h):
        w = x[i:i + n] * np.hanning(n)
        if np.sqrt(np.mean(w ** 2)) < .012: continue
        a = np.fft.irfft(np.abs(np.fft.rfft(w, 2 * n)) ** 2)[:n]; lo, hi = SR // 700, SR // 90; k = lo + int(np.argmax(a[lo:hi]))
        if a[k] > .35 * a[0]: out.append(SR / k)
    return np.array(out)

def liveliness(x):
    """how much the melody moves, in semitones: about 2 = reading aloud, 5+ = acting"""
    p = f0(x); return float(np.std(12 * np.log2(p / np.median(p)))) if len(p) > 8 else 0.

def stretch(x, k):
    """k > 1 = longer, same pitch (WSOLA)"""
    if abs(k - 1) < .02 or len(x) < 3000: return x
    n, h, s = 1024, 512, 256; win = np.hanning(n); m = int(len(x) * k); out, wt = np.zeros(m + 2 * n), np.zeros(m + 2 * n); x = np.concatenate([np.zeros(s), x, np.zeros(2 * n + s)]); prev = None
    for o in range(0, m, h):
        a = int(o / k) + s
        if prev is not None: tail = x[prev + h:prev + h + n]; c = np.correlate(x[a - s:a + s + n], tail, "valid") if len(tail) == n else np.zeros(1); a = a - s + int(np.argmax(c))
        out[o:o + n] += x[a:a + n] * win; wt[o:o + n] += win; prev = a
    return (out / np.maximum(wt, .1))[:m]

class Actor:
    def __init__(s, cast, kokoro, trim): s.cast, s.kokoro, s.trim, s.m, s.ref, s.ears = cast, kokoro, trim, {}, {}, None
    def model(s, turbo):
        if turbo not in s.m: s.m.clear(); s.m[turbo] = Model(turbo)  # one at a time: 2 GB each
        return s.m[turbo]
    def reference(s, who):
        if who not in s.ref:
            v = s.cast[who]["act"]; p = v["refPitch"]; names = v["voice"] if isinstance(v["voice"], dict) else {v["voice"]: 1}; k = s.kokoro()
            style = sum(k.get_voice_style(n) * w for n, w in names.items()).astype(np.float32)  # a mix of voices = a voice nobody has
            x, _ = k.create(v["audition"], voice=style, speed=float(np.clip(v.get("refSpeed", 1) / p, .5, 2)), lang="en-us")
            x = np.interp(np.arange(0, len(x) - 1, p), np.arange(len(x)), x); s.ref[who] = (x * .12 / np.sqrt(np.mean(x ** 2))).astype(np.float32)
        return s.ref[who]
    def heard(s, x):
        if s.ears is None:
            from faster_whisper import WhisperModel
            s.ears = WhisperModel(os.path.join(MODELS, "whisper"), device="cpu", compute_type="int8")
        y = np.interp(np.arange(0, len(x) - 1, 1.5), np.arange(len(x)), x).astype(np.float32); return " ".join(q.text for q in s.ears.transcribe(y, beam_size=1, language="en", condition_on_previous_text=False)[0])
    def line(s, who, text, feel="normal", takes=3, sound=False, log=print):
        """-> mono 24 kHz. sound=True: nonsense words (a catchphrase), judged on length and melody only"""
        if feel not in FEELS: raise SystemExit(f'unknown feel "{feel}" - available: {", ".join(FEELS)}')
        text = re.sub(r"\b[A-Z]{2,}\b", lambda m: m[0].lower(), text)  # capitals get spelled out ("EVER" -> "E-bar"): loudness comes from the feel
        c = s.cast[who]["act"]; f = {**FEELS["normal"], **FEELS[feel]}; turbo = bool(TAG.search(text)); norm = lambda q: re.sub(r"[^a-z ]", "", TAG.sub("", q).lower()).split(); want = norm(text); best = None
        for i in range(takes + 3):
            m = s.model(turbo); play = m.perform(text, s.reference(who), float(np.clip(f["ex"] * c.get("ex", 1), .25, 1.4)), f["temp"], seed=1000 * i + len(text))
            if len(play[1]) < 3: continue
            x = s.trim(m.sound(play, quick=True).astype(np.float32)).astype(np.float64)
            if len(x) < 2400: continue
            sec = len(x) / SR; long = max(0, sec / max(.5, .34 * len(want) + .5) - 1.5); hear = "" if sound else s.heard(x); ok = 1. if sound or not want else difflib.SequenceMatcher(None, "".join(want), "".join(norm(hear))).ratio()
            live = liveliness(x); aim = 2.2 if feel in ("deadpan", "whisper", "sleepy") else 5.; score = 12 * min(ok, .92) - .5 * abs(live - aim) - 3 * long
            if best is None or score > best[0]: best = (score, play, ok, live, hear)
            if best[2] > .8 and (i >= takes - 1 or i >= 1 and best[0] > 12 * .9 - .8): break  # good enough: do not look further
        if best is None: raise SystemExit(f'{who}: no usable take of "{text}" - rephrase it')
        _, play, ok, live, hear = best; x = s.trim(m.sound(play).astype(np.float32)).astype(np.float64)
        if ok < .75: log(f'  !! {who}: "{text}" sounds like "{hear.strip()}" - rephrase it or set "spoken"')
        return s.finish(who, x, feel), dict(ok=round(ok, 2), live=round(live, 1), takes=i + 1, heard=hear.strip())
    def finish(s, who, x, feel="normal"):
        c = s.cast[who]["act"]; f = {**FEELS["normal"], **FEELS[feel]}; pitch = c.get("pitch", 1) * f.get("pitch", 1); speed = c.get("speed", 1) * f.get("speed", 1)
        x = stretch(x, pitch / speed)
        if pitch != 1: x = np.interp(np.arange(0, len(x) - 1, pitch), np.arange(len(x)), x)
        if c.get("robot"): t = np.arange(len(x)) / SR; d = int(.0072 * SR); x = (1 - c["robot"]) * x + c["robot"] * x * np.sin(2 * np.pi * 92 * t) + .3 * np.concatenate([np.zeros(d), x[:-d]])  # a small tin box around the voice
        rms = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) if np.any(np.abs(x) > .01) else 1
        return np.tanh(x * .15 / rms * f.get("gain", 1)) * c.get("gain", 1)

if __name__ == "__main__":
    import soundfile as sf
    from tts import load_kokoro, trim
    who, text, feel, out = sys.argv[1:5]; k = []
    a = Actor(json.load(open(os.path.join(ROOT, "engine", "toon-cast.json"))), lambda: k[0] if k else (k.append(load_kokoro()) or k[0]), trim); x, info = a.line(who, text, feel); sf.write(out, x, SR); print(info)
