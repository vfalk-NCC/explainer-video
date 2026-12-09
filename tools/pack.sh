#!/usr/bin/env bash
# Pack a finished video for upload on another machine: both MP4s, the Shorts, shorts.json, chapters.txt, mindmap.svg.
# out/ is not in git, so this zip is how rendered files travel from the cloud session to your computer.
#   tools/pack.sh <slug>      -> out/<slug>/<slug>_youtube.zip   (send it to the user; they unpack with tools/unpack.sh)
set -euo pipefail
slug="${1:?usage: tools/pack.sh <slug>}"
cd "$(dirname "$0")/../out/$slug"
files=("${slug}_16x9.mp4" "${slug}_9x16.mp4" chapters.txt mindmap.svg)
[ -d shorts ] && files+=(shorts/*.mp4 shorts/shorts.json)
for f in "${files[@]}"; do [ -f "$f" ] || { echo "missing out/$slug/$f" >&2; exit 1; }; done
rm -f "${slug}_youtube.zip"
python3 - "${slug}_youtube.zip" "${files[@]}" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_STORED) as z:   # MP4 doesn't compress
    for f in sys.argv[2:]: z.write(f)
PY
ls -la "$PWD/${slug}_youtube.zip"
