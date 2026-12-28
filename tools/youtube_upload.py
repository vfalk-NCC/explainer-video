#!/usr/bin/env python3
"""Upload a finished explainer to YouTube: the 16:9 main video, then one Short per chapter that links back to it.

Runs on your own computer (Google sign-in opens in your browser the first time).

    pip install -r tools/requirements-youtube.txt
    python tools/youtube_upload.py <slug> [--privacy private|unlisted|public] [--publish-at 2027-01-10T08:00:00Z]
                                          [--no-shorts] [--no-comment] [--dry-run]

Reads   out/<slug>/<slug>_16x9.mp4, chapters.txt, shorts/shorts.json + shorts/*.mp4, videos/<slug>/script.json
Writes  out/<slug>/youtube.json - the video IDs. Re-running skips what is already uploaded, so an interrupted run resumes.

Setup once: a Google Cloud project with "YouTube Data API v3" enabled and an OAuth client of type "Desktop app";
save its JSON as ~/.config/explainer-video/client_secret.json (or pass --client-secret). See the youtube-publish skill.
"""
import argparse
import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONF = Path(os.environ.get('EXPLAINER_YT_CONFIG', Path.home() / '.config' / 'explainer-video'))
SCOPES = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.force-ssl']
CATEGORY_EDUCATION = '27'
CATEGORY_FILM = '1'  # Film & Animation


def youtube(client_secret: Path, via_proxy=False):
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from googleapiclient.discovery import build

    if via_proxy:  # cloud session: the network proxy injects the real access token for youtube.googleapis.com
        return build('youtube', 'v3', credentials=Credentials(token='injected-by-proxy'), cache_discovery=False)

    if os.environ.get('YT_REFRESH_TOKEN'):  # GitHub Actions (.github/workflows/publish-toon.yml): sign-in from repository secrets
        return build('youtube', 'v3', cache_discovery=False, credentials=Credentials(
            None, refresh_token=os.environ['YT_REFRESH_TOKEN'], token_uri='https://oauth2.googleapis.com/token',
            client_id=os.environ['YT_CLIENT_ID'], client_secret=os.environ['YT_CLIENT_SECRET']))

    token = CONF / 'youtube_token.json'
    creds = Credentials.from_authorized_user_file(str(token), SCOPES) if token.exists() else None
    if creds and creds.expired and creds.refresh_token:
        try:
            creds.refresh(Request())
        except Exception:
            creds = None
    if not creds or not creds.valid:
        if not client_secret.exists():
            sys.exit(f'missing OAuth client file: {client_secret}\n'
                     'Create an OAuth client (Desktop app) in Google Cloud Console and save its JSON there.')
        creds = InstalledAppFlow.from_client_secrets_file(str(client_secret), SCOPES).run_local_server(port=0)
        CONF.mkdir(parents=True, exist_ok=True)
        token.write_text(creds.to_json())
        os.chmod(token, 0o600)
    return build('youtube', 'v3', credentials=creds)


def upload(yt, file: Path, body: dict, label: str) -> str:
    from googleapiclient.errors import HttpError
    from googleapiclient.http import MediaFileUpload

    media = MediaFileUpload(str(file), mimetype='video/mp4', chunksize=8 * 1024 * 1024, resumable=True)
    req = yt.videos().insert(part='snippet,status', body=body, media_body=media)
    resp, tries = None, 0
    while resp is None:
        try:
            status, resp = req.next_chunk()
            if status:
                print(f'  {label}: {int(status.progress() * 100)} %', end='\r', flush=True)
        except HttpError as e:
            if e.resp.status in (500, 502, 503, 504) and tries < 5:
                tries += 1
                time.sleep(2 ** tries)
                continue
            raise
    print(f'  {label}: done -> https://youtu.be/{resp["id"]}')
    return resp['id']


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('slug')
    ap.add_argument('--privacy', default='private', choices=['private', 'unlisted', 'public'])
    ap.add_argument('--publish-at', help='schedule: RFC3339 time (needs --privacy private); YouTube makes it public then')
    ap.add_argument('--no-shorts', action='store_true')
    ap.add_argument('--thumbnail-only', action='store_true', help='set the thumbnail of a video that is already uploaded, nothing else')
    ap.add_argument('--no-comment', action='store_true', help="don't post a 'Full video' comment on each Short")
    ap.add_argument('--client-secret', type=Path, default=CONF / 'client_secret.json')
    ap.add_argument('--token-via-proxy', action='store_true',
                    help='cloud session only: an access token saved as a network secret for youtube.googleapis.com is injected by the proxy')
    ap.add_argument('--dry-run', action='store_true', help='print what would be uploaded, touch nothing')
    a = ap.parse_args()

    out = ROOT / 'out' / a.slug
    script = json.loads((ROOT / 'videos' / a.slug / 'script.json').read_text())
    toon = script.get('style') == 'toon'            # kids' cartoon: always "made for kids" (YouTube then turns comments off)
    single = toon and script.get('format') == 'short'  # one stand-alone Short, no 16:9 video
    yt_meta = script.get('youtube', {})
    category = CATEGORY_FILM if toon else CATEGORY_EDUCATION
    main_file = out / f'{a.slug}_{"9x16" if single else "16x9"}.mp4'
    if single:
        a.no_shorts = True
    if toon:
        a.no_comment = True
    chapters = (out / 'chapters.txt').read_text() if (out / 'chapters.txt').exists() else script.get('hook', '')
    shorts_meta = out / 'shorts' / 'shorts.json'
    shorts = [] if a.no_shorts else json.loads(shorts_meta.read_text())['shorts'] if shorts_meta.exists() else []
    if not main_file.exists():
        sys.exit(f'missing {main_file}')
    if not a.no_shorts and not shorts and not (toon and shorts_meta.exists()):
        sys.exit(f'missing {shorts_meta} - run: node tools/shorts.mjs {a.slug}  (or pass --no-shorts)')
    for s in shorts:
        if not (out / 'shorts' / s['file']).exists():
            sys.exit(f'missing {out / "shorts" / s["file"]}')

    terms = [b['term'].lower() for c in script['chapters'] for b in c['beats'] if b.get('term')]
    tags = (terms + ['construction', 'engineering', 'explainer', 'how it works'])[:15] if not toon else yt_meta.get('tags', [])[:15]
    state_file = out / 'youtube.json'
    state = json.loads(state_file.read_text()) if state_file.exists() else {'main': None, 'shorts': {}}

    def status():
        st = {'privacyStatus': a.privacy, 'selfDeclaredMadeForKids': toon, 'embeddable': True}
        if a.publish_at:
            st.update(privacyStatus='private', publishAt=a.publish_at)
        return st

    title = yt_meta.get('title', script['title'])
    if single:
        title = title if '#shorts' in title.lower() else f'{title} #Shorts'
        chapters = yt_meta.get('description', '') + '\n\n#Shorts #cartoon #funny'
    main_desc = chapters.strip()
    if a.dry_run:
        print(f'[dry-run] main: "{title}" <- {main_file.name} ({a.privacy}{", made for kids" if toon else ""})\n{main_desc}\n')
        for s in shorts:
            print(f'[dry-run] short {s["n"]}: "{s["title"]}" <- {s["file"]}\n{s["description"]}\n')
        return

    if not a.client_secret.exists() and (ROOT / 'client_secret.json').exists():
        a.client_secret = ROOT / 'client_secret.json'   # also accept it next to tools/ (zip folder)
    yt = youtube(a.client_secret, a.token_via_proxy)
    save = lambda: state_file.write_text(json.dumps(state, indent=2) + '\n')

    if a.thumbnail_only and not state.get('main'):
        sys.exit('--thumbnail-only: this video has not been uploaded yet')
    if not state.get('main'):
        state['main'] = upload(yt, main_file, {
            'snippet': {'title': title[:100], 'description': main_desc, 'tags': tags,
                        'categoryId': category, 'defaultLanguage': 'en', 'defaultAudioLanguage': 'en'},
            'status': status()}, 'main video')
        save()
    else:
        print(f'  main video: already uploaded -> https://youtu.be/{state["main"]}')
    full = f'https://youtu.be/{state["main"]}'
    thumb = out / 'thumbnail.jpg'
    if thumb.exists() and not single and not state.get('thumbnail'):
        from googleapiclient.http import MediaFileUpload
        try:
            yt.thumbnails().set(videoId=state['main'], media_body=MediaFileUpload(str(thumb), mimetype='image/jpeg')).execute()
            state['thumbnail'] = True
            save()
            print('  thumbnail set')
        except Exception as e:  # needs a phone-verified channel - not fatal
            print(f'  thumbnail not set ({e.__class__.__name__}): verify the channel at youtube.com/verify, or set it in Studio')

    if a.thumbnail_only:
        return

    for s in shorts:
        key = str(s['n'])
        if state['shorts'].get(key):
            print(f'  short {key}: already uploaded -> https://youtube.com/shorts/{state["shorts"][key]}')
            continue
        vid = upload(yt, out / 'shorts' / s['file'], {
            'snippet': {'title': s['title'], 'description': s['description'].replace('{FULL_URL}', full),
                        'tags': tags + ['shorts'], 'categoryId': category,
                        'defaultLanguage': 'en', 'defaultAudioLanguage': 'en'},
            'status': status()}, f'short {key}')
        state['shorts'][key] = vid
        save()
        if not a.no_comment:
            try:
                yt.commentThreads().insert(part='snippet', body={'snippet': {'videoId': vid, 'topLevelComment': {
                    'snippet': {'textOriginal': f'Full video: {full}'}}}}).execute()
            except Exception as e:  # comments can be off for private videos / new channels - not fatal
                print(f'  short {key}: could not post the link comment ({e.__class__.__name__}); the description has it')

    # list the Shorts at the end of the main video's description
    if shorts and state['shorts'] and not state.get('main_desc_updated'):
        links = '\n'.join(f'{s["chapter"]}: https://youtube.com/shorts/{state["shorts"][str(s["n"])]}'
                          for s in shorts if state['shorts'].get(str(s['n'])))
        cur = yt.videos().list(part='snippet', id=state['main']).execute()['items'][0]['snippet']
        cur['description'] = (cur['description'] + '\n\nShort clips:\n' + links)[:5000]
        yt.videos().update(part='snippet', body={'id': state['main'], 'snippet': {
            k: cur[k] for k in ('title', 'description', 'tags', 'categoryId', 'defaultLanguage', 'defaultAudioLanguage') if k in cur}}).execute()
        state['main_desc_updated'] = True
        save()

    state['done'] = True
    save()
    print(f'\nMain: {full}')
    for s in shorts:
        print(f'Short {s["n"]} ({s["chapter"]}): https://youtube.com/shorts/{state["shorts"].get(str(s["n"]), "-")}')
    print(f'IDs saved in {state_file.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
