#!/usr/bin/env bash
# Uploads finished toon videos to YouTube. Runs in GitHub Actions (.github/workflows/publish-toon.yml). It never renders:
# the files come from the branch toon-upload/<slug> (tools/toon_build.sh -> the user approves -> tools/toon_handoff.sh).
#   tools/toon_publish.sh [slug]          one, or every videos/*/publish.json that is not uploaded yet
# publish.json: { "privacy": "private" | "unlisted" | "public", "publishAt": "2027-01-10T08:00:00Z" (optional schedule) }
set -euo pipefail
cd "$(dirname "$0")/.."
field() { node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1]));process.stdout.write(String(process.argv[2].split(".").reduce((o,k)=>o?.[k],j)??""))' "$1" "$2"; }
for pub in videos/${1:-*}/publish.json; do
  [ -f "$pub" ] || { echo "nothing to publish"; continue; }
  dir=$(dirname "$pub"); slug=$(basename "$dir"); out="out/$slug"
  if [ -f "$dir/youtube.json" ] && [ "$(field "$dir/youtube.json" done)" = true ]; then
    # uploaded before the channel was verified: a run for exactly this slug adds the missing thumbnail, nothing else
    if [ -z "${1:-}" ] || [ "$(field "$dir/youtube.json" thumbnail)" = true ]; then echo "$slug: already on YouTube"; continue; fi
    thumb=1
  else thumb=; fi
  echo "=== $slug"
  if [ -z "${YT_REFRESH_TOKEN:-}" ]; then echo "::error::YouTube secrets are missing in GitHub (YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN) - nothing was uploaded"; exit 1; fi
  git fetch -q --depth 1 origin "refs/heads/toon-upload/$slug" || { echo "::error::no finished files: branch toon-upload/$slug is missing - run tools/toon_handoff.sh $slug"; exit 1; }
  git archive FETCH_HEAD | tar x
  if [ -f "$dir/youtube.json" ]; then cp "$dir/youtube.json" "$out/"; fi   # resume a half-finished upload
  args=(--privacy "$(field "$pub" privacy)"); at=$(field "$pub" publishAt); if [ -n "$at" ]; then args+=(--publish-at "$at"); fi
  if [ -n "$thumb" ]; then args+=(--thumbnail-only); fi
  rc=0; python3 tools/youtube_upload.py "$slug" "${args[@]}" || rc=$?
  if [ -f "$out/youtube.json" ]; then cp "$out/youtube.json" "$dir/"; fi   # keep the IDs even after a failure, so a re-run never uploads twice
  [ "$rc" = 0 ] || exit "$rc"
done
