/* Bygger två varianter: dist/rodpenna.html (en enda fil, fungerar utan nät) och dist/web/ (samma app som separata filer) */
import { readFileSync as rf, writeFileSync as wf, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const R = dirname(fileURLToPath(import.meta.url)), nm = p => join(R, 'node_modules', p), src = p => join(R, 'src', p);
const JS = ['core', 'geom', 'doc', 'view', 'tools', 'save', 'ui', 'panels', 'dialogs', 'demo', 'main'];

/* ikoner: de Lucide-ikoner som nämns i koden plus egna */
const code = JS.map(f => rf(src(f + '.js'), 'utf8')).join('\n'), icons = {}, have = new Set(readdirSync(nm('lucide-static/icons')).map(f => f.replace('.svg', '')));
for (const [, w] of code.matchAll(/'([a-z][a-z0-9]*(?:-[a-z0-9]+)*)'/g)) if (have.has(w) && !icons[w]) icons[w] = rf(nm(`lucide-static/icons/${w}.svg`), 'utf8').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/\s*\n\s*/g, '');
icons.alert = rf(nm('lucide-static/icons/triangle-alert.svg'), 'utf8').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/\s*\n\s*/g, '');
icons.dot = '<circle cx="12" cy="12" r="3.5"/>';
Object.assign(icons, {
  'c-callout': '<rect x="9" y="3" width="12" height="9" rx="2"/><path d="M9 8H7l-4 11"/><path d="M2.4 14.8 3 19l3.7-2.2"/><path d="M12.5 7.5h5"/>',
  'c-textbox': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 9.5h6M12 9.5v5.5"/>',
  'c-cloud': '<path d="M6 6.5c.4-3 4-3.300 5-1 1-2.300 5-2 5.600.700 3 0 4 3 2.400 4.800 1.800 1.600 1 4.900-1.700 5.200-.300 2.800-3.900 3.400-5.300 1.300-1.300 2.100-5 1.600-5.400-1.200-2.800-.200-3.700-3.500-1.900-5.200C3 9.500 3.500 6.700 6 6.500z"/>',
  'c-cloudplus': '<path d="M4.300 13.200c.300-2 2.700-2.200 3.500-.700.800-1.500 3.400-1.300 3.700.700 1.900.200 2.500 2.200 1.400 3.400 1.100 1.300.500 3.300-1.400 3.400-.4 1.800-2.900 2-3.700.600-.8 1.400-3.300 1.200-3.500-.600-1.900-.100-2.500-2.200-1.300-3.400-1.100-1.200-.600-3.200 1.300-3.400z"/><rect x="13" y="3" width="9" height="6" rx="1.500"/><path d="M14.500 9 12 12"/>',
  'c-line': '<path d="M4.500 19.500 19.500 4.500"/>', 'c-polyline': '<path d="M3 18 9 8l5 7 7-10"/><circle cx="3" cy="18" r="1"/><circle cx="9" cy="8" r="1"/><circle cx="14" cy="15" r="1"/><circle cx="21" cy="5" r="1"/>',
  'c-marker': '<path d="m9 11 6-7 5 4.500-6 7.500z"/><path d="M9 11l-2.500 4 3.500 3 4-2"/><path d="M3 21h9" stroke-width="3" opacity=".5"/>', 'c-squiggle': '<path d="M7 4v5a5 5 0 0 0 10 0V4"/><path d="M4 20c1.300-2 2.700-2 4 0s2.700 2 4 0 2.700-2 4 0 2.700 2 4 0"/>',
  'c-plen': '<path d="M3 17 9 7l6 7 6-8"/><path d="m1.500 15.500 3 2.500M19.300 4.500l3 2.500"/><path d="M6 21h12" opacity=".45"/>', 'c-area': '<path d="M4 5h11v5h5v9H4z"/><path d="m7 16 6-6M12 16l3-3M7 11l3-3" opacity=".55"/>',
  'c-angle': '<path d="M20 19H4L15 4"/><path d="M12.500 19a8.500 8.500 0 0 0-3.300-6.900"/>', 'c-radius': '<circle cx="12" cy="12" r="9"/><path d="M12 12l6.300-6.300"/><circle cx="12" cy="12" r="1"/>',
  'c-count': '<circle cx="7" cy="7" r="3.500"/><circle cx="17" cy="9" r="3.500"/><circle cx="10" cy="17" r="3.500"/>', 'c-calib': '<path d="M3 8v8M21 8v8M3 12h18"/><path d="m6.500 9-3 3 3 3M17.500 9l3 3-3 3"/><path d="M12 5.500V3M12 21v-2.500" opacity=".5"/>',
  'c-redact': '<rect x="3" y="9" width="18" height="6" rx="1" fill="currentColor"/><path d="M3 5h12M3 19h9"/>', 'c-hole': '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" stroke-dasharray="2.500 2.500"/>', 'c-weight': '<path d="M4 6h16" stroke-width="1"/><path d="M4 11.500h16" stroke-width="2.500"/><path d="M4 18h16" stroke-width="4.500"/>',
  'sym-dot': '<circle cx="12" cy="12" r="6" fill="currentColor"/>', 'sym-num': '<circle cx="12" cy="12" r="9"/><path d="M10.500 9.500 12.500 8v8"/>', 'sym-check': '<path d="m5 13 4.500 4.500L19 7"/>', 'sym-cross': '<path d="M6 6l12 12M18 6 6 18"/>', 'sym-square': '<rect x="5" y="5" width="14" height="14" rx="1"/>', 'sym-tri': '<path d="M12 5l8 14H4z"/>'
});
for (const w of new Set([...code.matchAll(/(?:ic: |ico\(|icon: )'([\w-]+)'/g)].map(m => m[1]))) if (!icons[w]) console.warn('! ikon saknas:', w);
const ICONS = `'use strict';\n/* Ikoner: Lucide (ISC) och egna */\nconst ICONS = ${JSON.stringify(icons, null, 1)};\n`;

const b64 = p => rf(p).toString('base64'), assets = {}, P = 'pdfjs-dist';
for (const f of readdirSync(nm(P + '/cmaps'))) if (f.endsWith('.bcmap')) assets[f] = b64(nm(`${P}/cmaps/${f}`));
for (const f of readdirSync(nm(P + '/standard_fonts'))) if (/\.(pfb|ttf)$/.test(f)) assets[f] = b64(nm(`${P}/standard_fonts/${f}`));
assets['DejaVuSans.ttf'] = b64(nm('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'));
for (const f of ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm']) assets[f] = b64(nm(`${P}/wasm/${f}`));
const ASSETS = 'window.RP_ASSETS=' + JSON.stringify(assets) + ';';
const font = `@font-face{font-family:'Open Sans Variable';font-style:normal;font-display:swap;font-weight:300 800;src:url(data:font/woff2;base64,${b64(nm('@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2'))}) format('woff2')}\n`;
const css = rf(src('style.css'), 'utf8'), html = rf(src('index.html'), 'utf8'), pdf = rf(nm(P + '/legacy/build/pdf.min.mjs'), 'utf8'), worker = rf(nm(P + '/legacy/build/pdf.worker.min.mjs'), 'utf8'), lib = rf(nm('@cantoo/pdf-lib/dist/pdf-lib.min.js'), 'utf8').replace(/\n?\/\/# sourceMappingURL.*$/m, ''), fk = rf(nm('@cantoo/fontkit/dist/fontkit.umd.min.js'), 'utf8').replace(/\n?\/\/# sourceMappingURL.*$/m, '');
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'), fill = (h, st, sc) => h.replace('<!--STYLE-->', () => st).replace('<!--SCRIPTS-->', () => sc), app = JS.map(f => [f, rf(src(f + '.js'), 'utf8')]);
const ready = `window.pdfReady=new Promise((ok,no)=>{addEventListener('pdfjs',ok,{once:true});addEventListener('pdfjs-fel',no,{once:true});setTimeout(no,30000)});`;
mkdirSync(join(R, 'dist/web/js'), { recursive: true }); mkdirSync(join(R, 'dist/web/vendor'), { recursive: true });

const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:;worker-src blob:;style-src 'unsafe-inline';img-src data: blob:;font-src data: blob:;connect-src blob: data:;base-uri 'none';form-action 'none'">`;
wf(join(R, 'dist/rodpenna.html'), fill(html.replace('<meta charset="utf-8">', m => m + '\n' + csp), `<style>\n${font}${css}</style>`, [
  `<script>${ready}</script>`, `<script>${ASSETS}</script>`, `<script>${safe(lib)}</script>`, `<script>${safe(fk)}</script>`, `<script type="text/plain" id="wsrc">${safe(worker)}</script>`,
  `<script type="module">\n${safe(pdf)}\n;pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([document.getElementById('wsrc').textContent],{type:'text/javascript'}));dispatchEvent(new Event('pdfjs'));</script>`,
  `<script>${safe(ICONS)}</script>`, ...app.map(([n, c]) => `<script>\n${safe(c)}</script>`)].join('\n')));

const W = p => join(R, 'dist/web', p); wf(W('style.css'), css); wf(W('font.css'), font); wf(W('js/icons.js'), ICONS); app.forEach(([n, c]) => wf(W(`js/${n}.js`), c)); wf(W('vendor/assets.js'), ASSETS); wf(W('vendor/pdf-lib.min.js'), lib); wf(W('vendor/fontkit.min.js'), fk); wf(W('vendor/pdf.min.mjs'), pdf); wf(W('vendor/pdf.worker.min.mjs'), worker);
wf(W('js/pdfstart.js'), `/* laddar pdf.js och dess worker från appens egna filer */\ntry {\n  await import('../vendor/pdf.min.mjs');\n  const t = await (await fetch(new URL('../vendor/pdf.worker.min.mjs', import.meta.url))).text();\n  pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));\n  dispatchEvent(new Event('pdfjs'));\n} catch (e) { console.error(e); dispatchEvent(new Event('pdfjs-fel')); }\n`);
wf(W('index.html'), fill(html, '<link rel="stylesheet" href="font.css">\n<link rel="stylesheet" href="style.css">', `<script>${ready}</script>\n<script type="module" src="js/pdfstart.js"></script>\n` + ['vendor/assets.js', 'vendor/pdf-lib.min.js', 'vendor/fontkit.min.js', 'js/icons.js', ...JS.map(f => `js/${f}.js`)].map(f => `<script src="${f}"></script>`).join('\n')));
console.log('klart', (rf(join(R, 'dist/rodpenna.html')).length / 1e6).toFixed(1) + ' MB');
