---
name: toon-video
description: Create funny 3D cartoon videos for children (about 4-12 years) in the Wobbleton universe with the four recurring characters Tumbo, Zinka, Klonk and Gerda, show the finished films in the chat, and after the user's yes publish them to YouTube as normal videos and Shorts. Use when the user asks for a kids' video, barnvideo, tecknat, cartoon, toon, "ny video med figurerna", a Wobbleton episode or Short, names one of the characters, or wants a fairy tale (saga: Little Red, the Wolf, Pinocchio, the Billy Goats) or a film with our own heroes Captain Dot or Otto Oops in the same style. Not for technical explainers (use explainer-video).
---

# Toon video

An idea (or no idea at all: then invent one) becomes a finished cartoon on YouTube. All free and local: three.js characters, acted
voices (Chatterbox), synthesised sound effects and music (nothing licensed, so no copyright claims). Rendered here in the session (720p, 30 fps), watched and approved by the user
in the chat, and only then sent to GitHub, which forwards the finished files to YouTube.

**Always English**: speech, captions, titles, descriptions. Talk to the user in their own language.
**Acted, childlike voices and huge pop words** are the house style. Never switch them off.

## The four characters: in EVERY video, each doing its catchphrase at least once
Defined once in `engine/toon-cast.json` (voice, colours, sounds) and `engine/toon.js` (bodies). Never redesign them inside an episode.

| Who | Looks | Personality = where the comedy comes from | Catchphrase + the move that goes with it |
|---|---|---|---|
| **Tumbo** `tumbo` | huge walking moss hill: shaggy green fur, wooden antlers, a sprout and mushrooms on his head | Kind and gentle, does not realise how big he is. Sits on things. Helps too much. | **HUGGA-HUGGA-BOOMP!** Drum the belly twice, then jump with arms wide (the ground shakes) |
| **Zinka** `zinka` | tiny fluffy purple speedster, yellow spikes, orange shoes | Zero patience. Starts before anyone has finished explaining. Brave, loud, always "winning". | **ZOOMY-ZOOMY-ZINK!** Run on the spot, then freeze with both arms straight up (spikes light up) |
| **Klonk** `klonk` | orange toaster robot, blue hands, antenna | Has a "great idea" for everything. It pops up as toast. It is a terrible idea, and he is so proud. | **BLIP-BLOP-TOAST!** Poke left, poke right, jump up like toast (toast pops) |
| **Gerda** `gerda` | very tall pink bird, pearls, tiny hat | Deadpan. Has seen it all. Says no, is always right, secretly loves them. | **NOPE-A-DOODLE-NO!** Wag a finger, then turn away, hands on hips (neck stretches, head shakes) |

A catchphrase is three beats and one move, so a 5-year-old can copy it in the playground after one viewing. It is always the same recording
(`engine/catchphrases/<who>.wav`): **never re-voice, re-word or shorten it**. Show the whole body when it comes, so the move can be copied, and let it
come back 2-3 times in an episode for one of the four; now and then a wrong character tries it and fails (comedy, and it teaches the phrase).

It is a **punchline or turning point**, not a greeting: Klonk's TOAST starts the trouble, Gerda's NO comes one second
before it goes wrong, Zinka's ZINK is the panic, Tumbo's BOOMP finishes (or accidentally solves) everything. Children wait for them.
`tools/toon_audio.py` refuses a script where any of the four is missing.
A calm narrator (`narrator`) may open with one line ("In this town...") and close; the characters do the talking.

Everything is original. Never copy characters, names, catchphrases or logos from other channels, games or films (no Roblox, Minecraft,
"Patrick", etc.), even when the user sends such pictures as reference: take the energy and the style, not the figures.

**The Wobbleton look** (the user asked for better graphics that do not resemble other channels): plush fur, felt surfaces, warm light with a glow along the
silhouettes, soft haze, crooked mushroom and acorn houses round a cobbled plaza. No blocky figures, no plain box houses, no flat plastic. New things are
built the same way: `toon.M(color)` for soft material, `toon.mat(kind, color)` for shiny ones, `fur()` for anything alive, rounded and slightly crooked shapes.

## Fairy tales: the other kind of film
Classic tales with **their own cast** in the same look, voices and catchphrase style; the four Wobbleton friends are not in them. In script.json set `"tale": "<slug>"` (it must match
`tale` of the characters in `engine/toon-cast.json`) and in scene.js `createToon(ctx, { cast: ['red', 'wolf', 'granny'] })`. One main film of 2-5 min plus **exactly 3 Shorts** (three chapters with `short`).

| Tale (slug) | Cast (catchphrase) | Sets / props | File |
|---|---|---|---|
| `red-hood` | red (SKIPPITY-SKIPPITY-CAKE!), wolf (SNIFFA-SNIFFA-AWOO!), granny (HUPPITY-HUPPITY-HO!) | forest {cottage}, granny; gnome hive puddle bird dizzy | `engine/tales.js` |
| `big-bad-wolf` | wolf, noodle, twig, bricks (OINKA-OINKA-NOPE!) | meadow, stickroom, brickroom; duck bdaycake card wind shower partytable partyhat ketchup | `engine/tales-pigs.js` |
| `long-nose` | pinocchio (CLICKA-CLACKA-BOING!), geppetto, cricket (CHIRPA-CHIRPA-FIB!) | workshop, sea, belly; fish boat rod cookiejar teacup teatable | `engine/tales-puppet.js` |
| `goats-bridge` | pip (TRIPPA-TRAPPA-BAAA!), bop, boom, troll (GRUMBLA-GRUMBLA-WHO?!) | bridge (`.crack(u)`, `.deck(x)`); trollbed crown | `engine/tales-goats.js` |
| `captain-dot` (own story) | dot (SPLISHA-SPLASHA-AHOY!), biscuit the seasick hen (BUCKA-BUCKA-BLOOP!), swift the snail | street (house, egg shop, ramp); bathship underpants hose icecart washline breakfast eggpile | `engine/tales-dot.js` |
| `otto-oops` (own story) | otto (FIXA-FIXA-OOPS!), duchess the pig (`mud: 0..1`), marge the cow | farm (yard, long hill, ledge with a view: use `set.gy(x)`, `set.slope(x)`); barn (door, sides, roof and rollers move) seesaw mudbucket rope lasso | `engine/tales-otto.js` |

Captain Dot (8, sails the street in a bathtub and solves everything the longest way) and Otto Oops (wants to help; every screw he takes out makes something bigger come loose) are **our own characters**, made
instead of protected ones. They can get more episodes: list the new slug in their `tale` in `toon-cast.json`. Keep them free of traits from known children's books.

- **Only tales old enough to be free** (Perrault, Grimm, Collodi, Asbjornsen & Moe, Andersen, Aesop), and only the tale itself: never the look, songs or added names of a film version (no Disney puppet or
  "Jiminy"). Authors who died less than 70 years ago (Astrid Lindgren, Tove Jansson, Roald Dahl) are protected: say so and suggest original characters instead.
- **Turn the tale round once**: the wolf wants cake, not granny; the pigs' wolf only has a birthday; the lie that grows the nose is what saves them; the troll is tired, not hungry. Nobody is eaten, nobody is mean at heart.
- A new tale gets its own `engine/tales-<x>.js` (same shape: `{ build, sets, props }`), an import in `engine/tales.js`, a name in the file list of `tools/bundle.mjs`, its cast in `toon-cast.json` with a `signature`
  for at least one of them, and `engine/catchphrases/<who>.wav`.
- Things that made these films work: a cold open of 2 s with the funniest situation, the same sound for the same gag every time (BOING), pop words on the exact beat (`popAt`), and a last line that turns the ending.

## The look: nine techniques, in EVERY video
The user asked for all of these. The engine (`engine/look.js`, `engine/toon.js`) switches most of them on by itself; the last column is what each scene must still do. `videos/toon-look/scene.js` shows all nine: copy from it.

| Technique | Automatic | Do this in the scene |
|---|---|---|
| **Bevel + subdivision** | `rbox`, `ball`, `cyl` and `toon.bevel(rTop, rBottom, h)` have rounded, finely divided edges | No raw `BoxGeometry` / `CylinderGeometry` on anything seen close up. Organic shape: `toon.smooth(geo, levels)` (Loop subdivision; coarse shape in, soft one out) |
| **Procedural modelling** | Fur, houses, trees, cobbles, bricks, grain are generated from seeds | Build shapes from code: `toon.lathe([[r, y], ...], mat)` vases, bells, legs; `toon.tube(points, r, mat)` ropes, handles; `toon.warp(geo, fn)` crooked, dented; `toon.inst(geo, list)` with `kit.rand` for many varied copies |
| **PBR materials** | Eyes and Klonk are glazed and reflect the surroundings | `toon.mat(kind, color)`: metal, brushed, gold, glaze, satin, gummy, ice, water. At least two kinds next to the felt `toon.M(color)`, so the picture has both soft and shiny things |
| **Glass transmission** | Glass refracts what is behind it, the sky included | At least one glass object where the story allows: `toon.mat('glass')`, props `snowglobe`, `lantern`, `jar`, stream `bubbles`. Hide it (`visible = false`) in shots without it: glass doubles the render time |
| **Emissive lighting** | Windows, lanterns, tree lights and candles shine | `toon.mat('glow', color, { k: 3 })` for things that shine, plus `toon.lamp(color, { power, reach, pos })` so they light what is near (at most 3, made at build time, dimmed with `.set(k)`, never hidden). `power` 5-10 close to objects, 20-30 for a room |
| **Soft shadows** | Sharp at the feet, softer further away | Keep feet and props on the ground; set the shadow area in `toon.light(time, extent)` as tight as the action allows |
| **Particle system** | Town snow and chimney smoke | A quiet stream in most scenes, a strong one at the climax: `toon.stream(kind).at(t, { from, to, pos, k })`: sparks embers magic dust snow smoke steam bubbles fountain petals; plus `burst` and `poof` |
| **Depth of field** | Every shot focuses on `who` / `at` and blurs the background, close-ups most | A shot takes `focus: [x,y,z]`, `range` (sharp depth, metres) and `dof` (0 = everything sharp, 1 = normal, 1.5 = miniature). **Use `dof: 0` or a larger `range` when the joke is in the background** or a frame/window stands in front |
| **Bloom + colour grading** | Bright things glow; each time of day has its own grade (`LOOKS` in `engine/look.js`) | Override for a mood: `toon.frame(t, { look: { bloom: 1.2, saturation: .8, tint: [1, .95, .9] } })` (also exposure, threshold, contrast, lift, gain, vignette). Faces must never glow away: if one does, lower `bloom` or the lamp |

The look serves the joke: faces, mouths and pop words stay clear and sharp.

## Voices: act, never read
`tools/toon_voice.py` performs every line (Chatterbox, MIT licence, local and free), several takes per line, and keeps the liveliest one whose words are right.
Each voice is invented (mixed and re-pitched synthetic voices). Never imitate a real person, an actor or a character from another show.
- **Every spoken beat gets a `feel`**: normal excited shout scared sad angry sly whisper deadpan proud surprised sleepy. Two lines in a row rarely share one.
  Gerda is mostly `deadpan` (her shouting once is an event). Tumbo is warm and gasps. Klonk is `proud` until it breaks. Zinka is `excited`, `angry` or `shout`.
- **Noises inside a line**: `"spoken": "[gasp] Oh no!"` with [laugh] [chuckle] [gasp] [sigh] [groan] [sniff] [shush]. One or two per scene, never the same twice in a row.
- **Write for the mouth, not the page**: short bursts, repeats and sounds ("Oh no. Oh no no no. OH NO!"), questions to the viewer ("Did YOU see it?"), one silly word per scene.
  A line that would sound fine in a news bulletin is a bad line.
- Extremes next to each other: whisper before the shout, silence before the punchline (`pause`).
- The sound step prints what the speech recogniser heard; `!!` = the words are unclear: rephrase, or raise `"takes": 6`. Try one line: `.venv/bin/python tools/toon_voice.py zinka "We did it!" excited out/try.wav`.
- Too shrill is worse than too calm: lower `pitch` in `act` in `engine/toon-cast.json` first.

## Formats
- **Episode** (default): 16:9, 90-180 s, 4-6 chapters. Every chapter is a small complete gag; the best 2-4 get `"short"` and are cut
  automatically as 9:16 Shorts. One job gives a normal video + Shorts.
- **Stand-alone Short**: `"format": "short"`, one chapter, 20-45 s, only 9:16.

## Workflow (ONE stop: the user watches the finished films)
0. **Setup check.** `node_modules`, `.venv` and `models` exist? Otherwise `./setup.sh` (use the "explainer-video" cloud environment).
1. **Idea.** Read `videos/TOON-EPISODES.md`. Use the user's idea, or pick your own without asking; it must not repeat an earlier one.
   Test it: can you say it in one sentence that makes a 7-year-old laugh? Does each of the four want something *different* in it?
2. **Script** -> `videos/<slug>/script.json`. Then `.venv/bin/python tools/toon_audio.py videos/<slug> --check`.
3. **Sound** -> `.venv/bin/python tools/toon_audio.py videos/<slug>`. About 10 s per new line; lines are cached, so re-runs only voice what changed. Use a `feel` on every line.
4. **Scene** -> `videos/<slug>/scene.js`. Start from `videos/toon-cast/scene.js`.
5. **Stills.** `node tools/render.mjs <slug> --stills t1,t2,... --aspect 16x9,9x16`, 1-2 per beat, tile them and LOOK at both formats.
   Look check: the speaker is in focus, no face or white area burnt out, glass and glow visible somewhere, nothing important lost in blur.
   Check: speaking character visible, nobody hidden behind another, no pop word over a face, feet on the ground, z-check clean.
   Also take 3-4 stills 0.15 s apart through every jump, throw and crash: that is where animation breaks.
6. **Build** -> `tools/toon_build.sh <slug>`, in the background: voices, 720p/30 fps render in both formats, Shorts, thumbnail, titles. About 1 hour for a 1:40 episode.
   Commit script + scene to `main` meanwhile (without `publish.json`), and send the user the stills sheet so they can object early; do not wait for an answer.
7. **STOP: send the finished films in the chat** (`SendUserFile`: the episode and every Short), with title + description, and what a yes means: which videos go to
   YouTube, and as private, scheduled or public. Look at a contact sheet of the films yourself first. Changes wanted -> fix, rebuild, send again.
   **Nothing goes to GitHub for YouTube before their yes.** (Only if they asked in advance for fully automatic publishing: skip the stop, use exactly the visibility they chose.)
8. **After the yes: publish** (below), add a line to `videos/TOON-EPISODES.md`, commit and push to `main`.

## Story rules (what makes it good rather than filler)
- **Hook in the first 2 seconds**: something already wrong, huge or moving, plus a pop word. No intro, no logo, no "hello friends".
- **Want -> bad idea -> it escalates three times, each bigger -> disaster -> twist.** The plan's own logic causes the disaster.
- **Something visual happens every 2-4 s**: cut, hop, fall, pop word, sound effect. Lines are at most 12 words, preferably 3-7. If a joke works without
  words, make it a silent beat (`"dur": 1.2` + `sfx`): the little ones cannot read, and many viewers do not speak English.
- **The pause is the joke.** Look at the camera, crickets, blink, *then* the crash. Use `pause` 0.4-0.9 before a punchline.
- **For both 4 and 12**: slapstick for the small, a dry Gerda line for the older ones.
- **End on the twist, not a moral.** The last line of a Short should lead back into its first, so it loops.
- There is a warm core: they are friends, someone is kind, brave, shares or says sorry. Show it, never preach it.
- **Vary for real**: new premise, setting, props and ending each time. YouTube limits and demonetises mass-produced children's videos, so one
  good episode beats five variations. Never offer to flood the channel.

**Never**: weapons, blood, real injury, anything scary without quick relief, bullying that is rewarded, stunts a child could copy (fire, sockets, medicine,
heights, traffic, plastic bags, water without adults), toilet insults, romance, brands, real people, politics or religion, calls to buy or subscribe,
questions asking for personal information, misleading titles. Falls are bouncy and everyone gets up at once.

## script.json
```json
{
  "style": "toon",
  "format": "episode",
  "title": "The Snowball That Got Too Big",
  "music": "bouncy",
  "youtube": {
    "title": "The Snowball That Got TOO BIG!",
    "description": "Klonk has a great idea. Gerda says nope. Guess who was right?",
    "tags": ["funny cartoon", "cartoon for kids", "3d animation"],
    "thumbAt": "crash"
  },
  "chapters": [
    { "title": "A tiny snowball", "music": "sneaky", "short": { "title": "He said it was a GOOD idea", "description": "It was not." },
      "beats": [
        { "id": "open", "say": "In this town... *nobody* listens to Gerda.", "sfx": [["whoosh", 0]] },
        { "id": "idea", "who": "klonk", "signature": true },
        { "id": "bigger", "who": "klonk", "say": "Ooh! What if we make it... *bigger*?", "feel": "sly", "pop": "BIGGER!" },
        { "id": "nope", "who": "gerda", "signature": true, "pause": 0.7 },
        { "id": "crash", "dur": 1.4, "pop": "UH|OH!", "sfx": [["slidedown", 0], ["splat", "end", 1.3]] }
      ] }
  ]
}
```
- Beat: `id`; `who` (default narrator); `say` with `*key word*` highlighted; or `signature: true` (no `say`: voice, sound, animation and pop
  words come from the cast); or `dur` for silent action. `pop` = huge word(s), `|` shows them one after another (keep under 9 letters each).
  `pause` = silence after. `sfx` = `[name, at, volume]`, `at` = seconds into the beat, `"0.5x"` = halfway, `"end"`.
  `spoken` = what the voice reads when the spelling misleads it (`"say": "Noooo!"`, `"spoken": "Nohh!"`). `feel` = how it is acted (see Voices), `takes`, `caption: false`.
  `popAt` = when each pop word lands: seconds or `"0.6x"` of the beat, one per word (`"pop": "TRIP!|TRAP!", "popAt": [0, 0.45]`); give the sfx the same times.
- `tools/toon_audio.py --sfx-list` lists sounds and moods. New sound: add a line to `SFX` in that file.
- `thumbAt` = a beat with a big pop word and a big face. `title` and `short.title`: at most 60 characters, honest, one word in capitals.

## scene.js
```js
import { createToon } from '/engine/toon.js';
export default function build(ctx) {
  const { T, kit } = ctx, toon = createToon(ctx), { tumbo, zinka, klonk, gerda } = toon.cast;
  toon.light('day');                                   // day | sunset | night | show ; 2nd argument = shadow area, raise for a giant
  const town = toon.set('town', { winter: true });     // town {time, winter} | meadow | arena | livingroom (Christmas room: .fire, .tree, .doors[i].open(k), .morning(on))
  const ball = toon.prop('ball', { r: .8 });           // ball button crate cake balloon sign star snowglobe lantern jar ... (list: `props` in engine/toon.js)
  return { update(t) {
    town.update(t);                                    // town: smoke, balloons, snow; arena.update(t, excitement 0..1)
    const j = toon.jump(t, T.start('crash'), T.start('crash') + .6, [0, 0, 0], [3, 0, 0], 2);
    klonk.pose(t, { pos: j.pos, squash: j.squash, mood: 'scared', arms: 'up' });
    tumbo.pose(t, { pos: [-3, 0, 0], mood: 'happy', look: [.8, 0] });
    return toon.frame(t, { sky: town.sky, camera: toon.shots(t, [
      { t: 0, who: ['tumbo', 'klonk'], size: 'wide' },
      { t: T.start('crash'), who: 'klonk', size: 'mid', angle: -15 },
    ]) });
  } };
}
```
- **Pure function of t**: no `Math.random`, `Date` or stored state; use `kit.rand(i, salt)`, `kit.ramp(t, a, b, ease)`, `kit.keys`, `kit.fract`. Time only via `T.start/end/dur/at(id)`.
- **`pose(t, {...})` every frame** for everyone on screen; whoever is not posed is hidden. Options: `pos`, `face` (degrees, 0 = camera, 90 = right), `scale, mood, look [x,y],
  arms, walk, hop, squash, lean, roll, headYaw, headTilt, eyes` (size, 1 = normal); `legs: [[out,fwd],[out,fwd]]`; guest star `toon.cast.santa`; Klonk `toast` 0..1, Gerda `neck` 0..3. Moods: happy angry scared sad smug surprised deadpan sleepy.
  Arms: up hips wave reach flap or `[[out, fwd], [out, fwd]]` in degrees. Lip sync, blinking, breathing and signature animation are automatic.
- **Everyone reacts, always**: set mood + look for the listeners too. A cut to a reaction is half the joke.
- Motion: `toon.jump` (anticipation, arc, landing squash), `toon.walk(t, t0, t1, a, b, {stride})`, `toon.burst(n).at(t, t0, pos)` (confetti, crumbs, snow). Anticipate, exaggerate, squash on impact, `shake` 1-3 in `toon.frame`.
- **Camera**: `toon.shots` frames the characters named in `who` in both 16:9 and 9:16, and leaves room for pop words. A new shot every 2-4 s. `size` wide | mid | close, `angle`, `tilt` (low or
  negative makes Tumbo enormous), `zoom`, `push`, `move` (glide instead of cut), or `at` + `width` + `height` to frame a place. In 9:16 at most two or three characters fit well: stand them close,
  tall ones behind small ones, and use `ctx.orient === 'portrait'` for a tighter shot list when needed. The camera stays above y .35; in a landscape that goes below 0 give each shot `floor: gy(x) + .35`.
- Sizes: Tumbo 5.2 tall and 3.7 wide, Gerda 4.3, Klonk 2.9, Zinka 1.9. `scale: 5` on Tumbo as a giant over the houses is a great gag.
- **New set or prop** the story needs: build it in `SETS` / `props` in `engine/toon.js` (rounded, saturated, simple; `inst()` for many copies), so later episodes can reuse it. Aim for one new
  thing per episode. Keep same-facing box faces 0.03 apart.

## Publishing
1. `tools/toon_handoff.sh <slug>` pushes the approved files to the branch `toon-upload/<slug>` (`--dry-run` lists them). They are not in `main`, so the repo stays small.
2. Write `videos/<slug>/publish.json`: `{ "privacy": "private" }`, `{ "privacy": "public" }`, or scheduled `{ "privacy": "private", "publishAt": "2027-01-10T14:00:00Z" }`.
   Use `private` unless the user has chosen otherwise. Pushing it to `main` starts `.github/workflows/publish-toon.yml`, which only uploads (a few minutes) and commits the IDs as `videos/<slug>/youtube.json`.
3. Check the run once and tell the user the result with links. It fails with a clear error if the YouTube secrets or the files are missing.
- **Before promising an upload, make sure the secrets exist**: they cannot be listed from the session, so look at whether an earlier run has uploaded, or ask the user.
- A failed run resumes with *Run workflow* on the Actions page (nothing is uploaded twice). To upload a corrected version as a new video, delete `youtube.json` first, and the user deletes the old one in Studio.
- Uploads are always marked **Made for kids** (required by law for this audience). YouTube then turns off comments, notifications and personalised ads. Never change that to get more views.
- **A push to `main` that contains a `publish.json` uploads every film that is not uploaded yet.** For films that shall wait: commit their `publish.json` as the last commit of the push with `[skip ci]` in the
  message, and start each upload later with *Run workflow* and its slug. YouTube takes about 10 videos per 24 hours, so a film with 3 Shorts (4 videos) means at most two films per night; queue them as scheduled tasks.
- **Thumbnail missing on an uploaded film** (the channel was not verified then): run the workflow with its slug again; it then only sets the thumbnail. *Test YouTube connection* shows whether the channel is verified (`allowed`).
- Never try to upload from the cloud session itself: Google refuses its network (403).
- Only the Shorts, thumbnail or titles changed: `SKIP_RENDER=1 tools/toon_build.sh <slug>`. Faster test render: `RENDER_ARGS="--fps 6"`.
- **On a schedule**: when the user asks for it, create a scheduled task (fresh session on this repo) with the prompt "Use the toon-video skill: invent, make and publish one new episode", plus the visibility they chose.

### One-time setup by the user (about 15 min, only a browser needed; guide them step by step)
1. console.cloud.google.com -> new project -> APIs & Services -> Library -> **YouTube Data API v3** -> Enable.
2. OAuth consent screen: External, app name, own e-mail. Then **Publish app** ("In production"): in "Testing" the sign-in expires after 7 days.
3. Credentials -> Create -> OAuth client ID -> **Web application** -> Authorized redirect URI: `https://developers.google.com/oauthplayground`. Keep the client ID and secret.
4. developers.google.com/oauthplayground -> gear icon -> *Use your own OAuth credentials* -> paste both. In step 1 enter the scope
   `https://www.googleapis.com/auth/youtube.force-ssl https://www.googleapis.com/auth/youtube.upload` -> Authorize -> choose the **channel** (accept the "unverified app" warning: it is their own app) ->
   *Exchange authorization code for tokens* -> copy the **refresh token**.
5. GitHub -> the repo -> Settings -> Secrets and variables -> Actions -> New repository secret, three times: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`.
   The user pastes these in GitHub themselves. Never ask for them in the chat, and never commit them.
   Then run Actions -> *Test YouTube connection* (`.github/workflows/youtube-check.yml`): it signs in, prints the channel name and uploads nothing.
6. **Going public by itself**: videos uploaded through a Google project that YouTube has not audited stay locked as private, whatever `publish.json` says. Until the audit is approved, the user presses Publish in
   YouTube Studio. Apply through the "YouTube API Services - Audit and Quota Extension Form". Say this plainly before promising automatic publishing.
