#!/usr/bin/env bash
# One-time setup: Node deps, Python venv with Kokoro TTS, voice models (Kokoro ~350 MB, Apache-2.0; acting voices for the toons, Chatterbox ~2.2 GB, MIT).
set -euo pipefail
cd "$(dirname "$0")"
npm install
python3 -m venv .venv
.venv/bin/pip install -q kokoro-onnx soundfile tokenizers faster-whisper
mkdir -p models
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  # Hugging Face first; GitHub releases of kokoro-onnx as fallback (some sandboxed/cloud networks block huggingface.co)
  [ -s "models/$f" ] || curl -fSL -o "models/$f" "https://huggingface.co/fastrtc/kokoro-onnx/resolve/main/$f" \
    || curl -fSL -o "models/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
# acted cartoon voices (tools/toon_voice.py) + the small speech recogniser that checks them
get() { mkdir -p "models/$1"; [ -s "models/$1/$(basename "$3")" ] || { curl -fSL --retry 5 -o "models/$1/$(basename "$3").part" "https://huggingface.co/$2/resolve/main/$3" && mv "models/$1/$(basename "$3").part" "models/$1/$(basename "$3")"; }; }
get chatterbox onnx-community/chatterbox-ONNX tokenizer.json
for f in speech_encoder embed_tokens conditional_decoder language_model_q4; do for x in onnx onnx_data; do get chatterbox onnx-community/chatterbox-ONNX onnx/$f.$x; done; done
get chatterbox-turbo ResembleAI/chatterbox-turbo-ONNX tokenizer.json
for f in speech_encoder embed_tokens conditional_decoder language_model; do for x in onnx onnx_data; do get chatterbox-turbo ResembleAI/chatterbox-turbo-ONNX onnx/${f}_q4.$x; done; done
for f in config.json model.bin tokenizer.json vocabulary.txt; do get whisper Systran/faster-whisper-base.en $f; done
command -v ffmpeg >/dev/null || echo "!! install ffmpeg (brew install ffmpeg / apt install ffmpeg / winget install ffmpeg)"
node -e "require('playwright')" 2>/dev/null || { npm i -D playwright && npx playwright install chromium; }
echo "Ready. Try: node tools/serve.mjs"
