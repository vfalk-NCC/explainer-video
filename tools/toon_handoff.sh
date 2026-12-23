#!/usr/bin/env bash
# ONLY after the user has watched the films and said yes: sends the finished files to GitHub as the branch toon-upload/<slug>
# (one commit without history, so main stays small). Uploading starts when videos/<slug>/publish.json is then pushed to main.
#   tools/toon_handoff.sh <slug> [--dry-run]
set -euo pipefail
cd "$(dirname "$0")/.."
slug=${1:?usage: tools/toon_handoff.sh <slug> [--dry-run]}; out="out/$slug"; branch="toon-upload/$slug"
files=(); for f in "$out/${slug}_16x9.mp4" "$out/chapters.txt" "$out/thumbnail.jpg" "$out"/shorts/*; do [ -f "$f" ] && files+=("$f"); done
if grep -q '"format": *"short"' "videos/$slug/script.json"; then files=("$out/${slug}_9x16.mp4"); fi
[ ${#files[@]} -gt 0 ] || { echo "nothing in $out - run tools/toon_build.sh $slug first"; exit 1; }
idx=$(mktemp -u); trap 'rm -f "$idx"' EXIT
GIT_INDEX_FILE=$idx git add -f "${files[@]}"
c=$(git commit-tree "$(GIT_INDEX_FILE=$idx git write-tree)" -m "Finished files for $slug")
git ls-tree -r -l "$c" | awk '{print $4, $5}'
if [ "${2:-}" = --dry-run ]; then echo "[dry-run] would push to $branch"; else git push -f origin "$c:refs/heads/$branch"; fi
