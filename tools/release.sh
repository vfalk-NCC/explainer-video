#!/usr/bin/env bash
# Put a finished video's files on a GitHub release (tag video-<slug>), so another machine can fetch them.
# out/ is not in git (MP4s are too big); the release is how rendered files travel from the cloud to your computer.
#   tools/release.sh <slug>                    upload/replace: both MP4s, shorts, chapters.txt, mindmap.svg
#   gh release download video-<slug> -D out/<slug> --clobber    (on your computer)
#   then move out/<slug>/<slug>_short*.mp4 + shorts.json into out/<slug>/shorts/  (tools/fetch_video.sh does both)
set -euo pipefail
slug="${1:?usage: tools/release.sh <slug>}"
cd "$(dirname "$0")/.."
repo="${REPO:-$(git remote get-url origin | sed -E 's#.*github.com[:/]([^/]+/[^/.]+)(\.git)?$#\1#')}"
tag="video-$slug"
out="out/$slug"
title=$(python3 -c "import json,sys;print(json.load(open('videos/$slug/script.json'))['title'])")

files=("$out/${slug}_16x9.mp4" "$out/${slug}_9x16.mp4" "$out/chapters.txt" "$out/mindmap.svg")
[ -d "$out/shorts" ] && files+=("$out"/shorts/*.mp4 "$out/shorts/shorts.json")
for f in "${files[@]}"; do [ -f "$f" ] || { echo "missing $f" >&2; exit 1; }; done

id=$(gh api "repos/$repo/releases/tags/$tag" --jq .id 2>/dev/null || true)
if [ -z "$id" ]; then
  id=$(gh api -X POST "repos/$repo/releases" -f tag_name="$tag" -f target_commitish=main \
        -f name="$title" -f body="Rendered files for videos/$slug. Upload to YouTube: tools/fetch_video.sh $slug, then python tools/youtube_upload.py $slug" --jq .id)
fi
existing=$(gh api "repos/$repo/releases/$id/assets?per_page=100" --jq '.[] | "\(.id) \(.name)"')
for f in "${files[@]}"; do
  name=$(basename "$f")
  old=$(awk -v n="$name" '$2==n {print $1}' <<<"$existing")
  [ -n "$old" ] && gh api -X DELETE "repos/$repo/releases/assets/$old" >/dev/null
  case "$name" in *.mp4) ct=video/mp4;; *.json) ct=application/json;; *.svg) ct=image/svg+xml;; *) ct=text/plain;; esac
  for try in 1 2 3 4; do
    if gh api -X POST -H "Content-Type: $ct" "https://uploads.github.com/repos/$repo/releases/$id/assets?name=$name" \
         --input "$f" --jq .name >/dev/null; then echo "  uploaded $name"; break; fi
    [ $try = 4 ] && { echo "upload failed: $name" >&2; exit 1; }; sleep $((try * 5))
  done
done
echo "-> https://github.com/$repo/releases/tag/$tag"
