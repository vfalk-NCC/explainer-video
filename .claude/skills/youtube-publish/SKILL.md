---
name: youtube-publish
description: Publish a finished explainer from videos/ to YouTube - the 16:9 main video plus one 9:16 Short per chapter that links back to it. Use when the user asks to upload, publish or post a video to YouTube, make Shorts/clips from a video, or "ladda upp" / "publicera" / "shorts" for a video made with the explainer-video skill.
---

# YouTube publish

One finished video becomes:
- **Main video** (16:9) - title from `script.json`, description = `chapters.txt` (chapters + key terms), category Education, English.
- **One Short per chapter** (9:16) - the chapter's fail -> fix -> term loop, cut from the 9:16 MP4, ending on a 2.5 s
  "WATCH THE FULL VIDEO" card. The outro (`card: false`) is skipped. Each Short's description and a comment link to the main video.
- The main video's description gets a "Short clips:" list at the end.

**Uploading happens on the user's own computer**: Google refuses YouTube API calls from the cloud session's network
(403 "Permission denied on the service", even with a valid token - tested 2026-12-09), so never try to upload from the
cloud. `out/` is not in git, so each video travels as one self-contained zip (uploader + script.json + rendered files)
sent with SendUserFile; the user needs only Python. Google credentials stay on their machine.

## Part 1 - in the cloud session (right after the explainer's MP4s are rendered)

1. `node tools/shorts.mjs <slug>` -> `out/<slug>/shorts/<slug>_short<N>.mp4` + `shorts.json` (titles, descriptions with `{FULL_URL}`).
   `--only 2,4` re-cuts some, `--tail 3` makes the end card longer.
2. Check it: grab a frame from the middle and one from the end card of one Short and look at them
   (`ffmpeg -ss <t> -i <file> -frames:v 1 -vf scale=360:-1 x.png`). Durations must be under 60 s (they are ~15-30 s).
3. `tools/pack.sh <slug>` -> `out/<slug>/<slug>_youtube.zip` (~200 MB; folder `<slug>_youtube/` with `tools/`,
   `videos/<slug>/script.json`, `out/<slug>/...`). Send it with SendUserFile (`display: attach`).
4. Tell the user to run Part 2 on their computer (or to ask Claude Code there: "publicera <slug> på YouTube").

## Part 2 - on the user's computer

Unzip anywhere, open a terminal in the `<slug>_youtube` folder. Windows (PowerShell):
```powershell
py -m venv .venv; .venv\Scripts\pip install -r tools\requirements-youtube.txt     # first time in this folder
.venv\Scripts\python tools\youtube_upload.py <slug> --dry-run                     # shows titles, uploads nothing
.venv\Scripts\python tools\youtube_upload.py <slug>                               # private by default
```
Mac/Linux: `python3 -m venv .venv && .venv/bin/pip install -r tools/requirements-youtube.txt`, then `.venv/bin/python ...`.
Options: `--privacy unlisted|public`, `--publish-at 2027-01-10T08:00:00Z` (scheduled), `--no-shorts`, `--no-comment`.
Video IDs go to `out/<slug>/youtube.json`; a re-run skips what is already up, so an interrupted upload just resumes.
Always do the `--dry-run` first and show the user the titles before the real upload. Never upload public unless the user says so.

### First-time Google setup (the user does this once, ~10 min - walk them through it)
1. https://console.cloud.google.com -> new project (e.g. "explainer-video").
2. APIs & Services -> Library -> **YouTube Data API v3** -> Enable.
3. OAuth consent screen -> External -> app name, their e-mail -> add their own Google account under **Test users**.
4. Credentials -> Create credentials -> OAuth client ID -> **Desktop app** -> download JSON ->
   save as `~/.config/explainer-video/client_secret.json`.
5. The first upload opens a browser for sign-in (pick the account/brand channel the videos belong to); the token is saved
   next to the client file (`youtube_token.json`).

### Limits to tell the user about (true for every API uploader)
- **Unverified API projects can only upload private videos**: YouTube locks videos from an un-audited project to private.
  The user then sets them Public (or scheduled) in YouTube Studio, or applies for an API audit to lift it. So the default
  is `--privacy private`, and the last step is "publish in Studio".
- **"Related video" link on Shorts** (the clickable link under a Short) can't be set through the API. In YouTube Studio:
  open each Short -> Details -> Related video -> pick the main video. The description link and the comment are there anyway.
- Quota: ~1 600 units per upload, 10 000/day by default -> about 6 uploads a day (main + 5 Shorts). A 7-chapter video may
  need two days: re-run the same command the next day, it resumes.
- Custom thumbnails need a phone-verified channel; not done by the script.
