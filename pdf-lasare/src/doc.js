'use strict';
/* Dokument: inläsning, tillstånd med ångra, import av befintliga annoteringar */
const app = { docs: [], cur: null, sel: new Set(), tool: 'select', hover: null };
const cur = () => app.cur;
const _b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
class AssetFactory { async fetch({ filename }) { const a = window.RP_ASSETS?.[filename]; if (!a) throw new Error('Saknad resurs ' + filename); return _b64(a); } }

async function askPassword(name, wrong) {
  const inp = h('input', { type: 'password', id: 'pw', autocomplete: 'off' });
  return dialog({ title: 'Lösenordsskyddad PDF', icon: 'lock', body: [h('p', name), field(wrong ? 'Fel lösenord, försök igen' : 'Lösenord', inp)], actions: [{ t: 'Avbryt', v: null }, { t: 'Öppna', primary: true, run: () => inp.value }], onopen: () => inp.focus() });
}
async function openPdf(bytes, name, pw) {
  const task = pdfjsLib.getDocument({ data: bytes.slice(), password: pw, BinaryDataFactory: AssetFactory, cMapUrl: 'a/', cMapPacked: true, standardFontDataUrl: 'a/', wasmUrl: 'a/', useWorkerFetch: false, useSystemFonts: false, isEvalSupported: false, enableXfa: false, verbosity: 0 });
  let used = pw;
  task.onPassword = async (cb, reason) => { const v = await askPassword(name, reason === 2); if (v == null) task.destroy(); else { used = v; cb(v); } };
  const pdf = await task.promise;
  return { pdf, pw: used };
}
async function pagesOf(src, si, onp) {
  const n = src.pdf.numPages, out = new Array(n); let done = 0;
  for (let i = 0; i < n; i += 40) await Promise.all(Array.from({ length: Math.min(40, n - i) }, async (_, k) => {
    const j = i + k, p = await src.pdf.getPage(j + 1), v = p.getViewport({ scale: 1 });
    out[j] = { id: uid() + j, src: si, idx: j, rot: 0, w: v.width, h: v.height, T: [...v.transform], scale: null, vps: [] }; onp?.(++done / n);
  }));
  return out;
}

class Doc {
  constructor(name) {
    this.id = uid(); this.name = name; this.sources = []; this.handle = null;
    this.st = { mk: new Map(), pages: [], outline: [], scale: null, form: {} };
    this.undo = []; this.redo = []; this.saved = this.st; this.hist = [];
    this.view = { x: 0, y: 0, z: 0, mode: 'cont', page: 0 }; this.nat = new Map(); this.text = new Map(); this.snap = new Map(); this.oc = null;
  }
  get dirty() { return this.st !== this.saved; }
  page(id) { return this.st.pages.find(p => p.id === id); }
  pageNo(id) { return this.st.pages.findIndex(p => p.id === id) + 1; }
  list(pid) { /* markeringar per sida i ritordning */
    if (this._lk !== this.st.mk) { this._lk = this.st.mk; this._l = new Map(); for (const m of this.st.mk.values()) { let a = this._l.get(m.page); if (!a) this._l.set(m.page, a = []); a.push(m); } for (const a of this._l.values()) a.sort((x, y) => x.z - y.z); }
    return this._l.get(pid) || [];
  }
  change(label, fn) {
    const old = this.st, st = { ...old, mk: new Map(old.mk) };
    fn(st); this.undo.push({ st: this._base || old, label, t: Date.now() }); this._base = null; if (this.undo.length > 300) this.undo.shift();
    this.redo = []; this.st = st; bus.emit('change', this, old, st);
  }
  /* live = under pågående drag, hamnar inte i historiken förrän commit */
  live(fn) { const old = this.st; this._base ||= old; const st = { ...old, mk: new Map(old.mk) }; fn(st); this.st = st; bus.emit('live', this, old, st); }
  commit(label) { if (!this._base) return; this.undo.push({ st: this._base, label, t: Date.now() }); this._base = null; this.redo = []; bus.emit('change', this, null, this.st); }
  cancelLive() { if (!this._base) return; const old = this.st; this.st = this._base; this._base = null; bus.emit('live', this, old, this.st); }
  step(from, to) { const e = from.pop(); if (!e) return; to.push({ st: this.st, label: e.label, t: e.t }); const old = this.st; this.st = e.st; for (const id of [...app.sel]) if (!this.st.mk.has(id)) app.sel.delete(id); bus.emit('change', this, old, this.st); bus.emit('sel'); return e.label; }
  /* ändring som gäller hela historiken, t.ex. annoteringar som lästs in i bakgrunden */
  patchAll(fn) { const wasClean = !this.dirty; const old = this.st, seen = new Map(), up = s => { if (!seen.has(s)) { const n = { ...s, mk: new Map(s.mk) }; fn(n); seen.set(s, n); } return seen.get(s); }; this.undo.forEach(e => e.st = up(e.st)); this.redo.forEach(e => e.st = up(e.st)); const sv = this.saved; this.st = up(this.st); this.saved = seen.get(sv) || (wasClean ? this.st : sv); bus.emit('change', this, old, this.st); }
}

/* Lägg till / ändra / ta bort */
function addMarks(doc, ms, label) {
  const now = Date.now(); let z = Math.max(0, ...[...doc.st.mk.values()].map(m => m.z || 0));
  const out = ms.map(m => ({ status: '', replies: [], text: '', ...m, id: m.id || uid(), author: m.author || author(), created: m.created || now, modified: now, z: ++z, own: true, nat: undefined, dirty: true }));
  doc.change(label || 'Ny ' + typeName(out[0]).toLowerCase(), st => out.forEach(m => st.mk.set(m.id, m)));
  return out;
}
const touched = (m, n, meta) => ({ ...n, modified: Date.now(), dirty: true, own: m.type === 'raw' ? false : meta ? m.own : true });
function editMarks(doc, ids, label, fn, meta) {
  const L = [...ids].map(i => doc.st.mk.get(i)).filter(m => m && (!m.locked || meta || label === 'Lås upp')); if (!L.length) return;
  doc.change(label, st => L.forEach(m => st.mk.set(m.id, touched(m, fn(m), meta))));
}
function delMarks(doc, ids) {
  const L = [...ids].filter(i => doc.st.mk.get(i) && !doc.st.mk.get(i).locked); if (!L.length) return;
  doc.change(L.length > 1 ? `Ta bort ${L.length} markeringar` : 'Ta bort ' + typeName(doc.st.mk.get(L[0])).toLowerCase(), st => L.forEach(i => st.mk.delete(i)));
  L.forEach(i => app.sel.delete(i)); bus.emit('sel');
}
const selMarks = () => cur() ? [...app.sel].map(i => cur().st.mk.get(i)).filter(Boolean) : [];
function select(ids, add) { if (!add) app.sel.clear(); for (const i of [].concat(ids || [])) add && app.sel.has(i) ? app.sel.delete(i) : app.sel.add(i); /* grupper följer med */ const d = cur(); if (d) { const g = new Set(selMarks().map(m => m.group).filter(Boolean)); if (g.size) for (const m of d.st.mk.values()) if (g.has(m.group)) app.sel.add(m.id); } bus.emit('sel'); }

/* ---- Öppna ---- */
async function openBytes(bytes, name, { handle, silent, activate = true } = {}) {
  await fontsReady;
  const pr = silent ? null : progress('Öppnar ' + name + ' …');
  try {
    const src = { bytes, name, ...(await openPdf(bytes, name)) }, doc = new Doc(name); doc.handle = handle; doc.sources.push(src);
    const pages = await pagesOf(src, 0, p => pr?.set(p * .8));
    doc.st = doc.saved = { ...doc.st, pages, outline: await readOutline(src, pages) }; doc.pages0 = pages; doc.outline0 = doc.st.outline;
    app.docs.push(doc); bus.emit('docs'); if (activate) setDoc(doc);
    pr?.done(); (doc.importing = importAnnots(doc, 0)).then(() => bus.emit('imported', doc)).catch(e => { console.warn(e); doc.importFail = true; toast('Kunde inte läsa in befintliga markeringar som redigerbara. De visas ändå.', { icon: 'alert' }); });
    return doc;
  } catch (e) {
    pr?.done(); console.error(e);
    toast(/Invalid|Missing/.test(e?.name + e?.message) ? `${name} är inte en giltig PDF eller är skadad.` : /destroy|terminated/i.test(e?.message) ? 'Öppningen avbröts.' : `Kunde inte öppna ${name}.`, { icon: 'alert', kind: 'bad' });
  }
}
async function openFiles(files) { for (const f of files) { if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') await openBytes(new Uint8Array(await f.arrayBuffer()), f.name, { handle: f._h }); else if (/^image\//.test(f.type)) await imageToDoc(f); else toast(`${f.name} är ingen PDF.`, { icon: 'alert' }); } }
async function pickFiles(multiple = true, accept = '.pdf,image/png,image/jpeg') {
  if (window.showOpenFilePicker && window.self === window.top) {
    try { const hs = await showOpenFilePicker({ multiple, types: [{ description: 'PDF eller bild', accept: { 'application/pdf': ['.pdf'], 'image/*': ['.png', '.jpg', '.jpeg'] } }] }); return Promise.all(hs.map(async x => { const f = await x.getFile(); f._h = x; return f; })); }
    catch (e) { if (e.name === 'AbortError') return []; }
  }
  return new Promise(res => { const i = h('input', { type: 'file', accept, style: { display: 'none' }, onchange: () => { res([...i.files]); i.remove(); }, oncancel: () => { res([]); i.remove(); } }); i.multiple = multiple; document.body.append(i); i.click(); });
}
async function imageToDoc(f) {
  const d = await PDFLib.PDFDocument.create(), u = new Uint8Array(await f.arrayBuffer()), im = /png/.test(f.type) ? await d.embedPng(u) : await d.embedJpg(u), k = Math.min(1, 2384 / Math.max(im.width, im.height)), p = d.addPage([im.width * k, im.height * k]);
  p.drawImage(im, { x: 0, y: 0, width: im.width * k, height: im.height * k }); await openBytes(await d.save(), f.name.replace(/\.\w+$/, '') + '.pdf');
}
async function closeDoc(doc) {
  if (doc.dirty && !doc.demo) { const r = await dialog({ title: 'Spara ändringar?', icon: 'save', body: h('p', `${doc.name} har ändringar som inte är sparade i filen.`), actions: [{ t: 'Avbryt', v: 0 }, { t: 'Stäng utan att spara', v: 1 }, { t: 'Spara', primary: true, v: 2 }] }); if (!r) return; if (r === 2 && !await saveDoc(doc)) return; }
  const i = app.docs.indexOf(doc); app.docs.splice(i, 1); doc.sources.forEach(s => s.pdf.destroy?.() ?? s.pdf.loadingTask?.destroy()); doc.closed = true; idb.del('docs', doc.id); doc.sources.forEach((_, k) => idb.del('bytes', doc.id + ':' + k));
  if (app.cur === doc) setDoc(app.docs[Math.min(i, app.docs.length - 1)] || null); bus.emit('docs');
}
function setDoc(doc) { if (app.cur === doc) return; app.sel.clear(); app.cur = doc; bus.emit('doc', doc); bus.emit('sel'); }

/* Bokmärken: [{id,t,page,y,kids}] */
async function readOutline(src, pages) {
  const conv = async its => Promise.all((its || []).map(async o => { let page = null, y = null; try { let d = typeof o.dest === 'string' ? await src.pdf.getDestination(o.dest) : o.dest; if (d) { const i = typeof d[0] === 'object' ? await src.pdf.getPageIndex(d[0]) : d[0]; page = pages[i]?.id; if (d[1]?.name === 'XYZ' && d[3] != null) y = M.pt(pages[i].T, [d[2] || 0, d[3]])[1]; } } catch { } return { id: uid(), t: o.title, page, y, kids: await conv(o.items) }; }));
  try { return await conv(await src.pdf.getOutline()); } catch { return []; }
}

/* ---- Import av annoteringar från andra program (Bluebeam, Acrobat, PDF-XChange …) ---- */
const hex2 = v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
const colArr = a => !a?.length ? null : a.length === 1 ? '#' + hex2(a[0]).repeat(3) : a.length === 3 ? '#' + a.map(hex2).join('') : '#' + [0, 1, 2].map(i => hex2((1 - a[i]) * (1 - a[3]))).join('');
const pdfDate = s => { const m = /D?:?(\d{4})(\d\d)?(\d\d)?(\d\d)?(\d\d)?(\d\d)?(?:([+\-Z])(\d\d)?'?(\d\d)?)?/.exec(s || ''); if (!m) return null; const u = Date.UTC(+m[1], (m[2] || 1) - 1, m[3] || 1, m[4] || 0, m[5] || 0, m[6] || 0); if (!m[7]) return new Date(+m[1], (m[2] || 1) - 1, m[3] || 1, m[4] || 0, m[5] || 0, m[6] || 0).getTime(); return u - (m[7] === '-' ? -1 : m[7] === '+' ? 1 : 0) * ((+m[8] || 0) * 60 + (+m[9] || 0)) * 6e4; };
const LE_IN = { OpenArrow: 'open', ClosedArrow: 'closed', ROpenArrow: 'open', RClosedArrow: 'closed', Circle: 'circle', Square: 'square', Diamond: 'diamond', Slash: 'slash', Butt: 'butt', None: 'none' };
const STATUS = { '': ['Ingen status', '#8b8799'], Accepted: ['Accepterad', '#1f9d55'], Rejected: ['Avvisad', '#d92d20'], Cancelled: ['Utgår', '#7a7589'], Completed: ['Åtgärdad', '#2463eb'] };

async function importAnnots(doc, si) {
  const src = doc.sources[si], { PDFName, PDFRef, PDFDict, PDFArray, PDFString, PDFHexString, PDFNumber } = PDFLib;
  const lib = await PDFLib.PDFDocument.load(src.bytes, { password: src.pw || undefined, ignoreEncryption: false, updateMetadata: false, parseSpeed: 200 });
  const get = (d, k) => { try { return d.lookup(PDFName.of(k)); } catch { return undefined; } };
  const str = v => v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : v instanceof PDFName ? v.decodeText() : '';
  const num = v => v instanceof PDFNumber ? v.asNumber() : null;
  const arr = v => v instanceof PDFArray ? Array.from({ length: v.size() }, (_, i) => v.lookup(i)) : null;
  const nums = v => arr(v)?.map(num);
  const rid = r => r.objectNumber + 'R' + (r.generationNumber || '');
  const scales = new Map(), readScale = (node, pg) => {
    try {
      const own = get(node, 'RPSCALE'); if (own) { const o = JSON.parse(str(own)); scales.set(pg.id, o); return; }
      const vp = arr(get(node, 'VP')); if (!vp) return; const vps = [], k = Math.hypot(pg.T[0], pg.T[1]); let scale = null;
      for (const v of vp) { const m = v && get(v, 'Measure'), x = m && arr(get(m, 'X'))?.[0], bb = v && nums(get(v, 'BBox')); if (!x || !bb) continue; const u = str(get(x, 'U')), c = num(get(x, 'C')); if (!UNITS[u] || !c) continue; const sc = mkScale(c * UNITS[u] / PT_MM / k, u), b = boxOf(M.pt(pg.T, [bb[0], bb[1]]), M.pt(pg.T, [bb[2], bb[3]])); if (b.w * b.h > pg.w * pg.h * .9) scale ||= sc; else vps.push({ id: uid(), b, sc }); }
      if (scale || vps.length) scales.set(pg.id, { scale, vps });
    } catch { }
  };
  const found = [], pages = doc.st.pages.filter(p => p.src === si);
  for (const pg of pages) {
    const node = lib.getPage(pg.idx).node, an = node.Annots(), T = pg.T, us = Math.hypot(T[0], T[1]); readScale(node, pg); if (!an) continue;
    const P = (x, y) => M.pt(T, [x, y]), pairs = a => { const o = []; for (let i = 0; i + 1 < a.length; i += 2) o.push(P(a[i], a[i + 1])); return o; };
    const byId = new Map(), subs = [];
    for (let i = 0; i < an.size(); i++) {
      const ref = an.get(i); if (!(ref instanceof PDFRef)) continue;
      const d = an.lookup(i); if (!(d instanceof PDFDict)) continue;
      const sub = str(get(d, 'Subtype')), id = rid(ref); if (sub === 'Widget' || (sub === 'Link' && !get(d, 'RPDATA'))) continue;
      if (sub === 'Popup') { const p = d.get(PDFName.of('Parent')); subs.push({ id, parent: p instanceof PDFRef ? rid(p) : null, popup: 1 }); continue; }
      const irt = d.get(PDFName.of('IRT'));
      if (irt instanceof PDFRef && str(get(d, 'RT')) !== 'Group') { subs.push({ id, parent: rid(irt), author: str(get(d, 'T')), text: str(get(d, 'Contents')), date: pdfDate(str(get(d, 'M')) || str(get(d, 'CreationDate'))), state: str(get(d, 'State')), model: str(get(d, 'StateModel')) }); continue; }
      const R = nums(get(d, 'Rect')) || [0, 0, 0, 0], q1 = P(R[0], R[1]), q2 = P(R[2], R[3]); let b = boxOf(q1, q2);
      const mstr = str(get(d, 'M')), meta = { id: uid() + i, page: pg.id, text: str(get(d, 'Contents')), author: str(get(d, 'T')) || 'Okänd', subject: str(get(d, 'Subj')), created: pdfDate(str(get(d, 'CreationDate'))) || pdfDate(mstr) || Date.now(), modified: pdfDate(mstr) || Date.now(), status: '', replies: [], nat: { main: id, subs: [] }, z: found.length + i, src: si };
      if ((num(get(d, 'F')) || 0) & 128) meta.locked = true;
      const own = get(d, 'RPDATA');
      if (own && str(get(d, 'RPM')) === mstr) { try { const o = JSON.parse(str(own)); if (o.type === 'image') o.src = await apImage(lib, d); if (o.type !== 'image' || o.src) { if (o.tn != null) { o.to = pages[o.tn]?.id; delete o.tn; } const m = { ...meta, ...o, page: pg.id, nat: meta.nat, own: true, dirty: false, id: meta.id }; byId.set(id, m); found.push(m); continue; } } catch { } }
      if (sub === 'Link') continue;
      const C = colArr(nums(get(d, 'C'))), IC = colArr(nums(get(d, 'IC'))), bs = get(d, 'BS'), bo = nums(get(d, 'Border')), w = (bs instanceof PDFDict && num(get(bs, 'W')) != null ? num(get(bs, 'W')) : bo?.[2] ?? 1) * us, dashed = bs instanceof PDFDict && str(get(bs, 'S')) === 'D';
      const op = num(get(d, 'CA')) ?? 1, be = get(d, 'BE'), cloudy = be instanceof PDFDict && str(get(be, 'S')) === 'C', it = str(get(d, 'IT')), le = arr(get(d, 'LE'))?.map(str) || [];
      const rd = nums(get(d, 'RD')); if (rd && rd.every(v => v != null)) { b = boxOf(P(R[0] + rd[0], R[1] + rd[1]), P(R[2] - rd[2], R[3] - rd[3])); }
      const s = { stroke: C || (/^(Highl|Under|Strik|Squig)/.test(sub) ? '#ffe14a' : '#000000'), fill: IC, w, op, dash: dashed ? 'dash' : 'solid', fs: 11, font: 'sans', ls: LE_IN[le[0]] || 'none', le: LE_IN[le[1]] || 'none' };
      const md = get(d, 'Measure'); let sc = null;
      if (md instanceof PDFDict) { const x = arr(get(md, 'X'))?.[0]; if (x instanceof PDFDict) { const u = str(get(x, 'U')), c = num(get(x, 'C')); if (UNITS[u] && c) sc = { r: c * UNITS[u] / PT_MM / us, u, d: 2, label: str(get(md, 'R')) }; } }
      let m = null; const V = nums(get(d, 'Vertices')), L = nums(get(d, 'L')), ink = arr(get(d, 'InkList')), Q = nums(get(d, 'QuadPoints'));
      switch (sub) {
        case 'Square': m = cloudy ? { type: 'cloud', pts: boxPts(b) } : { type: 'rect', b }; break;
        case 'Circle': m = { type: 'ellipse', b }; break;
        case 'Line': if (L) { m = { type: /Dimension/.test(it) || md ? 'len' : 'line', pts: pairs(L) }; if (m.type === 'len') { m.off = 0; if (s.ls === 'none') s.ls = s.le = 'closed'; } } break;
        case 'PolyLine': if (V) m = { type: /Dimension/.test(it) || md ? 'plen' : 'polyline', pts: pairs(V) }; break;
        case 'Polygon': if (V) m = { type: cloudy || /Cloud/.test(it) ? 'cloud' : /Dimension/.test(it) || md ? 'area' : 'polygon', pts: pairs(V) }; if (m?.type === 'area') s.fop = .25; break;
        case 'Ink': if (ink) m = { type: 'ink', strokes: ink.map(a => pairs(nums(a))) }; break;
        case 'Highlight': case 'Underline': case 'StrikeOut': case 'Squiggly': if (Q) { m = { type: 'hl', kind: { Highlight: 'highlight', Underline: 'underline', StrikeOut: 'strike', Squiggly: 'squiggly' }[sub], quads: [] }; for (let k = 0; k + 7 < Q.length; k += 8) m.quads.push(bboxPts(pairs(Q.slice(k, k + 8)))); } break;
        case 'Text': m = { type: 'note', b: { x: b.x, y: b.y, w: 20, h: 20 } }; s.fill = C || '#FFD43B'; break;
        case 'Redact': m = { type: 'redact', b }; break;
        case 'FreeText': {
          const da = str(get(d, 'DA')), ds = str(get(d, 'DS')), f = /([\d.]+)\s+Tf/.exec(da) || /font[^;]*?([\d.]+)pt/.exec(ds), rg = /([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(?:rg|RG)/.exec(da), dc = /color:\s*(#[0-9a-f]{6})/i.exec(ds), cl = nums(get(d, 'CL'));
          s.fill = C; s.fs = (f && +f[1] || 11) * us; s.tc = dc ? dc[1] : rg ? colArr([+rg[1], +rg[2], +rg[3]]) : '#000000'; s.stroke = rg ? colArr([+rg[1], +rg[2], +rg[3]]) : s.tc; s.al = ['l', 'c', 'r'][num(get(d, 'Q')) || 0]; if (/bold/i.test(da + ds)) s.bo = true;
          s.ls = LE_IN[str(get(d, 'LE'))] || LE_IN[le[0]] || 'closed';
          m = cl?.length >= 4 ? { type: 'callout', b, leaders: [{ tip: P(cl[0], cl[1]), knee: cl.length > 4 ? P(cl[2], cl[3]) : null }] } : { type: 'text', b }; if (it === 'FreeTextTypeWriter') { s.w = 0; }
          /* texten följer sidans eget innehåll, som kan vara vridet på skärmen */
          const an2 = m.type === 'text' ? ((Math.round(Math.atan2(T[1], T[0]) * 180 / Math.PI) - (num(get(d, 'Rotation')) ?? num(get(d, 'Rotate')) ?? 0)) % 360 + 360) % 360 : 0;
          if (an2) { m.rot = an2; if (an2 % 180 === 90) m.b = { x: b.x + b.w / 2 - b.h / 2, y: b.y + b.h / 2 - b.w / 2, w: b.h, h: b.w }; } break;
        }
      }
      if (!m || (m.pts && m.pts.length < 2)) m = { type: 'raw', b, sub }; if (sc && MEASURE.has(m.type)) m.sc = sc;
      m = { ...meta, ...m, s, own: m.type !== 'raw' && !get(d, 'AP'), noap: !get(d, 'AP'), dirty: false }; /* utan färdigt utseende ritar vi markeringen själva */ byId.set(id, m); found.push(m);
    }
    subs.sort((a, b) => (a.date || 0) - (b.date || 0));
    const root = new Map(); let again = true; const pend = [...subs];
    while (again) { again = false; for (let i = pend.length - 1; i >= 0; i--) { const s = pend[i], p = byId.get(s.parent) || root.get(s.parent); if (p) { root.set(s.id, p); p.nat.subs.push(s.id); s.p = p; pend.splice(i, 1); again = true; } } }
    for (const s of subs) if (s.p && !s.popup) { if (s.state) { if (STATUS[s.state] && s.model !== 'Marked') s.p.status = s.state === 'None' ? '' : s.state; else if (s.state === 'Marked') s.p.checked = true; } else if (s.text) s.p.replies.push({ id: uid(), author: s.author || 'Okänd', text: s.text, date: s.date || Date.now() }); }
  }
  for (const m of found) { const k = m.src + ':' + doc.page(m.page).idx; if (!doc.nat.has(k)) doc.nat.set(k, []); doc.nat.get(k).push(m.nat.main); delete m.src; }
  if (found.length || scales.size) doc.patchAll(st => { found.forEach(m => { if (st.pages.some(p => p.id === m.page)) st.mk.set(m.id, m); }); if (scales.size) st.pages = st.pages.map(p => scales.has(p.id) && !p.scale ? { ...p, ...scales.get(p.id) } : p); });
  if (!si) { doc.pages0 = scales.size || doc.pages0 ? doc.st.pages : doc.pages0; }
  src.hasSig = hasBytes(src.bytes, '/ByteRange');
  doc.imported = (doc.imported || 0) + found.filter(m => !m.own).length;
}
const latin = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return s; };
/* originalannoteringar som just nu ska döljas i pdf.js-renderingen */
const hasBytes = (u, t) => { const c = [...t].map(x => x.charCodeAt(0)); for (let i = u.indexOf(c[0]); i >= 0; i = u.indexOf(c[0], i + 1)) { let k = 1; while (k < c.length && u[i + k] === c[k]) k++; if (k === c.length) return true; } return false; };
function hiddenNats(doc, pg) { const all = doc.nat.get(pg.src + ':' + pg.idx); if (!all) return []; const show = new Set(doc.list(pg.id).filter(m => m.nat && !m.own).map(m => m.nat.main)); return all.filter(i => !show.has(i)); }

/* ---- Text och sökning ---- */
async function pageText(doc, pg) {
  const k = pg.src + ':' + pg.idx; if (doc.text.has(k)) return doc.text.get(k);
  const pr = (async () => {
    if (pg.src < 0) return { str: '', items: [] };
    const p = await doc.sources[pg.src].pdf.getPage(pg.idx + 1), tc = await p.getTextContent({ includeMarkedContent: false }); let str = ''; const items = [];
    for (const i of tc.items) { if (i.str) { items.push({ a: str.length, s: i.str, m: M.mul(pg.T, i.transform), w: i.width * Math.hypot(pg.T[0], pg.T[1]), h: (i.height || Math.hypot(i.transform[2], i.transform[3])) * Math.hypot(pg.T[0], pg.T[1]) }); str += i.str; } if (i.hasEOL) str += '\n'; }
    return { str, items };
  })(); doc.text.set(k, pr); return pr;
}
/* rektanglar för ett teckenintervall */
function textRects(t, a, b) {
  const out = [], S = { fs: 1, font: 'sans' };
  for (const i of t.items) {
    const x = Math.max(a, i.a), y = Math.min(b, i.a + i.s.length); if (y <= x) continue;
    const tot = textW(i.s, S) || 1, u = textW(i.s.slice(0, x - i.a), S) / tot * i.w, v = textW(i.s.slice(0, y - i.a), S) / tot * i.w, an = Math.atan2(i.m[1], i.m[0]), c = Math.cos(an), s = Math.sin(an), o = [i.m[4], i.m[5]], q = (d, e) => [o[0] + c * d + s * e, o[1] + s * d - c * e];
    out.push(bboxPts([q(u, -i.h * .22), q(v, -i.h * .22), q(v, i.h * .92), q(u, i.h * .92)]));
  }
  return out;
}

/* ---- Vektorgeometri för att fästa mot ritningens linjer ---- */
const CELL = 24;
async function snapIndex(doc, pg) {
  const k = pg.src + ':' + pg.idx; if (doc.snap.has(k)) return doc.snap.get(k);
  doc.snap.set(k, null); if (pg.src < 0) return null;
  const p = await doc.sources[pg.src].pdf.getPage(pg.idx + 1), ol = await p.getOperatorList(), O = pdfjsLib.OPS, seg = [], pts = new Map(), grid = new Map(); let m = pg.T, stack = [], n = 0;
  const cell = (x, y) => { const key = Math.floor(x / CELL) * 100003 + Math.floor(y / CELL); let a = grid.get(key); if (!a) grid.set(key, a = { s: [], p: [] }); return a; };
  const addP = q => { const key = Math.round(q[0] * 4) + ',' + Math.round(q[1] * 4); if (pts.has(key)) return; pts.set(key, 1); cell(q[0], q[1]).p.push(q); };
  const addS = (a, b) => { const L = dist(a, b); if (L < 1.2 || n > 350000) return; const i = seg.length; seg.push([a, b]); n++; addP(a); addP(b); const st = Math.min(400, Math.ceil(L / (CELL * .5))); let last = null; for (let t = 0; t <= st; t++) { const c = cell(a[0] + (b[0] - a[0]) * t / st, a[1] + (b[1] - a[1]) * t / st); if (c !== last) { if (c.s[c.s.length - 1] !== i) c.s.push(i); last = c; } } };
  for (let i = 0; i < ol.fnArray.length; i++) {
    const f = ol.fnArray[i], a = ol.argsArray[i];
    if (f === O.save) stack.push(m); else if (f === O.restore) m = stack.pop() || m; else if (f === O.transform) m = M.mul(m, a);
    else if (f === O.paintFormXObjectBegin) { stack.push(m); if (a?.[0]) m = M.mul(m, a[0]); } else if (f === O.paintFormXObjectEnd) m = stack.pop() || m;
    else if (f === O.constructPath && a[0] !== O.endPath && a[1]?.[0]?.length) {
      const d = a[1][0]; let c = null, s0 = null;
      for (let j = 0; j < d.length;) switch (d[j++]) {
        case 0: c = s0 = M.pt(m, [d[j], d[j + 1]]); j += 2; break;
        case 1: { const q = M.pt(m, [d[j], d[j + 1]]); j += 2; if (c) addS(c, q); c = q; break; }
        case 2: c = M.pt(m, [d[j + 4], d[j + 5]]); addP(c); j += 6; break;
        case 3: c = M.pt(m, [d[j + 2], d[j + 3]]); addP(c); j += 4; break;
        case 4: if (c && s0) addS(c, s0); c = s0; break;
        default: j = d.length;
      }
    }
    if (i % 60000 === 59999) await new Promise(r => setTimeout(r));
  }
  const R = { seg, grid, n }; doc.snap.set(k, R); return R;
}
function snapQuery(ix, p, r) {
  if (!ix) return null; let best = null, bd = r; const segs = new Set(), x0 = Math.floor((p[0] - r) / CELL), x1 = Math.floor((p[0] + r) / CELL), y0 = Math.floor((p[1] - r) / CELL), y1 = Math.floor((p[1] + r) / CELL);
  if ((x1 - x0) * (y1 - y0) > 400) return null;
  const tryP = (q, k, w = 1) => { const d = dist(p, q) * w; if (d < bd) { bd = d; best = { p: q, k }; } };
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const c = ix.grid.get(i * 100003 + j); if (!c) continue; for (const q of c.p) tryP(q, 'end'); for (const s of c.s) segs.add(s); }
  const near = []; for (const i of segs) { const [a, b] = ix.seg[i]; tryP(mid(a, b), 'mid', 1.15); if (segDist(p, a, b) < r) near.push(ix.seg[i]); }
  for (let i = 0; i < near.length && i < 24; i++) for (let j = i + 1; j < near.length && j < 24; j++) { const [a, b] = near[i], [c, d] = near[j], D = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(D) < 1e-6) continue; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / D, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / D; if (t > -.001 && t < 1.001 && u > -.001 && u < 1.001) tryP([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], 'x', 1.02); }
  if (!best) { for (const [a, b] of near) { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); tryP([a[0] + t * dx, a[1] + t * dy], 'on', 1.6); } }
  return best;
}

/* ---- Automatisk återställning ---- */
const autosave = debounce(async () => {
  for (const d of app.docs) if (!d.closed && d._as !== d.st && !d._base) {
    d._as = d.st; for (let i = d._bs || 0; i < d.sources.length; i++) await idb.put('bytes', d.sources[i].bytes, d.id + ':' + i); d._bs = d.sources.length;
    await idb.put('docs', { id: d.id, name: d.name, n: d.sources.length, names: d.sources.map(s => s.name), st: d.st, dirty: d.dirty, demo: d.demo, handle: d.handle, nat: d.nat, imported: d.imported, view: d.view, t: Date.now() }).catch(() => idb.put('docs', { id: d.id, name: d.name, n: d.sources.length, names: d.sources.map(s => s.name), st: d.st, dirty: d.dirty, demo: d.demo, nat: d.nat, view: d.view, t: Date.now() }));
  }
}, 1200);
bus.on('change docs', autosave);
async function restoreSession() {
  const recs = (await idb.all('docs') || []).sort((a, b) => a.t - b.t); let n = 0;
  for (const r of recs) { try { const d = new Doc(r.name); d.id = r.id; for (let i = 0; i < r.n; i++) { const bytes = await idb.get('bytes', r.id + ':' + i); if (!bytes) throw 0; d.sources.push({ bytes, name: r.names[i], ...(await openPdf(bytes, r.names[i])) }); } Object.assign(d, { st: r.st, handle: r.handle, demo: r.demo, nat: r.nat || new Map(), imported: r.imported, view: r.view || d.view, _as: r.st, _bs: r.n }); d.saved = r.dirty ? null : r.st; app.docs.push(d); n++; } catch { idb.del('docs', r.id); } }
  if (n) { bus.emit('docs'); setDoc(app.docs[app.docs.length - 1]); }
  return n;
}
