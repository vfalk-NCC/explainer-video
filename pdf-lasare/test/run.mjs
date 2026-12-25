/* Kör appen i en riktig webbläsare: varje verktyg med musen, spara och öppna igen, maskering, sidor, export.
   node test/run.mjs [mapp för resultatfiler]    Kräver Playwright. pdftotext/pdftoppm används om de finns. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from './lib.mjs';
const OUT = process.argv[2] || mkdtempSync(join(tmpdir(), 'rodpenna-')); mkdirSync(OUT, { recursive: true });
const { b, p, errs } = await start(); let bad = 0, n = 0, dl = 0;
const ok = (name, c, info = '') => { n++; if (!c) bad++; console.log(c ? '  ok  ' : '  FEL ', name, c ? '' : JSON.stringify(info)); };
const has = c => { try { execFileSync('which', [c]); return true; } catch { return false; } }, poppler = has('pdftotext') && has('pdftoppm');
const text = f => execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' });
const ev = (f, a) => p.evaluate(f, a);
const box = await ev(() => { const r = V.el.getBoundingClientRect(); return [r.left, r.top]; });
const C = async (x, y) => { const q = await ev(([x, y]) => toScreen(cur().st.pages[0], [x, y]), [x, y]); return [q[0] + box[0], q[1] + box[1]]; };
const drag = async (a, c) => { const A = await C(...a), B = await C(...c); await p.mouse.move(...A); await p.mouse.down(); await p.mouse.move((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, { steps: 4 }); await p.mouse.move(...B, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(60); };
const click = async (x, y) => { await p.mouse.click(...await C(x, y)); await p.waitForTimeout(40); };
const tool = id => ev(i => setTool(i), id), key = k => p.keyboard.press(k), type = t => p.keyboard.type(t);
const last = () => ev(() => { const m = [...cur().st.mk.values()].at(-1); return { type: m.type, text: m.text, cloud: !!m.cloud, leaders: m.leaders?.length, n: m.pts?.length, val: measure(m, cur().page(m.page), cur().st)?.label }; });
const download = async f => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), f()]).catch(e => { console.log('  FEL  ingen fil kom', errs); process.exit(1); }); const to = join(OUT, String(++dl).padStart(2, '0') + ' ' + d.suggestedFilename()); await d.saveAs(to); return to; };
const reopen = async f => { await ev(async ([b64, name]) => { const d = await openBytes(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), name); await d?.importing; }, [readFileSync(f).toString('base64'), f.split('/').pop()]); await p.waitForTimeout(500); };
const sum = () => ev(() => [...cur().st.mk.values()].map(m => { const pg = cur().page(m.page), bb = disp(m, pg, cur().st).bb; return { t: m.type, k: m.kind || '', tx: m.text, a: m.author, s: m.status, l: (m.leaders || []).length, c: !!m.cloud, p: cur().pageNo(m.page), v: measure(m, pg, cur().st)?.label || '', b: [bb.x, bb.y, bb.w, bb.h].map(v => Math.round(v)), r: (m.replies || []).length }; }).sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));

console.log('Verktyg');
const T = async (id, f, chk) => { const k0 = await ev(() => cur().st.mk.size); await tool(id); await f(); const k1 = await ev(() => cur().st.mk.size), m = await last(); ok(id, k1 === k0 + 1 && (!chk || chk(m)), { k0, k1, m }); };
await T('callout', async () => { await drag([1700, 300], [1900, 200]); await type('Kolla ventilen åäö → ≥'); await key('Escape'); }, m => m.leaders === 1 && /åäö/.test(m.text));
await T('text', async () => { await drag([1700, 900], [1950, 960]); await type('Textruta\nrad 2'); await key('Escape'); }, m => m.text === 'Textruta\nrad 2');
await T('typew', async () => { await click(1700, 1000); await type('Fritext'); await key('Escape'); });
await T('note', async () => { await click(2100, 1000); await p.waitForTimeout(250); await type('En notering'); await key('Escape'); });
await T('cloud', () => drag([1600, 1100], [1800, 1200]), m => m.n === 4);
await T('cloudplus', async () => { await drag([1650, 650], [1800, 750]); await click(1950, 800); await type('Moln'); await key('Escape'); }, m => m.cloud && m.text === 'Moln');
let i = 0; for (const t of ['rect', 'ellipse', 'arrow', 'line']) { const x = 200 + i++ * 170; await T(t, () => drag([x, 1450], [x + 120, 1530])); }
await T('polyline', async () => { await click(900, 1450); await click(950, 1530); await click(1000, 1450); await key('Enter'); }, m => m.n === 3);
await T('polygon', async () => { await click(1050, 1450); await click(1100, 1530); await click(1150, 1450); await click(1050, 1450); }, m => m.n === 3);
await T('pen', () => drag([1200, 1450], [1350, 1530])); await T('marker', () => drag([1400, 1450], [1600, 1460]));
await T('len', () => drag([300, 1300], [504, 1300]), m => m.val === '7,20 m');
await T('len', async () => { await click(500, 100); await p.mouse.move(...await C(900, 100)); await type('5,5'); await key('Enter'); }, m => m.val === '5,50 m');
await T('plen', async () => { await click(900, 1300); await click(1000, 1300); await click(1000, 1360); await key('Enter'); }, m => m.n === 3);
await T('area', () => drag([1100, 1280], [1250, 1380]), m => /m²/.test(m.val)); await T('angle', async () => { await click(1300, 1380); await click(1400, 1380); await click(1400, 1280); }, m => /°/.test(m.val));
await T('radius', () => drag([1500, 100], [1560, 100]), m => /^R/.test(m.val)); await T('count', async () => { await click(100, 1200); await click(100, 1240); await click(100, 1280); }, m => m.n === 3);
await T('stamp', () => click(2100, 300)); await T('link', async () => { await drag([1900, 1300], [2000, 1330]); await p.fill('#lu', 'example.com'); await key('Enter'); await p.waitForTimeout(250); });
await tool('select');

console.log('Markera, flytta, ångra');
const cb = await ev(() => { const m = [...cur().st.mk.values()].find(m => /Kolla/.test(m.text)); select([m.id]); return { b: m.b, tip: m.leaders[0].tip }; });
await drag([cb.b.x + 30, cb.b.y + cb.b.h / 2], [cb.b.x - 10, cb.b.y + 80]); const c2 = await ev(() => ({ b: selMarks()[0].b, tip: selMarks()[0].leaders[0].tip }));
ok('textrutan flyttas, pilspetsen står kvar', c2.b.x < cb.b.x - 10 && c2.tip.join() === cb.tip.join(), { cb, c2 });
await key('Control+z'); ok('ångra', (await ev(() => selMarks()[0]?.b.x)) === cb.b.x); await key('Control+y'); ok('gör om', (await ev(() => selMarks()[0]?.b.x)) === c2.b.x);
await key('Control+c'); await key('Control+v'); ok('kopiera och klistra in', (await ev(() => selMarks()[0]?.text)).startsWith('Kolla')); await key('Delete');
await ev(() => { const m = [...cur().st.mk.values()].find(m => m.type === 'cloud'); setStatus([m.id], 'Completed'); editMarks(cur(), [m.id], 'Svar', q => ({ ...q, replies: [{ id: uid(), author: 'Åsa', text: 'Fixat', t: Date.now() }] }), true); });

console.log('Spara och öppna igen');
const s1 = await sum(), f1 = await download(() => key('Control+s')); await reopen(f1); const s2 = await sum();
ok('antal markeringar', s1.length === s2.length, [s1.length, s2.length]);
const diff = s1.map((a, i) => [a, s2[i]]).filter(([a, c]) => !c || JSON.stringify({ ...a, b: 0 }) !== JSON.stringify({ ...c, b: 0 }) || a.b.some((v, i) => Math.abs(v - c.b[i]) > 1)); ok('samma innehåll och läge', !diff.length, diff.slice(0, 3));
const f1b = await (async () => { await ev(() => { const m = [...cur().st.mk.values()].find(m => m.type === 'rect'); editMarks(cur(), [m.id], 'x', q => ({ ...q, b: { ...q.b, w: 200 } })); }); return download(() => key('Control+s')); })(); await reopen(f1b); const s3 = await sum(); ok('andra varvet utan dubbletter', s3.length === s1.length, [s1.length, s3.length]);

console.log('Sidor');
await ev(() => { psel.clear(); psel.add(cur().st.pages[1].id); rotPages(90); blankPage(); }); await ev(() => { const P = cur().st.pages; psel.clear(); psel.add(P[1].id); movePages(P[0].id, false); });
const want = await ev(() => cur().st.pages.map(p => [Math.round(p.rot % 180 ? p.h : p.w), Math.round(p.rot % 180 ? p.w : p.h)].join('x'))); const f2 = await download(() => ev(() => { saveDoc(); })); await reopen(f2); const got = await ev(() => cur().st.pages.map(p => [Math.round(p.w), Math.round(p.h)].join('x'))); ok('ordning, vridning, tom sida', want.join() === got.join(), [want, got]); ok('markeringarna följer sidan', (await sum()).length === s1.length);

console.log('Export');
await reopen(f1); const f3 = await download(() => run2('flat')); if (poppler) ok('platt PDF innehåller texten, även pilar och ≥', /Kolla ventilen åäö\s*→\s*≥/.test(text(f3)), text(f3).slice(0, 300)); await reopen(f3); ok('platt PDF saknar markeringar', (await sum()).filter(m => m.t !== 'link').length === 0, await sum());
await reopen(f1); const f4 = await download(() => run2('clean')); await reopen(f4); ok('ren PDF, bara länkar kvar', (await sum()).every(m => m.t === 'link'), await sum()); await reopen(f1);
const f5 = await download(() => run2('csv')); const csv = readFileSync(f5, 'utf8'); ok('CSV', csv.split('\r\n').length === s1.length + 1 && /7,20/.test(csv), csv.slice(0, 200));
const f6 = await download(() => run2('report')); if (poppler) { const t = text(f6); ok('rapport', /Granskningsrapport/.test(t) && /Trappan krockar/.test(t), t.slice(0, 300)); }
const run3 = run2('lockpdf'); await p.fill('#np', 'hemligt'); const f7 = await download(() => key('Enter')); await run3; let locked = false; if (poppler) { try { execFileSync('pdftotext', [f7, '-'], { stdio: 'pipe' }); } catch { locked = true; } ok('lösenord krävs', locked); ok('lösenordet öppnar', /Kontor/.test(execFileSync('pdftotext', ['-upw', 'hemligt', f7, '-'], { encoding: 'utf8' }))); }

console.log('Maskering');
await ev(async () => { const d = cur(), pg = d.st.pages[1], t = await pageText(d, pg); for (const m of t.str.matchAll(/mineralull/g)) addMarks(d, textRects(t, m.index, m.index + 10).map(b => newMark('redact', pg, { b: grow(b, 1) }))); });
const f8 = await download(async () => { await key('Control+s'); await p.getByText('Verkställ och spara kopia').click(); }); if (poppler) { const t = text(f8); ok('texten är borta', !/mineralull|Undertak/i.test(t) && /Kontor 201/.test(t), t.slice(0, 200)); } ok('sidan har ingen text kvar när den öppnas igen', (await reopen(f8), await ev(async () => !(await pageText(cur(), cur().st.pages[1])).str.trim())));

ok('inga fel i konsolen, inga nätanrop', !errs.length, errs);
if (poppler) for (const f of [f1, f3, f6, f8]) execFileSync('pdftoppm', ['-r', '60', '-png', f, f.replace(/\.pdf$/, '')]);
console.log(`\n${n - bad} av ${n} godkända. Filer: ${OUT}`); await b.close(); process.exit(bad ? 1 : 0);
async function run2(c) { return ev(c => { run(c); }, c); }
