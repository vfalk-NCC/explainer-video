#!/usr/bin/env bash
# Pack a finished video for upload from your own computer (Google refuses YouTube API calls from the cloud session).
# The zip is self-contained: the uploader + its requirements + script.json + rendered files, in repo layout,
# so on the user's machine it only needs Python - no git checkout.
#   tools/pack.sh <slug>      -> out/<slug>/<slug>_youtube.zip   (send it with SendUserFile)
# On the user's computer: unzip anywhere, then (Windows: py / .venv\Scripts\python)
#   python -m venv .venv && .venv/bin/pip install -r tools/requirements-youtube.txt
#   .venv/bin/python tools/youtube_upload.py <slug> --dry-run   then without --dry-run
set -euo pipefail
slug="${1:?usage: tools/pack.sh <slug>}"
cd "$(dirname "$0")/.."
o="out/$slug"
files=(tools/youtube_upload.py tools/requirements-youtube.txt "videos/$slug/script.json"
       "$o/${slug}_16x9.mp4" "$o/${slug}_9x16.mp4" "$o/chapters.txt" "$o/mindmap.svg")
[ -d "$o/shorts" ] && files+=("$o"/shorts/*.mp4 "$o/shorts/shorts.json")
[ -f "$o/youtube.json" ] && files+=("$o/youtube.json")
for f in "${files[@]}"; do [ -f "$f" ] || { echo "missing $f" >&2; exit 1; }; done
rm -f "$o/${slug}_youtube.zip"
python3 - "$o/${slug}_youtube.zip" "$slug" "${files[@]}" <<'PY'
import sys, zipfile
zf, slug, files = sys.argv[1], sys.argv[2], sys.argv[3:]
with zipfile.ZipFile(zf, 'w', zipfile.ZIP_STORED) as z:   # MP4 doesn't compress
    for f in files: z.write(f, f'{slug}_youtube/{f}')
PY
ls -la "$PWD/$o/${slug}_youtube.zip"
