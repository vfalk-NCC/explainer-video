#!/usr/bin/env bash
# On your computer: fetch a video's rendered files from its GitHub release (made by tools/release.sh) into out/<slug>/.
#   tools/fetch_video.sh <slug>
set -euo pipefail
slug="${1:?usage: tools/fetch_video.sh <slug>}"
cd "$(dirname "$0")/.."
out="out/$slug"
mkdir -p "$out/shorts"
gh release download "video-$slug" -D "$out" --clobber
shopt -s nullglob
for f in "$out"/"${slug}"_short*.mp4 "$out/shorts.json"; do mv -f "$f" "$out/shorts/"; done
ls -la "$out" "$out/shorts"
