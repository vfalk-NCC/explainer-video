'use strict';
/* Visning: kamera, sidlayout, rendering i två nivåer (hel sida + skarp ruta runt det synliga) */
const cam = { x: 0, y: 0, z: 1 };
const V = { el: null, world: null, ov: null, w: 0, h: 0, L: new Map(), pv: new Map(), order: [], bounds: { x: 0, y: 0, w: 1, h: 1 }, anim: null, tz: null };
const GAP = 18;
const dpr = () => Math.min(window.devicePixelRatio || 1, 3);

function layout() {
  const d = cur(); V.L.clear(); V.order = []; if (!d) return;
  const P = d.st.pages, sz = p => p.rot % 180 ? [p.h, p.w] : [p.w, p.h], mode = d.view.mode; let y = 0, W = 0;
  const rows = mode === 'single' ? [[P[clamp(d.view.page, 0, P.length - 1)]]] : mode === 'two' ? P.reduce((a, p, i) => (i % 2 ? a[a.length - 1].push(p) : a.push([p]), a), []) : P.map(p => [p]);
  for (const r of rows) { const s = r.map(sz), tw = s.reduce((a, q) => a + q[0], 0) + GAP * (r.length - 1), hh = Math.max(...s.map(q => q[1])); let x = -tw / 2; r.forEach((p, i) => { V.L.set(p.id, { p, x, y, w: s[i][0], h: s[i][1] }); V.order.push(p.id); x += s[i][0] + GAP; }); W = Math.max(W, tw); y += hh + GAP; }
  V.bounds = { x: -W / 2, y: 0, w: W, h: Math.max(1, y - GAP) };
}
const pageMat = pg => { const L = V.L.get(pg.id); return L ? M.mul([cam.z, 0, 0, cam.z, L.x * cam.z + cam.x, L.y * cam.z + cam.y], M.page(pg.rot, pg.w, pg.h)) : null; };
const toScreen = (pg, p) => { const m = pageMat(pg); return m && M.pt(m, p); };
const toPage = (pg, s) => M.pt(M.inv(pageMat(pg)), s);
function pageAt(s, near) {
  let best = null, bd = 1 / 0; const x = (s[0] - cam.x) / cam.z, y = (s[1] - cam.y) / cam.z;
  for (const id of V.order) { const L = V.L.get(id); if (x >= L.x && x <= L.x + L.w && y >= L.y && y <= L.y + L.h) return L.p; if (near) { const d = Math.hypot(Math.max(L.x - x, 0, x - L.x - L.w), Math.max(L.y - y, 0, y - L.y - L.h)); if (d < bd) { bd = d; best = L.p; } } }
  return best;
}
const zMin = () => Math.min(.08, .6 * Math.min(V.w / V.bounds.w, V.h / Math.max(...[...V.L.values()].map(l => l.h), 1))), zMax = 64;
function clampCam() {
  const b = V.bounds, z = cam.z, mx = V.w * .5, my = V.h * .5;
  cam.x = clamp(cam.x, mx - (b.x + b.w) * z, mx - b.x * z); cam.y = clamp(cam.y, my - (b.y + b.h) * z, my - b.y * z);
}
const redraw = raf(() => { if (!cur()) { V.world.replaceChildren(); V.pv.clear(); V.ov.replaceChildren(); return; } clampCam(); placePages(); drawOverlay(); bus.emit('cam'); });

/* ---- Kamerarörelser ---- */
function stopAnim() { V.anim && cancelAnimationFrame(V.anim); V.anim = null; V.tz = null; }
function fly(to, ms = 420) {
  stopAnim(); if (REDUCED.matches || ms <= 0) { Object.assign(cam, to); redraw(); return; }
  const a = { ...cam }, t0 = performance.now(), cx = V.w / 2, cy = V.h / 2, wa = [(cx - a.x) / a.z, (cy - a.y) / a.z], wb = [(cx - to.x) / to.z, (cy - to.y) / to.z], lz = Math.log(to.z / a.z);
  const f = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 4; cam.z = a.z * Math.exp(lz * e); const same = Math.abs(lz) < .001, q = same ? e : (1 / cam.z - 1 / a.z) / (1 / to.z - 1 / a.z); cam.x = cx - (wa[0] + (wb[0] - wa[0]) * q) * cam.z; cam.y = cy - (wa[1] + (wb[1] - wa[1]) * q) * cam.z; redraw(); if (k < 1) V.anim = requestAnimationFrame(f); else { Object.assign(cam, to); V.anim = null; redraw(); } };
  V.anim = requestAnimationFrame(f);
}
function zoomAt(f, sx = V.w / 2, sy = V.h / 2, instant) {
  if (V.tz && !instant) V.tz.z = clamp(V.tz.z * f, zMin(), zMax);
  else { stopAnim(); V.tz = { z: clamp(cam.z * f, zMin(), zMax) }; }
  V.tz.sx = sx; V.tz.sy = sy;
  const apply = z => { const k = z / cam.z; cam.x = V.tz.sx - (V.tz.sx - cam.x) * k; cam.y = V.tz.sy - (V.tz.sy - cam.y) * k; cam.z = z; redraw(); };
  if (instant || REDUCED.matches) { apply(V.tz.z); V.tz = null; return; }
  if (V.anim) return;
  const f2 = () => { if (!V.tz) { V.anim = null; return; } const d = Math.log(V.tz.z / cam.z); if (Math.abs(d) < .002) { apply(V.tz.z); V.tz = null; V.anim = null; return; } apply(cam.z * Math.exp(d * .3)); V.anim = requestAnimationFrame(f2); };
  V.anim = requestAnimationFrame(f2);
}
const zoomTo = z => zoomAt(z / (V.tz?.z || cam.z));
function camFor(L, z, ax = .5, ay = .5, top) { return { z, x: V.w * ax - (L.x + L.w / 2) * z, y: top != null ? top - L.y * z : V.h * ay - (L.y + L.h / 2) * z }; }
function fit(kind = 'page', pid, ms) {
  const d = cur(); if (!d) return; layout(); const L = V.L.get(pid || d.st.pages[curPage()]?.id) || [...V.L.values()][0]; if (!L) return;
  const pad = isPhone() ? 14 : 34, bot = isPhone() ? 84 : 96, zw = (V.w - pad * 2) / L.w, zp = Math.min(zw, (V.h - pad - bot) / L.h), z = kind === 'width' ? zw : zp;
  const to = kind === 'width' ? camFor(L, z, .5, 0, pad) : { z, x: V.w / 2 - (L.x + L.w / 2) * z, y: (V.h - bot + pad) / 2 - (L.y + L.h / 2) * z }; d.view.fit = kind; fly(to, ms);
}
function goPage(i, ms) {
  const d = cur(); if (!d) return; i = clamp(i, 0, d.st.pages.length - 1); const chg = d.view.page !== i; d.view.page = i;
  if (d.view.mode === 'single') { layout(); if (chg) { V.pv.forEach(p => p.kill()); V.pv.clear(); } fit(d.view.fit || 'page', d.st.pages[i].id, 0); bus.emit('page'); return; }
  const L = V.L.get(d.st.pages[i].id), wide = L.w * cam.z > V.w; fly({ z: cam.z, x: wide ? cam.x : V.w / 2 - (L.x + L.w / 2) * cam.z, y: L.h * cam.z < V.h ? (V.h - L.h * cam.z) / 2 - L.y * cam.z : 24 - L.y * cam.z }, ms); bus.emit('page');
}
function flyToBox(pg, b, maxZ = 4) {
  const d = cur(); if (d.view.mode === 'single' && d.st.pages[d.view.page]?.id !== pg.id) { d.view.page = d.st.pages.indexOf(pg); layout(); }
  const L = V.L.get(pg.id); if (!L) return; const R = M.page(pg.rot, pg.w, pg.h), q = bboxPts(boxPts(b).map(p => M.pt(R, p))), z = clamp(Math.min(V.w * .45 / Math.max(q.w, 1), V.h * .45 / Math.max(q.h, 1)), Math.min(cam.z, maxZ), maxZ);
  fly({ z, x: V.w / 2 - (L.x + q.x + q.w / 2) * z, y: V.h / 2 - (L.y + q.y + q.h / 2) * z });
}
function curPage() { const d = cur(); if (!d) return 0; if (d.view.mode === 'single') return clamp(d.view.page, 0, d.st.pages.length - 1); const p = pageAt([V.w / 2, V.h * .42], true); return p ? d.st.pages.indexOf(p) : 0; }

/* ---- Rendering med pdf.js ---- */
const RQ = { run: new Set(), wait: [] };
function enqueue(job) { RQ.wait.push(job); pump(); }
function pump() { while (RQ.run.size < 2 && RQ.wait.length) { RQ.wait.sort((a, b) => a.pri - b.pri); const j = RQ.wait.shift(); if (j.dead) continue; RQ.run.add(j); j.go().catch(e => { if (!/cancel/i.test(e?.name + e?.message)) console.warn(e); }).finally(() => { RQ.run.delete(j); pump(); }); } }
async function renderPage(doc, pg, canvas, scale, crop, job, opt = {}) {
  const vw = (pg.rot % 180 ? pg.h : pg.w) * scale, vh = (pg.rot % 180 ? pg.w : pg.h) * scale;
  canvas.width = Math.max(1, Math.round(crop ? crop.w : vw)); canvas.height = Math.max(1, Math.round(crop ? crop.h : vh));
  if (pg.src < 0) { const c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); return; }
  const src = doc.sources[pg.src], p = await src.pdf.getPage(pg.idx + 1); if (job?.dead) return;
  const store = src.pdf.annotationStorage, all = doc.nat.get(pg.src + ':' + pg.idx) || [], hid = new Set(hiddenNats(doc, pg));
  for (const i of all) hid.has(i) ? store.setValue(i, { noView: true, noPrint: true }) : store.has?.(i) !== false && store.getRawValue(i) && store.remove(i);
  for (const [k, v] of Object.entries(doc.st.form)) if (+k.split('|')[0] === pg.src) store.setValue(k.split('|')[1], { value: v.v });
  const AM = pdfjsLib.AnnotationMode, t = p.render({ canvas, viewport: p.getViewport({ scale, rotation: (p.rotate + pg.rot) % 360 }), transform: crop ? [1, 0, 0, 1, -crop.x, -crop.y] : undefined, annotationMode: pg.dup || opt.noAnnots ? AM.DISABLE : AM.ENABLE_STORAGE, optionalContentConfigPromise: src.oc ? Promise.resolve(src.oc) : undefined, intent: opt.print ? 'print' : 'display' });
  if (job) job.task = t; await t.promise;
}

class PageView {
  constructor(doc, pg) {
    this.doc = doc; this.pg = pg; this.g = new Map(); this.jobs = {};
    this.el = h('div.page', { 'data-id': pg.id }, h('div.sk')); const S = c => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', c); this.el.append(s); return s; };
    this.cv = h('div.cv'); this.el.append(this.cv); this.hl = S('hl'); this.mk = S('mk'); this.top = h('div.top'); this.el.append(this.top);
    V.world.append(this.el); this.geom(); this.sync(); this.links();
  }
  geom() { const p = this.pg, r = M.page(p.rot, p.w, p.h), sw = p.rot % 180; for (const s of [this.hl, this.mk]) { s.setAttribute('viewBox', `0 0 ${sw ? p.h : p.w} ${sw ? p.w : p.h}`); s.innerHTML = `<g transform="matrix(${r})"></g>`; } this.g.clear(); }
  sync() {
    const L = this.doc.list(this.pg.id), seen = new Set(), st = this.doc.st, order = L.map(m => m.id).join();
    for (const m of L) {
      seen.add(m.id); const e = this.g.get(m.id), sk = MEASURE.has(m.type) ? JSON.stringify(scaleFor(m, this.pg, st)) : 0, hide = app.editing === m.id;
      if (e && e.m === m && e.sk === sk && e.hide === hide) continue;
      const hlay = m.type === 'marker' || (m.type === 'hl' && m.kind === 'highlight'); let g = e?.g;
      if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.dataset.id = m.id; (hlay ? this.hl : this.mk).firstChild.append(g); if (m.id === app.fresh) { g.classList.add('pop'); app.fresh = null; } }
      g.innerHTML = m.type !== 'raw' && (m.own || m.draft) ? toSvg(hide ? disp({ ...m, text: '' }, this.pg, st).items : disp(m, this.pg, st).items) : ''; g.setAttribute('opacity', m.s?.op ?? 1); this.g.set(m.id, { m, g, sk, hide });
    }
    for (const [id, e] of this.g) if (!seen.has(id)) { e.g.remove(); this.g.delete(id); }
    if (this.order !== order) { this.order = order; for (const m of L) { const g = this.g.get(m.id).g; g.parentNode.append(g); } }
    const sig = hiddenNats(this.doc, this.pg).join() + JSON.stringify(this.pg.src >= 0 ? this.doc.st.form : 0); if (this.sig !== undefined && this.sig !== sig) this.stale = true; this.sig = sig;
  }
  /* placera; rendera när kameran lugnat sig */
  place(L) { const s = this.el.style; s.transform = `translate3d(${L.x * cam.z + cam.x}px,${L.y * cam.z + cam.y}px,0)`; s.width = L.w * cam.z + 'px'; s.height = L.h * cam.z + 'px'; if (this.tl) s.setProperty('--total-scale-factor', cam.z); this.top.style.setProperty('--z', cam.z); }
  paint(L) {
    const s = cam.z * dpr(), cap = isPhone() ? 4e6 : 9e6, sb = Math.min(s, Math.sqrt(cap / (L.w * L.h)), 8000 / Math.max(L.w, L.h)), vis = L.x * cam.z + cam.x < V.w && (L.x + L.w) * cam.z + cam.x > 0 && L.y * cam.z + cam.y < V.h && (L.y + L.h) * cam.z + cam.y > 0;
    if (this.stale || !this.bs || sb > this.bs * 1.15 || (sb < this.bs * .4 && this.bs * this.bs * L.w * L.h > 2e6)) this.job('base', vis ? 0 : 5, async (c, j) => { await renderPage(this.doc, this.pg, c, sb, null, j); if (j.dead) return; c.className = 'base'; this.bs = sb; this.el.classList.add('ready'); return c; });
    if (vis && s > sb * 1.2) {
      const m = 160, x0 = clamp((-cam.x - m) / cam.z - L.x, 0, L.w), y0 = clamp((-cam.y - m) / cam.z - L.y, 0, L.h), x1 = clamp((V.w - cam.x + m) / cam.z - L.x, 0, L.w), y1 = clamp((V.h - cam.y + m) / cam.z - L.y, 0, L.h), D = this.det;
      const vx0 = clamp(-cam.x / cam.z - L.x, 0, L.w), vy0 = clamp(-cam.y / cam.z - L.y, 0, L.h), vx1 = clamp((V.w - cam.x) / cam.z - L.x, 0, L.w), vy1 = clamp((V.h - cam.y) / cam.z - L.y, 0, L.h);
      if (this.stale || !D || Math.abs(D.s / s - 1) > .12 || vx0 < D.x0 - .5 || vy0 < D.y0 - .5 || vx1 > D.x1 + .5 || vy1 > D.y1 + .5) this.job('detail', 1, async (c, j) => {
        const crop = { x: Math.floor(x0 * s), y: Math.floor(y0 * s) }; crop.w = Math.ceil(x1 * s) - crop.x; crop.h = Math.ceil(y1 * s) - crop.y; if (crop.w < 2 || crop.h < 2) return;
        await renderPage(this.doc, this.pg, c, s, crop, j); if (j.dead) return; this.det = { s, x0, y0, x1, y1 };
        Object.assign(c.style, { left: crop.x / s / L.w * 100 + '%', top: crop.y / s / L.h * 100 + '%', width: crop.w / s / L.w * 100 + '%', height: crop.h / s / L.h * 100 + '%' }); c.className = 'detail'; return c;
      });
    } else if (this.det) { this.det = null; $('.detail', this.cv)?.remove(); this.kj('detail'); }
    this.stale = false;
  }
  kj(k) { const j = this.jobs[k]; if (j) { j.dead = true; try { j.task?.cancel(); } catch { } } }
  job(k, pri, f) { this.kj(k); const c = document.createElement('canvas'), j = this.jobs[k] = { pri, go: async () => { const r = await f(c, j); if (r && !j.dead) { $('.' + k, this.cv)?.remove(); k === 'base' ? this.cv.prepend(r) : this.cv.append(r); } if (this.jobs[k] === j) delete this.jobs[k]; } }; enqueue(j); }
  async textLayer(on) {
    if (!on) { this.tl?.remove(); this.tl = null; return; } if (this.tl || this.pg.src < 0) return;
    this.tl = h('div.textLayer'); this.el.insertBefore(this.tl, this.top); this.el.style.setProperty('--total-scale-factor', cam.z);
    const p = await this.doc.sources[this.pg.src].pdf.getPage(this.pg.idx + 1); if (!this.tl) return;
    await new pdfjsLib.TextLayer({ textContentSource: p.streamTextContent(), container: this.tl, viewport: p.getViewport({ scale: 1, rotation: (p.rotate + this.pg.rot) % 360 }) }).render().catch(() => { });
    this.tl?.append(h('div.endOfContent'));
  }
  /* länkar och formulärfält */
  async links() {
    const pg = this.pg; if (pg.src < 0 || pg.rot) return; const p = await this.doc.sources[pg.src].pdf.getPage(pg.idx + 1), an = await p.getAnnotations();
    if (this.dead) return; const box = r => { const b = boxOf(M.pt(pg.T, [r[0], r[1]]), M.pt(pg.T, [r[2], r[3]])); return { left: b.x / pg.w * 100 + '%', top: b.y / pg.h * 100 + '%', width: b.w / pg.w * 100 + '%', height: b.h / pg.h * 100 + '%', '--fh': b.h }; };
    const mine = new Set(this.doc.nat.get(pg.src + ':' + pg.idx) || []);
    for (const a of an) {
      if (mine.has(a.id)) continue;
      if (a.subtype === 'Link' && (a.url || a.dest)) { const el = a.url && /^(https?|mailto):/i.test(a.url) ? h('a.lnk', { href: a.url, target: '_blank', rel: 'noopener noreferrer', tip: a.url, style: box(a.rect) }) : a.dest && h('button.lnk', { tip: 'Gå till länkad sida', style: box(a.rect), onclick: async () => { try { const s = this.doc.sources[pg.src].pdf, d = typeof a.dest === 'string' ? await s.getDestination(a.dest) : a.dest, i = typeof d[0] === 'object' ? await s.getPageIndex(d[0]) : d[0], t = this.doc.st.pages.findIndex(q => q.src === pg.src && q.idx === i); if (t >= 0) goPage(t); } catch { toast('Länkens mål finns inte.'); } } }); if (el) this.top.append(el); }
      else if (a.subtype === 'Widget' && !a.readOnly && !pg.dup) this.widget(a, box(a.rect));
    }
  }
  widget(a, st) {
    const key = this.pg.src + '|' + a.id, F = this.doc.st.form, val = F[key]?.v ?? a.fieldValue, set = (v, o = {}) => this.doc.change('Fyll i ' + (a.alternativeText || a.fieldName || 'fält'), s => { s.form = { ...s.form, [key]: { v, n: a.fieldName, t: a.fieldType, ...o } }; }); let e;
    if (a.fieldType === 'Tx') e = h(a.multiLine ? 'textarea' : 'input', { value: val || '', maxlength: a.maxLen || null, onchange: () => set(e.value) });
    else if (a.fieldType === 'Ch') e = h('select', { onchange: () => set(e.value) }, h('option', { value: '' }, ''), (a.options || []).map(o => h('option', { value: o.exportValue, selected: o.exportValue === (Array.isArray(val) ? val[0] : val) }, o.displayValue)));
    else if (a.checkBox) e = h('input', { type: 'checkbox', checked: F[key] ? F[key].v : val && val !== 'Off' && val === a.exportValue, onchange: () => set(e.checked, { cb: 1 }) });
    else if (a.radioButton) e = h('input', { type: 'radio', name: this.pg.src + a.fieldName, checked: F[key] ? F[key].v : val === a.buttonValue, onchange: () => this.doc.change('Välj ' + a.fieldName, s => { s.form = { ...s.form }; for (const k in s.form) if (s.form[k].n === a.fieldName) s.form[k] = { ...s.form[k], v: false }; s.form[key] = { v: true, n: a.fieldName, t: 'Btn', rb: a.buttonValue }; }) });
    if (!e) return; e.setAttribute('aria-label', a.alternativeText || a.fieldName || 'Fält'); e.className = 'wid'; for (const k in st) k[0] === '-' ? e.style.setProperty(k, st[k]) : (e.style[k] = st[k]); this.top.append(e);
  }
  kill() { this.dead = true; this.kj('base'); this.kj('detail'); this.el.remove(); }
}

const settle = debounce(() => { if (!cur()) return; for (const [id, v] of V.pv) { const L = V.L.get(id); if (L) v.paint(L); } }, 110);
function placePages() {
  const d = cur(), m = V.h * .7, need = new Set();
  for (const id of V.order) { const L = V.L.get(id), y = L.y * cam.z + cam.y, x = L.x * cam.z + cam.x; if (y < V.h + m && y + L.h * cam.z > -m && x < V.w + m && x + L.w * cam.z > -m) need.add(id); }
  for (const [id, v] of V.pv) if (!need.has(id) || v.doc !== d) { v.kill(); V.pv.delete(id); }
  let fresh = false; for (const id of need) { let v = V.pv.get(id); if (!v) { V.pv.set(id, v = new PageView(d, V.L.get(id).p)); fresh = true; if (app.textMode) v.textLayer(true); } v.place(V.L.get(id)); }
  if (fresh && !V.anim) for (const id of need) { const v = V.pv.get(id); if (!v.bs && !v.jobs.base) v.paint(V.L.get(id)); }
  settle(); Object.assign(d.view, { x: cam.x, y: cam.y, z: cam.z, w: V.w }); const cp = curPage(); if (cp !== d.view.page) { d.view.page = cp; bus.emit('page'); }
  scrollbars();
}
function scrollbars() {
  const b = V.bounds, z = cam.z, f = (el, a0, a1, v, prop, pos) => { const lo = Math.min(a0, 0), hi = Math.max(a1, v), T = hi - lo; el.hidden = T <= v + 1; el.style[prop] = Math.max(6, v / T * 100) + '%'; el.style[pos] = -lo / T * 100 + '%'; };
  f($('#sbv'), b.y * z + cam.y - 20, (b.y + b.h) * z + cam.y + 20, V.h, 'height', 'top'); f($('#sbh'), b.x * z + cam.x - 20, (b.x + b.w) * z + cam.x + 20, V.w, 'width', 'left');
}
function dragBar(el, vert) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); stopAnim(); let l = vert ? e.clientY : e.clientX; const mv = q => { const p = vert ? q.clientY : q.clientX, T = (vert ? V.h : V.w) / (parseFloat(vert ? el.style.height : el.style.width) / 100); cam[vert ? 'y' : 'x'] -= (p - l) / (vert ? V.h : V.w) * T; l = p; redraw(); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', () => el.removeEventListener('pointermove', mv), { once: true }); });
}
function resize() { const r = V.el.getBoundingClientRect(), cx = V.w / 2, cy = V.h / 2; if (!r.width) return; const had = V.w; V.w = r.width; V.h = r.height; if (had && cur()) { cam.x += V.w / 2 - cx; cam.y += (V.h / 2 - cy) * .0; } V.ov.setAttribute('viewBox', `0 0 ${V.w} ${V.h}`); redraw(); }

function refreshPages() { /* efter ändrade sidor */ layout(); const d = cur(); for (const [id, v] of V.pv) { const p = d?.page(id); if (!p || v.pg !== p) { const same = p && p.rot === v.pg.rot && p.src === v.pg.src && p.idx === v.pg.idx; if (same) { v.pg = p; } else { v.kill(); V.pv.delete(id); } } } redraw(); }
bus.on('change live', (d, old, st) => { if (d !== cur()) return; if (!old || old.pages !== st.pages) refreshPages(); for (const v of V.pv.values()) v.sync(); if ([...V.pv.values()].some(v => v.stale)) settle(); redraw(); });
bus.on('doc', d => { stopAnim(); V.pv.forEach(p => p.kill()); V.pv.clear(); layout(); if (!d) { redraw(); return; } if (d.view.z) { Object.assign(cam, { x: d.view.x + (d.view.w ? (V.w - d.view.w) / 2 : 0), y: d.view.y, z: d.view.z }); redraw(); } else fit(d.st.pages[0].w < 700 && !isPhone() ? 'width' : 'page', d.st.pages[0].id, 0); if (cam.z > 1.6 && !d.view.fitted && d.st.pages[0].w < 700) zoomTo(1.5); d.view.fitted = 1; });
bus.on('zoomreset', () => fit('page'));
const wheelMode = () => { if (settings.wheel !== 'auto') return settings.wheel; const d = cur(), p = d?.st.pages[curPage()]; return p && Math.max(p.w, p.h) > 1000 ? 'zoom' : 'scroll'; };
function initView() {
  V.el = $('#viewer'); V.world = $('#world'); V.ov = $('#ov'); new ResizeObserver(resize).observe(V.el); resize(); dragBar($('#sbv'), true); dragBar($('#sbh'), false);
  V.el.addEventListener('wheel', e => {
    if (!cur() || e.target.closest('.dockwrap,.bubble,.textedit')) return; e.preventDefault(); const r = V.el.getBoundingClientRect(), k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? V.h : 1, dx = e.deltaX * k, dy = e.deltaY * k, pinch = e.ctrlKey && Math.abs(dy) < 40;
    const zm = e.ctrlKey || e.metaKey ? true : e.shiftKey ? false : wheelMode() === 'zoom' && !(Math.abs(dx) > 1);
    if (zm) zoomAt(Math.exp(-dy * (pinch ? .012 : .0022)), e.clientX - r.left, e.clientY - r.top, pinch); else { stopAnim(); if (e.shiftKey && !dx) cam.x -= dy; else { cam.x -= dx; cam.y -= dy; } redraw(); }
  }, { passive: false });
}
