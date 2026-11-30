#!/usr/bin/env python3
"""Narration for an explainer video: script.json -> out/<slug>/narration.wav + timings.json.

Uses Kokoro-82M (Apache-2.0) locally via kokoro-onnx. Free, offline, no API key.

    .venv/bin/python tools/tts.py videos/<slug>
    .venv/bin/python tools/tts.py videos/<slug> --voice bm_george --speed 1.05

The audio length of every beat drives the whole timeline: scenes reference beats by id,
so changing a sentence re-times the animation automatically.
"""
import argparse, json, os, re, sys
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000


def load_kokoro():
    from kokoro_onnx import Kokoro
    m = os.path.join(ROOT, "models", "kokoro-v1.0.onnx")
    v = os.path.join(ROOT, "models", "voices-v1.0.bin")
    if not (os.path.exists(m) and os.path.exists(v)):
        sys.exit("Kokoro model missing - run ./setup.sh first")
    return Kokoro(m, v)


class PiperTTS:
    """Piper (MIT) for languages Kokoro lacks, e.g. Swedish: "engine": "piper", "voice": "sv_SE-nst-medium"."""
    def __init__(self, voice):
        from piper import PiperVoice
        m = os.path.join(ROOT, "models", voice + ".onnx")
        if not os.path.exists(m):
            sys.exit(f"Piper voice missing: models/{voice}.onnx (+ .onnx.json) from huggingface.co/rhasspy/piper-voices")
        self.v = PiperVoice.load(m)

    def create(self, text, voice=None, speed=1.0, lang=None):
        from piper import SynthesisConfig
        from scipy.signal import resample_poly
        cfg = SynthesisConfig(length_scale=1.0 / speed)
        x = np.concatenate([c.audio_float_array for c in self.v.synthesize(text, syn_config=cfg)])
        sr = self.v.config.sample_rate
        if sr != SR:
            from math import gcd
            g = gcd(SR, sr)
            x = resample_poly(x, SR // g, sr // g)
        return x.astype(np.float32), SR


def trim(x, thr=0.004):
    """Trim leading/trailing near-silence so pauses are fully controlled by the script."""
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x
    a = max(0, idx[0] - int(0.02 * SR))
    b = min(len(x), idx[-1] + int(0.06 * SR))
    return x[a:b]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video_dir")
    ap.add_argument("--voice")
    ap.add_argument("--speed", type=float)
    ap.add_argument("--only", help="re-generate only these beat ids (comma separated)")
    args = ap.parse_args()

    vdir = os.path.abspath(args.video_dir)
    script = json.load(open(os.path.join(vdir, "script.json")))
    slug = os.path.basename(vdir.rstrip("/"))
    out = os.path.join(ROOT, "out", slug)
    beats_dir = os.path.join(out, "beats")
    os.makedirs(beats_dir, exist_ok=True)

    voice = args.voice or script.get("voice", "am_michael")
    speed = args.speed or script.get("speed", 1.0)
    lead = script.get("leadIn", 0.4)
    default_gap = script.get("gap", 0.25)
    chapter_gap = script.get("chapterGap", 0.5)
    only = set(args.only.split(",")) if args.only else None

    engine = script.get("engine", "kokoro")
    kokoro = PiperTTS(voice) if engine == "piper" else load_kokoro()
    lang = script.get("lang", "en-us")
    timings = {"voice": voice, "speed": speed, "beats": [], "chapters": []}
    pieces = [np.zeros(int(lead * SR), dtype=np.float32)]
    t = lead

    for ci, ch in enumerate(script["chapters"]):
        ch_start = t
        for bi, beat in enumerate(ch["beats"]):
            text = beat["say"]
            # the TTS reads text; strip emphasis markers like *word*
            spoken = beat.get("spoken") or re.sub(r"[*_]", "", text)
            wav_path = os.path.join(beats_dir, f"{beat['id']}.wav")
            if only is None or beat["id"] in only or not os.path.exists(wav_path):
                samples, sr = kokoro.create(spoken, voice=beat.get("voice", voice),
                                            speed=beat.get("speed", speed), lang=lang)
                assert sr == SR
                samples = trim(samples.astype(np.float32))
                sf.write(wav_path, samples, SR)
            else:
                samples, _ = sf.read(wav_path, dtype="float32")
            dur = len(samples) / SR
            timings["beats"].append({"id": beat["id"], "chapter": ci, "start": round(t, 3),
                                     "end": round(t + dur, 3), "say": text})
            pieces.append(samples)
            t += dur
            last = bi == len(ch["beats"]) - 1
            gap = beat.get("pause", chapter_gap if last else default_gap)
            pieces.append(np.zeros(int(gap * SR), dtype=np.float32))
            t += gap
            print(f"  {beat['id']:<12} {dur:5.2f}s  {spoken[:70]}")
        timings["chapters"].append({"title": ch["title"], "start": round(ch_start, 3), "end": round(t, 3)})

    tail = script.get("tail", 1.5)
    pieces.append(np.zeros(int(tail * SR), dtype=np.float32))
    t += tail
    timings["duration"] = round(t, 3)

    audio = np.concatenate(pieces)
    peak = np.max(np.abs(audio)) or 1.0
    audio = audio / peak * 0.89  # normalise to about -1 dBFS
    sf.write(os.path.join(out, "narration.wav"), audio, SR)
    json.dump(timings, open(os.path.join(out, "timings.json"), "w"), indent=1)
    print(f"\n{len(timings['beats'])} beats, {t:.1f}s -> {out}/narration.wav, timings.json")


if __name__ == "__main__":
    main()
