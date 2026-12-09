---
name: explainer-video
description: Produce a short 3D explainer video (HTML/three.js -> MP4 for Reels, Shorts, TikTok, YouTube) that teaches how something works at a basic level, in the "naive solution -> failure -> engineering fix -> name it" style. Use when the user gives a topic and asks for an explainer, instruction video, "förklaringsvideo", reel or short, or asks to change, re-time or re-render an existing one in videos/.
---

# Explainer video

You turn a topic into a ~2-minute, English-narrated, 3D explainer with 2D close-ups and burned-in captions, rendered to MP4.
Everything runs locally and free: Kokoro TTS (voice), three.js (3D), SVG (2D close-ups), Playwright + ffmpeg (export).

**Always English** - narration, captions, term cards and on-screen labels - even when the brief is written in Swedish or another
language. Don't ask about language and don't make a second-language version (a Swedish voice was tested and rejected).
Each video is delivered as exactly two MP4s: 9:16 and 16:9.

Brief template for the user: `videos/BRIEF-TEMPLATE.md`.
Two reference implementations (script.json + scene.js each). Read the one that fits before writing a new video - copy its patterns:
- `videos/dam-engineering/` - **"why is it shaped like this"** topics (physics, forces, failure modes). Profile-extruded cutaway, water particles.
- `videos/nsv-rock-excavation/` - **"how is it done"** process topics and construction sites (excavation, roads, tunnels, foundations).
  Height-field terrain on a grid, process steps as sweeping fronts, machines (excavator, dump truck, drill rig, drone), blueprint
  "model" mode, green/red deviation-against-design colouring.

Series reference: `videos/nsv-01-rock-excavation` … `videos/nsv-07-finished-plant` (plan in `videos/NSV-SERIES.md`). Read it before any
multi-part series, where the last frame of one film must be the first frame of the next. Copy these patterns:
- **One shared world.** `videos/nsv-site.js` builds the whole site once (`createSite`) and drives it from one state object; `stageState(n)` is the
  site as film n leaves it. Film N starts from `stageState(N-1)` and animates towards `stageState(N)`. Each scene imports it with
  `from '../nsv-site.js'` (`tools/bundle.mjs` copies shared files into `web/`).
- **Same camera at both ends.** Start and end every film on one shared `HANDOFF` camera; `site.camera(t, keys, T)` fades the drift to zero at both
  ends so the frames match exactly. Loops (spinning shafts, belts) end on whole turns/periods so the end state equals rest.
- **Series overlays from script.json.** `"series": {"label", "index", "total"}` shows the badge ("NSV · PRODUCTION METHOD · 03 / 07"),
  `"next": {"title"}` shows a yellow "NEXT EPISODE" card in the tail, and `termSub` on a term beat adds a second line (e.g. the Swedish term).
- **Check the seams.** Render the last frame of N and the first of N+1 and compare them side by side (SSIM ≈ 1).
- The final episode can end with a recap that lights up every earlier layer in turn (see `nsv-07-finished-plant`).

## Workflow (follow in order; one approval stop, at the review stills)

0. **Brief.** If the skill is started without a topic, or the user asks for the template ("mallen", "brief template"), reply
   with the full content of `videos/BRIEF-TEMPLATE.md` as a copyable code block and wait for it to come back filled in.
   The user's input follows `videos/BRIEF-TEMPLATE.md` or is free text (an email, a list). Map it onto the template's
   points. Topic, purpose and audience are needed; for the user's own company process also "must be included". If any of those
   are missing, ask for them all in ONE question, then go on. Never invent internal rules, figures or names; on-screen figures
   the brief doesn't give are labelled EXAMPLE. Respect "must NOT be included". Save the brief as `videos/<slug>/brief.md`.
1. **Research the topic** until you can name the 4-6 real problems the thing must overcome, and the real engineering term for each fix. Prefer the true term over a cute one. Check numbers you put on screen.
2. **Mind map -> HTML link, then keep going.** Write `videos/<slug>/mindmap.md` in the format of the user's planning maps:
   root = title; one branch per chapter (`## N. Title (time) — SEE: the shot`); 2-4 leaves per chapter, each one sentence.
   Chapters ALWAYS follow the story engine below. If the user hands you their own scene brief, keep its facts and shots but rebuild it into
   story-engine chapters (fail -> fix -> term card), 2nd person, big captions on - never switch to a plain scene-by-scene format. Note in one line per chapter what the viewer will SEE (the 3D gag).
   Then ALWAYS: `node tools/mindmap.mjs <slug>` -> `out/<slug>/mindmap.html`, publish it as a private Artifact (same file path on
   later changes, so the link stays) and give the user the link. Do NOT wait for approval - continue straight to the script.
   If the user later comments on the map, update mindmap.md, re-run the tool, republish, and adjust the script/scene.
3. **Script.** Write `videos/<slug>/script.json` (schema below) from the mind map. Read it aloud in your head: 2nd person, short, concrete.
4. **Voice.** `.venv/bin/python tools/tts.py videos/<slug>` -> `out/<slug>/narration.wav` + `timings.json`. Audio drives timing; never hard-code seconds in the scene.
5. **Scene.** Write `videos/<slug>/scene.js` with the kit (API below). Animate relative to beats: `T.start('id')`, `T.end('id')`, `T.dur('id')`.
6. **Review stills -> STOP for approval.** `node tools/render.mjs <slug> --stills t1,t2,... --aspect 16x9,9x16`, one still per beat that matters, then tile each aspect:
   `ffmpeg -pattern_type glob -i 'out/<slug>/still_9x16_*.png' -vf "scale=360:-1,tile=8x2" -frames:v 1 sheet.png`. Look at the sheet yourself, fix what's wrong
   (subject cropped or hidden behind captions/close-up, something floating, an object that never resets, particles
   falling through the ground or drifting outside the diorama's cut face - clamp particle positions to the model's bounds), re-check, then show the user.
   The z-check and motion check print at the top of the output: they must say `no coplanar faces` and `no collisions` before you show stills.
   9:16 shows a much narrower slice of a scene authored for 16:9, and the close-up panel covers its top third: check the 9:16 sheet
   separately, and where the subject falls outside, give portrait its own camera target (`build` receives `orient`; branch on `orient === 'portrait'`).
   (The glob sorts 10 before 2 - for time order, list the files with `sort -t_ -k3 -g` and feed ffmpeg a concat list.)
   Typical first-pass faults: camera too close and too low in 9:16 (most of the frame is the dark cut face) - pull back ~1.3x and raise;
   close-ups of something high up land at the top edge - raise `target` toward the subject's top; a layer that should be gone still
   covers the next step (hide it relative to the *current* surface, not the initial one).
7. **Render.** `node tools/render.mjs <slug> --aspect 16x9,9x16` -> `out/<slug>/<slug>_16x9.mp4` + `out/<slug>/<slug>_9x16.mp4`.
   Run it in the background; ~2.5 fps on a CPU-only cloud box (≈30 min for 2:20), far faster on a machine with a GPU.
8. **HTML version.** `node tools/bundle.mjs <slug>` -> `out/<slug>/web/` (standalone player: three.js + font from CDN, everything else beside
   `index.html`). Publish that folder as a private Artifact (index.html as the page, the other files via `files`) so the user can watch it in a browser.
9. **Publish kit.** `node tools/meta.mjs <slug>` -> `chapters.txt` (YouTube description with chapters) and `mindmap.svg`. Hand over MP4s + these.
10. **YouTube (when asked).** Shorts per chapter + upload: follow the `youtube-publish` skill (`tools/shorts.mjs`, `tools/release.sh`, `tools/youtube_upload.py`).

Use `node tools/serve.mjs` and `http://localhost:8080/engine/player.html?v=<slug>` for live preview with audio (space = play, arrows = ±2s, aspect switch).

## The story engine (this is what makes it work - mandatory for every video, see `videos/dam-engineering` and `videos/dywidag-bars`)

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
**Numbered chapter cards are mandatory** (the user asked for them in every film): each story chapter gets `"sub"`, one short
explaining line (e.g. `"title": "Drill pad", "sub": "Anchor the rig before it pulls"`). The runtime shows a big card "1. Drill pad" +
sub at the chapter start for ~3 s, then a small "1. Drill pad" tag in the corner for the rest of the chapter. `"cardAt": "<beat id>"`
starts the card later (e.g. after the hook), `"card": false` skips a chapter (the outro), `"chapterCards": false` turns them off.
Numbers count only chapters with a card. Check in the stills that a card never covers the subject or a close-up.

Beat options: `id` (unique, short - the scene uses it), `say`, `term` (shows the term card instead of a caption; kicker = text before the term),
`pause` (seconds of silence after), `spoken` (text the voice reads instead of `say`, e.g. to spell out an abbreviation shown on screen), `note` (short summary used in the mind map instead of `say`), `caption: false`, `voice`, `speed`.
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
- **Materials** - `kit.mat.*` are textured: concrete, concreteLight, mud, mudDark, bedrock, rock, grass, gravel (procedural detail mapped in
  world space, so boxes and profiles need no UVs), plus steel, glass, rubber, `paint(color)`. Any other ground/stone/concrete colour:
  `kit.surface(color, 'concrete'|'soil'|'gravel'|'rock'|'grass', { scale, bump })`. Never use a flat `kit.M` for ground, rock or concrete.
- **Water** - `kit.water({ top, bottom, waves })`, one per water body (`top`/`bottom` = world heights for the depth colour on the cut
  face). Waves, sun glints, sky reflection and caustics animate from the timeline by themselves (`kit.time`).
- **Model library** - `kit.models.excavator()` (`aim`, `setLoad`, `digsInto`; joints `house`, `boom`, `stick`, `bucket`), `truck()`
  (`setLoad([[material, k], ...])`, `dumpPoint()`), `person({ vest })` (`.wave(k)`, `.walk(phase, k)`),
  `crane({ height, jibLength })` (`jib`, `setHook(len)`), `tree({ seed, height })`, `cone()`, `cabin()`. Use these instead of bare boxes.
  When a video needs a new object (truck, bridge, tunnel boring machine...), build it as a new detailed asset in `makeModels()` in
  `engine/kit.js` - real proportions, 20-60 parts, joints as named groups, details >= 3 cm proud - so every later video can reuse it.
- **Reflections** cost render time on a CPU box: only steel, glass and water get the sky map (`kit.reflect(material)` to add one).
  Detailed scenes render ~40-80 % slower than flat ones; budget for it.
- **2D close-up** (`detail`): a crisp SVG diagram (1000x700 viewBox via `kit.svg(body)`) that pops up with a leader line to `anchor` (3D point).
  Use it for what 3D can't show clearly: pressure distributions, numbers, cross-section details, before/after bars. Animate with `p`
  (`kit.draw(p)` for stroke reveal, `kit.fade(p)`). Max one at a time, 3-5 per video, never on top of a term card.
- Overlays handled by the runtime: captions (from `say`), term cards (from `term`), numbered chapter cards (from chapter `title` + `sub`). Don't draw text in 3D.

## No flicker (z-fighting)
Two opaque faces that point the same way and lie in (almost) the same plane flicker as the camera drifts - a stripe on a wall,
a detail panel on a card, a trench drawn on the mud face, a part sliding into the ground. The engine uses a logarithmic depth
buffer, but geometry must still keep clear:
- Parts that sit on or in each other keep **>= 0.025** between same-facing faces: make the detail 3 cm proud of what it sits on
  (thicker/wider box, or a profile with `z0 - 0.03 .. z1 + 0.03`), or keep it 3 cm inside. Equal widths/heights also count
  (a header bar as wide as its card shares its side faces). Moving parts must not pass through a face either (hang a hook from
  inside the jib, not from its top face).
- Profiles drawn over another profile (trench over mud, wall over ground) step out on the cut faces; stack them 3 cm apart each.
- Transparent volumes (water, glass, highlight boxes): `depthWrite: false`, and avoid two of them intersecting.
- **The z-check runs before every render and every stills call** and lists each offending pair (part colour, position, axis,
  gap). Fix every line before rendering; `node tools/render.mjs <slug> --zcheck` runs only the check.

## Real motion (nothing passes through anything, nothing appears from nowhere)
Viewers who work on sites see fake motion at once. Every animation must be one a real machine or person could do:
- **Contact, not overlap.** Machines stand on the ground, tracks/wheels never float or sink, arms never pass through the ground,
  the machine itself, a truck or a person. A bucket and the stick nose may enter only what is being dug.
- **Mass balance.** What is dug out goes somewhere you can see: into the bucket while it drags, rides in the bucket, falls into a
  truck/pile at the dump - in the same amount. Ground lowers only where and when the bucket actually cuts (slice by slice behind
  the bucket), never by itself. Same for anything poured, lifted, carried or delivered.
- **Real work cycles.** Use `exc.aim(worldTip, pitch)` (IK: slew + boom + stick + bucket) driven by `kit.cycles(t, start, period, n)`
  and `kit.keys(u, [[u, pose], ...])` - approach, cut along the surface, curl, lift, swing (in polar coordinates, so the bucket
  arcs), dump, return. Never animate joints with free sines. People walk with `person.walk(distance / 0.32)` and face where they go.
- **Honest time.** If real work takes days, show it as a time-lapse and label it on screen (e.g. `TIME-LAPSE`).
- **Rewinds** (fail-then-fix) go backwards along the same physical path.
- **Motion check.** Mark every physical object with `kit.solid(obj, 'name')` (ground parts all share the name `ground`) and
  `exc.digsInto('ground')`. Before every render and every stills call, the runtime samples 120 times and lists each collision
  (`excavator.stick goes into ground at (x, y, z) from t=...`). It must say `motion-check: no collisions` before stills are shown.
  `node tools/render.mjs <slug> --check` runs both checks alone.

## Look & layout rules
- Clean low-poly diorama, soft daylight, sky gradient; one accent colour (yellow #ffd23f) for highlights, red #e0453a for forces/danger.
- 9:16 safe areas: top 5-37% = close-up / term card, ~71-85% = captions, bottom 12% = platform UI. Keep the action in 15-65%.
- Exaggerate: forces as big arrows, failures with shake, water as particles. Hold the final state of a fix for a beat before moving on.

## Output specs
- 9:16 1080x1920 (Reels, Shorts, TikTok, FB) and 16:9 1920x1080 (YouTube); 30 fps; H.264 High, CRF 17, yuv420p, BT.709; AAC 192 kb/s 48 kHz,
  loudness-normalised to -14 LUFS; `+faststart`. Optional background music: drop `videos/<slug>/music.mp3` (royalty-free!) - mixed at low volume.
- `--fps 60` for extra smoothness, `--from/--to` to render a segment, `--workers N` parallel pages.
