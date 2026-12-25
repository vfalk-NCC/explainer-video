'use strict';
/* Verktyg och interaktion */
const RED = '#e11d2e', INK = '#1d1a26';
const base = { stroke: RED, fill: null, w: 1.5, op: 1, dash: 'solid', fs: 11, font: 'sans', al: 'l', hatch: 'none' };
const TOOLS = {
  select: { n: 'Markera', k: 'V', ic: 'mouse-pointer-2', g: 'nav', mode: 'select' },
  pan: { n: 'Panorera', k: 'Shift+V', ic: 'hand', g: 'nav', mode: 'pan' },
  textsel: { n: 'Markera text', k: 'Shift+T', ic: 'text-cursor', g: 'nav', mode: 'text' },
  zoomarea: { n: 'Zooma till område', k: 'Z', ic: 'zoom-in', g: 'nav', mode: 'box', keep: 0 },
  snapshot: { n: 'Kopiera område som bild', k: 'G', ic: 'camera', g: 'nav', mode: 'box' },
  callout: { n: 'Callout', k: 'Q', ic: 'c-callout', g: 'text', mode: 'callout', t: 'callout', s: { fill: '#ffffff', w: 1.3, tc: INK, ls: 'closed' }, d: 'Dra från pilspetsen till rutans plats' },
  text: { n: 'Textruta', k: 'T', ic: 'c-textbox', g: 'text', mode: 'box', t: 'text', s: { fill: '#ffffff', w: 1, tc: INK } },
  typew: { n: 'Fritext', k: 'W', ic: 'type', g: 'text', mode: 'box', t: 'text', s: { w: 0, tc: RED, fs: 12 } },
  note: { n: 'Notering', k: 'N', ic: 'sticky-note', g: 'text', mode: 'click', t: 'note', s: { fill: '#ffd43b' } },
  cloud: { n: 'Revisionsmoln', k: 'C', ic: 'c-cloud', g: 'cloud', mode: 'multi', t: 'cloud', s: { w: 1.6 }, d: 'Dra en ruta eller klicka ut hörnen' },
  cloudplus: { n: 'Moln med callout', k: 'K', ic: 'c-cloudplus', g: 'cloud', mode: 'cloudplus', t: 'callout', s: { fill: '#ffffff', w: 1.5, tc: INK, ls: 'none' }, d: 'Dra molnet, klicka sedan där texten ska stå' },
  rect: { n: 'Rektangel', k: 'R', ic: 'square', g: 'shape', mode: 'box', t: 'rect' },
  ellipse: { n: 'Ellips', k: 'E', ic: 'circle', g: 'shape', mode: 'box', t: 'ellipse' },
  arrow: { n: 'Pil', k: 'A', ic: 'move-up-right', g: 'shape', mode: 'two', t: 'line', s: { le: 'closed', ls: 'none', w: 1.8 } },
  line: { n: 'Linje', k: 'L', ic: 'c-line', g: 'shape', mode: 'two', t: 'line', s: { ls: 'none', le: 'none' } },
  polyline: { n: 'Polylinje', k: 'Shift+N', ic: 'c-polyline', g: 'shape', mode: 'multi', t: 'polyline', s: { ls: 'none', le: 'none' } },
  polygon: { n: 'Polygon', k: 'Shift+P', ic: 'pentagon', g: 'shape', mode: 'multi', t: 'polygon' },
  pen: { n: 'Penna', k: 'P', ic: 'pen-line', g: 'pen', mode: 'free', t: 'ink', s: { w: 1.8 }, keep: 1, d: 'Håll still i slutet så rätas formen upp' },
  marker: { n: 'Överstrykningspenna', k: 'Shift+H', ic: 'c-marker', g: 'pen', mode: 'free', t: 'marker', s: { stroke: '#ffe14a', w: 12 }, keep: 1 },
  eraser: { n: 'Sudda pennstreck', k: 'Shift+E', ic: 'eraser', g: 'pen', mode: 'erase', keep: 1 },
  highlight: { n: 'Markera text gult', k: 'H', ic: 'highlighter', g: 'tm', mode: 'text', t: 'hl', kind: 'highlight', s: { stroke: '#ffe14a' }, keep: 1 },
  underline: { n: 'Understryk text', k: 'U', ic: 'underline', g: 'tm', mode: 'text', t: 'hl', kind: 'underline', s: { stroke: '#1f9d55' }, keep: 1 },
  strike: { n: 'Stryk text', k: 'Shift+U', ic: 'strikethrough', g: 'tm', mode: 'text', t: 'hl', kind: 'strike', keep: 1 },
  squiggly: { n: 'Vågig understrykning', ic: 'c-squiggle', g: 'tm', mode: 'text', t: 'hl', kind: 'squiggly', keep: 1 },
  len: { n: 'Längd', k: 'M', ic: 'ruler', g: 'measure', mode: 'two', t: 'len', s: { stroke: '#2463eb', w: 1.2, ls: 'closed', le: 'closed', fs: 10 }, keep: 1 },
  plen: { n: 'Polylängd', k: 'Shift+M', ic: 'c-plen', g: 'measure', mode: 'multi', t: 'plen', s: { stroke: '#2463eb', w: 1.6, fs: 10, ls: 'none', le: 'none' }, keep: 1 },
  area: { n: 'Area och volym', k: 'Shift+A', ic: 'c-area', g: 'measure', mode: 'multi', t: 'area', s: { stroke: '#0f8a7e', fill: '#0f8a7e', fop: .22, w: 1.4, fs: 10 }, keep: 1, d: 'Dra en ruta eller klicka ut hörnen' },
  angle: { n: 'Vinkel', ic: 'c-angle', g: 'measure', mode: 'multi', max: 3, t: 'angle', s: { stroke: '#2463eb', w: 1.2, fs: 10 }, keep: 1 },
  radius: { n: 'Radie och diameter', ic: 'c-radius', g: 'measure', mode: 'two', t: 'radius', s: { stroke: '#2463eb', w: 1.2, fs: 10 }, keep: 1 },
  count: { n: 'Räkna', k: 'J', ic: 'c-count', g: 'measure', mode: 'count', t: 'count', s: { stroke: '#7c3aed', w: 1 }, p: { sym: 'num', size: 14 }, keep: 1 },
  calib: { n: 'Kalibrera skala', ic: 'c-calib', g: 'measure', mode: 'two', d: 'Klicka på två punkter med känt avstånd' },
  vp: { n: 'Eget skalområde', ic: 'scan', g: 'measure', mode: 'box' },
  stamp: { n: 'Stämpel', k: 'S', ic: 'stamp', g: 'insert', mode: 'click', t: 'stamp', s: { w: 1.6 } },
  sign: { n: 'Signatur', ic: 'signature', g: 'insert', mode: 'click', t: 'ink', s: { stroke: '#16306e', w: 1.4 } },
  image: { n: 'Bild', k: 'I', ic: 'image', g: 'insert', mode: 'click', t: 'image' },
  link: { n: 'Länk', ic: 'link', g: 'insert', mode: 'box', t: 'link', s: { stroke: '#2463eb', w: 1 } },
  redact: { n: 'Maskera (tas bort permanent)', ic: 'c-redact', g: 'insert', mode: 'box', t: 'redact', s: {}, keep: 1 }
};
const GROUPS = [['nav', 'Navigera'], ['text', 'Text'], ['cloud', 'Moln'], ['shape', 'Former'], ['pen', 'Penna'], ['tm', 'Textmarkering'], ['measure', 'Mät'], ['insert', 'Infoga']];
for (const [id, t] of Object.entries(TOOLS)) t.id = id;
const TNAME = { callout: 'Callout', text: 'Textruta', note: 'Notering', cloud: 'Revisionsmoln', rect: 'Rektangel', ellipse: 'Ellips', line: 'Linje', polyline: 'Polylinje', polygon: 'Polygon', ink: 'Penna', marker: 'Överstrykning', hl: 'Textmarkering', len: 'Längd', plen: 'Polylängd', area: 'Area', angle: 'Vinkel', radius: 'Radie', count: 'Räkning', stamp: 'Stämpel', image: 'Bild', link: 'Länk', redact: 'Maskering', raw: 'Importerad' };
const typeName = m => m.type === 'line' && (m.s.le !== 'none' || m.s.ls !== 'none') ? 'Pil' : m.type === 'callout' && m.cloud ? 'Moln med callout' : m.type === 'raw' && m.sub === 'Stamp' ? 'Stämpel' : TNAME[m.type] || m.type;
const typeIcon = m => { if (m.type === 'line') return typeName(m) === 'Pil' ? 'move-up-right' : 'c-line'; if (m.type === 'callout' && m.cloud) return 'c-cloudplus'; if (m.type === 'hl') return TOOLS[m.kind].ic; if (m.type === 'raw') return m.sub === 'Stamp' ? 'stamp' : 'paperclip'; return Object.values(TOOLS).find(t => t.t === m.type)?.ic || 'square'; };

const styles = store.get('styles', {});
const toolStyle = id => ({ ...base, ...TOOLS[id]?.s, ...styles[id]?.s });
const toolProps = id => ({ ...TOOLS[id]?.p, ...styles[id]?.p });
function setToolStyle(id, s, p) { styles[id] = { s: { ...styles[id]?.s, ...s }, p: { ...styles[id]?.p, ...p } }; store.set('styles', styles); bus.emit('toolstyle'); }
/* större papper → större text och linjer, så att det går att läsa utskrivet */
const paperK = pg => settings.autosize === false ? 1 : Math.max(1, Math.sqrt(Math.max(pg.w, pg.h) / 842));
function newMark(tool, pg, geo, raw) {
  const t = TOOLS[tool], k = raw ? 1 : paperK(pg), s = toolStyle(tool); s.fs = Math.round(s.fs * k * 2) / 2; s.w = +(s.w * (t.t === 'marker' ? 1 : Math.sqrt(k))).toFixed(2);
  const p = toolProps(tool), m = { id: uid(), type: t.t, page: pg.id, s, subject: p.subject || t.n, text: '', ...p, ...geo }; if (t.kind) m.kind = t.kind; if (t.t === 'cloud' || tool === 'cloudplus') m.cr = (p.cr || 9) * Math.sqrt(k); if (t.t === 'count') m.size = (p.size || 14) * k; if (app.chest) { Object.assign(m, app.chest.props, { s: { ...app.chest.s } }); } return m;
}

const T = { st: null, ptr: new Map(), pts: [], pg: null, cur: null, snap: null, guides: [], locked: false, typed: '', space: false };
function setTool(id, { lock = false, chest = null } = {}) {
  if (!TOOLS[id]) return; endEdit(); cancelDraft(); const t = TOOLS[id]; app.tool = id; app.chest = chest; T.locked = lock; T.count = null;
  if (t.mode !== 'select' && t.mode !== 'pan') { if (id === 'count') { const m = selMarks(); if (m.length === 1 && m[0].type === 'count') T.count = m[0].id; } if (app.sel.size && t.t && !T.count) select([]); }
  app.textMode = t.mode === 'text'; document.body.classList.toggle('textmode', app.textMode); if (!app.textMode) getSelection()?.removeAllRanges(); for (const v of V.pv.values()) v.textLayer(app.textMode);
  V.el.dataset.mode = t.mode; bus.emit('tool', id); redraw();
  const d = cur(); if (d && t.g === 'measure' && id !== 'count' && id !== 'angle' && id !== 'calib' && id !== 'vp') { const pg = d.st.pages[curPage()]; if (!pg.scale && !d.st.scale) suggestScale(pg); }
  if (d && (t.g === 'measure' || t.mode === 'multi' || t.mode === 'two' || t.mode === 'cloudplus')) d.st.pages.length && snapIndex(d, d.st.pages[curPage()]).catch(() => { });
}
const doneTool = () => { if (!T.locked && !TOOLS[app.tool].keep) setTool('select'); };
function cancelDraft() { T.st = null; T.pts = []; T.draft = null; T.typed = ''; T.pg = null; T.snap = null; T.guides = []; hud(); redraw(); }

/* ---- Fäst ---- */
const constrain = (a, p, step = 45) => { const L = dist(a, p), t = Math.round(Math.atan2(p[1] - a[1], p[0] - a[0]) * 180 / Math.PI / step) * step * Math.PI / 180, l = step === 45 ? Math.abs(L * Math.cos(Math.atan2(p[1] - a[1], p[0] - a[0]) - t)) : L; return [a[0] + Math.cos(t) * l, a[1] + Math.sin(t) * l]; };
function snapTo(pg, p, e, prev, skip) {
  T.snap = null; let q = p; const d = cur(), r = (T.touch ? 18 : 11) / cam.z;
  if (settings.snap && !e?.altKey) {
    let s = snapQuery(d.snap.get(pg.src + ':' + pg.idx), p, r), bd = s ? dist(p, s.p) * (s.k === 'on' ? 1.6 : 1) : r;
    for (const m of d.list(pg.id)) { if (m.id === skip) continue; const c = PTS.has(m.type) ? m.pts : m.type === 'rect' ? boxPts(m.b) : null; if (c) for (const v of c) { const k = dist(v, p); if (k < bd) { bd = k; s = { p: v, k: 'end' }; } } }
    if (T.pts.length > 2 && CLOSED.has(TOOLS[app.tool].t) && dist(T.pts[0], p) < r * 1.2) s = { p: T.pts[0], k: 'close' };
    if (s) { q = s.p; T.snap = { pg, ...s }; }
  }
  if (e?.shiftKey && prev) { q = constrain(prev, q); T.snap = null; }
  return q;
}

/* ---- Träff ---- */
function pick(pg, p, only) {
  const d = cur(), L = d.list(pg.id), tol = (T.touch ? 12 : 5) / cam.z; let inside = null, ia = 1 / 0;
  for (let i = L.length - 1; i >= 0; i--) { const m = L[i]; if (only && !only(m)) continue; const D = disp(m, pg, d.st), r = hitTest(m, D, p, tol); if (r === 2 && m.type !== 'hl' && m.type !== 'marker') return m; if (r) { const a = D.bb.w * D.bb.h * (r === 1 ? 2 : 1); if (a < ia) { ia = a; inside = m; } } }
  return inside;
}
function handleAt(s) {
  const L = selMarks(); if (L.length !== 1) return null; const m = L[0], pg = cur().page(m.page), r = T.touch ? 20 : 9; if (!pg || !V.L.get(pg.id)) return null; let best = null, bd = r;
  for (const x of handles(m)) { const q = handleScreen(pg, x), d = dist(q, s) * (x.t === 'm' ? 1.5 : 1); if (d < bd) { bd = d; best = { m, pg, x }; } }
  return best;
}
function handleScreen(pg, x) { const q = toScreen(pg, x.p); if (x.t === 'rot') { const m = pageMat(pg), v = [m[0] * x.dir[0] + m[2] * x.dir[1], m[1] * x.dir[0] + m[3] * x.dir[1]], L = Math.hypot(...v); return [q[0] + v[0] / L * 26, q[1] + v[1] / L * 26]; } return q; }

/* ---- Pekare ---- */
const loc = e => { const r = V.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function startPan(e, s) { stopAnim(); T.st = { k: 'pan', s, v: [0, 0], t: performance.now() }; V.el.classList.add('panning'); }
function pDown(e) {
  if (!cur() || e.target.closest('.dockwrap,.bubble,.sb,.textedit,.empty,.findbar')) return;
  T.touch = e.pointerType === 'touch'; const s = loc(e); T.ptr.set(e.pointerId, s);
  if (T.ptr.size === 2) { clearTimeout(T.lp); if (T.st?.k === 'draw' && T.st.live) cur().cancelLive(); T.st = { k: 'pinch' }; T.draft = null; if (T.pts.length < 2) T.pts = []; const [a, b] = [...T.ptr.values()]; T.pin = { d: dist(a, b), c: mid(a, b) }; stopAnim(); return; }
  if (e.target.closest('.wid')) return; const inLnk = e.target.closest('.lnk');
  if (inLnk && app.tool === 'select' && e.button === 0 && !e.altKey) return;
  if (app.editing) endEdit();
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); closeMenus();
  const t = TOOLS[app.tool], pg = pageAt(s);
  if (e.button === 1 || (e.button === 0 && (T.space || t.mode === 'pan'))) { e.preventDefault(); capture(e); startPan(e, s); return; }
  if (e.button === 2) { capture(e); T.st = { k: 'right', s, pg, e }; if (T.pts.length) { finishMulti(); T.st = null; return; } const m = pg && pick(pg, toPage(pg, s)); if (m) { if (!app.sel.has(m.id)) select(m.id); T.st.m = m; } else { T.st.rad = openRadial(e.clientX, e.clientY, true); } return; }
  if (e.button !== 0) return;
  if (t.mode === 'text') { if (T.touch) { return; } T.tsel = { s }; const v = pg && V.pv.get(pg.id); if (t.t && pg && v?.tl && !v.tl.querySelector('span')) { capture(e); T.st = { k: 'draw', mode: 'box', pg, a: toPage(pg, s), s }; } return; }
  capture(e);
  if (T.touch && (t.mode === 'select')) { T.lp = setTimeout(() => { if (T.st && dist(T.st.s, s) < 8 && !T.st.moved) { const q = pg && pick(pg, toPage(pg, s)); T.st = null; navigator.vibrate?.(12); q ? (select(q.id), openCtx(e.clientX, e.clientY, q)) : openRadial(e.clientX, e.clientY); } }, 480); }
  if (t.mode === 'select') return selDown(e, s, pg);
  if (!pg && !T.pg) { startPan(e, s); return; }
  const P = T.pg || pg; let p = toPage(P, s); const geo = t.mode === 'two' || t.mode === 'multi' || t.mode === 'count' || t.mode === 'cloudplus' || t.mode === 'box' && t.t !== 'text' && t.t; if (geo) p = snapTo(P, p, e, T.pts[T.pts.length - 1]);
  switch (t.mode) {
    case 'two': case 'multi': if (!T.pts.length) { T.pg = P; T.pts = [p]; T.st = { k: 'draw', mode: t.mode, pg: P, a: p, s, first: 1 }; } else { T.st = { k: 'draw', mode: t.mode, pg: P, a: p, s }; addPoint(p, s); } break;
    case 'box': T.pg = P; T.st = { k: 'draw', mode: 'box', pg: P, a: p, s }; break;
    case 'callout': if (T.tip) { const tip = T.tip; T.tip = null; placeCallout(P, tip, p); } else { T.pg = P; T.st = { k: 'draw', mode: 'callout', pg: P, a: p, s }; } break;
    case 'cloudplus': if (T.cl) { const c = T.cl; T.cl = null; placeCallout(P, null, p, c); } else { T.pg = P; T.st = { k: 'draw', mode: 'cloudplus', pg: P, a: p, s }; } break;
    case 'free': T.pg = P; T.st = { k: 'draw', mode: 'free', pg: P, s, pts: [p], a: p }; hold(); break;
    case 'erase': T.st = { k: 'erase', s }; erase(P, p); break;
    case 'click': T.st = null; clickPlace(P, p, e); break;
    case 'count': T.st = null; addCount(P, p); break;
  }
  redraw();
}
const capture = e => { try { V.el.setPointerCapture(e.pointerId); } catch { } };
let lastMove = 0;
function pMove(e) {
  if (!cur()) return; const s = loc(e); T.cur = s; T.curC = [e.clientX, e.clientY]; if (T.ptr.has(e.pointerId)) T.ptr.set(e.pointerId, s);
  const S = T.st;
  if (S?.k === 'pinch' && T.ptr.size === 2) { const [a, b] = [...T.ptr.values()], d = dist(a, b), c = mid(a, b), k = clamp(cam.z * d / T.pin.d, zMin(), zMax) / cam.z; cam.x = c[0] - (T.pin.c[0] - cam.x) * k; cam.y = c[1] - (T.pin.c[1] - cam.y) * k; cam.z *= k; T.pin = { d, c }; redraw(); return; }
  if (S?.k === 'pan') { const n = performance.now(), dt = Math.max(1, n - S.t); S.v = [S.v[0] * .6 + (s[0] - S.s[0]) / dt * .4, S.v[1] * .6 + (s[1] - S.s[1]) / dt * .4]; S.t = n; cam.x += s[0] - S.s[0]; cam.y += s[1] - S.s[1]; S.s = s; S.moved = 1; redraw(); return; }
  if (S?.k === 'right') { if (S.rad) S.rad.move(e.clientX, e.clientY); return; }
  if (S?.k === 'erase') { const pg = pageAt(s); if (pg) erase(pg, toPage(pg, s)); return; }
  if (S && ['move', 'handle', 'marq', 'sel0'].includes(S.k)) return selMove(e, s);
  if (S?.k === 'draw') return drawMove(e, s);
  const t = TOOLS[app.tool];
  if (T.pts.length || T.tip || T.cl) { const P = T.pg; let p = toPage(P, s); p = snapTo(P, p, e, T.pts[T.pts.length - 1]); T.hp = p; previewMulti(p); redraw(); return; }
  if (e.buttons) return;
  if (t.mode === 'select') {
    if (performance.now() - lastMove < 24) return; lastMove = performance.now(); const hd = handleAt(s), pg = pageAt(s); let c = '', m = null;
    if (hd) c = hd.x.t === 'b' ? curFor(hd.x.k, (hd.m.rot || 0) + hd.pg.rot) : hd.x.t === 'rot' ? 'grab' : hd.x.t === 'm' ? 'copy' : 'move'; else if (pg) { m = pick(pg, toPage(pg, s)); if (m) c = 'move'; }
    V.el.style.cursor = c; if (app.hover !== (m?.id || null)) { app.hover = m?.id || null; hoverTip(m, e); redraw(); }
  } else if (['two', 'multi', 'count', 'cloudplus'].includes(t.mode)) { const pg = pageAt(s); if (pg) { const h0 = T.snap; snapTo(pg, toPage(pg, s), e); if (h0 || T.snap) redraw(); } }
  bus.emit('pointer', s);
}
const curFor = (k, r) => ['ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize'][Math.round(({ n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 }[k] + r) / 45) % 4];
function pUp(e) {
  clearTimeout(T.lp); clearTimeout(T.hold); T.ptr.delete(e.pointerId); const S = T.st, s = loc(e), t = TOOLS[app.tool]; V.el.classList.remove('panning'); if (!cur()) return;
  if (S?.k === 'pinch') { if (!T.ptr.size) T.st = null; return; }
  if (t.mode === 'text' && !S) { setTimeout(() => textSelected(e), 0); return; }
  if (!S) return; T.st = null;
  if (S.k === 'pan') { if (T.touch && performance.now() - S.t < 60) glide(S.v); else if (!S.moved && t.mode === 'select') select([]); return; }
  if (S.k === 'right') { if (S.m) openCtx(e.clientX, e.clientY, S.m); else S.rad?.up(e.clientX, e.clientY, S.s, s); return; }
  if (['move', 'handle', 'marq', 'sel0'].includes(S.k)) return selUp(e, s, S);
  if (S.k === 'draw') drawUp(e, s, S);
}
function glide(v) { if (REDUCED.matches) return; stopAnim(); let l = performance.now(); const f = t => { const dt = Math.min(40, t - l); l = t; cam.x += v[0] * dt; cam.y += v[1] * dt; v = v.map(q => q * Math.exp(-dt / 260)); redraw(); V.anim = Math.hypot(...v) > .02 ? requestAnimationFrame(f) : null; }; V.anim = requestAnimationFrame(f); }

/* ---- Markera / flytta ---- */
function selDown(e, s, pg) {
  const hd = handleAt(s), d = cur();
  if (hd) { T.st = { k: 'handle', s, hd, m0: hd.m }; if (hd.x.t === 'm') { const n = applyHandle(hd.m, hd.x, hd.x.p); T.st.m0 = n; T.st.hd = { ...hd, m: n, x: { t: 'v', i: hd.x.i + 1, p: hd.x.p } }; } return; }
  const p = pg && toPage(pg, s), m = pg && pick(pg, p); T.st = { k: 'sel0', s, pg, p, m, add: e.shiftKey || e.ctrlKey || e.metaKey, alt: e.altKey };
  if (m && !app.sel.has(m.id) && !T.st.add) { select(m.id); T.st.fresh = 1; }
  if (!m && T.touch) { startPan(e, s); T.st.pg = pg; }
}
function selMove(e, s) {
  const S = T.st, d = cur();
  if (S.k === 'sel0') { if (dist(s, S.s) < (T.touch ? 9 : 4)) return; clearTimeout(T.lp); S.moved = 1; if (S.m) { if (!app.sel.has(S.m.id)) select(S.m.id, S.add); const L = selMarks().filter(m => !m.locked && m.type !== 'raw'); if (!L.length) { if (S.m.locked) toast('Markeringen är låst. Högerklicka för att låsa upp.', { icon: 'lock' }); else toast('Importerade specialmarkeringar går att kommentera och ta bort, men inte flytta.'); T.st = null; return; } S.k = 'move'; S.list = L; S.pg = d.page(S.m.page); S.box = L.length === 1 && L[0].type === 'callout' && !e.altKey && inBox(S.p, L[0].b); S.bb = S.box ? L[0].b : boxUnion(L.filter(m => m.page === S.pg.id).map(m => disp(m, S.pg, d.st).bb)); if (e.altKey) { const c = L.map(m => ({ ...m, id: uid(), nat: undefined, own: true, group: undefined, created: Date.now(), author: author() })); S.copy = c; S.list = c; } } else S.k = 'marq'; bus.emit('drag', true); }
  if (S.k === 'marq') { S.e = s; redraw(); return; }
  if (S.k === 'handle') {
    if (!S.moved && dist(s, S.s) < 2) return; if (!S.moved) { S.moved = 1; bus.emit('drag', true); } const { hd, m0 } = S; let p = toPage(hd.pg, s);
    if (['v', 'hv', 'cv', 'tip'].includes(hd.x.t)) { const n = m0.pts?.length; p = snapTo(hd.pg, p, e, hd.x.t === 'v' ? m0.pts[hd.x.i ? hd.x.i - 1 : n > 1 ? 1 : 0] : null, m0.id); } else if (hd.x.t === 'b' && !m0.rot) { p = snapTo(hd.pg, p, { altKey: e.altKey }, null, m0.id); }
    let n = applyHandle(m0, hd.x, p, e.shiftKey); if ((n.type === 'text' || n.type === 'callout') && hd.x.t === 'b') { const mh = textH(n.text, n.s, n.b.w); if (n.b.h < mh) n.b = { ...n.b, y: hd.x.k.includes('n') ? n.b.y + n.b.h - mh : n.b.y, h: mh }; }
    d.live(st => st.mk.set(m0.id, touched(m0, n))); S.nm = n; hudFor(n, hd.pg); return;
  }
  if (S.k === 'move') {
    let p = toPage(S.pg, s), dx = p[0] - S.p[0], dy = p[1] - S.p[1]; T.guides = [];
    if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0;
    else if (settings.guides && !e.altKey) {
      const r = 6 / cam.z, b = { x: S.bb.x + dx, y: S.bb.y + dy, w: S.bb.w, h: S.bb.h }, ids = new Set(S.list.map(m => m.id)); let gx = null, gy = null; const xs = b => [b.x, b.x + b.w / 2, b.x + b.w], ys = b => [b.y, b.y + b.h / 2, b.y + b.h];
      for (const m of d.list(S.pg.id)) { if (ids.has(m.id) || m.type === 'hl') continue; const o = m.b && !m.rot ? m.b : disp(m, S.pg, d.st).bb; for (const u of xs(o)) for (const v of xs(b)) if (Math.abs(u - v) < Math.abs(gx?.d ?? r)) gx = { d: u - v, u, o }; for (const u of ys(o)) for (const v of ys(b)) if (Math.abs(u - v) < Math.abs(gy?.d ?? r)) gy = { d: u - v, u, o }; }
      if (gx) { dx += gx.d; T.guides.push({ pg: S.pg, x: gx.u, a: Math.min(gx.o.y, b.y), b: Math.max(gx.o.y + gx.o.h, b.y + b.h) }); } if (gy) { dy += gy.d; T.guides.push({ pg: S.pg, y: gy.u, a: Math.min(gy.o.x, b.x), b: Math.max(gy.o.x + gy.o.w, b.x + b.w) }); }
    }
    d.live(st => { for (const m of S.list) st.mk.set(m.id, touched(m, (S.box ? moveBox : moveBy)(m, dx, dy))); if (S.copy) S.copy.forEach((m, i) => st.mk.get(m.id).z = 1e6 + i); });
  }
}
function selUp(e, s, S) {
  const d = cur(); T.guides = []; T.snap = null; hud(); bus.emit('drag', false);
  if (S.k === 'handle') { d.commit('Ändra ' + typeName(S.m0).toLowerCase()); redraw(); return; }
  if (S.k === 'move') { d.commit(S.copy ? 'Kopiera' : S.list.length > 1 ? `Flytta ${S.list.length} markeringar` : 'Flytta ' + typeName(S.list[0]).toLowerCase()); if (S.copy) select(S.copy.map(m => m.id)); redraw(); return; }
  if (S.k === 'marq') {
    const cross = s[0] < S.s[0], hit = []; for (const id of V.order) { const L = V.L.get(id), a = toPage(L.p, S.s), b = toPage(L.p, s), q = boxOf(a, b); if (!V.pv.has(id)) continue; for (const m of d.list(id)) { const bb = disp(m, L.p, d.st).bb; if (cross ? boxHit(bb, q) : boxIn(bb, q)) hit.push(m.id); } }
    if (!S.add) app.sel.clear(); select([...new Set([...app.sel, ...hit])]); redraw(); return;
  }
  const n = performance.now(), dbl = n - (T.lc?.t || 0) < 380 && dist(T.lc.s, s) < 8; T.lc = { t: n, s };
  if (S.m?.type === 'link' && (e.ctrlKey || e.metaKey)) return followLink(S.m);
  if (S.m) { if (S.add) select(S.m.id, true); else if (!S.fresh && app.sel.size > 1) select(S.m.id); if (dbl) openMark(S.m); } else if (!S.add) select([]);
}
const followLink = m => { if (m.url) h('a', { href: m.url, target: '_blank', rel: 'noopener noreferrer' }).click(); else if (m.to) { const n = cur().pageNo(m.to); n > 0 ? goPage(n - 1) : toast('Sidan som länken går till är borttagen.'); } };
function openMark(m) { if (m.locked) return; if (m.type === 'text' || m.type === 'callout') startEdit(m); else if (m.type === 'link') linkDialog(m); else { select(m.id); bus.emit('comment', m); } }

/* ---- Rita ---- */
function drawMove(e, s) {
  const S = T.st, t = TOOLS[app.tool], moved = dist(s, S.s) > (T.touch ? 8 : 4); let p = toPage(S.pg, s); if (moved) S.moved = 1;
  if (S.mode === 'free') {
    const ev = e.getCoalescedEvents?.() || [e]; for (const q of ev.length ? ev : [e]) { const w = toPage(S.pg, loc(q)), l = S.pts[S.pts.length - 1]; if (dist(w, l) * cam.z > 1.4) S.pts.push(w); }
    if (e.shiftKey) S.pts = [S.a, constrain(S.a, p)]; S.shape = null; hold(); T.draft = newMark(app.tool, S.pg, { strokes: [S.pts] }); redraw(); return;
  }
  if (!moved && !S.moved) return;
  const snap = t.mode !== 'callout' && t.t !== 'text' && t.t !== 'hl'; if (snap) p = snapTo(S.pg, p, e, S.mode === 'two' || (S.mode === 'multi' && !S.first) ? S.a : null); T.hp = p;
  let b = boxOf(S.a, p); if (e.shiftKey && (S.mode === 'box')) { const k = Math.max(b.w, b.h); b = boxOf(S.a, [S.a[0] + Math.sign(p[0] - S.a[0] || 1) * k, S.a[1] + Math.sign(p[1] - S.a[1] || 1) * k]); } S.b = b;
  if (S.mode === 'two') T.draft = t.t ? newMark(app.tool, S.pg, { pts: [S.a, p] }) : { draftLine: [S.a, p] };
  else if (S.mode === 'multi' && S.first && CLOSED.has(t.t)) T.draft = newMark(app.tool, S.pg, { pts: boxPts(b) });
  else if (S.mode === 'multi') { previewMulti(p); }
  else if (S.mode === 'cloudplus') T.draft = { ...newMark('cloud', S.pg, { pts: boxPts(b) }), s: newMark('cloudplus', S.pg, {}).s };
  else if (S.mode === 'callout') T.draft = newMark(app.tool, S.pg, { b: calloutBox(S.pg, p, S.a), leaders: [{ tip: S.a }], text: '' });
  else if (S.mode === 'box') T.draft = t.t === 'hl' ? newMark(app.tool, S.pg, { quads: [b] }) : t.t ? newMark(app.tool, S.pg, { b, text: '' }) : { box: b };
  hudFor(T.draft, S.pg); redraw();
}
function drawUp(e, s, S) {
  const t = TOOLS[app.tool], pg = S.pg; T.touchUp = T.touch;
  if (S.mode === 'free') { const m = S.shape || { type: t.t, strokes: [S.pts] }; T.draft = null; return finishFree(pg, m, S); }
  if (S.mode === 'two') { if (S.moved && !S.first) return; if (S.moved) return finishTwo(pg, S.a, T.hp); T.draft = null; return; }
  if (S.mode === 'multi') { if (S.first && S.moved && CLOSED.has(t.t)) { T.pts = boxPts(S.b); return finishMulti(); } if (S.first && S.moved) addPoint(T.hp, s, true); return; }
  if (S.mode === 'callout') { T.draft = null; if (S.moved) placeCallout(pg, S.a, T.hp && toPage(pg, s)); else { T.tip = S.a; T.pg = pg; } redraw(); return; }
  if (S.mode === 'cloudplus') { if (!S.moved) { cancelDraft(); return; } T.cl = boxPts(S.b); T.pg = pg; hudText('Klicka där texten ska stå'); return; }
  const b = S.b, small = !S.moved || !b || (b.w < 2 && b.h < 2); T.draft = null; T.pg = null; hud();
  if (app.tool === 'zoomarea') { if (!small) flyToBox(pg, b, 40); setTool('select'); return; }
  if (app.tool === 'snapshot') { if (!small) snapshot(pg, b); doneTool(); return; }
  if (app.tool === 'vp') { if (!small) viewportDialog(pg, b); setTool('select'); return; }
  if (t.t === 'text') { const m = newMark(app.tool, pg, small ? { b: { x: S.a[0], y: S.a[1] - toolStyle(app.tool).fs * .7, w: 24, h: 20 }, auto: true } : { b }); m.b.h = Math.max(m.b.h, textH('', m.s, m.b.w)); if (app.chest?.props.text) { m.text = app.chest.props.text; m.b = { ...m.b, ...sizeText(m) }; } return placeText(m); }
  if (small) { redraw(); return; }
  const m = newMark(app.tool, pg, t.t === 'hl' ? { quads: [b] } : { b }); addMarks(cur(), [m]); app.fresh = m.id; doneTool(); if (t.t === 'link') { select(m.id); linkDialog(cur().st.mk.get(m.id)); } else if (!t.keep) select(m.id);
}
/* håll still → tolka form */
function hold() { clearTimeout(T.hold); T.hold = setTimeout(() => { const S = T.st; if (S?.mode !== 'free' || S.pts.length < 6 || TOOLS[app.tool].t !== 'ink') return; const r = recognise(S.pts); if (r) { S.shape = r; T.draft = { ...newMark(app.tool, S.pg, {}), ...r }; T.draft.s.ls = T.draft.s.le = 'none'; navigator.vibrate?.(8); redraw(); } }, 520); }
function finishFree(pg, m, S) {
  const d = cur(), now = Date.now();
  if (m.strokes && T.lastInk && now - T.lastInk.t < 1300 && T.lastInk.tool === app.tool && TOOLS[app.tool].t === 'ink') { const q = d.st.mk.get(T.lastInk.id); if (q && q.page === pg.id && boxHit(grow(bboxPts(q.strokes.flat()), 60), bboxPts(m.strokes[0]))) { editMarks(d, [q.id], 'Penndrag', x => ({ ...x, strokes: [...x.strokes, ...m.strokes] })); T.lastInk.t = now; redraw(); return; } }
  if (m.strokes && polyLen(m.strokes[0]) < .3) { redraw(); return; }
  const n = { ...newMark(app.tool, pg, {}), ...m }; n.s = { ...n.s, ls: 'none', le: 'none' }; addMarks(d, [n]); if (m.strokes) T.lastInk = { id: n.id, t: now, tool: app.tool }; redraw();
}
function previewMulti(p) {
  const t = TOOLS[app.tool]; if (T.tip) { T.draft = newMark(app.tool, T.pg, { b: calloutBox(T.pg, p, T.tip), leaders: [{ tip: T.tip }] }); return; } if (T.cl) { T.draft = newMark('cloudplus', T.pg, { cloud: T.cl, b: calloutBox(T.pg, p) }); hud(); return; }
  const pts = [...T.pts, p]; if (T.typed) { const q = typedPoint(); if (q) pts[pts.length - 1] = q; }
  if (!t.t || app.tool === 'hole') T.draft = { draftLine: pts }; else if (CLOSED.has(t.t) && pts.length > 2) T.draft = newMark(app.tool, T.pg, { pts, ...(t.t === 'area' ? {} : { s: { ...newMark(app.tool, T.pg, {}).s } }) }); else T.draft = t.t === 'cloud' || t.t === 'polygon' ? { draftLine: pts } : newMark(app.tool, T.pg, { pts }); hudFor(T.draft, T.pg);
}
function typedPoint() { const v = parseNum(T.typed), a = T.pts[T.pts.length - 1], p = T.hp; if (!v || !a || !p) return null; const sc = scaleFor({ pts: [a] }, T.pg, cur().st), L = sc ? v * UNITS[sc.u] / sc.r / PT_MM : v / PT_MM, D = dist(a, p) || 1; return [a[0] + (p[0] - a[0]) / D * L, a[1] + (p[1] - a[1]) / D * L]; }
function addPoint(p, s, drag) {
  const t = TOOLS[app.tool], n = performance.now(), last = T.pts[T.pts.length - 1];
  if (t.mode === 'two') return finishTwo(T.pg, T.pts[0], p);
  if (!drag && T.lp2 && n - T.lp2.t < 350 && dist(T.lp2.s, s) < 6) { finishMulti(); return; } T.lp2 = { t: n, s };
  if (T.snap?.k === 'close') { finishMulti(); return; } if (dist(last, p) * cam.z < 2) return; T.pts.push(p); T.typed = ''; if (t.max && T.pts.length >= t.max) finishMulti();
}
function finishTwo(pg, a, b) {
  if (!b || dist(a, b) * cam.z < 3) { return; } const tool = app.tool; cancelDraft(); if (tool === 'calib') { setTool('select'); calibDialog(pg, a, b); return; }
  const m = newMark(tool, pg, { pts: [a, b] }); addMarks(cur(), [m]); app.fresh = m.id; doneTool(); if (!TOOLS[tool].keep) select(m.id);
}
function finishMulti() {
  const t = TOOLS[app.tool], pg = T.pg, pts = T.pts, min = CLOSED.has(t.t) ? 3 : t.max || 2; if (pts.length < min) { cancelDraft(); return; }
  if (app.hole) { const id = app.hole; app.hole = null; cancelDraft(); editMarks(cur(), [id], 'Dra av yta', m => ({ ...m, holes: [...(m.holes || []), pts] })); setTool('select'); select(id); return; }
  cancelDraft(); const m = newMark(app.tool, pg, { pts }); addMarks(cur(), [m]); app.fresh = m.id; const keep = t.keep; doneTool(); if (!keep) select(m.id);
}
const calloutBox = (pg, p, tip) => { const s = newMark(app.tool, pg, {}).s, w = Math.max(96, s.fs * 11), hh = s.fs * LH + 2 * padOf(s); return { x: tip && p[0] < tip[0] ? p[0] - w : p[0], y: p[1] - hh / 2, w, h: hh }; };
function placeCallout(pg, tip, p, cloud) { T.draft = null; T.pts = []; hud(); const m = newMark(app.tool, pg, { b: calloutBox(pg, p, tip || (cloud && centroid(cloud))), leaders: tip ? [{ tip }] : [], cloud }); m.text = app.chest?.props.text || ''; if (m.text) m.b = { ...m.b, ...sizeText(m) }; placeText(m); }
function placeText(m) { const d = cur(); m = { status: '', replies: [], author: author(), created: Date.now(), modified: Date.now(), own: true, dirty: true, ...m, z: 1 + Math.max(0, ...[...d.st.mk.values()].map(q => q.z || 0)) }; d.live(st => st.mk.set(m.id, m)); const lock = T.locked; T.pg = null; startEdit(m, true); if (!lock) { app.tool = 'select'; V.el.dataset.mode = 'select'; app.chest = null; bus.emit('tool', 'select'); } }
function erase(pg, p) { const m = pick(pg, p, q => q.type === 'ink' || q.type === 'marker'); if (!m || m.locked) return; const t = 6 / cam.z + m.s.w / 2, left = m.strokes.filter(k => !k.some((q, i) => segDist(p, k[Math.max(0, i - 1)], q) < t)); if (left.length === m.strokes.length) return; left.length ? editMarks(cur(), [m.id], 'Sudda', q => ({ ...q, strokes: left })) : delMarks(cur(), [m.id]); }
function addCount(pg, p) { const d = cur(), q = T.count && d.st.mk.get(T.count); if (q && q.page === pg.id) editMarks(d, [q.id], 'Räkna', m => ({ ...m, pts: [...m.pts, p] })); else { const m = newMark('count', pg, { pts: [p] }); addMarks(d, [m]); T.count = m.id; } const n = d.st.mk.get(T.count).pts.length; hudText(n + ' st', 900); }
async function clickPlace(pg, p, e) {
  const d = cur();
  if (app.tool === 'note') { const k = 20 * Math.min(1.6, paperK(pg)), m = newMark('note', pg, { b: { x: p[0], y: p[1] - k, w: k, h: k } }); addMarks(d, [m]); app.fresh = m.id; doneTool(); select(m.id); bus.emit('comment', d.st.mk.get(m.id)); }
  if (app.tool === 'stamp') placeStamp(pg, p);
  if (app.tool === 'sign') { const S = await getSignature(); if (!S) return; const w = 130 * paperK(pg), b = bboxPts(S.flat()), k = w / b.w, m = newMark('sign', pg, { strokes: S.map(q => q.map(v => [p[0] + (v[0] - b.x) * k - w / 2, p[1] + (v[1] - b.y) * k - b.h * k / 2])) }); addMarks(d, [m]); doneTool(); select(m.id); }
  if (app.tool === 'image') { const f = (await pickFiles(false, 'image/png,image/jpeg'))[0]; if (f) await placeImage(f, pg, p); doneTool(); }
}
async function placeImage(blob, pg, p) {
  const src = await shrinkImage(blob); if (!src) { toast('Bilden kunde inte läsas.', { icon: 'alert' }); return; } const k = Math.min(1, pg.w * .35 / src.w, pg.h * .35 / src.h), w = src.w * k, hh = src.h * k, m = newMark('image', pg, { src: src.url, b: { x: p[0] - w / 2, y: p[1] - hh / 2, w, h: hh } }); addMarks(cur(), [m], 'Infoga bild'); select(m.id);
}
async function shrinkImage(blob) { try { const b = await createImageBitmap(blob), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return { url: c.toDataURL(/png/.test(blob.type) ? 'image/png' : 'image/jpeg', .9), w: b.width * .75, h: b.height * .75 }; } catch { return null; } }
async function snapshot(pg, b) {
  const s = Math.min(4, 3000 / Math.max(b.w, b.h)), c = await rasterPage(cur(), pg, s, { x: b.x * s, y: b.y * s, w: b.w * s, h: b.h * s }); app.clip = { marks: [{ ...newMark('image', pg, { src: c.toDataURL('image/png'), b }), page: null }] };
  try { const bl = await new Promise(r => c.toBlob(r)); await navigator.clipboard.write([new ClipboardItem({ 'image/png': bl })]); toast('Området ligger i urklipp som bild. Ctrl+V klistrar in det här.', { icon: 'camera' }); } catch { toast('Området är kopierat. Ctrl+V klistrar in det i dokumentet.', { icon: 'camera' }); }
}
/* sida + markeringar som bild (för utskrift, urklipp och maskering) */
async function rasterPage(doc, pg, s, crop, { marks = true, bg = true } = {}) {
  const c = document.createElement('canvas'); await renderPage(doc, { ...pg, rot: 0 }, c, s, crop, null, {}); if (!marks) return c; const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const m of doc.list(pg.id)) if (m.own) { g.save(); g.setTransform(s, 0, 0, s, crop ? -crop.x : 0, crop ? -crop.y : 0); g.globalAlpha = m.s.op ?? 1; if (m.type === 'marker' || m.kind === 'highlight') g.globalCompositeOperation = 'multiply'; await paintItems(g, disp(m, pg, doc.st).items, m.s.op ?? 1); g.restore(); }
  return c;
}
async function paintItems(g, items, op) {
  for (const i of items) {
    if (i.clip) { g.save(); g.clip(new Path2D(dStr(i.clip)), 'evenodd'); await paintItems(g, i.items, op); g.restore(); continue; } if (i.items) { g.save(); g.transform(...i.g); await paintItems(g, i.items, op); g.restore(); continue; }
    const o = op * (i.op ?? 1); g.globalAlpha = o; if (i.d) { const P = new Path2D(dStr(i.d)); if (i.f) { g.globalAlpha = o * (i.fop ?? 1); g.fillStyle = i.f; g.fill(P, i.eo ? 'evenodd' : 'nonzero'); g.globalAlpha = o; } if (i.s && i.w) { g.strokeStyle = i.s; g.lineWidth = i.w; g.lineCap = i.cap || (i.dash ? 'round' : 'butt'); g.lineJoin = i.join || 'round'; g.setLineDash(i.dash || []); g.stroke(P); } }
    else if (i.t) { g.fillStyle = i.c; g.font = `${i.i ? 'italic ' : ''}${i.bo ? 'bold ' : ''}${i.fs}px ${FONTS[i.font]}`; g.fillText(i.t, i.x, i.y); } else if (i.img) { const im = new Image(); im.src = i.img; await im.decode(); g.drawImage(im, i.x, i.y, i.w, i.h); }
  }
}

/* ---- Textmarkering ---- */
function selQuads() {
  const s = getSelection(), out = new Map(); if (!s.rangeCount || s.isCollapsed) return out; const r = s.getRangeAt(0), box = V.el.getBoundingClientRect();
  for (const v of V.pv.values()) {
    if (!v.tl || !r.intersectsNode(v.tl)) continue; const Q = [];
    for (const sp of v.tl.querySelectorAll('span')) { if (!r.intersectsNode(sp) || sp.querySelector('span') || !sp.firstChild) continue; const q = document.createRange(); q.selectNodeContents(sp); if (sp.contains(r.startContainer)) q.setStart(r.startContainer, r.startOffset); if (sp.contains(r.endContainer)) q.setEnd(r.endContainer, r.endOffset); for (const c of q.getClientRects()) if (c.width > .5 && c.height > .5) Q.push(boxOf(toPage(v.pg, [c.left - box.left, c.top - box.top]), toPage(v.pg, [c.right - box.left, c.bottom - box.top]))); }
    Q.sort((a, b) => Math.abs(a.y - b.y) < Math.min(a.h, b.h) * .5 ? a.x - b.x : a.y - b.y); const L = []; for (const q of Q) { const l = L[L.length - 1]; if (l && Math.abs(l.y + l.h / 2 - q.y - q.h / 2) < Math.min(l.h, q.h) * .5 && q.x - l.x - l.w < l.h * .9) Object.assign(l, boxUnion([l, q])); else L.push({ ...q }); } if (L.length) out.set(v.pg, L);
  }
  return out;
}
function markSelection(tool) { const Q = selQuads(), t = String(getSelection()).trim(); if (!Q.size) return false; const ms = [...Q].map(([pg, quads]) => ({ ...newMark(tool, pg, { quads }), quote: t.slice(0, 400) })); addMarks(cur(), ms); getSelection().removeAllRanges(); return true; }
function textSelected(e) { const t = TOOLS[app.tool]; if (getSelection().isCollapsed) { bus.emit('textsel', null); return; } if (t.t === 'hl') markSelection(app.tool); else bus.emit('textsel', [e.clientX, e.clientY]); }

/* ---- Textredigering direkt på ritningen ---- */
function sizeText(m) { if (m.auto) { const w = Math.max(24, ...String(m.text || ' ').split('\n').map(t => textW(t, m.s))) + 2 * padOf(m.s) + 1.5; return { w, h: textH(m.text, m.s, w + 1) }; } return { h: Math.max(textH(m.text, m.s, m.b.w), m.type === 'text' && !m.grown ? m.b.h : 0) }; }
function startEdit(m, fresh) {
  if (m.type !== 'text' && m.type !== 'callout') return; endEdit(); const d = cur(), pg = d.page(m.page); m = d.st.mk.get(m.id) || m; app.editing = m.id; select(m.id); const h0 = m.b.h, ta = h('textarea.textedit', { value: m.text, 'aria-label': 'Text', spellcheck: 'true' });
  const put = () => { const q = d.st.mk.get(m.id); if (!q) return; const s = toScreen(pg, [q.b.x, q.b.y]), z = cam.z, S = q.s; Object.assign(ta.style, { left: s[0] + 'px', top: s[1] + 'px', width: q.b.w + 'px', height: q.b.h + 'px', transform: `rotate(${(q.rot || 0) + pg.rot}deg) scale(${z})`, transformOrigin: '0 0', font: `${S.i ? 'italic ' : ''}${S.bo ? 'bold ' : ''}${S.fs}px/${LH} ${FONTS[S.font]}`, color: S.tc || S.stroke, textAlign: { c: 'center', r: 'right' }[S.al] || 'left', padding: padOf(S) + 'px', caretColor: S.tc || S.stroke }); if (q.rot) { const c = toScreen(pg, M.pt(M.rot(q.rot, q.b.x + q.b.w / 2, q.b.y + q.b.h / 2), [q.b.x, q.b.y])); ta.style.left = c[0] + 'px'; ta.style.top = c[1] + 'px'; } };
  ta.oninput = () => { d.live(st => { const q = st.mk.get(m.id), n = touched(q, { ...q, text: ta.value }), z = sizeText(n); n.b = { ...q.b, w: z.w || q.b.w, h: q.auto ? z.h : Math.max(textH(n.text, n.s, n.b.w), m.type === 'text' && !fresh ? h0 : textH('', n.s, n.b.w)) }; if (m.type === 'callout' && fresh) n.b.y = m.b.y + (m.b.h - n.b.h) / 2; st.mk.set(m.id, n); }); put(); };
  ta.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); endEdit(); } }; ta.onblur = () => setTimeout(() => { if (app.editing === m.id && !ta.contains(document.activeElement) && document.hasFocus() && !document.activeElement?.closest?.('.bubble,#right')) endEdit(); }, 0);
  V.el.append(ta); app.ed = { ta, m, fresh, put, d }; put(); for (const v of V.pv.values()) v.sync(); ta.focus(); if (!fresh || m.text) ta.select(); bus.emit('edit');
}
function endEdit() {
  const E = app.ed; if (!E) return; app.ed = null; app.editing = null; E.ta.remove(); const d = E.d, q = d.st.mk.get(E.m.id); if (E.fresh && q && !q.text.trim()) { d.cancelLive(); app.sel.delete(E.m.id); bus.emit('sel'); } else d.commit(E.fresh ? 'Ny ' + typeName(E.m).toLowerCase() : 'Ändra text'); for (const v of V.pv.values()) v.sync(); bus.emit('edit'); redraw();
}
bus.on('cam', () => app.ed?.put());

/* ---- Värden vid markören ---- */
function hud(t) { const e = $('#hud'); if (!t) { e.hidden = true; return; } e.hidden = false; e.replaceChildren(...[].concat(t)); const s = T.curC || [0, 0]; e.style.transform = `translate(${Math.min(s[0] + 18, innerWidth - e.offsetWidth - 8)}px,${Math.min(s[1] + 18, innerHeight - e.offsetHeight - 8)}px)`; }
let hudT; function hudText(t, ms) { clearTimeout(hudT); hud(h('b', t)); if (ms) hudT = setTimeout(() => hud(), ms); }
function hudFor(m, pg) {
  if (!m) return hud(); const st = cur().st, sc = scaleFor({ pts: m.pts || (m.b ? [[m.b.x, m.b.y]] : m.draftLine) || [] }, pg, st) || { r: 1, u: 'mm', d: 1 }, o = []; let last = m.pts || m.draftLine;
  if (MEASURE.has(m.type)) { const me = measure(m, pg, st); if (me.label) o.push(h('b', me.label.replace('\n', '  '))); if (m.type === 'area' && me.len) o.push(h('span', `Omkrets ${fmt(me.len, sc.d)} ${sc.u}`)); }
  else if (m.b && !['callout', 'text', 'note'].includes(m.type)) o.push(h('b', `${lenStr(m.b.w, sc)} × ${lenStr(m.b.h, sc)}`)); else if (m.box) o.push(h('b', `${lenStr(m.box.w, sc)} × ${lenStr(m.box.h, sc)}`));
  if (last?.length > 1 && T.pts.length) { const a = last[last.length - 2], b = last[last.length - 1]; if (m.type !== 'len') o.push(h('span', `Sträcka ${lenStr(dist(a, b), sc)}`)); o.push(h('span', fmt((Math.atan2(a[1] - b[1], b[0] - a[0]) * 180 / Math.PI + 360) % 360, 1) + '°')); }
  if (T.typed) o.push(h('kbd', T.typed + ' ' + sc.u + ' ↵')); o.length ? hud(o) : hud();
}

/* ---- Överlägg: ramar, handtag, hjälplinjer ---- */
function drawOverlay() {
  const d = cur(), o = []; if (!d) return; const poly = (pg, b, cls, rot) => { const R = rot ? M.rot(rot, b.x + b.w / 2, b.y + b.h / 2) : M.id; o.push(`<polygon class="${cls}" points="${boxPts(b).map(p => toScreen(pg, M.pt(R, p)).map(n2).join()).join(' ')}"/>`); };
  if (TOOLS[app.tool].g === 'measure') for (const [id, L] of V.L) for (const v of L.p.vps || []) if (V.pv.has(id)) { poly(L.p, v.b, 'vp'); const q = toScreen(L.p, [v.b.x, v.b.y]); o.push(`<text class="vpt" x="${q[0] + 6}" y="${q[1] + 16}">${esc(v.sc.label)}</text>`); }
  if (app.find?.hits.length) { const F = app.find; F.hits.forEach((k, i) => { const v = V.pv.get(k.pg.id); if (v && V.L.has(k.pg.id)) for (const r of k.rects) poly(k.pg, r, 'fnd' + (i === F.i ? ' on' : '')); }); }
  if (app.hover && !app.sel.has(app.hover)) { const m = d.st.mk.get(app.hover), pg = m && d.page(m.page); if (pg && V.L.has(pg.id)) poly(pg, m.b && ROTATES.has(m.type) ? m.b : disp(m, pg, d.st).bb, 'hov', ROTATES.has(m.type) ? m.rot : 0); }
  const S = selMarks(); for (const m of S) { const pg = d.page(m.page); if (!pg || !V.L.has(pg.id)) continue; if (S.length > 1 || m.type === 'raw' || m.type === 'hl' || m.type === 'note' || m.locked) poly(pg, disp(m, pg, d.st).bb, 'sel' + (m.locked ? ' lock' : '')); else if (m.b) poly(pg, m.b, 'sel', m.rot); else if (m.strokes) poly(pg, bboxPts(m.strokes.flat()), 'sel'); }
  if (S.length === 1 && !app.editing && V.L.has(S[0].page) && T.st?.k !== 'move') { const m = S[0], pg = d.page(m.page); for (const x of handles(m)) { const p = handleScreen(pg, x); if (x.t === 'rot') { const q = toScreen(pg, x.p); o.push(`<path class="hl" d="M${q}L${p}"/><circle class="h rot" cx="${p[0]}" cy="${p[1]}" r="5.5"/>`); } else if (x.t === 'm') o.push(`<circle class="h mid" cx="${p[0]}" cy="${p[1]}" r="3.6"/>`); else if (x.t === 'b') o.push(`<rect class="h" x="${p[0] - 4}" y="${p[1] - 4}" width="8" height="8" rx="2.2"/>`); else o.push(`<circle class="h ${x.t === 'off' || x.t.includes('knee') ? 'alt' : ''}" cx="${p[0]}" cy="${p[1]}" r="5"/>`); } }
  const D = T.draft, P = T.st?.pg || T.pg; if (D && P && V.L.has(P.id)) { const mt = `matrix(${pageMat(P)})`; if (D.draftLine) o.push(`<polyline class="dl" points="${D.draftLine.map(p => toScreen(P, p).join()).join(' ')}"/>`); else if (D.box) poly(P, D.box, 'marq'); else o.push(`<g transform="${mt}" opacity="${D.s.op ?? 1}"${D.type === 'marker' || D.kind === 'highlight' ? ' style="mix-blend-mode:multiply"' : ''}>${toSvg(disp(D, P, d.st).items)}</g>`); for (const p of T.pts) { const q = toScreen(P, p); o.push(`<circle class="h" cx="${q[0]}" cy="${q[1]}" r="3.5"/>`); } }
  else if (T.pts.length && P && V.L.has(P.id)) for (const p of T.pts) { const q = toScreen(P, p); o.push(`<circle class="h" cx="${q[0]}" cy="${q[1]}" r="3.5"/>`); }
  if (T.tip && P && V.L.has(P.id)) { const q = toScreen(P, T.tip); o.push(`<circle class="h" cx="${q[0]}" cy="${q[1]}" r="4"/>`); }
  if (T.st?.k === 'marq' && T.st.e) { const b = boxOf(T.st.s, T.st.e); o.push(`<rect class="marq${T.st.e[0] < T.st.s[0] ? ' cross' : ''}" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/>`); }
  for (const g of T.guides) { const a = toScreen(g.pg, g.x != null ? [g.x, g.a] : [g.a, g.y]), b = toScreen(g.pg, g.x != null ? [g.x, g.b] : [g.b, g.y]); o.push(`<path class="gd" d="M${a}L${b}"/>`); }
  if (T.snap && V.L.has(T.snap.pg.id)) { const [x, y] = toScreen(T.snap.pg, T.snap.p), k = T.snap.k; o.push(k === 'end' ? `<rect class="sn" x="${x - 5.5}" y="${y - 5.5}" width="11" height="11"/>` : k === 'mid' ? `<path class="sn" d="M${x - 6.5} ${y + 5}h13l-6.5-11.5z"/>` : k === 'x' ? `<path class="sn" d="M${x - 5.5} ${y - 5.5}l11 11m0-11l-11 11"/>` : k === 'close' ? `<circle class="sn" cx="${x}" cy="${y}" r="8"/>` : `<path class="sn" d="M${x} ${y - 6.5}l6.5 6.5-6.5 6.5-6.5-6.5z"/>`); }
  V.ov.innerHTML = o.join('');
}

/* ---- Urklipp ---- */
function copySel(cut) { const L = selMarks(); if (!L.length) return false; app.clip = { marks: L, doc: cur(), n: 0 }; if (cut) delMarks(cur(), app.sel); toast(`${L.length} ${L.length > 1 ? 'markeringar' : 'markering'} ${cut ? 'utklippt' : 'kopierad'}${L.length > 1 ? 'e' : ''}.`, { icon: 'copy', ms: 1600 }); return true; }
function pasteClip(inPlace) {
  const d = cur(), c = app.clip; if (!d || !c) return; const s = T.cur && T.cur[0] > 0 ? T.cur : [V.w / 2, V.h / 2], pg = pageAt(s) || d.st.pages[curPage()], L = c.marks.filter(m => m.type !== 'raw'), bb = boxUnion(L.map(m => disp(m, pg, d.st).bb)), p = toPage(pg, s); let dx = inPlace ? 0 : p[0] - bb.x - bb.w / 2, dy = inPlace ? 0 : p[1] - bb.y - bb.h / 2; const g = new Map(), k = i => i && (g.get(i) || g.set(i, uid()).get(i));
  const out = addMarks(d, L.map(m => ({ ...moveBy(m, dx, dy), id: uid(), page: pg.id, group: k(m.group), author: author(), created: Date.now(), replies: [], status: '', locked: false })), L.length > 1 ? `Klistra in ${L.length}` : 'Klistra in'); select(out.map(m => m.id));
}

function initTools() {
  const v = V.el; v.addEventListener('pointerdown', pDown); v.addEventListener('pointermove', pMove); v.addEventListener('pointerup', pUp); v.addEventListener('pointercancel', e => { T.ptr.delete(e.pointerId); clearTimeout(T.lp); if (T.st?.k === 'move' || T.st?.k === 'handle') cur()?.cancelLive(); T.st = null; T.draft = null; redraw(); });
  /* klicket som öppnar en textruta ska inte ta fokus från den */
  v.addEventListener('mousedown', e => { if (app.ed && !e.target.closest('.textedit')) e.preventDefault(); });
  v.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); }); v.addEventListener('auxclick', e => e.preventDefault()); v.addEventListener('pointerleave', () => { if (app.hover) { app.hover = null; hoverTip(null); redraw(); } });
}
