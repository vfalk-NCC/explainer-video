#!/usr/bin/env bash
# Everything from script to YouTube for toon videos. Runs in GitHub Actions (.github/workflows/publish-toon.yml), works locally too.
#   tools/toon_publish.sh                 every videos/*/publish.json that is not uploaded yet
#   tools/toon_publish.sh <slug>          only that one
#   BUILD_ONLY=1 tools/toon_publish.sh    render, print the titles, upload nothing
#   RENDER_ARGS="--fps 10"                quick test render
# publish.json: { "privacy": "private" | "unlisted" | "public", "publishAt": "2027-01-10T08:00:00Z" (optional schedule) }
set -euo pipefail
cd "$(dirname "$0")/.."
field() { node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1]));process.stdout.write(String(process.argv[2].split(".").reduce((o,k)=>o?.[k],j)??""))' "$1" "$2"; }
for pub in videos/${1:-*}/publish.json; do
  [ -f "$pub" ] || { echo "nothing to publish"; continue; }
  dir=$(dirname "$pub"); slug=$(basename "$dir"); out="out/$slug"
  if [ -f "$dir/youtube.json" ] && [ "$(field "$dir/youtube.json" done)" = true ]; then echo "$slug: already on YouTube"; continue; fi
  echo "=== $slug"
  mkdir -p "$out"; if [ -f "$dir/youtube.json" ]; then cp "$dir/youtube.json" "$out/"; fi   # resume a half-finished upload
  .venv/bin/python tools/toon_audio.py "$dir"
  if [ "$(field "$dir/script.json" format)" = short ]; then node tools/render.mjs "$slug" --aspect 9x16 ${RENDER_ARGS:-}
  else
    node tools/render.mjs "$slug" --aspect 16x9,9x16 ${RENDER_ARGS:-}
    node tools/shorts.mjs "$slug"; node tools/meta.mjs "$slug"
    at=$(field "$dir/script.json" youtube.thumbAt)   # beat id: the thumbnail is the frame 80 % into that beat
    if [ -n "$at" ]; then
      ts=$(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1])),b=t.beats.find(b=>b.id===process.argv[2]);if(!b)throw Error("youtube.thumbAt: no beat "+process.argv[2]);console.log((b.start+(b.end-b.start)*.8).toFixed(2))' "$out/timings.json" "$at")
      ffmpeg -y -loglevel error -ss "$ts" -i "$out/${slug}_16x9.mp4" -frames:v 1 -vf scale=1280:720 -q:v 2 "$out/thumbnail.jpg"
    fi
  fi
  args=(--privacy "$(field "$pub" privacy)"); at=$(field "$pub" publishAt); if [ -n "$at" ]; then args+=(--publish-at "$at"); fi
  if [ -n "${BUILD_ONLY:-}" ]; then .venv/bin/python tools/youtube_upload.py "$slug" "${args[@]}" --dry-run; continue; fi
  rc=0; .venv/bin/python tools/youtube_upload.py "$slug" "${args[@]}" || rc=$?
  if [ -f "$out/youtube.json" ]; then cp "$out/youtube.json" "$dir/"; fi   # keep the IDs even after a failure, so a re-run never uploads twice
  [ "$rc" = 0 ] || exit "$rc"
done
