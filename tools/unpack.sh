#!/usr/bin/env bash
# On your computer: unpack a video zip from tools/pack.sh into out/<slug>/ (ready for tools/youtube_upload.py).
#   tools/unpack.sh ~/Downloads/<slug>_youtube.zip
set -euo pipefail
zip="${1:?usage: tools/unpack.sh <path to slug_youtube.zip>}"
slug=$(basename "$zip" _youtube.zip)
cd "$(dirname "$0")/.."
mkdir -p "out/$slug"
python3 -c "import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])" "$zip" "out/$slug"
find "out/$slug" -maxdepth 2 -type f | sort
