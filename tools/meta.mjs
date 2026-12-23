// Publishing metadata: YouTube chapters + a mind map (SVG) in the same style as the planning maps.
//   node tools/meta.mjs <slug>   -> out/<slug>/chapters.txt, mindmap.svg
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];
if (!slug) { console.error('usage: node tools/meta.mjs <slug>'); process.exit(1); }
const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos', slug, 'script.json')));
const tf = path.join(ROOT, 'out', slug, 'timings.json');
const timings = fs.existsSync(tf) ? JSON.parse(fs.readFileSync(tf)) : null;
const out = path.join(ROOT, 'out', slug);
fs.mkdirSync(out, { recursive: true });

const ts = (s) => { s = Math.floor(s); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const mmss = (s) => { s = Math.floor(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const beatT = Object.fromEntries((timings?.beats ?? []).map(b => [b.id, b.start]));
const chapT = (ci) => timings?.chapters?.[ci]?.start ?? 0;

// ---- YouTube description with chapters (first chapter must be 0:00)
const lines = [script.youtube?.title ?? script.title, '', script.youtube?.description ?? script.hook ?? '', '', ...script.chapters.map((c, i) => `${i === 0 ? '0:00' : mmss(chapT(i))} ${c.title}`)];
const terms = script.chapters.flatMap(c => c.beats).filter(b => b.term).map(b => b.term);
if (terms.length) lines.push('', 'Key terms: ' + terms.join(' · '));
fs.writeFileSync(path.join(out, 'chapters.txt'), lines.join('\n') + '\n');

// ---- mind map SVG
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const wrap = (s, n) => { const w = s.replace(/\*/g, '').split(' '), r = []; let cur = ''; for (const x of w) { if ((cur + ' ' + x).trim().length > n) { r.push(cur.trim()); cur = x; } else cur += ' ' + x; } if (cur.trim()) r.push(cur.trim()); return r; };
const colors = ['#5aa9e6', '#7bd389', '#b39ddb', '#a1887f', '#4fc3f7', '#81c784', '#f48fb1'];
const LH = 22, leafW = 360, x0 = 40, xc = 440, xl = 780;
let y = 40; const parts = []; const centers = [];
script.chapters.forEach((c, ci) => {
  const col = colors[ci % colors.length];
  const leaves = c.beats.map(b => ({ t: beatT[b.id] ?? 0, lines: wrap((b.note ?? b.say ?? b.id), 46) }));
  const h = leaves.reduce((s, l) => s + l.lines.length * LH + 18, 0);
  const cy = y + h / 2; centers.push([cy, col]);
  let ly = y;
  leaves.forEach(l => {
    const lh = l.lines.length * LH + 18, my = ly + lh - 4;
    parts.push(`<path d="M${xc + 300} ${cy} C ${xc + 330} ${cy}, ${xl - 30} ${my}, ${xl} ${my} H ${xl + leafW + 40}" stroke="${col}" fill="none" stroke-width="1.5"/>`);
    parts.push(`<rect x="${xl + 6}" y="${ly + 2}" width="74" height="20" rx="4" fill="#1f4d2b"/><text x="${xl + 43}" y="${ly + 17}" fill="#7be08f" font-size="13" text-anchor="middle">${ts(l.t)}</text>`);
    l.lines.forEach((tx, k) => parts.push(`<text x="${xl + (k ? 6 : 88)}" y="${ly + 17 + k * LH}" fill="#e8e8e8" font-size="14">${esc(tx)}</text>`));
    ly += lh;
  });
  wrap(c.title, 30).forEach((tx, k) => parts.push(`<text x="${xc + 10}" y="${cy - 8 + k * 20}" fill="#fff" font-size="17" font-weight="600">${esc(tx)}</text>`));
  parts.push(`<path d="M${xc} ${cy + 6} H ${xc + 300}" stroke="${col}" stroke-width="1.5"/>`);
  y += h + 40;
});
const H = y, mid = H / 2;
centers.forEach(([cy, col]) => parts.unshift(`<path d="M${x0 + 330} ${mid} C ${x0 + 380} ${mid}, ${xc - 60} ${cy + 6}, ${xc} ${cy + 6}" stroke="${col}" fill="none" stroke-width="1.5"/>`));
wrap(script.title, 30).forEach((tx, k) => parts.push(`<text x="${x0 + 165}" y="${mid - 4 + k * 24}" fill="#fff" font-size="20" font-weight="600" text-anchor="middle">${esc(tx)}</text>`));
fs.writeFileSync(path.join(out, 'mindmap.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" width="${xl + leafW + 60}" height="${H}" font-family="Inter, system-ui, sans-serif"><rect width="100%" height="100%" fill="#161616"/>${parts.join('')}</svg>`);
console.log(`-> ${out}/chapters.txt, mindmap.svg`);
