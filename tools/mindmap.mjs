// Mind map as a standalone HTML page, for publishing as an Artifact right after the map is written.
//   node tools/mindmap.mjs <slug>   -> out/<slug>/mindmap.html   (reads videos/<slug>/mindmap.md)
// mindmap.md format: "# Title", optional intro paragraph(s), then "## Chapter — SEE: what the viewer sees"
// sections with "- leaf" bullets. **bold** is kept. A "##" section without a number is shown as a note block.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];
if (!slug) { console.error('usage: node tools/mindmap.mjs <slug>'); process.exit(1); }
const md = fs.readFileSync(path.join(ROOT, 'videos', slug, 'mindmap.md'), 'utf8');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>');

let title = slug, intro = [], sections = [], cur = null, tail = [];
for (const raw of md.split('\n')) {
  const line = raw.trim();
  if (!line) continue;
  if (line.startsWith('# ')) { title = line.slice(2); continue; }
  if (line.startsWith('## ')) {
    const h = line.slice(3);
    const [head, see] = h.split(/\s+[—–-]\s+SEE:\s*/);
    const m = head.match(/^(\d+)\.\s*(.*?)(?:\s*\(([^)]*)\))?$/);
    cur = m ? { n: m[1], title: m[2], time: m[3] || '', see: see || '', leaves: [] } : { n: '', title: head, see: see || '', leaves: [] };
    sections.push(cur); continue;
  }
  if (line.startsWith('- ')) { (cur ? cur.leaves : intro).push(line.slice(2)); continue; }
  (cur ? tail : intro).push(line);
}
const notes = sections.filter(s => !s.n), chapters = sections.filter(s => s.n);
const COLORS = ['#2f7fd0', '#2fa36b', '#8a62c9', '#c2612c', '#1797b0', '#5c9a2e', '#c94f7c', '#b08a12', '#4a6bd6', '#d0453a', '#3b8f8a', '#7a5bb5'];

const pageTitle = slug.split('-').map((w, i) => (i ? w : w[0].toUpperCase() + w.slice(1))).join(' ') + ' mind map';
const html = `<title>${esc(pageTitle)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600&family=Inter:wght@400;600&display=swap">
<style>
/* VOICE work: a planning map shown to colleagues
   IDEA a production mind map: root, one branch per chapter, leaves, the shot written beside each branch
   PICTURE the branching map itself, a coloured spine with chapter nodes and leaf cards
   COLOUR white ground, ink #10223a, sky band #4fb3e8, one colour per branch
   TYPE Outfit 600 + Inter
   LAYOUT laptop: title band, then rows of node | leaves; phone: stacked rows on the spine */
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#0b1726);--ink:light-dark(#10223a,#e8eef6);--soft:light-dark(#5a6b80,#9fb0c4);--band:light-dark(#4fb3e8,#123a5c);--card:light-dark(#f4f7fa,#13233a);--line:light-dark(#d8e0e8,#24364f)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip}
.band{padding-block:clamp(24px,4vw,48px);padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}
.top{background:var(--band);color:light-dark(#0b1d33,#f2f7fc);margin-top:calc(-1*env(safe-area-inset-top,0px));padding-top:calc(env(safe-area-inset-top,0px) + clamp(24px,4vw,48px))}
.wrap{max-width:1240px;margin:0 auto}
h1{font:600 clamp(30px,4.4vw,46px)/1.08 Outfit,Inter,sans-serif;letter-spacing:-.02em;margin:0 0 12px;max-width:26ch}
.intro{max-width:72ch;margin:0;font-size:16px}
.intro p{margin:0 0 6px}
.meta{margin-top:14px;display:flex;flex-wrap:wrap;gap:8px 18px;font-weight:600;font-size:14px}
.map{position:relative;display:grid;gap:30px}
.map::before{content:"";position:absolute;left:21px;top:8px;bottom:8px;width:3px;border-radius:2px;background:var(--line)}
.row{position:relative;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:14px 28px;padding-left:58px}
.dot{position:absolute;left:6px;top:4px;width:34px;height:34px;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font:600 15px Outfit,Inter,sans-serif;box-shadow:0 0 0 5px var(--bg)}
.node h2{font:600 21px/1.2 Outfit,Inter,sans-serif;margin:4px 0 4px;color:var(--c)}
.time{font-size:14px;color:var(--soft);font-weight:600;white-space:nowrap}
.see{margin:8px 0 0;font-size:15px;color:var(--soft)}
.see b{color:var(--ink);font-weight:600}
.leaves{list-style:none;margin:0;padding:0;display:grid;gap:8px;align-content:start}
.leaves li{position:relative;background:var(--card);border-left:4px solid var(--c);border-radius:6px;padding:9px 12px;font-size:15px}
.leaves li::before{content:"";position:absolute;left:-28px;top:20px;width:24px;height:2px;background:color-mix(in srgb,var(--c) 55%,transparent)}
.notes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:14px;margin-bottom:8px}
.note{background:var(--card);border-radius:8px;padding:14px 16px}
.note h3{font:600 17px/1.25 Outfit,Inter,sans-serif;margin:0 0 6px}
.note ul{margin:0;padding-left:18px;font-size:15px}
.foot{color:var(--soft);font-size:14px;margin:0}
code{font-size:.92em}
@media(max-width:760px){.row{grid-template-columns:minmax(0,1fr)}.leaves li::before{display:none}}
</style>
<header class="band top"><div class="wrap">
<h1>${inline(title)}</h1>
<div class="intro">${intro.map(p => `<p>${inline(p)}</p>`).join('')}</div>
<div class="meta"><span>${chapters.length} chapters</span><span>${chapters.reduce((s, c) => s + c.leaves.length, 0)} leaves</span><span>videos/${esc(slug)}/mindmap.md</span></div>
</div></header>
${notes.length ? `<section class="band" style="padding-bottom:0"><div class="wrap notes">${notes.map(n => `<div class="note"><h3>${inline(n.title)}</h3><ul>${n.leaves.map(l => `<li>${inline(l)}</li>`).join('')}</ul></div>`).join('')}</div></section>` : ''}
<main class="band"><div class="wrap map">
${chapters.map((c, i) => `<div class="row" style="--c:${COLORS[i % COLORS.length]}">
  <div class="dot">${esc(c.n)}</div>
  <div class="node"><h2>${inline(c.title)}</h2>${c.time ? `<div class="time">${esc(c.time)}</div>` : ''}${c.see ? `<p class="see"><b>On screen:</b> ${inline(c.see)}</p>` : ''}</div>
  <ul class="leaves">${c.leaves.map(l => `<li>${inline(l)}</li>`).join('')}</ul>
</div>`).join('\n')}
</div></main>
${tail.length ? `<footer class="band" style="padding-top:0"><div class="wrap">${tail.map(p => `<p class="foot">${inline(p)}</p>`).join('')}</div></footer>` : ''}
`;
const out = path.join(ROOT, 'out', slug);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'mindmap.html'), html);
console.log(`-> ${path.join(out, 'mindmap.html')} (${chapters.length} chapters)`);
