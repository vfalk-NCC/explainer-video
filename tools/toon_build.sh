#!/usr/bin/env bash
# Toon video, script -> finished files in out/<slug>/, nothing leaves the machine:
# voices -> render 720p/30 fps (16:9 + 9:16) -> Shorts -> thumbnail -> titles.
#   tools/toon_build.sh <slug>                      about 1 h for a 1:40 episode in a cloud session: run it in the background
#   HEIGHT=1080 tools/toon_build.sh <slug>          about twice as slow
#   SKIP_RENDER=1 tools/toon_build.sh <slug>        the mp4s in out/ are up to date: only Shorts, thumbnail and titles
set -euo pipefail
cd "$(dirname "$0")/.."
slug=${1:?usage: tools/toon_build.sh <slug>}; dir="videos/$slug"; out="out/$slug"; mkdir -p "$out"
field() { node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1]));process.stdout.write(String(process.argv[2].split(".").reduce((o,k)=>o?.[k],j)??""))' "$1" "$2"; }
fmt=$(field "$dir/script.json" format); aspects=16x9,9x16; [ "$fmt" = short ] && aspects=9x16
if [ -z "${SKIP_RENDER:-}" ]; then
  .venv/bin/python tools/toon_audio.py "$dir"
  node tools/render.mjs "$slug" --aspect "$aspects" --height "${HEIGHT:-720}" ${RENDER_ARGS:-}
fi
if [ "$fmt" != short ]; then
  rm -rf "$out/shorts"; node tools/shorts.mjs "$slug"; node tools/meta.mjs "$slug"
  at=$(field "$dir/script.json" youtube.thumbAt)   # beat id: the thumbnail is the frame 80 % into that beat
  if [ -n "$at" ]; then
    ts=$(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1])),b=t.beats.find(b=>b.id===process.argv[2]);if(!b)throw Error("youtube.thumbAt: no beat "+process.argv[2]);console.log((b.start+(b.end-b.start)*.8).toFixed(2))' "$out/timings.json" "$at")
    ffmpeg -y -loglevel error -ss "$ts" -i "$out/${slug}_16x9.mp4" -frames:v 1 -vf scale=1280:720 -q:v 2 "$out/thumbnail.jpg"
  fi
fi
python3 tools/youtube_upload.py "$slug" --dry-run
