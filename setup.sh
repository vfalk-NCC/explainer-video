#!/usr/bin/env bash
# One-time setup: Node deps, Python venv with Kokoro TTS, voice model (~350 MB, Apache-2.0).
set -euo pipefail
cd "$(dirname "$0")"
npm install
python3 -m venv .venv
.venv/bin/pip install -q kokoro-onnx soundfile
mkdir -p models
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  # Hugging Face first; GitHub releases of kokoro-onnx as fallback (some sandboxed/cloud networks block huggingface.co)
  [ -s "models/$f" ] || curl -fSL -o "models/$f" "https://huggingface.co/fastrtc/kokoro-onnx/resolve/main/$f" \
    || curl -fSL -o "models/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
command -v ffmpeg >/dev/null || echo "!! install ffmpeg (brew install ffmpeg / apt install ffmpeg / winget install ffmpeg)"
node -e "require('playwright')" 2>/dev/null || { npm i -D playwright && npx playwright install chromium; }
echo "Ready. Try: node tools/serve.mjs"
