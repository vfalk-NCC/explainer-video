// Standalone HTML version of a video (no dev server, no node_modules): out/<slug>/web/
// three.js and the Inter font load from public CDNs; everything else ships beside index.html.
//   node tools/bundle.mjs <slug>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];
if (!slug) { console.error('usage: node tools/bundle.mjs <slug>'); process.exit(1); }
const out = path.join(ROOT, 'out', slug), web = path.join(out, 'web');
fs.mkdirSync(web, { recursive: true });
const threeVersion = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules/three/package.json'))).version;
const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos', slug, 'script.json')));

fs.copyFileSync(path.join(ROOT, 'engine/runtime.js'), path.join(web, 'runtime.js'));
fs.copyFileSync(path.join(ROOT, 'engine/kit.js'), path.join(web, 'kit.js'));
// scene.js may import shared modules from videos/ (e.g. '../nsv-site.js'): ship them beside it
let sceneSrc = fs.readFileSync(path.join(ROOT, 'videos', slug, 'scene.js'), 'utf8');
sceneSrc = sceneSrc.replace(/from '\.\.\/([\w.-]+\.js)'/g, (m, f) => { fs.copyFileSync(path.join(ROOT, 'videos', f), path.join(web, f)); return `from './${f}'`; });
if (script.style === 'toon') { // toon library + cast
  for (const f of ['toon.js', 'tales.js', 'tales-pigs.js', 'tales-puppet.js', 'tales-goats.js', 'tales-dot.js', 'tales-otto.js', 'toon-cast.json']) fs.copyFileSync(path.join(ROOT, 'engine', f), path.join(web, f));
  sceneSrc = sceneSrc.replace(/from '\/engine\/toon\.js'/g, "from './toon.js'");
}
fs.writeFileSync(path.join(web, 'scene.js'), sceneSrc);
fs.copyFileSync(path.join(ROOT, 'videos', slug, 'script.json'), path.join(web, 'script.json'));
fs.copyFileSync(path.join(out, 'timings.json'), path.join(web, 'timings.json'));
const bed = path.join(out, 'soundbed.wav'); // generated music/SFX bed, mixed in when present
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(out, 'narration.wav'),
  ...(fs.existsSync(bed) ? ['-i', bed, '-filter_complex', '[0:a]aresample=48000[v];[v][1:a]amix=inputs=2:duration=first:normalize=0'] : []),
  '-c:a', 'libmp3lame', '-b:a', '128k', path.join(web, 'narration.mp3')]);

const css = fs.readFileSync(path.join(ROOT, 'engine/player.css'), 'utf8').replace(/@font-face[^\n]*\n/g, '')
  .replace('html, body {', ':root { color-scheme: dark; }\nhtml, body {')
  .replace('#controls { position: fixed; left: 0; right: 0; bottom: 0; height: 48px;',
           '#controls { position: fixed; left: 0; right: 0; bottom: 0; height: calc(48px + env(safe-area-inset-bottom, 0px)); padding-bottom: env(safe-area-inset-bottom, 0px) !important;');
fs.writeFileSync(path.join(web, 'player.css'), css);

const body = fs.readFileSync(path.join(ROOT, 'engine/player.html'), 'utf8').match(/<body>([\s\S]*)<\/body>/)[1]
  .replace('<script type="module" src="./runtime.js"></script>', '');
fs.writeFileSync(path.join(web, 'index.html'), `<title>${script.shortTitle ?? script.title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@700&family=Inter:wght@600;800;900&display=swap">
<style>${css}</style>
<script>window.EXPLAINER = { slug: ${JSON.stringify(slug)}, paths: { script: './script.json', timings: './timings.json', scene: './scene.js', audio: './narration.mp3' } };</script>
<script type="importmap">{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@${threeVersion}/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@${threeVersion}/examples/jsm/"
} }</script>
${body.trim()}
<script type="module" src="./runtime.js"></script>
`);
console.log(`-> ${web}/index.html (+ runtime.js, kit.js, scene.js, script.json, timings.json, narration.mp3)`);
