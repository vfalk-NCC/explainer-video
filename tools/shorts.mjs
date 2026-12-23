// YouTube Shorts from a finished video: one 9:16 clip per chapter (fail -> fix -> term),
// each ending on a "Watch the full video" card. The outro (card:false) is skipped.
//   node tools/shorts.mjs <slug> [--tail 2.5] [--only 1,3]
// Needs out/<slug>/<slug>_9x16.mp4 and timings.json (from tools/render.mjs / tools/tts.py).
// -> out/<slug>/shorts/<slug>_short<N>.mp4 + out/<slug>/shorts/shorts.json (titles + descriptions for tools/youtube_upload.py)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const slug = args.find(a => !a.startsWith('--'));
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
if (!slug) { console.error('usage: node tools/shorts.mjs <slug> [--tail 2.5] [--only 1,3]'); process.exit(1); }

const out = path.join(ROOT, 'out', slug);
const src = path.join(out, `${slug}_9x16.mp4`);
if (!fs.existsSync(src)) { console.error(`missing ${src} - render it first: node tools/render.mjs ${slug} --aspect 9x16`); process.exit(1); }
const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos', slug, 'script.json')));
const timings = JSON.parse(fs.readFileSync(path.join(out, 'timings.json')));
const TOON = script.style === 'toon'; // cartoons: only chapters with "short": {title, description}; no end card, so the clip loops
const TAIL = TOON ? 0 : Number(opt('tail', '2.5'));
const only = opt('only', null)?.split(',').map(Number);

const FONTS = ['/usr/share/fonts/opentype/inter/Inter-Bold.otf', '/usr/share/fonts/truetype/inter/Inter-Bold.ttf',
  '/Library/Fonts/Inter-Bold.otf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'];
const font = FONTS.find(f => fs.existsSync(f));
if (!font) { console.error('no bold font found for the end card; add one to FONTS in tools/shorts.mjs'); process.exit(1); }

const clean = (s) => (s ?? '').replace(/\*/g, '');
// drawtext needs : ' \ % escaped
const dt = (s) => s.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, '\u2019').replace(/%/g, '\\%');
const wrap = (s, n) => { const r = []; let cur = ''; for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > n) { r.push(cur.trim()); cur = w; } else cur += ' ' + w; } if (cur.trim()) r.push(cur.trim()); return r; };

const dir = path.join(out, 'shorts');
fs.mkdirSync(dir, { recursive: true });
const name = script.shortTitle ?? script.title;
const list = [];

script.chapters.forEach((c, ci) => {
  if (TOON ? !c.short : c.card === false) return;     // outro
  const n = ci + 1;
  const ch = timings.chapters[ci];
  const t0 = ci === 0 ? 0 : Math.max(0, ch.start - 0.1);
  // stop just after the chapter's last beat (term card still up), before the next chapter's card appears
  const lastEnd = Math.max(...timings.beats.filter(b => b.chapter === ci).map(b => b.end));
  const t1 = Math.min(timings.duration, ch.end - 0.12, lastEnd + 0.4);
  const len = t1 - t0, total = len + TAIL;
  const file = `${slug}_short${n}.mp4`;
  const term = c.beats.find(b => b.term);
  const entry = {
    n, file, chapter: c.title, term: term?.term ?? null, duration: +total.toFixed(2),
    title: `${c.title}${term ? ': ' + term.term.toLowerCase() : ''}${term?.term.toLowerCase() === name.toLowerCase() ? '' : ' | ' + name} #Shorts`.slice(0, 100),
    description: [clean(c.beats[0].say) + ' ' + clean(c.beats[1]?.say ?? ''), '', 'Full video: {FULL_URL}', '',
      `Part ${n} of ${script.chapters.filter(x => x.card !== false).length} from "${script.title}".`, '', '#Shorts #construction #engineering'].join('\n'),
  };
  if (TOON) { entry.title = `${c.short.title} #Shorts`.slice(0, 100); entry.description = `${c.short.description ?? ''}\n\nFull episode: {FULL_URL}\n\n#Shorts #cartoon #funny`.trim(); }
  list.push(entry);
  if (only && !only.includes(n)) return;

  // end card: freeze the last frame, dim it, big centred text in the 9:16 safe area (~35-60 % height)
  const lines = [['WATCH THE FULL VIDEO', 84, '#ffd23f'], ...wrap(name.toUpperCase(), 18).map(l => [l, 64, '#ffffff']), ['link in the description', 44, '#dddddd']];
  let y = 0.40; const draws = [];
  for (const [txt, size, col] of lines) {
    draws.push(`drawtext=fontfile='${font}':text='${dt(txt)}':fontsize=${size}:fontcolor=${col}:x=(w-text_w)/2:y=h*${y.toFixed(3)}:alpha='min(1,(t-${len.toFixed(2)})/0.3)':enable='gte(t,${len.toFixed(2)})'`);
    y += (size * 1.45) / 1920;
  }
  const vf = TOON ? 'null' : [`tpad=stop_mode=clone:stop_duration=${TAIL}`, `fade=t=in:st=0:d=0.25`,
    `drawbox=x=0:y=0:w=iw:h=ih:color=black@0.62:t=fill:enable='gte(t,${len.toFixed(2)})'`, ...draws].join(',');
  const af = TOON ? `afade=t=out:st=${(len - 0.15).toFixed(2)}:d=0.15` : `afade=t=in:st=0:d=0.15,afade=t=out:st=${(len - 0.4).toFixed(2)}:d=0.4,apad=whole_dur=${total.toFixed(2)}`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', t0.toFixed(3), '-t', len.toFixed(3), '-i', src,
    '-vf', vf, '-af', af, '-t', total.toFixed(3),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', path.join(dir, file)], { stdio: 'inherit' });
  console.log(`  short ${n}: ${c.title} (${total.toFixed(1)} s) -> shorts/${file}`);
});

fs.writeFileSync(path.join(dir, 'shorts.json'), JSON.stringify({ slug, title: script.title, shorts: list }, null, 2) + '\n');
console.log(`-> ${dir}/shorts.json (${list.length} shorts)`);
