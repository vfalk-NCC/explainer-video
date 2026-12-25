'use strict';
/* Skriver PDF: äkta annoteringar med utseende, platt kopia, permanent maskering, rapport och listor */
const LE_OUT = { open: 'OpenArrow', closed: 'ClosedArrow', circle: 'Circle', square: 'Square', diamond: 'Diamond', slash: 'Slash', butt: 'Butt', none: 'None' };
const r4 = v => +v.toFixed(4);
const rgb = c => { c = c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c; return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); };
const alphaOf = c => c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1;
const pdfDateStr = t => { const d = new Date(t), o = -d.getTimezoneOffset(), a = Math.abs(o); return `D:${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}${o < 0 ? '-' : '+'}${pad2(a / 60 | 0)}'${pad2(a % 60)}'`; };

class Writer {
  constructor(lib) { this.lib = lib; this.cx = lib.context; this.fonts = new Map(); this.gsc = new Map(); this.imgs = new Map(); }
  str(s) { return PDFLib.PDFHexString.fromText(String(s ?? '')); }
  async font(f, bo, i, uni) {
    const k = uni === 2 ? 'sym' : [f, !!bo, !!i, !!uni].join(); if (this.fonts.has(k)) return this.fonts.get(k); const S = PDFLib.StandardFonts; let r;
    if (uni) { this.lib.registerFontkit(window.fontkit); r = await this.lib.embedFont(_b64(RP_ASSETS[uni === 2 ? 'DejaVuSans.ttf' : `LiberationSans-${bo ? i ? 'BoldItalic' : 'Bold' : i ? 'Italic' : 'Regular'}.ttf`]), { subset: true }); }
    else r = await this.lib.embedFont({ sans: [S.Helvetica, S.HelveticaBold, S.HelveticaOblique, S.HelveticaBoldOblique], serif: [S.TimesRoman, S.TimesRomanBold, S.TimesRomanItalic, S.TimesRomanBoldItalic], mono: [S.Courier, S.CourierBold, S.CourierOblique, S.CourierBoldOblique] }[f || 'sans'][(bo ? 1 : 0) + (i ? 2 : 0)]);
    this.fonts.set(k, r); return r;
  }
  /* dela upp texten efter vilket typsnitt som har tecknen: PDF:ens standardtypsnitt, Liberation Sans, DejaVu Sans */
  async runs(t, f, bo, i) {
    const F = [await this.font(f, bo, i)], ok = this._ok ||= new Map(), out = [], kind = async c => { const k = (f || 'sans') + c; if (ok.has(k)) return ok.get(k); let v = 0; F[0]._cs ||= new Set(F[0].getCharacterSet()); if (!F[0]._cs.has(c.codePointAt(0))) { const L = await this.font('sans', bo, i, 1); v = L.embedder.font.hasGlyphForCodePoint(c.codePointAt(0)) ? 1 : 2; } ok.set(k, v); return v; };
    for (const c of t) { const k = await kind(c), l = out[out.length - 1]; if (l && l.k === k) l.t += c; else out.push({ k, t: c }); }
    for (const r of out) { F[r.k] ||= await this.font(r.k === 1 ? 'sans' : f, bo, i, r.k); r.F = F[r.k]; } return out;
  }
  gs(o) { const k = JSON.stringify(o); if (!this.gsc.has(k)) this.gsc.set(k, this.cx.register(this.cx.obj({ Type: 'ExtGState', ...o }))); return this.gsc.get(k); }
  async image(src) { if (!this.imgs.has(src)) { const u = _b64(src.split(',')[1]); this.imgs.set(src, /^data:image\/png/.test(src) ? await this.lib.embedPng(u) : await this.lib.embedJpg(u)); } return this.imgs.get(src); }
  async emit(items, mx, R, out) {
    const P = (x, y) => M.pt(mx, [x, y]).map(r4).join(' '), k = Math.sqrt(Math.abs(mx[0] * mx[3] - mx[1] * mx[2])), path = d => d.map(q => q[0] === 'M' ? P(q[1], q[2]) + ' m' : q[0] === 'L' ? P(q[1], q[2]) + ' l' : q[0] === 'C' ? `${P(q[1], q[2])} ${P(q[3], q[4])} ${P(q[5], q[6])} c` : 'h').join('\n');
    const alpha = (a, f) => { if (a >= .999) { f(); return; } const n = 'G' + Math.round(a * 1000); R.gs[n] = this.gs({ ca: a, CA: a }); out.push('q /' + n + ' gs'); f(); out.push('Q'); };
    for (const i of items) {
      if (i.clip) { out.push('q', path(i.clip), 'W* n'); await this.emit(i.items, mx, R, out); out.push('Q'); continue; }
      if (i.items) { await this.emit(i.items, M.mul(mx, i.g), R, out); continue; }
      const o = i.op ?? 1;
      if (i.d) {
        const st = `${r4((i.w || 0) * k)} w ${i.cap === 'round' || (i.dash && !i.cap) ? 1 : 0} J ${i.join === 'miter' ? 0 : 1} j [${(i.dash || []).map(v => r4(v * k)).join(' ')}] 0 d`, f = i.f && i.f !== 'none', s = i.s && i.w;
        if (f) alpha(o * (i.fop ?? 1) * alphaOf(i.f), () => out.push(rgb(i.f).map(r4).join(' ') + ' rg', path(i.d), i.eo ? 'f*' : 'f'));
        if (s) alpha(o * alphaOf(i.s), () => out.push(rgb(i.s).map(r4).join(' ') + ' RG ' + st, path(i.d), 'S'));
      } else if (i.t) {
        const L = await this.runs(i.t, i.font, i.bo, i.i); let x = i.x;
        for (const q of L) {
          const F = q.F, n = 'F' + F.ref.objectNumber, enc = F.encodeText(q.t), w = L.length > 1 ? textW(q.t, i) : i.w, w0 = F.widthOfTextAtSize(q.t, i.fs), hz = w && w0 ? clamp(w / w0 * 100, 70, 130) : 100, at = x; R.fonts[n] = F.ref; x += w || w0;
          alpha(o, () => out.push('BT', rgb(i.c || '#000000').map(r4).join(' ') + ' rg', `/${n} ${r4(i.fs)} Tf ${r4(hz)} Tz`, M.mul(mx, [1, 0, 0, -1, at, i.y]).map(r4).join(' ') + ' Tm', enc.toString() + ' Tj', 'ET'));
        }
      } else if (i.img) { const im = await this.image(i.img), n = 'I' + im.ref.objectNumber; R.xo[n] = im.ref; alpha(o, () => out.push('q', M.mul(mx, [i.w, 0, 0, -i.h, i.x, i.y + i.h]).map(r4).join(' ') + ' cm', `/${n} Do`, 'Q')); }
    }
  }
  form(out, R, box, group) { return this.cx.register(this.cx.flateStream(out.join('\n'), { Type: 'XObject', Subtype: 'Form', FormType: 1, BBox: box.map(r4), Resources: { Font: R.fonts, ExtGState: R.gs, XObject: R.xo }, ...(group ? { Group: { S: 'Transparency', Type: 'Group' } } : {}) })); }
  async appearance(m, pg, st, mx) {
    const D = disp(m, pg, st), R = { fonts: {}, gs: {}, xo: {} }, out = [], u = bboxPts(boxPts(grow(D.bb, 1)).map(p => M.pt(mx, p))), box = [u.x, u.y, u.x + u.w, u.y + u.h];
    await this.emit(D.items, mx, R, out); let ref; const mul = m.type === 'marker' || m.kind === 'highlight', op = m.s.op ?? 1;
    if (op < 1 || mul) { const inner = this.form(out, R, box, true); ref = this.form(['/GS gs', '/Fm Do'], { fonts: {}, gs: { GS: this.gs({ ca: op, CA: op, ...(mul ? { BM: 'Multiply' } : {}) }) }, xo: { Fm: inner } }, box, true); } else ref = this.form(out, R, box);
    return { ref, box };
  }
  measureDict(sc, k) { const n = (u, c, d) => ({ Type: 'NumberFormat', U: this.str(u), C: r4(c * 1e6) / 1e6, D: 10 ** d, F: 'D', RD: this.str(','), RT: this.str(' ') }), c = PT_MM * k * sc.r / UNITS[sc.u]; return { Type: 'Measure', Subtype: 'RL', R: this.str(sc.label), X: [n(sc.u, c, sc.d)], D: [n(sc.u, 1, sc.d)], A: [n(sc.u + '²', 1, sc.d)], ...(sc.r ? {} : {}) }; }
  async annot(m, pg, st, page, pageRef) {
    const mx = M.inv(pg.T), k = Math.hypot(mx[0], mx[1]), U = p => M.pt(mx, p).map(r4), flatP = a => a.flatMap(U), s = m.s, { ref: ap, box } = await this.appearance(m, pg, st, mx), me = measure(m, pg, st), mod = pdfDateStr(m.modified);
    const d = { Type: 'Annot', Rect: box.map(r4), T: this.str(m.author), M: this.str(mod), CreationDate: this.str(pdfDateStr(m.created)), NM: this.str(m.id), Subj: this.str(m.subject || typeName(m)), F: 4 | (m.locked ? 128 : 0), P: pageRef, AP: { N: ap }, Contents: this.str(me ? me.label + (m.text ? '\n' + m.text : '') : m.text || '') };
    const c = v => v ? rgb(v).map(r4) : []; if (s.stroke) d.C = c(s.stroke); if ((s.op ?? 1) < 1) d.CA = s.op; const bs = () => { d.BS = { W: r4((s.w || 0) * k), S: s.dash && s.dash !== 'solid' ? 'D' : 'S', ...(s.dash && s.dash !== 'solid' ? { D: dashOf(s).map(r4) } : {}) }; }, ub = b => { const q = bboxPts(boxPts(b).map(p => M.pt(mx, p))); return [q.x, q.y, q.x + q.w, q.y + q.h]; }, rd = b => { const q = ub(b); d.RD = [q[0] - box[0], q[1] - box[1], box[2] - q[2], box[3] - q[3]].map(v => r4(Math.max(0, v))); }, les = () => { d.LE = [LE_OUT[s.ls] || 'None', LE_OUT[s.le] || 'None']; };
    if (me && me.scaled && m.type !== 'angle' && m.type !== 'count') d.Measure = this.measureDict(me.sc, 1 / k);
    switch (m.type) {
      case 'rect': case 'ellipse': d.Subtype = m.type === 'rect' ? 'Square' : 'Circle'; if (s.fill) d.IC = c(s.fill); bs(); if (!m.rot) rd(m.b); break;
      case 'radius': d.Subtype = 'Circle'; if (s.fill) d.IC = c(s.fill); bs(); { const [o, e] = m.pts, r = dist(o, e); rd({ x: o[0] - r, y: o[1] - r, w: 2 * r, h: 2 * r }); } break;
      case 'polygon': case 'cloud': case 'area': d.Subtype = 'Polygon'; d.Vertices = flatP(m.pts); if (s.fill) d.IC = c(s.fill); bs(); if (m.type === 'cloud') { d.BE = { S: 'C', I: 2 }; d.IT = 'PolygonCloud'; } if (m.type === 'area') d.IT = 'PolygonDimension'; break;
      case 'polyline': case 'plen': case 'angle': d.Subtype = 'PolyLine'; d.Vertices = flatP(m.pts); bs(); les(); if (m.type === 'plen') d.IT = 'PolyLineDimension'; break;
      case 'line': case 'len': { d.Subtype = 'Line'; d.L = flatP(m.pts); bs(); les(); if (m.type === 'len') { d.IT = 'LineDimension'; d.Cap = true; if (m.off) d.LL = r4(-m.off * k); } else if (typeName(m) === 'Pil') d.IT = 'LineArrow'; break; }
      case 'ink': case 'marker': d.Subtype = 'Ink'; d.InkList = m.strokes.map(flatP); bs(); break;
      case 'hl': d.Subtype = { highlight: 'Highlight', underline: 'Underline', strike: 'StrikeOut', squiggly: 'Squiggly' }[m.kind]; d.QuadPoints = m.quads.flatMap(q => [[q.x, q.y], [q.x + q.w, q.y], [q.x, q.y + q.h], [q.x + q.w, q.y + q.h]].flatMap(U)); if (!m.text && m.quote) d.Contents = this.str(m.quote); break;
      case 'note': d.Subtype = 'Text'; d.Name = 'Comment'; d.C = c(s.fill); d.F |= 24; break;
      case 'stamp': d.Subtype = 'Stamp'; d.Name = 'Draft'; d.Contents = this.str(m.text || m.lines.join('\n')); break;
      case 'image': d.Subtype = 'Stamp'; d.Name = 'Image'; break;
      case 'count': d.Subtype = 'Stamp'; d.Name = 'Count'; break;
      case 'redact': d.Subtype = 'Redact'; d.QuadPoints = [[m.b.x, m.b.y], [m.b.x + m.b.w, m.b.y], [m.b.x, m.b.y + m.b.h], [m.b.x + m.b.w, m.b.y + m.b.h]].flatMap(U); d.IC = [0, 0, 0]; break;
      case 'text': case 'callout': {
        d.Subtype = 'FreeText'; const t = rgb(s.tc || s.stroke || '#000000').map(r4); d.DA = this.str(`${t.join(' ')} rg /Helv ${r4(s.fs * k)} Tf`); d.DS = this.str(`font: ${s.bo ? 'bold ' : ''}${s.i ? 'italic ' : ''}${r4(s.fs * k)}pt Helvetica; text-align:${{ c: 'center', r: 'right' }[s.al] || 'left'}; color:${(s.tc || s.stroke || '#000000').toUpperCase()}`);
        d.Q = { c: 1, r: 2 }[s.al] || 0; d.C = c(s.fill); bs(); if (!m.rot) rd(m.b); const L = leadersOf(m)[0]; if (L) { const q = leaderPath(m.b, L); d.CL = flatP(q); d.LE = LE_OUT[s.ls ?? 'closed']; d.IT = 'FreeTextCallout'; } else if (!s.w && !s.fill) d.IT = 'FreeTextTypeWriter'; break;
      }
      case 'link': { d.Subtype = 'Link'; d.Rect = ub(m.b).map(r4); delete d.AP; d.Border = [0, 0, 0]; if (m.url) d.A = { Type: 'Action', S: 'URI', URI: PDFLib.PDFString.of(encodeURI(decodeURI(m.url))) }; else if (m.to && this.refs.get(m.to)) d.Dest = [this.refs.get(m.to), 'Fit']; break; }
    }
    { const { id, page, nat, own, dirty, src, z, draft, replies, status, checked, ...keep } = m; if (m.type === 'image') keep.src = undefined; if (m.to) { keep.to = undefined; keep.tn = [...this.refs.keys()].indexOf(m.to); } if (me?.scaled && !m.sc) keep.sc = undefined; d.RPDATA = this.str(JSON.stringify(keep)); d.RPM = this.str(mod); }
    const out = [this.cx.register(this.cx.obj(d))]; out.push(...this.subs(m, out[0], pageRef, d.Rect)); return out;
  }
  subs(m, parent, P, Rect) {
    const o = [], add = x => o.push(this.cx.register(this.cx.obj({ Type: 'Annot', Subtype: 'Text', IRT: parent, RT: 'R', P, Rect, F: 30, Name: 'Comment', NM: this.str(uid()), ...x })));
    for (const r of m.replies || []) add({ T: this.str(r.author), Contents: this.str(r.text), M: this.str(pdfDateStr(r.date)), CreationDate: this.str(pdfDateStr(r.date)), Subj: this.str('Svar') });
    if (m.status) add({ T: this.str(m.statusBy || author()), State: this.str(m.status), StateModel: this.str('Review'), Contents: this.str(`${STATUS[m.status]?.[0] || m.status} av ${m.statusBy || author()}`), M: this.str(pdfDateStr(m.modified)) });
    if (m.checked) add({ T: this.str(author()), State: this.str('Marked'), StateModel: this.str('Marked'), Contents: this.str('Avbockad'), M: this.str(pdfDateStr(m.modified)) });
    return o;
  }
}

/* Tar bort objekt som inte längre nås, så att raderade sidor och maskerat innehåll verkligen försvinner ur filen */
function sweep(lib) {
  const { PDFRef, PDFDict, PDFArray, PDFStream } = PDFLib, cx = lib.context, seen = new Set(), stack = [cx.trailerInfo.Root, cx.trailerInfo.Info, cx.trailerInfo.ID].filter(Boolean);
  while (stack.length) { const o = stack.pop(); if (o instanceof PDFRef) { const k = o.toString(); if (seen.has(k)) continue; seen.add(k); const v = cx.lookup(o); if (v) stack.push(v); } else if (o instanceof PDFStream) stack.push(o.dict); else if (o instanceof PDFDict) for (const [, v] of o.entries()) stack.push(v); else if (o instanceof PDFArray) for (let i = 0; i < o.size(); i++) stack.push(o.get(i)); }
  for (const [ref] of cx.enumerateIndirectObjects()) if (!seen.has(ref.toString())) cx.delete(ref);
}

async function buildPdf(doc, { flatten = false, redact = false, only = null, password = null, pr = null, marks = true } = {}) {
  const { PDFDocument, PDFName, PDFRef, PDFDict, PDFArray } = PDFLib, N = s => PDFName.of(s), st = doc.st, pages = only ? st.pages.filter(p => only.has(p.id)) : st.pages;
  const libs = await Promise.all(doc.sources.map((s, i) => i === 0 || pages.some(p => p.src === i) ? PDFDocument.load(s.bytes, { password: s.pw || undefined, updateMetadata: false, parseSpeed: 1000 }) : null)); pr?.(.25);
  /* formulärfält */
  const { byKey, filled } = { byKey: Object.entries(st.form), filled: new Set() };
  for (const [k, f] of byKey) { const lib = libs[+k.split('|')[0]]; if (!lib || !f.n) continue; try { const F = lib.getForm(), t = f.t; if (t === 'Tx') { const x = F.getTextField(f.n); x.setText(f.v || undefined); filled.add(lib); } else if (t === 'Ch') { const x = F.getFieldMaybe(f.n); f.v ? x.select(f.v) : x.clear(); filled.add(lib); } else if (f.cb) { const x = F.getCheckBox(f.n); f.v ? x.check() : x.uncheck(); } else if (f.rb && f.v) { const x = F.getRadioGroup(f.n); const o = x.getOptions(); x.select(o.includes(f.rb) ? f.rb : o[+f.rb] ?? o[0]); } } catch (e) { console.warn('fält', f.n, e); } }
  for (const lib of filled) try { lib.getForm().updateFieldAppearances(); } catch { try { const f = lib.getForm(), h = await lib.embedFont(PDFLib.StandardFonts.Helvetica); f.updateFieldAppearances(h); } catch { } }
  const lib = libs[0], cx = lib.context, W = new Writer(lib), own = lib.getPages(), used = new Set(), leafs = []; W.refs = new Map();
  for (const lib2 of libs) if (lib2) for (const p of lib2.getPages()) for (const a of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) { const v = p.node.getInheritableAttribute(N(a)); if (v && !p.node.get(N(a))) p.node.set(N(a), v); }
  for (const pg of pages) {
    let ref, node, nat = new Set();
    if (pg.src < 0) { const p = PDFLib.PDFPage.create(lib); p.setSize(pg.w, pg.h); node = p.node; ref = p.ref; }
    else {
      const s = libs[pg.src], sp = s === lib ? own[pg.idx] : s.getPages()[pg.idx], ann = sp.node.Annots(); /* vilka annoteringar ska bort? */
      const kill = new Set(), keep = new Set(), patch = new Map(), all = doc.nat.get(pg.src + ':' + pg.idx) || []; for (const m of doc.list(pg.id)) if (m.nat) { if (!m.dirty && !(flatten && m.noap) && !(m.own && MEASURE.has(m.type))) [m.nat.main, ...m.nat.subs].forEach(i => keep.add(i)); else if (m.type === 'raw') { keep.add(m.nat.main); patch.set(m.nat.main, m); } }
      const gone = new Set(all.filter(i => !keep.has(i))), idOf = r => r instanceof PDFRef ? r.objectNumber + 'R' + (r.generationNumber || '') : null, patchAt = new Map();
      if (ann && doc.nat.size) for (let i = 0; i < ann.size(); i++) { const id = idOf(ann.get(i)); if (!id || keep.has(id)) { if (patch.has(id)) patchAt.set(i, patch.get(id)); continue; } let d = ann.lookup(i), up = d; for (let n = 0; n < 40 && up instanceof PDFDict; n++) { const q = up.get(N('IRT')) || (up.get(N('Subtype')) === N('Popup') && up.get(N('Parent'))); if (!(q instanceof PDFRef)) break; if (gone.has(idOf(q)) || patch.has(idOf(q)) && up.get(N('Subtype')) !== N('Popup')) { kill.add(i); break; } up = cx === s.context ? cx.lookup(q) : s.context.lookup(q); } if (gone.has(id)) kill.add(i); }
      if (s === lib && !used.has(pg.idx)) { used.add(pg.idx); ref = own[pg.idx].ref; node = own[pg.idx].node; } else { const [cp] = await lib.copyPages(s, [pg.idx]); ref = cp.ref; node = cp.node; if (pg.dup) node.delete(N('Annots')); }
      const an = node.Annots(); if (an && !pg.dup) { const na = cx.obj([]); for (let i = 0; i < an.size(); i++) { if (kill.has(i) || !marks && !['Link', 'Widget'].includes(an.lookup(i)?.get?.(N('Subtype'))?.decodeText?.())) continue; na.push(an.get(i)); if (patchAt.has(i)) { const m = patchAt.get(i), d = an.lookup(i); d.set(N('Contents'), W.str(m.text)); d.set(N('M'), W.str(pdfDateStr(m.modified))); W.subs(m, an.get(i), ref, nums4(d.get(N('Rect')))).forEach(x => na.push(x)); } } node.set(N('Annots'), na); }
    }
    if (pg.rot) node.set(N('Rotate'), cx.obj((((node.lookup(N('Rotate'))?.asNumber?.() || 0) + pg.rot) % 360 + 360) % 360));
    if (pg.scale || pg.vps?.length || st.scale) { const mx = M.inv(pg.T), k = Math.hypot(pg.T[0], pg.T[1]), vb = b => { const q = bboxPts(boxPts(b).map(p => M.pt(mx, p))); return [q.x, q.y, q.x + q.w, q.y + q.h].map(r4); }, list = [...(pg.vps || []).map(v => ({ b: v.b, sc: v.sc }))]; const sc = pg.scale || st.scale; if (sc) list.unshift({ b: { x: 0, y: 0, w: pg.w, h: pg.h }, sc }); node.set(N('VP'), cx.obj(list.map(v => ({ Type: 'Viewport', BBox: vb(v.b), Measure: W.measureDict(v.sc, k) })))); node.set(N('RPSCALE'), W.str(JSON.stringify({ scale: sc, vps: pg.vps || [] }))); }
    W.refs.set(pg.id, ref); leafs.push({ pg, ref, node });
  }
  /* platt sidträd i ny ordning */
  const root = lib.catalog.Pages(), rootRef = lib.catalog.get(N('Pages')); root.set(N('Kids'), cx.obj(leafs.map(l => l.ref))); root.set(N('Count'), cx.obj(leafs.length)); for (const l of leafs) l.node.set(N('Parent'), rootRef); pr?.(.4);
  let n = 0; for (const { pg, ref, node } of leafs) {
    let L = marks ? doc.list(pg.id).filter(m => m.own && !(m.nat && !m.dirty && !(flatten && m.noap) && !MEASURE.has(m.type))) : []; const red = redact ? L.filter(m => m.type === 'redact') : [];
    if (red.length) { L = L.filter(m => m.type !== 'redact').map(m => m.quote ? { ...m, quote: undefined } : m); await burn(doc, pg, node, red, W); }
    const add = []; for (const m of L) add.push(...await W.annot(m, pg, st, node, ref)); if (add.length) { let a = node.Annots(); if (!a) node.set(N('Annots'), a = cx.obj([])); add.forEach(r => a.push(r)); }
    if (flatten) await flattenPage(lib, node, W); pr?.(.4 + .45 * ++n / leafs.length);
  }
  if (flatten) lib.catalog.delete(N('AcroForm'));
  if (redact && leafs.some(l => doc.list(l.pg.id).some(m => m.type === 'redact'))) { ['StructTreeRoot', 'MarkInfo', 'PieceInfo'].forEach(k => lib.catalog.delete(N(k))); pruneFields(lib, leafs); }
  if (st.pages !== doc.pages0 || st.outline !== doc.outline0) writeOutline(lib, st.outline, W);
  lib.setProducer('Rödpenna'); lib.setModificationDate(new Date()); await lib.flush(); sweep(lib); if (password) lib.encrypt({ userPassword: password, ownerPassword: password + uid() }); pr?.(.9);
  return lib.save({ useObjectStreams: !password, addDefaultPage: false, updateFieldAppearances: false });
}
const nums4 = a => { try { return a.asArray().map(x => x.asNumber()); } catch { return [0, 0, 10, 10]; } };
async function burn(doc, pg, node, red, W) { /* sidan blir en bild där maskeringarna är inbrända */
  const { PDFName } = PDFLib, N = s => PDFName.of(s), cx = W.cx, s = Math.min(200 / 72, 9000 / Math.max(pg.w, pg.h), Math.sqrt(5e7 / (pg.w * pg.h))), c = await rasterPage(doc, pg, s, null, { marks: false }), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const m of red) { g.save(); g.setTransform(s, 0, 0, s, 0, 0); await paintItems(g, disp(m, pg, doc.st).items, 1); g.restore(); }
  const im = await W.image(c.toDataURL('image/jpeg', .9)), mx = M.mul(M.inv(pg.T), [pg.w, 0, 0, -pg.h, 0, pg.h]).map(r4);
  for (const k of ['Thumb', 'Metadata', 'PieceInfo', 'StructParents', 'B', 'Annots', 'Group', 'AA', 'Tabs']) node.delete(N(k)); node.set(N('Resources'), cx.obj({ XObject: { Im: im.ref } })); node.set(N('Contents'), cx.register(cx.flateStream(`q ${mx.join(' ')} cm /Im Do Q`)));
}
function pruneFields(lib, leafs) { const { PDFName, PDFRef, PDFDict, PDFArray } = PDFLib, N = s => PDFName.of(s), af = lib.catalog.lookup(N('AcroForm')); if (!(af instanceof PDFDict)) return; const live = new Set(); for (const l of leafs) { const a = l.node.Annots(); if (a) for (let i = 0; i < a.size(); i++) live.add(String(a.get(i))); }
  const ok = r => { const d = lib.context.lookup(r), k = d?.lookup?.(N('Kids')); if (k instanceof PDFArray) { const q = k.asArray().filter(ok); if (!q.length) return false; d.set(N('Kids'), lib.context.obj(q)); return true; } return live.has(String(r)); }; const F = af.lookup(N('Fields')); if (F instanceof PDFArray) af.set(N('Fields'), lib.context.obj(F.asArray().filter(ok))); af.delete(N('XFA')); }
async function flattenPage(lib, node, W) {
  const { PDFName, PDFDict, PDFStream, PDFArray } = PDFLib, N = s => PDFName.of(s), cx = lib.context, an = node.Annots(); if (!an) return; const ops = [], xo = {}, rest = cx.obj([]);
  for (let i = 0; i < an.size(); i++) {
    const d = an.lookup(i); if (!(d instanceof PDFDict)) continue; const sub = d.lookup(N('Subtype')); if (sub === N('Link')) { rest.push(an.get(i)); continue; } if (sub === N('Popup') || d.has(N('IRT')) || (d.lookup(N('F'))?.asNumber?.() || 0) & 2) continue;
    const ap = d.lookup(N('AP')); if (!(ap instanceof PDFDict)) continue; let ref = ap.get(N('N')), f = ap.lookup(N('N')); if (f instanceof PDFDict && !(f instanceof PDFStream)) { const as = d.lookup(N('AS')); if (!as) continue; ref = f.get(as); f = f.lookup(as); } if (!(f instanceof PDFStream)) continue;
    const bb = nums4(f.dict.lookup(N('BBox'))), mt = f.dict.lookup(N('Matrix')), Mx = mt ? nums4(mt) : M.id, R0 = nums4(d.lookup(N('Rect'))), R = [Math.min(R0[0], R0[2]), Math.min(R0[1], R0[3]), Math.max(R0[0], R0[2]), Math.max(R0[1], R0[3])], q = bboxPts([[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]].map(p => M.pt(Mx, p))), sx = q.w ? (R[2] - R[0]) / q.w : 1, sy = q.h ? (R[3] - R[1]) / q.h : 1, nm = 'RP' + uid();
    f.dict.set(N('Type'), N('XObject')); f.dict.set(N('Subtype'), N('Form')); xo[nm] = ref; ops.push(`q ${[sx, 0, 0, sy, R[0] - q.x * sx, R[1] - q.y * sy].map(r4).join(' ')} cm /${nm} Do Q`);
  }
  if (rest.size()) node.set(N('Annots'), rest); else node.delete(N('Annots')); if (!ops.length) return;
  let res = node.lookup(N('Resources')); res = res ? res.clone(cx) : cx.obj({}); const X = res.lookup(N('XObject')); const nx = X ? X.clone(cx) : cx.obj({}); for (const k in xo) nx.set(N(k), xo[k]); res.set(N('XObject'), nx); node.set(N('Resources'), res);
  const c = node.get(N('Contents')), cv = node.lookup(N('Contents')), list = cv instanceof PDFArray ? cv.asArray() : c ? [c] : [], S = t => cx.register(cx.flateStream(t)); node.set(N('Contents'), cx.obj([S('q\n'), ...list, S('\nQ\n' + ops.join('\n'))]));
}
function writeOutline(lib, tree, W) {
  const { PDFName } = PDFLib, N = s => PDFName.of(s), cx = lib.context; lib.catalog.delete(N('Outlines')); if (!tree.length) return; const count = t => t.reduce((a, x) => a + 1 + count(x.kids || []), 0), top = cx.nextRef();
  const lvl = (its, parent) => { const refs = its.map(() => cx.nextRef()); its.forEach((x, i) => { const d = { Title: W.str(x.t), Parent: parent }; if (i) d.Prev = refs[i - 1]; if (i < its.length - 1) d.Next = refs[i + 1]; const r = W.refs.get(x.page); if (r) d.Dest = [r, 'XYZ', null, x.y != null && cur() ? (() => { const p = [...app.docs].flatMap(q => q.st.pages).find(q => q.id === x.page); return p ? r4(M.pt(M.inv(p.T), [0, x.y])[1]) : null; })() : null, null]; if (x.kids?.length) { const k = lvl(x.kids, refs[i]); d.First = k[0]; d.Last = k[k.length - 1]; d.Count = count(x.kids); } cx.assign(refs[i], cx.obj(d)); }); return refs; };
  const r = lvl(tree, top); cx.assign(top, cx.obj({ Type: 'Outlines', First: r[0], Last: r[r.length - 1], Count: count(tree) })); lib.catalog.set(N('Outlines'), top);
}

/* ---- Leverans av filer ---- */
let _dl; const framed = window.self !== window.top;
if (window.claude?.use) window.claude.use('downloads').then(d => { _dl = d; bus.emit('dl'); }).catch(() => { });
async function deliver(data, name, type = 'application/pdf', handle) {
  const blob = new Blob([data], { type });
  if (handle) try { if (await handle.queryPermission?.({ mode: 'readwrite' }) !== 'granted' && await handle.requestPermission?.({ mode: 'readwrite' }) !== 'granted') throw new Error('nekad'); const w = await handle.createWritable(); await w.write(blob); await w.close(); return { handle, name: handle.name }; } catch (e) { console.warn(e); }
  if (!framed && window.showSaveFilePicker) try { const ext = name.slice(name.lastIndexOf('.')), hn = await showSaveFilePicker({ suggestedName: name, types: [{ description: ext.slice(1).toUpperCase(), accept: { [type.split(';')[0]]: [ext] } }] }), w = await hn.createWritable(); await w.write(blob); await w.close(); return { handle: hn, name: hn.name }; } catch (e) { if (e.name === 'AbortError') return null; }
  if (framed && window.claude?.use) { _dl ||= await window.claude.use('downloads').catch(() => null); if (_dl) try { await _dl.save({ filename: name, data: blob }); return { name }; } catch (e) { toast('Filen sparades inte.', { icon: 'alert' }); return null; } toast('Den här visningen tillåter inte nedladdning. Använd fristående filen.', { icon: 'alert' }); return null; }
  const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return { name };
}
const baseName = d => d.name.replace(/\.pdf$/i, '');
async function saveDoc(doc = cur(), { as = false } = {}) {
  if (!doc) return; endEdit(); if (doc.importing) await doc.importing; let redact = false; const red = [...doc.st.mk.values()].filter(m => m.type === 'redact').length;
  if (red) { const r = await dialog({ title: 'Verkställ maskering?', icon: 'c-redact', body: [h('p', `Dokumentet har ${red} maskerade ${red > 1 ? 'områden' : 'område'}. Så länge maskeringen bara är en markering finns texten under kvar i filen.`), h('p', 'När den verkställs görs de berörda sidorna om till bilder (200 dpi) och originalinnehållet tas bort för gott. Texten på de sidorna går sedan inte att söka i.')], actions: [{ t: 'Avbryt', v: 0 }, { t: 'Spara utan att verkställa', v: 1 }, { t: 'Verkställ och spara kopia', primary: true, v: 2 }] }); if (!r) return; if (r === 2) { redact = true; as = true; } }
  if (doc.sources[0].hasSig && !doc.sigOk) { const r = await dialog({ title: 'Filen är digitalt signerad', icon: 'signature', body: h('p', 'Om du sparar ändringar slutar den digitala signaturen att gälla. Spara gärna som en kopia.'), actions: [{ t: 'Avbryt', v: 0 }, { t: 'Spara som kopia', primary: true, v: 1 }] }); if (!r) return; doc.sigOk = true; as = true; }
  if (doc.sources[0].pw && !doc.pwOk) { doc.pwOk = true; toast('Kopian sparas utan lösenord. Sätt ett nytt under Exportera om det behövs.', { icon: 'lock' }); }
  const pr = progress('Sparar …'), st = doc.st; try { const bytes = await buildPdf(doc, { redact, pr: p => pr.set(p) }), r = await deliver(bytes, redact ? baseName(doc) + ' maskerad.pdf' : doc.name, 'application/pdf', as ? null : doc.handle); pr.done(); if (!r) return false; if (!redact) { doc.saved = st; if (r.handle) { doc.handle = r.handle; doc.name = r.name; } bus.emit('docs'); bus.emit('saved'); } toast(`${r.name} är sparad.`, { icon: 'check', kind: 'ok', ms: 2600 }); return true; } catch (e) { pr.done(); console.error(e); toast('Det gick inte att spara: ' + (e.message || e), { icon: 'alert', kind: 'bad', ms: 9000 }); return false; }
}

/* ---- Listor ---- */
const csvCell = v => /[;"\n]/.test(v = String(v ?? '')) ? '"' + v.replace(/"/g, '""') + '"' : /^[=+@\t]/.test(v) || (/^-/.test(v) && !/^-[\d\s,.]+$/.test(v)) ? "'" + v : v;
const toCsv = rows => '\ufeff' + rows.map(r => r.map(csvCell).join(';')).join('\r\n');
const num2 = (v, d = 2) => v == null ? '' : v.toFixed(d).replace('.', ',');
function markRows(doc, list) {
  const P = new Map(doc.st.pages.map((p, i) => [p.id, i])); return [['Sida', 'Typ', 'Ämne', 'Kommentar', 'Status', 'Avbockad', 'Författare', 'Skapad', 'Ändrad', 'Antal', 'Längd', 'Area', 'Volym', 'Enhet', 'Svar'], ...list.map(m => { const pg = doc.page(m.page), e = measure(m, pg, doc.st) || {}; return [P.get(m.page) + 1, typeName(m), m.subject, m.text || m.quote || '', STATUS[m.status]?.[0] || '', m.checked ? 'Ja' : '', m.author, fmtDate(m.created), fmtDate(m.modified), e.n ?? '', num2(e.len), num2(e.area), num2(e.vol), e.u && e.n == null && e.ang == null ? e.u : '', (m.replies || []).map(r => `${r.author}: ${r.text}`).join('\n')]; })];
}
const exportCsv = async list => { const d = cur(); if (!list.length) return toast('Det finns inga markeringar att exportera.'); if (await deliver(toCsv(markRows(d, list)), baseName(d) + ' markeringar.csv', 'text/csv;charset=utf-8')) toast('Listan är exporterad och öppnas direkt i Excel.', { icon: 'check', kind: 'ok' }); };

/* Granskningsrapport som PDF: en rad per markering med bildutsnitt */
async function exportReport(list) {
  const doc = cur(), pr = progress('Skapar rapport …'); try {
    const lib = await PDFLib.PDFDocument.create(), W = new Writer(lib), A = [595.28, 841.89], mg = 40, it = []; let y = 0, page = null, no = 0; const pagesOut = [];
    const T1 = (t, x, yy, fs, o = {}) => it.push({ t, x, y: yy, fs, w: textW(t, { fs, bo: o.bo, font: 'sans' }), font: 'sans', bo: o.bo, c: o.c || INK });
    const flush = async () => { if (!page) return; T1(`Sida ${no}`, A[0] - mg - 36, A[1] - 22, 8, { c: '#777384' }); T1(doc.name, mg, A[1] - 22, 8, { c: '#777384' }); const R = { fonts: {}, gs: {}, xo: {} }, out = []; await W.emit(it.splice(0), [1, 0, 0, -1, 0, A[1]], R, out); page.node.set(PDFLib.PDFName.of('Resources'), lib.context.obj({ Font: R.fonts, ExtGState: R.gs, XObject: R.xo })); page.node.set(PDFLib.PDFName.of('Contents'), lib.context.register(lib.context.flateStream(out.join('\n')))); };
    const np = async () => { await flush(); page = lib.addPage(A); no++; y = mg; }; await np(); T1('Granskningsrapport', mg, y + 22, 22, { bo: 1 }); T1(doc.name, mg, y + 42, 11, { c: '#4a4658' }); T1(`${list.length} markeringar, utskriven ${fmtDate(Date.now())} av ${author()}`, mg, y + 58, 9, { c: '#777384' }); y += 76;
    const by = {}; list.forEach(m => by[m.status] = (by[m.status] || 0) + 1); let x = mg; for (const k in by) { const t = `${STATUS[k]?.[0] || k}: ${by[k]}`; it.push({ d: Path.ellipse(x + 4, y - 3, 3.5, 3.5), f: STATUS[k]?.[1] || '#888888' }); T1(t, x + 12, y, 9); x += textW(t, { fs: 9, font: 'sans' }) + 30; } y += 16;
    let i = 0; for (const m of list) {
      const pg = doc.page(m.page), D = disp(m, pg, doc.st), e = measure(m, pg, doc.st), sq = Math.max(120, Math.max(D.bb.w, D.bb.h * 1.36) * 1.25), cw = Math.min(sq, pg.w), ch = Math.min(cw / 1.36, pg.h), cr = { x: clamp(D.bb.x + D.bb.w / 2 - cw / 2, 0, pg.w - cw), y: clamp(D.bb.y + D.bb.h / 2 - ch / 2, 0, pg.h - ch), w: cw, h: ch }, s = Math.min(5, 520 / cw), c = await rasterPage(doc, pg, s, { x: cr.x * s, y: cr.y * s, w: cr.w * s, h: cr.h * s });
      const tx = mg + 190, tw = A[0] - mg - tx, body = [m.text || (m.quote ? `”${m.quote}”` : ''), ...(m.replies || []).map(r => `${r.author}: ${r.text}`)].filter(Boolean).flatMap(t => wrapText(t, { fs: 9.5, font: 'sans' }, tw)), hh = Math.max(130, 50 + body.length * 12.5) + 14; if (y + Math.min(hh, 600) > A[1] - 50) await np();
      it.push({ d: Path.poly([[mg, y], [A[0] - mg, y]]), s: '#dcd9e4', w: .7 }, { img: c.toDataURL('image/jpeg', .85), x: mg, y: y + 9, w: 172, h: 172 / 1.36 }, { d: Path.rect(mg, y + 9, 172, 172 / 1.36), s: '#c9c5d4', w: .6 });
      T1(`${++i}. ${m.subject || typeName(m)}`, tx, y + 19, 11, { bo: 1 }); T1(`Sida ${doc.pageNo(m.page)}, ${m.author}, ${fmtDate(m.modified)}`, tx, y + 32, 8.5, { c: '#777384' }); it.push({ d: Path.ellipse(tx + 3.5, y + 42, 3, 3), f: STATUS[m.status]?.[1] || '#888888' }); T1((STATUS[m.status]?.[0] || '') + (e ? '   ' + e.label.replace('\n', '  ') : ''), tx + 11, y + 45, 9); let yy = y + 61; for (const b of body) { if (yy > A[1] - 44) { await np(); yy = y + 14; } T1(b, tx, yy, 9.5); yy += 12.5; } y = Math.max(y + hh, yy + 6); pr.set(i / list.length);
    }
    await flush(); const b = await lib.save({ updateFieldAppearances: false }); pr.done(); if (await deliver(b, baseName(doc) + ' granskningsrapport.pdf')) toast('Rapporten är sparad.', { icon: 'check', kind: 'ok' });
  } catch (e) { pr.done(); console.error(e); toast('Rapporten kunde inte skapas: ' + e.message, { icon: 'alert', kind: 'bad' }); }
}

/* Utskrift i den fristående versionen */
async function printDoc() {
  const d = cur(); if (!d) return; if (framed) return toast('Utskrift fungerar i den fristående filen. Här kan du exportera en platt PDF och skriva ut den.', { icon: 'printer' });
  const pr = progress('Förbereder utskrift …'), box = $('#print'); box.replaceChildren(); let i = 0; for (const pg of d.st.pages) { const c = await rasterPage(d, pg, Math.min(150 / 72, 5000 / Math.max(pg.w, pg.h))); const im = h('img', { src: c.toDataURL('image/jpeg', .92), alt: '' }); await im.decode(); box.append(h('div.pp' + (pg.w > pg.h ? '.land' : ''), im)); pr.set(++i / d.st.pages.length); } pr.done(); print(); setTimeout(() => box.replaceChildren(), 2000);
}

/* Bildmarkeringar i filer som sparats härifrån läses tillbaka som flyttbara bilder */
async function apImage(lib, d) {
  const { PDFName, PDFDict, PDFStream, PDFRawStream } = PDFLib, N = s => PDFName.of(s); try { let f = d.lookup(N('AP')).lookup(N('N')), x = f.dict.lookup(N('Resources')).lookup(N('XObject')); if (x.has(N('Fm'))) x = x.lookup(N('Fm')).dict.lookup(N('Resources')).lookup(N('XObject')); const im = x.lookup(x.keys()[0]), fl = String(im.dict.lookup(N('Filter'))), w = im.dict.lookup(N('Width')).asNumber(), hh = im.dict.lookup(N('Height')).asNumber();
    if (/DCT/.test(fl)) { let s = 'data:image/jpeg;base64,', u = im.contents; return s + btoa(latin(u)); }
    const px = PDFLib.decodePDFRawStream(im).decode(), sm = im.dict.lookup(N('SMask')), al = sm ? PDFLib.decodePDFRawStream(sm).decode() : null, c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'), I = g.createImageData(w, hh), n = px.length >= w * hh * 3 ? 3 : 1; for (let i = 0; i < w * hh; i++) { I.data[i * 4] = px[i * n]; I.data[i * 4 + 1] = px[i * n + (n > 1 ? 1 : 0)]; I.data[i * 4 + 2] = px[i * n + (n > 1 ? 2 : 0)]; I.data[i * 4 + 3] = al ? al[i] : 255; } g.putImageData(I, 0, 0); return c.toDataURL('image/png'); } catch (e) { console.warn(e); return null; }
}
