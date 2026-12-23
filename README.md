# explainer-video

Automated 3D explainer videos: topic → mind map → script → free AI voice → three.js scenes with 2D close-ups → MP4 for Reels / Shorts / TikTok / YouTube.

Built as a Claude Code skill: open this repo in Claude Code and say e.g. *"Make an explainer video about how a tunnel boring machine works"*.
The skill (`.claude/skills/explainer-video/SKILL.md`) runs the whole pipeline: it publishes the mind map as an HTML link and carries on, with one approval stop at the review stills.

**Kids' cartoons:** the second skill (`.claude/skills/toon-video/SKILL.md`) makes funny episodes and Shorts with four recurring characters (Tumbo, Zinka, Klonk, Gerda)
and publishes them to YouTube through GitHub Actions. Say e.g. *"New toon video: Klonk builds a snowman"*. Cast sheet: `videos/toon-cast/`.

## Setup (once)
```bash
./setup.sh          # npm deps, Kokoro TTS (free, local), voice model, Playwright
```
Needs Node 18+, Python 3.10+, ffmpeg.

## Manual pipeline
```bash
.venv/bin/python tools/tts.py videos/dam-engineering        # voice + timings
node tools/serve.mjs                                        # preview: http://localhost:8080/engine/player.html?v=dam-engineering
node tools/render.mjs dam-engineering --stills 5,20,60      # review frames
node tools/render.mjs dam-engineering --aspect 9x16         # → out/dam-engineering/dam-engineering_9x16.mp4
node tools/render.mjs dam-engineering --aspect 16x9         # YouTube version
node tools/mindmap.mjs dam-engineering                      # mind map as HTML (out/<slug>/mindmap.html)
node tools/meta.mjs dam-engineering                         # YouTube chapters + mind map
node tools/bundle.mjs dam-engineering                       # standalone HTML player → out/dam-engineering/web/
```

## Layout
| Path | What |
|---|---|
| `engine/` | player page, runtime (timeline, captions, term cards, 2D close-ups, camera), `kit.js` scene helpers |
| `engine/toon.js`, `engine/toon-cast.json` | cartoon characters, sets, props, auto camera; voices and signature sounds |
| `tools/toon_audio.py`, `tools/toon_build.sh`, `tools/toon_handoff.sh`, `tools/toon_publish.sh` | cartoon voices + SFX + music; build all files locally; after approval hand them to GitHub; GitHub uploads to YouTube |
| `tools/` | `tts.py` (Kokoro), `render.mjs` (Playwright → ffmpeg), `serve.mjs`, `mindmap.mjs`, `meta.mjs`, `bundle.mjs` |
| `videos/<slug>/` | `script.json` (narration, beats, terms) + `scene.js` (3D animation) — one folder per video |
| `videos/dam-engineering/` | reference: "why is it shaped like this" (physics, failure modes) |
| `videos/nsv-rock-excavation/` | reference: "how is it done" (work process on a construction site, machines, scan vs. design model) |
| `out/<slug>/` | generated audio, timings, stills, MP4s (git-ignored) |

## Licences
Kokoro-82M: Apache-2.0. three.js: MIT. Inter and Fredoka fonts: OFL. Videos you render are yours.
