---
name: explainer-video
description: Produce a short 3D explainer video (HTML/three.js -> MP4 for Reels, Shorts, TikTok, YouTube) that teaches how something works at a basic level, in the "naive solution -> failure -> engineering fix -> name it" style. Use when the user gives a topic and asks for an explainer, instruction video, "förklaringsvideo", reel or short, or asks to change, re-time or re-render an existing one in videos/.
---

# Explainer video

You turn a topic into a ~2-minute, English-narrated, 3D explainer with 2D close-ups and burned-in captions, rendered to MP4.
Everything runs locally and free: Kokoro TTS (voice), three.js (3D), SVG (2D close-ups), Playwright + ffmpeg (export).

Two reference implementations (script.json + scene.js each). Read the one that fits before writing a new video - copy its patterns:
- `videos/dam-engineering/` - **"why is it shaped like this"** topics (physics, forces, failure modes). Profile-extruded cutaway, water particles.
- `videos/nsv-rock-excavation/` - **"how is it done"** process topics and construction sites (excavation, roads, tunnels, foundations).
  Height-field terrain on a grid, process steps as sweeping fronts, machines (excavator, dump truck, drill rig, drone), blueprint
  "model" mode, green/red deviation-against-design colouring.

## Workflow (follow in order, with the two approval stops)

1. **Research the topic** until you can name the 4-6 real problems the thing must overcome, and the real engineering term for each fix. Prefer the true term over a cute one. Check numbers you put on screen.
2. **Mind map -> STOP for approval.** Write `videos/<slug>/mindmap.md` in the format of the user's planning maps:
   root = title; one branch per chapter; 2-4 leaves per chapter, each one sentence. Show it to the user and wait.
   Chapters follow the story engine below. Note in one line per chapter what the viewer will SEE (the 3D gag).
3. **Script.** Write `videos/<slug>/script.json` (schema below) from the approved map. Read it aloud in your head: 2nd person, short, concrete.
4. **Voice.** `.venv/bin/python tools/tts.py videos/<slug>` -> `out/<slug>/narration.wav` + `timings.json`. Audio drives timing; never hard-code seconds in the scene.
5. **Scene.** Write `videos/<slug>/scene.js` with the kit (API below). Animate relative to beats: `T.start('id')`, `T.end('id')`, `T.dur('id')`.
6. **Review stills -> STOP for approval.** `node tools/render.mjs <slug> --stills t1,t2,... --aspect 9x16`, one still per beat that matters, then tile them:
   `ffmpeg -pattern_type glob -i 'out/<slug>/still_9x16_*.png' -vf "scale=360:-1,tile=8x2" -frames:v 1 sheet.png`. Look at the sheet yourself, fix what's wrong
   (subject cropped or hidden behind captions/close-up, something floating, an object that never resets), re-check, then show the user.
   (The glob sorts 10 before 2 - for time order, list the files with `sort -t_ -k3 -g` and feed ffmpeg a concat list.)
   Typical first-pass faults: camera too close and too low in 9:16 (most of the frame is the dark cut face) - pull back ~1.3x and raise;
   close-ups of something high up land at the top edge - raise `target` toward the subject's top; a layer that should be gone still
   covers the next step (hide it relative to the *current* surface, not the initial one).
7. **Render.** `node tools/render.mjs <slug> --aspect 9x16` (and `--aspect 16x9` for YouTube) -> `out/<slug>/<slug>_<aspect>.mp4`.
   Run it in the background; ~2.5 fps on a CPU-only cloud box (≈30 min for 2:20), far faster on a machine with a GPU.
8. **HTML version.** `node tools/bundle.mjs <slug>` -> `out/<slug>/web/` (standalone player: three.js + font from CDN, everything else beside
   `index.html`). Publish that folder as a private Artifact (index.html as the page, the other files via `files`) so the user can watch it in a browser.
9. **Publish kit.** `node tools/meta.mjs <slug>` -> `chapters.txt` (YouTube description with chapters) and `mindmap.svg`. Hand over MP4s + these.

Use `node tools/serve.mjs` and `http://localhost:8080/engine/player.html?v=<slug>` for live preview with audio (space = play, arrows = ±2s, aspect switch).

## The story engine (this is what makes it work)

Every chapter is one loop of:

1. **Build the naive version** - "Pour a straight concrete wall across a river - you already have a dam."
2. **Reveal the hidden force** - "But water doesn't push evenly."
3. **Let it fail, visibly and dramatically** - "...tips your wall right over, like a domino." (camera shake, collapse)
4. **Rewind and apply the fix** - "So you slope the back side outward..." (visual rewind of the failure, then the new geometry)
5. **Name it** - "That's the spillway." -> `term` beat, a big yellow card.

The fix from chapter N is the starting state of chapter N+1, which reveals the next force ("But water doesn't only push from the front..."). 4-5 loops, then an
**outro that re-frames something the viewer has seen in real life** ("Next time you see a dam shooting an arc of water... it isn't a show for tourists.").

**Process topics** (the user gives a sequence of work steps, e.g. "1. strip soil, 2. scan, ... 9. check against the model"): keep their order and
cover every step, grouping 8-10 steps into 5-6 chapters. The loop becomes *the tempting shortcut -> why it goes wrong (shake, rewind) -> how
it's really done -> name it*: "One giant charge, right?" -> flyrock, cracks past the line -> drill plan from the model, contour holes, ms delays
-> CONTOUR BLASTING. Not every step needs a failure - a quick "So you..." step (load and haul) is fine between two loops. End on the finished
result matching the plan, then the real-life outro. If the user names a real project/client, confirm they may be named before scripting.

Writing rules:
- English, 2nd person ("you build", "your wall"), present tense. Basic level: no jargon until the moment it gets its name.
- One idea per sentence, 6-16 words. Physical verbs: shoves, sneaks, chews, rockets, pins.
- Every chapter must cover a real, major part of the process - simplify, never skip. Numbers only if verifiable (e.g. "+1 atmosphere per 10 m").
- Total 120-150 s narration (~330-380 words). Hook in the first 3 s.
- Mark 1-2 key words per beat with `*asterisks*` -> highlighted yellow in captions.

## script.json

```json
{
  "title": "Why dams are shaped the way they are",
  "hook": "One-line description for the post",
  "voice": "am_michael", "speed": 1.0,          // Kokoro voices: am_michael, am_adam, am_eric, af_heart, af_bella, bm_george, bf_emma ...
  "leadIn": 0.3, "gap": 0.22, "chapterGap": 0.55, "tail": 2.0,
  "chapters": [
    { "title": "The basic shape",
      "beats": [
        { "id": "wall", "say": "Build a thick, straight concrete wall across a river, and you've already made a *dam*." },
        { "id": "term1", "say": "That's a *gravity dam*.", "term": "GRAVITY DAM" }
      ] }
  ]
}
```
Beat options: `id` (unique, short - the scene uses it), `say`, `term` (shows the term card instead of a caption; kicker = text before the term),
`pause` (seconds of silence after), `note` (short summary used in the mind map instead of `say`), `caption: false`, `voice`, `speed`.
After editing one line: `tools/tts.py videos/<slug> --only id1,id2` re-voices just those beats.

## scene.js API

```js
export default function build({ THREE, kit, scene, camera, T, orient }) {
  // create objects once here ...
  return { update(t) { /* set ALL state from t - pure function, no accumulation */
    return { camera: {pos, target, fov}, sky: [top, bottom], shake, detail: {svg, p, anchor, tag}, labels: [{text, pos, p}], flash };
  } };
}
```
- **Determinism is mandatory.** The renderer seeks to arbitrary times in parallel workers. No `Date`, no `Math.random`, no state carried
  between frames. Use `kit.rand(i, salt)` and compute particles from `t` (see `fract(t*rate + rand(i))` patterns in the reference).
- Timing: `kit.ramp(t, a, b, ease)` 0->1, `kit.window(t, a, b, fadeIn, fadeOut)` 0->1->0. Easing: `linear in out inOut outBack outBounce`.
  Fail-then-rewind pattern: `const fail = t < T.start('fix') ? ramp(...) : 1 - ramp(t, T.start('fix'), T.start('fix') + 0.6)`.
- Camera: `kit.camKeys(t, [{t, pos, target, fov, move}])` authored for 16:9; the runtime pulls back for 9:16 and shifts the subject into the
  upper part of the frame. Wrap in `kit.drift(cam, t)` so holds never freeze. A camera move per beat or two keeps it alive.
- Geometry: `kit.profile(material, z0, z1).set(points2D)` - a 2D cross-section extruded in depth, rebuilt only when it changes. Ideal for
  cutaway "diorama" views (dams, tunnels, roads, foundations, engines). Also `kit.box`, `kit.arrow(color).set(from, dir, len, vis)`,
  `kit.particles(n, {radius, material, geometry})` with `begin() / push(x,y,z,s) / end()`, `kit.lights()`, `kit.mat.*` (concrete, steel, mud,
  bedrock, grass, rock, water, foam, accent, danger).
- **Cutaway convention:** cut the model open on the camera side (front face) and draw flows/particles/arrows on that face, so the viewer sees
  inside. Put labels (`labels`) on the cut layers.
- **2D close-up** (`detail`): a crisp SVG diagram (1000x700 viewBox via `kit.svg(body)`) that pops up with a leader line to `anchor` (3D point).
  Use it for what 3D can't show clearly: pressure distributions, numbers, cross-section details, before/after bars. Animate with `p`
  (`kit.draw(p)` for stroke reveal, `kit.fade(p)`). Max one at a time, 3-5 per video, never on top of a term card.
- Overlays handled by the runtime: captions (from `say`), term cards (from `term`). Don't draw text in 3D.

## Look & layout rules
- Clean low-poly diorama, soft daylight, sky gradient; one accent colour (yellow #ffd23f) for highlights, red #e0453a for forces/danger.
- 9:16 safe areas: top 5-37% = close-up / term card, ~71-85% = captions, bottom 12% = platform UI. Keep the action in 15-65%.
- Exaggerate: forces as big arrows, failures with shake, water as particles. Hold the final state of a fix for a beat before moving on.

## Output specs
- 9:16 1080x1920 (Reels, Shorts, TikTok, FB) and 16:9 1920x1080 (YouTube); 30 fps; H.264 High, CRF 17, yuv420p, BT.709; AAC 192 kb/s 48 kHz,
  loudness-normalised to -14 LUFS; `+faststart`. Optional background music: drop `videos/<slug>/music.mp3` (royalty-free!) - mixed at low volume.
- `--fps 60` for extra smoothness, `--from/--to` to render a segment, `--workers N` parallel pages.
