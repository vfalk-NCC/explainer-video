'use strict';
/* Geometri och visningslistor. Samma lista ritas som SVG på skärmen och som vektorer i den sparade PDF:en. */
const M = {
  id: [1, 0, 0, 1, 0, 0],
  mul: (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]],
  inv: m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; },
  pt: (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]],
  rot: (deg, cx, cy) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]; },
  /* sidvridning i appen: grundläge → vriden visning */
  page: (r, w, h) => r === 90 ? [0, 1, -1, 0, h, 0] : r === 180 ? [-1, 0, 0, -1, w, h] : r === 270 ? [0, -1, 1, 0, 0, w] : [1, 0, 0, 1, 0, 0]
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const polyLen = (p, closed) => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return closed && p.length > 2 ? s + dist(p[p.length - 1], p[0]) : s; };
const polyArea = p => { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const bboxPts = p => { let a = 1 / 0, b = 1 / 0, c = -1 / 0, d = -1 / 0; for (const q of p) { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; } return { x: a, y: b, w: c - a, h: d - b }; };
const boxPts = b => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
const boxOf = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) });
const inBox = (p, b, t = 0) => p[0] >= b.x - t && p[0] <= b.x + b.w + t && p[1] >= b.y - t && p[1] <= b.y + b.h + t;
const boxHit = (a, b) => a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y;
const boxIn = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const boxUnion = bs => bboxPts(bs.flatMap(b => [[b.x, b.y], [b.x + b.w, b.y + b.h]]));
const grow = (b, t) => ({ x: b.x - t, y: b.y - t, w: b.w + 2 * t, h: b.h + 2 * t });
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; const t = l ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function inPoly(p, q) { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; }
function centroid(p) { const A = polyArea(p); if (Math.abs(A) < 1e-6) { const b = bboxPts(p); return [b.x + b.w / 2, b.y + b.h / 2]; } let x = 0, y = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n], c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return [x / (6 * A), y / (6 * A)]; }

const K = .5522847498;
const Path = {
  poly: (p, closed) => { const d = p.map((q, i) => [i ? 'L' : 'M', q[0], q[1]]); if (closed) d.push(['Z']); return d; },
  rect: (x, y, w, h, r = 0) => {
    r = Math.min(r, w / 2, h / 2);
    if (!(r > 0)) return Path.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
    const k = r * (1 - K);
    return [['M', x + r, y], ['L', x + w - r, y], ['C', x + w - k, y, x + w, y + k, x + w, y + r], ['L', x + w, y + h - r], ['C', x + w, y + h - k, x + w - k, y + h, x + w - r, y + h], ['L', x + r, y + h], ['C', x + k, y + h, x, y + h - k, x, y + h - r], ['L', x, y + r], ['C', x, y + k, x + k, y, x + r, y], ['Z']];
  },
  ellipse: (cx, cy, rx, ry) => [['M', cx + rx, cy], ['C', cx + rx, cy + ry * K, cx + rx * K, cy + ry, cx, cy + ry], ['C', cx - rx * K, cy + ry, cx - rx, cy + ry * K, cx - rx, cy], ['C', cx - rx, cy - ry * K, cx - rx * K, cy - ry, cx, cy - ry], ['C', cx + rx * K, cy - ry, cx + rx, cy - ry * K, cx + rx, cy], ['Z']],
  arc: (cx, cy, r, a0, a1) => {
    const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2))), s = (a1 - a0) / n, k = 4 / 3 * Math.tan(s / 4) * r, d = [['M', cx + r * Math.cos(a0), cy + r * Math.sin(a0)]];
    for (let i = 0; i < n; i++) { const a = a0 + i * s, b = a + s; d.push(['C', cx + r * Math.cos(a) - k * Math.sin(a), cy + r * Math.sin(a) + k * Math.cos(a), cx + r * Math.cos(b) + k * Math.sin(b), cy + r * Math.sin(b) - k * Math.cos(b), cx + r * Math.cos(b), cy + r * Math.sin(b)]); }
    return d;
  },
  cloud: (pts, r = 9) => {
    if (polyArea(pts) < 0) pts = [...pts].reverse();
    const d = [['M', ...pts[0]]];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], L = dist(a, b); if (L < .01) return;
      const n = Math.max(1, Math.round(L / (r * 1.7))), c = L / n, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = uy, ny = -ux;
      for (let j = 0; j < n; j++) {
        const p = [a[0] + ux * c * j, a[1] + uy * c * j], q = [p[0] + ux * c, p[1] + uy * c];
        d.push(['C', p[0] - ux * c * .1 + nx * c * .62, p[1] - uy * c * .1 + ny * c * .62, q[0] + ux * c * .1 + nx * c * .62, q[1] + uy * c * .1 + ny * c * .62, q[0], q[1]]);
      }
    });
    d.push(['Z']); return d;
  },
  /* mjuk kurva genom punkter (frihand) */
  smooth: p => {
    if (p.length < 3) return Path.poly(p.length === 1 ? [p[0], [p[0][0] + .01, p[0][1]]] : p);
    const d = [['M', ...p[0]]];
    for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d.push(['C', b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]]); }
    return d;
  },
  squiggle: (x, y, w, s) => { const p = []; for (let i = 0; i * s <= w; i++) p.push([x + i * s, y + (i % 2 ? -s * .6 : 0)]); return Path.poly(p); }
};

/* ---- Text ---- */
const FONTS = { sans: "'RP Sans','RP Symbol',Arial,Helvetica,sans-serif", serif: "'Times New Roman',Tinos,'Liberation Serif',Times,'RP Symbol',serif", mono: "'Courier New',Cousine,'Liberation Mono',Courier,'RP Symbol',monospace" };
const FONTNAME = { sans: 'Sans', serif: 'Serif', mono: 'Skrivmaskin' };
const _mc = document.createElement('canvas').getContext('2d');
const _mw = new Map();
function textW(t, s) {
  const key = (s.i ? 'i' : '') + (s.bo ? 'b' : '') + s.font + '|' + t;
  let w = _mw.get(key);
  if (w === undefined) { _mc.font = `${s.i ? 'italic ' : ''}${s.bo ? 'bold ' : ''}100px ${FONTS[s.font] || FONTS.sans}`; w = _mc.measureText(t).width / 100; if (_mw.size > 20000) _mw.clear(); _mw.set(key, w); }
  return w * s.fs;
}
const LH = 1.22;
function wrapText(text, s, maxW) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (let word of para.split(/(?<=\s)/)) {
      if (line && textW((line + word).trimEnd(), s) > maxW) { out.push(line.trimEnd()); line = ''; }
      while (textW(word.trimEnd(), s) > maxW && word.length > 1) { let n = word.length - 1; while (n > 1 && textW(word.slice(0, n), s) > maxW) n--; out.push(word.slice(0, n)); word = word.slice(n); }
      line += word;
    }
    out.push(line.trimEnd());
  }
  return out;
}
const padOf = s => 3 + (s.fs || 11) * .2;
function textItems(b, text, s, valign) {
  const lines = wrapText(text, s, Math.max(4, b.w - 2 * padOf(s))), lh = s.fs * LH;
  let y = b.y + padOf(s) + s.fs * .93; if (valign) y = b.y + (b.h - lines.length * lh) / 2 + s.fs * .93;
  return lines.map((t, i) => { const w = textW(t, s); return { t, x: s.al === 'c' ? b.x + (b.w - w) / 2 : s.al === 'r' ? b.x + b.w - padOf(s) - w : b.x + padOf(s), y: y + i * lh, w, fs: s.fs, font: s.font || 'sans', bo: s.bo, i: s.i, c: s.tc || s.stroke }; });
}
const textH = (text, s, w) => wrapText(text, s, Math.max(4, w - 2 * padOf(s))).length * s.fs * LH + 2 * padOf(s);

/* ---- Linjeslut ---- */
const LE = { none: 'Inget', open: 'Öppen pil', closed: 'Fylld pil', circle: 'Cirkel', square: 'Kvadrat', diamond: 'Romb', slash: 'Snedstreck', butt: 'Tvärstreck' };
function lineEnd(kind, p, from, s) {
  if (!kind || kind === 'none') return null;
  const w = s.w || 1, z = 5 + w * 2.6, a = Math.atan2(p[1] - from[1], p[0] - from[0]), at = (d, o) => [p[0] + Math.cos(a) * d - Math.sin(a) * o, p[1] + Math.sin(a) * d + Math.cos(a) * o];
  const S = { s: s.stroke, w, join: 'miter' };
  switch (kind) {
    case 'open': return { ...S, d: Path.poly([at(-z * 1.25, -z * .62), p, at(-z * 1.25, z * .62)]) };
    case 'closed': return { ...S, w: w * .5, f: s.stroke, d: Path.poly([at(-z * 1.4, -z * .52), p, at(-z * 1.4, z * .52)], true) };
    case 'circle': return { ...S, w: w * .5, f: s.stroke, d: Path.ellipse(p[0], p[1], z * .36, z * .36) };
    case 'square': return { ...S, w: w * .5, f: s.stroke, d: Path.poly([at(-z * .34, -z * .34), at(z * .34, -z * .34), at(z * .34, z * .34), at(-z * .34, z * .34)], true) };
    case 'diamond': return { ...S, w: w * .5, f: s.stroke, d: Path.poly([at(-z * .5, 0), at(0, -z * .5), at(z * .5, 0), at(0, z * .5)], true) };
    case 'slash': return { ...S, d: Path.poly([at(-z * .45, -z * .45), at(z * .45, z * .45)]) };
    case 'butt': return { ...S, d: Path.poly([at(0, -z * .6), at(0, z * .6)]) };
  }
}
/* kortar linjen så att spetsen inte göms av tjockleken */
const shorten = (p, q, k, w) => { if (k !== 'closed') return p; const L = dist(p, q), z = Math.min(L * .8, (5 + w * 2.6) * 1.1); return L ? [p[0] + (q[0] - p[0]) * z / L, p[1] + (q[1] - p[1]) * z / L] : p; };
const DASH = { solid: null, dash: [4, 2.5], dot: [.1, 2.2], dashdot: [5, 2, .1, 2], long: [9, 3] };
const dashOf = s => { const d = DASH[s.dash]; return d ? d.map(v => v * Math.max(1, s.w)) : null; };
function lineItems(pts, s, closed) {
  const n = pts.length, p = pts.map(q => q); if (n < 2) return [];
  if (!closed) { p[0] = shorten(pts[0], pts[1], s.ls, s.w); p[n - 1] = shorten(pts[n - 1], pts[n - 2], s.le, s.w); }
  const it = [{ d: Path.poly(p, closed), s: s.stroke, w: s.w, dash: dashOf(s), f: closed ? s.fill : null }];
  if (!closed) it.push(lineEnd(s.ls, pts[0], pts[1], s), lineEnd(s.le, pts[n - 1], pts[n - 2], s));
  return it.filter(Boolean);
}
/* Skraffering */
const HATCH = { none: 'Ingen', diag: 'Diagonal', diag2: 'Diagonal bak', cross: 'Kryss', horiz: 'Vågrät', vert: 'Lodrät', brick: 'Tegel' };
function hatchItem(d, s, b) {
  if (!s.hatch || s.hatch === 'none') return null;
  const g = Math.max(7, Math.max(b.w, b.h) / 400), L = [], W = b.w, H = b.h, x0 = b.x, y0 = b.y, add = (a, c) => L.push(['M', ...a], ['L', ...c]);
  if (s.hatch === 'diag' || s.hatch === 'cross') for (let t = 0; t < W + H; t += g) add([x0 + t, y0], [x0 + t - H, y0 + H]);
  if (s.hatch === 'diag2' || s.hatch === 'cross') for (let t = -H; t < W; t += g) add([x0 + t, y0], [x0 + t + H, y0 + H]);
  if (s.hatch === 'horiz' || s.hatch === 'brick') for (let t = 0; t < H; t += g) add([x0, y0 + t], [x0 + W, y0 + t]);
  if (s.hatch === 'vert') for (let t = 0; t < W; t += g) add([x0 + t, y0], [x0 + t, y0 + H]);
  if (s.hatch === 'brick') for (let j = 0, t = 0; t < H; t += g, j++) for (let u = j % 2 ? 0 : g; u < W; u += 2 * g) add([x0 + u, y0 + t], [x0 + u, y0 + t + g]);
  return { clip: d, items: [{ d: L, s: s.stroke, w: Math.min(.8, s.w || .8) }] };
}

/* ---- Callout-ledare ---- */
function leaderPath(b, L) {
  const c = [b.x + b.w / 2, b.y + b.h / 2], ref = L.knee || L.tip;
  const dx = ref[0] < b.x ? ref[0] - b.x : ref[0] > b.x + b.w ? ref[0] - b.x - b.w : 0;
  const dy = ref[1] < b.y ? ref[1] - b.y : ref[1] > b.y + b.h ? ref[1] - b.y - b.h : 0;
  let at, kn; const o = Math.min(16, Math.max(Math.abs(dx), Math.abs(dy)) * .5);
  if (Math.abs(dx) >= Math.abs(dy) * .6 && dx) { const s = Math.sign(dx); at = [s < 0 ? b.x : b.x + b.w, c[1]]; kn = [at[0] + s * o, at[1]]; }
  else if (dy) { const s = Math.sign(dy); at = [c[0], s < 0 ? b.y : b.y + b.h]; kn = [at[0], at[1] + s * o]; }
  else return [L.tip, c];
  return [L.tip, L.knee || kn, at];
}
const nearBox = (b, p) => [clamp(p[0], b.x, b.x + b.w), clamp(p[1], b.y, b.y + b.h)];
/* skärning mellan rutans kant och strålen mot p */
function boxEdge(b, p) { const c = [b.x + b.w / 2, b.y + b.h / 2], dx = p[0] - c[0], dy = p[1] - c[1]; if (!dx && !dy) return c; const k = Math.min(dx ? b.w / 2 / Math.abs(dx) : 1 / 0, dy ? b.h / 2 / Math.abs(dy) : 1 / 0); return [c[0] + dx * k, c[1] + dy * k]; }

/* ---- Mått ---- */
const MEASURE = new Set(['len', 'plen', 'area', 'angle', 'radius', 'count']);
function scaleFor(m, pg, st) {
  if (m.sc) return m.sc;
  const p = m.pts?.[0];
  if (p && pg?.vps) for (const v of pg.vps) if (inBox(p, v.b)) return v.sc;
  return pg?.scale || st?.scale || null;
}
function measure(m, pg, st) {
  if (!MEASURE.has(m.type)) return null;
  const real = scaleFor(m, pg, st), sc = real || { r: 1, u: 'mm', d: 1 }, L = v => v * PT_MM * sc.r / UNITS[sc.u], A = v => areaVal(v, sc), o = { sc, scaled: !!real, u: sc.u };
  switch (m.type) {
    case 'len': o.len = L(dist(m.pts[0], m.pts[1])); o.label = `${fmt(o.len, sc.d)} ${sc.u}`; break;
    case 'plen': o.len = L(polyLen(m.pts)); o.label = `${fmt(o.len, sc.d)} ${sc.u}`; break;
    case 'area': {
      let a = Math.abs(polyArea(m.pts)); for (const q of m.holes || []) a -= Math.abs(polyArea(q));
      o.area = A(Math.max(0, a)); o.len = L(polyLen(m.pts, true)); o.label = `${fmt(o.area, sc.d)} ${sc.u}²`;
      if (m.depth) { o.vol = o.area * m.depth; o.label += `\n${fmt(o.vol, sc.d)} ${sc.u}³`; } break;
    }
    case 'angle': { if (m.pts.length < 3) { o.label = ''; break; } const [a, v, b] = m.pts; let t = Math.abs(Math.atan2(a[1] - v[1], a[0] - v[0]) - Math.atan2(b[1] - v[1], b[0] - v[0])) * 180 / Math.PI; if (t > 180) t = 360 - t; o.ang = t; o.label = fmt(t, 1) + '°'; break; }
    case 'radius': { const r = L(dist(m.pts[0], m.pts[1])); o.len = r; o.area = Math.PI * r * r; o.label = m.dia ? `Ø ${fmt(2 * r, sc.d)} ${sc.u}` : `R ${fmt(r, sc.d)} ${sc.u}`; break; }
    case 'count': o.n = m.pts.length; o.label = `${o.n} st`; break;
  }
  return o;
}
function plate(c, label, s, ang = 0) {
  const ls = label.split('\n'), ts = { ...s, font: 'sans' }, w = Math.max(...ls.map(t => textW(t, ts))) + 6, lh = s.fs * LH, h2 = ls.length * lh + 2;
  const items = [{ d: Path.rect(c[0] - w / 2, c[1] - h2 / 2, w, h2, 2), f: '#ffffff', op: .86 }, ...ls.map((t, i) => ({ t, x: c[0] - textW(t, ts) / 2, y: c[1] - h2 / 2 + 1 + s.fs * .93 + i * lh, w: textW(t, ts), fs: s.fs, font: 'sans', bo: s.bo, i: s.i, c: s.tc || s.stroke }))];
  return ang ? { g: M.rot(ang, c[0], c[1]), items } : { g: M.id, items };
}
const upright = a => { a = a * 180 / Math.PI; while (a > 90) a -= 180; while (a <= -90) a += 180; return a; };

/* ---- Visningslista per markering ---- */
const SYMS = { dot: 'Punkt', num: 'Numrerad', check: 'Bock', cross: 'Kryss', square: 'Kvadrat', tri: 'Triangel' };
function buildItems(m, pg, st) {
  const s = m.s, b = m.b, it = [], push = (...a) => a.forEach(x => x && it.push(x));
  const shape = (d, bb) => { push({ d, f: s.fill, s: null }); push(hatchItem(d, s, bb)); push({ d, s: s.stroke, w: s.w, dash: dashOf(s) }); };
  switch (m.type) {
    case 'rect': shape(Path.rect(b.x, b.y, b.w, b.h, m.r || 0), b); break;
    case 'ellipse': shape(Path.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2), b); break;
    case 'polygon': shape(Path.poly(m.pts, true), bboxPts(m.pts)); break;
    case 'cloud': if (m.pts.length > 2) shape(Path.cloud(m.pts, m.cr || 9), bboxPts(m.pts)); else push(...lineItems(m.pts, { ...s, ls: 0, le: 0 })); break;
    case 'line': case 'polyline': push(...lineItems(m.pts, s)); break;
    case 'ink': for (const k of m.strokes) push({ d: Path.smooth(k), s: s.stroke, w: s.w, dash: dashOf(s), cap: 'round', join: 'round' }); break;
    case 'marker': for (const k of m.strokes) push({ d: Path.smooth(k), s: s.stroke, w: s.w, cap: m.flat ? 'butt' : 'round', join: 'round' }); break;
    case 'hl': for (const q of m.quads) {
      if (m.kind === 'highlight') push({ d: Path.rect(q.x, q.y, q.w, q.h, Math.min(2, q.h * .12)), f: s.stroke });
      else if (m.kind === 'underline') push({ d: Path.poly([[q.x, q.y + q.h * .93], [q.x + q.w, q.y + q.h * .93]]), s: s.stroke, w: Math.max(.8, q.h * .07) });
      else if (m.kind === 'strike') push({ d: Path.poly([[q.x, q.y + q.h * .56], [q.x + q.w, q.y + q.h * .56]]), s: s.stroke, w: Math.max(.8, q.h * .07) });
      else push({ d: Path.squiggle(q.x, q.y + q.h * .97, q.w, Math.max(1.6, q.h * .14)), s: s.stroke, w: Math.max(.6, q.h * .05) });
    } break;
    case 'text': case 'callout': {
      if (m.cloud) push({ d: Path.cloud(m.cloud, m.cr || 9), s: s.stroke, w: s.w, dash: dashOf(s) });
      for (const L of leadersOf(m)) push(...lineItems(leaderPath(b, L), { ...s, ls: m.cloud && L.auto ? 'none' : s.ls ?? 'closed', le: 'none', fill: null }));
      if (s.fill || (s.stroke && s.w)) push({ d: Path.rect(b.x, b.y, b.w, b.h, m.r ?? 2), f: s.fill, s: s.w ? s.stroke : null, w: s.w, dash: dashOf(s) });
      push(...textItems(b, m.text, s)); break;
    }
    case 'note': {
      const x = b.x, y = b.y, w = b.w, q = w * .26;
      push({ d: [['M', x + 2, y], ['L', x + w - 2, y], ['C', x + w - 1, y, x + w, y + 1, x + w, y + 2], ['L', x + w, y + w - q], ['L', x + w - q, y + w], ['L', x + 2, y + w], ['C', x + 1, y + w, x, y + w - 1, x, y + w - 2], ['L', x, y + 2], ['C', x, y + 1, x + 1, y, x + 2, y], ['Z']], f: s.fill || '#FFD43B', s: '#00000055', w: .6 },
        { d: Path.poly([[x + w - q, y + w], [x + w - q, y + w - q], [x + w, y + w - q]], true), f: '#ffffff', op: .55 },
        ...[.27, .46, .65].map((k, i) => ({ d: Path.poly([[x + w * .2, y + w * k], [x + w * (i === 2 ? .56 : .8), y + w * k]]), s: '#3b3000', w: w * .06, cap: 'round' }))); break;
    }
    case 'stamp': {
      const L = m.lines, big = m.fs1 || 1, r = 4, ink = s.stroke;
      push({ d: Path.rect(b.x, b.y, b.w, b.h, r), f: s.fill, s: ink, w: s.w }, { d: Path.rect(b.x + 3, b.y + 3, b.w - 6, b.h - 6, r * .6), s: ink, w: s.w * .4 });
      const sub = L.slice(1).filter(Boolean), H = b.h - 10, h1 = sub.length ? H * .58 : H * .8, fit = (t, hh, bo) => { const w1 = textW(t, { fs: 1, bo, font: 'sans' }); return Math.min(hh * .82, (b.w - 16) / Math.max(.01, w1)); };
      const f1 = fit(L[0], h1, true) * big, put = (t, fs, cy, bo) => push({ t, x: b.x + (b.w - textW(t, { fs, bo, font: 'sans' })) / 2, y: cy + fs * .36, w: textW(t, { fs, bo, font: 'sans' }), fs, font: 'sans', bo, c: ink });
      put(L[0], f1, b.y + 5 + h1 / 2, true);
      sub.forEach((t, i) => { const hh = (H - h1) / sub.length; put(t, fit(t, hh, false), b.y + 5 + h1 + hh * (i + .5), false); }); break;
    }
    case 'image': push({ img: m.src, ...b }); break;
    case 'link': push({ d: Path.rect(b.x, b.y, b.w, b.h, 2), f: s.stroke, op: .1 }, { d: Path.rect(b.x, b.y, b.w, b.h, 2), s: s.stroke, w: s.w, dash: [3, 2] }); break;
    case 'redact': push({ d: Path.rect(b.x, b.y, b.w, b.h), f: '#000000' }); if (m.text) push(...textItems(b, m.text, { fs: Math.min(12, b.h * .7), font: 'sans', tc: '#ffffff', al: 'c' }, true)); break;
    case 'raw': break;
    case 'len': {
      const [a, c] = m.pts, L = dist(a, c); if (L < .1) break;
      const nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L, o = m.off || 0, A = [a[0] + nx * o, a[1] + ny * o], C = [c[0] + nx * o, c[1] + ny * o], e = o ? Math.sign(o) * 4 : 0;
      if (o) push({ d: [['M', ...a], ['L', A[0] + nx * e, A[1] + ny * e], ['M', ...c], ['L', C[0] + nx * e, C[1] + ny * e]], s: s.stroke, w: Math.min(s.w, .8) });
      push(...lineItems([A, C], { ...s, ls: s.ls || 'closed', le: s.le || 'closed' }));
      const lab = measure(m, pg, st).label, ang = upright(Math.atan2(C[1] - A[1], C[0] - A[0])), k = ang * Math.PI / 180, up = L > textW(lab, s) + 26 ? 0 : s.fs * .95; push(plate([mid(A, C)[0] + Math.sin(k) * up, mid(A, C)[1] - Math.cos(k) * up], lab, s, ang)); break;
    }
    case 'plen': { push(...lineItems(m.pts, s)); if (m.pts.length > 1) { const i = Math.floor((m.pts.length - 1) / 2), c = mid(m.pts[i], m.pts[i + 1]); push(plate([c[0] + (m.lo?.[0] || 0), c[1] + (m.lo?.[1] || 0)], measure(m, pg, st).label, s)); } break; }
    case 'area': {
      if (m.pts.length < 3) { push(...lineItems(m.pts, { ...s, ls: 0, le: 0 })); break; }
      const d = [...Path.poly(m.pts, true), ...(m.holes || []).flatMap(q => Path.poly(q, true))]; push({ d, f: s.fill, fop: s.fop, eo: 1 }, hatchItem(d, s, bboxPts(m.pts)), { d, s: s.stroke, w: s.w, dash: dashOf(s) });
      const c = centroid(m.pts), me = measure(m, pg, st); push(plate([c[0] + (m.lo?.[0] || 0), c[1] + (m.lo?.[1] || 0)], (m.name ? m.name + '\n' : '') + me.label, s)); break;
    }
    case 'angle': {
      push(...lineItems(m.pts, { ...s, ls: 0, le: 0 })); if (m.pts.length < 3) break;
      const [a, v, c] = m.pts, a0 = Math.atan2(a[1] - v[1], a[0] - v[0]); let a1 = Math.atan2(c[1] - v[1], c[0] - v[0]), dd = a1 - a0; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI;
      const r = Math.min(dist(a, v), dist(c, v)) * .4, am = a0 + dd / 2; push({ d: Path.arc(v[0], v[1], r, a0, a0 + dd), s: s.stroke, w: s.w }, plate([v[0] + Math.cos(am) * (r + s.fs * 1.5), v[1] + Math.sin(am) * (r + s.fs * 1.3)], measure(m, pg, st).label, s)); break;
    }
    case 'radius': {
      const [c, e] = m.pts, r = dist(c, e), d = Path.ellipse(c[0], c[1], r, r); push({ d, f: s.fill, fop: s.fop }, { d, s: s.stroke, w: s.w, dash: dashOf(s) });
      const o = [2 * c[0] - e[0], 2 * c[1] - e[1]]; push(...lineItems([m.dia ? o : c, e], { ...s, ls: m.dia ? 'closed' : 'circle', le: 'closed' })); if (r > 1) push(plate(m.dia ? c : mid(c, e), measure(m, pg, st).label, s, upright(Math.atan2(e[1] - c[1], e[0] - c[0])))); break;
    }
    case 'count': m.pts.forEach((p, i) => {
      const z = (m.size || 14) / 2, W = Math.max(1.2, z * .22);
      if (m.sym === 'check') push({ d: Path.poly([[p[0] - z * .8, p[1]], [p[0] - z * .2, p[1] + z * .65], [p[0] + z * .85, p[1] - z * .7]]), s: s.stroke, w: W * 1.5, cap: 'round', join: 'round' });
      else if (m.sym === 'cross') push({ d: [['M', p[0] - z * .7, p[1] - z * .7], ['L', p[0] + z * .7, p[1] + z * .7], ['M', p[0] + z * .7, p[1] - z * .7], ['L', p[0] - z * .7, p[1] + z * .7]], s: s.stroke, w: W * 1.5, cap: 'round' });
      else if (m.sym === 'square') push({ d: Path.rect(p[0] - z * .8, p[1] - z * .8, z * 1.6, z * 1.6, 1), s: s.stroke, w: W, f: s.stroke, fop: .3 });
      else if (m.sym === 'tri') push({ d: Path.poly([[p[0], p[1] - z], [p[0] + z * .9, p[1] + z * .7], [p[0] - z * .9, p[1] + z * .7]], true), s: s.stroke, w: W, f: s.stroke, fop: .3 });
      else { push({ d: Path.ellipse(p[0], p[1], z, z), f: s.stroke, s: '#ffffff', w: W * .6 }); if (m.sym === 'num') { const t = String(i + 1), fs = z * (t.length > 2 ? .85 : 1.15); push({ t, x: p[0] - textW(t, { fs, bo: 1, font: 'sans' }) / 2, y: p[1] + fs * .36, w: textW(t, { fs, bo: 1, font: 'sans' }), fs, font: 'sans', bo: 1, c: '#ffffff' }); } }
    }); break;
  }
  if (m.rot && b) return [{ g: M.rot(m.rot, b.x + b.w / 2, b.y + b.h / 2), items: it }];
  return it;
}
const leadersOf = m => {
  if (m.type !== 'callout') return [];
  const L = m.leaders || [];
  if (!m.cloud) return L;
  const cb = grow(bboxPts(m.cloud), 5), e = nearBox(cb, [m.b.x + m.b.w / 2, m.b.y + m.b.h / 2]);
  return [{ tip: e, auto: 1, knee: m.cknee }, ...L];
};

/* Cache: markeringar är oföränderliga objekt, så identitet räcker som nyckel */
const _disp = new WeakMap();
function disp(m, pg, st) {
  const sk = MEASURE.has(m.type) ? JSON.stringify(scaleFor(m, pg, st)) : 0;
  let c = _disp.get(m);
  if (!c || c.sk !== sk) { const items = buildItems(m, pg, st); c = { sk, items, bb: m.type === 'raw' ? m.b : itemsBox(items) || m.b || { x: 0, y: 0, w: 0, h: 0 } }; _disp.set(m, c); }
  return c;
}
function eachItem(items, f, mat = M.id) { for (const i of items) { if (i.items) eachItem(i.items, f, i.g ? M.mul(mat, i.g) : mat); else f(i, mat); } }
function itemsBox(items) {
  let a = 1 / 0, b = 1 / 0, c = -1 / 0, d = -1 / 0; const add = (p, t) => { if (p[0] - t < a) a = p[0] - t; if (p[1] - t < b) b = p[1] - t; if (p[0] + t > c) c = p[0] + t; if (p[1] + t > d) d = p[1] + t; };
  const walk = (its, mat) => { for (const i of its) { if (i.clip) { for (const k of i.clip) for (let j = 1; j < k.length; j += 2) add(M.pt(mat, [k[j], k[j + 1]]), 0); continue; } if (i.items) { walk(i.items, i.g ? M.mul(mat, i.g) : mat); continue; } if (i.d) { const t = i.s ? (i.w || 0) / 2 : 0; for (const k of i.d) for (let j = 1; j < k.length; j += 2) add(M.pt(mat, [k[j], k[j + 1]]), t); } else if (i.t != null) { for (const p of [[i.x, i.y - i.fs * .95], [i.x + i.w, i.y - i.fs * .95], [i.x, i.y + i.fs * .25], [i.x + i.w, i.y + i.fs * .25]]) add(M.pt(mat, p), 0); } else if (i.img) for (const p of boxPts(i)) add(M.pt(mat, p), 0); } };
  walk(items, M.id); return a === 1 / 0 ? null : { x: a, y: b, w: c - a, h: d - b };
}

/* ---- SVG ---- */
const n2 = v => Math.round(v * 100) / 100;
const dStr = d => d.map(k => k[0] + k.slice(1).map(n2).join(' ')).join('');
let _clip = 0;
function toSvg(items) {
  return items.map(i => {
    if (i.clip) { const id = 'cl' + (++_clip); return `<clipPath id="${id}"><path clip-rule="evenodd" d="${dStr(i.clip)}"/></clipPath><g clip-path="url(#${id})">${toSvg(i.items)}</g>`; }
    if (i.items) return `<g transform="matrix(${i.g.map(v => +v.toFixed(5)).join(' ')})">${toSvg(i.items)}</g>`;
    const op = i.op != null ? ` opacity="${i.op}"` : '';
    if (i.d) return `<path d="${dStr(i.d)}" fill="${i.f || 'none'}"${i.fop != null ? ` fill-opacity="${i.fop}"` : ''}${i.eo ? ' fill-rule="evenodd"' : ''}${i.s && i.w ? ` stroke="${i.s}" stroke-width="${n2(i.w)}" stroke-linecap="${i.cap || (i.dash ? 'round' : 'butt')}" stroke-linejoin="${i.join || 'round'}"${i.dash ? ` stroke-dasharray="${i.dash.map(n2)}"` : ''}` : ''}${op}/>`;
    if (i.t != null) return i.t === '' ? '' : `<text x="${n2(i.x)}" y="${n2(i.y)}" font-size="${n2(i.fs)}" font-family="${esc(FONTS[i.font])}"${i.bo ? ' font-weight="bold"' : ''}${i.i ? ' font-style="italic"' : ''} fill="${i.c}"${op} xml:space="preserve">${esc(i.t)}</text>`;
    if (i.img) return `<image href="${esc(i.img)}" x="${n2(i.x)}" y="${n2(i.y)}" width="${n2(i.w)}" height="${n2(i.h)}" preserveAspectRatio="none"/>`;
    return '';
  }).join('');
}

/* ---- Träffyta ---- */
function flat(d) {
  const out = []; let c = null, p;
  for (const k of d) {
    if (k[0] === 'M') { c = [[k[1], k[2]]]; out.push(c); p = c[0]; }
    else if (k[0] === 'L') { p = [k[1], k[2]]; c.push(p); }
    else if (k[0] === 'C') { const a = p; for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t; c.push([u * u * u * a[0] + 3 * u * u * t * k[1] + 3 * u * t * t * k[3] + t * t * t * k[5], u * u * u * a[1] + 3 * u * u * t * k[2] + 3 * u * t * t * k[4] + t * t * t * k[6]]); } p = [k[5], k[6]]; }
    else if (k[0] === 'Z') { c.push(c[0]); c.closed = 1; p = c[0]; }
  }
  return out;
}
/* 0 = miss, 1 = inuti, 2 = på linje/fyllning */
function hitTest(m, D, p, tol) {
  if (!inBox(p, D.bb, tol)) return 0;
  if (m.type === 'raw' || m.type === 'image' || m.type === 'stamp' || m.type === 'note' || m.type === 'redact') return 2;
  if (m.type === 'hl') return m.quads.some(q => inBox(p, q, 1)) ? 2 : 0;
  let r = 0;
  const cd = D.flat ||= (() => { const o = []; eachItem(D.items, (i, mat) => { if (i.d) o.push({ i, p: flat(i.d).map(q => { const z = q.map(v => M.pt(mat, v)); z.closed = q.closed; return z; }) }); else if (i.t) o.push({ i, p: [Object.assign([[i.x, i.y - i.fs], [i.x + i.w, i.y - i.fs], [i.x + i.w, i.y + i.fs * .2], [i.x, i.y + i.fs * .2]].map(v => M.pt(mat, v)), { closed: 1 })], txt: 1 }); }); return o; })();
  for (const { i, p: polys, txt } of cd) for (const q of polys) {
    const t = tol + (i.w || 0) / 2;
    if (i.s) for (let j = 1; j < q.length; j++) if (segDist(p, q[j - 1], q[j]) <= t) return 2;
    if (q.closed && inPoly(p, q)) r = Math.max(r, txt || (i.f && i.op !== .1) ? 2 : 1);
  }
  return r;
}

/* ---- Handtag och ändringar ---- */
const PTS = new Set(['line', 'polyline', 'polygon', 'cloud', 'len', 'plen', 'area', 'angle', 'radius', 'count']);
const POLYS = new Set(['polyline', 'polygon', 'cloud', 'plen', 'area']);
const CLOSED = new Set(['polygon', 'cloud', 'area']);
const BOXED = new Set(['rect', 'ellipse', 'text', 'callout', 'stamp', 'image', 'link', 'redact', 'note']);
const ROTATES = new Set(['rect', 'ellipse', 'text', 'stamp', 'image']);
function boxHandles(b, rot) {
  const R = rot ? M.rot(rot, b.x + b.w / 2, b.y + b.h / 2) : M.id, o = [];
  for (const [k, u, v] of [['nw', 0, 0], ['n', .5, 0], ['ne', 1, 0], ['e', 1, .5], ['se', 1, 1], ['s', .5, 1], ['sw', 0, 1], ['w', 0, .5]]) o.push({ k, t: 'b', p: M.pt(R, [b.x + b.w * u, b.y + b.h * v]) });
  return o;
}
function handles(m) {
  const o = [];
  if (m.locked || m.type === 'raw' || m.type === 'hl') return o;
  if (PTS.has(m.type)) {
    m.pts.forEach((p, i) => o.push({ t: 'v', i, p }));
    if (POLYS.has(m.type)) { const n = m.pts.length; for (let i = 0; i < (CLOSED.has(m.type) ? n : n - 1); i++) o.push({ t: 'm', i, p: mid(m.pts[i], m.pts[(i + 1) % n]) }); }
    if (m.type === 'len') { const [a, c] = m.pts, L = dist(a, c) || 1, q = m.off || 0, k = mid(a, c); o.push({ t: 'off', p: [k[0] - (c[1] - a[1]) / L * q, k[1] + (c[0] - a[0]) / L * q] }); }
    (m.holes || []).forEach((q, j) => q.forEach((p, i) => o.push({ t: 'hv', j, i, p })));
  } else if (m.type === 'note') { /* flyttas bara */ }
  else if (m.b) {
    o.push(...boxHandles(m.b, m.rot));
    if (ROTATES.has(m.type)) { const b = m.b, R = M.rot(m.rot || 0, b.x + b.w / 2, b.y + b.h / 2); o.push({ t: 'rot', p: M.pt(R, [b.x + b.w / 2, b.y]), dir: M.pt(M.rot(m.rot || 0, 0, 0), [0, -1]) }); }
    if (m.type === 'callout') { (m.leaders || []).forEach((L, i) => { const q = leaderPath(m.b, L); o.push({ t: 'tip', i, p: L.tip }); if (q.length > 2) o.push({ t: 'knee', i, p: q[1] }); }); if (m.cloud) { m.cloud.forEach((p, i) => o.push({ t: 'cv', i, p })); const q = leaderPath(m.b, leadersOf(m)[0]); if (q.length > 2) o.push({ t: 'cknee', p: q[1] }); } }
  } else if (m.strokes) o.push(...boxHandles(bboxPts(m.strokes.flat())));
  return o;
}
function resizeBox(b, k, p, keep, min = 6) {
  let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
  if (k.includes('w')) x0 = Math.min(p[0], x1 - min); if (k.includes('e')) x1 = Math.max(p[0], x0 + min);
  if (k.includes('n')) y0 = Math.min(p[1], y1 - min); if (k.includes('s')) y1 = Math.max(p[1], y0 + min);
  if (keep && k.length === 2 && b.w && b.h) { const f = Math.max((x1 - x0) / b.w, (y1 - y0) / b.h); if (k.includes('w')) x0 = x1 - b.w * f; else x1 = x0 + b.w * f; if (k.includes('n')) y0 = y1 - b.h * f; else y1 = y0 + b.h * f; }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
const mapBox = (p, a, b) => [b.x + (a.w ? (p[0] - a.x) / a.w * b.w : 0), b.y + (a.h ? (p[1] - a.y) / a.h * b.h : 0)];
function applyHandle(m, hd, p, shift) {
  const set = (arr, i, v) => arr.map((q, j) => j === i ? v : q);
  switch (hd.t) {
    case 'v': return { ...m, pts: set(m.pts, hd.i, p) };
    case 'm': { const q = [...m.pts]; q.splice(hd.i + 1, 0, p); return { ...m, pts: q }; }
    case 'hv': return { ...m, holes: set(m.holes, hd.j, set(m.holes[hd.j], hd.i, p)) };
    case 'cv': return { ...m, cloud: set(m.cloud, hd.i, p) };
    case 'cknee': return { ...m, cknee: p };
    case 'off': { const [a, c] = m.pts, L = dist(a, c) || 1; let o = -(p[0] - a[0]) * (c[1] - a[1]) / L + (p[1] - a[1]) * (c[0] - a[0]) / L; if (Math.abs(o) < 3) o = 0; return { ...m, off: o }; }
    case 'tip': return { ...m, leaders: set(m.leaders, hd.i, { ...m.leaders[hd.i], tip: p }) };
    case 'knee': return { ...m, leaders: set(m.leaders, hd.i, { ...m.leaders[hd.i], knee: p }) };
    case 'rot': { const b = m.b; let a = Math.atan2(p[1] - b.y - b.h / 2, p[0] - b.x - b.w / 2) * 180 / Math.PI + 90; a = shift ? Math.round(a / 15) * 15 : Math.abs(a - Math.round(a / 90) * 90) < 3 ? Math.round(a / 90) * 90 : a; return { ...m, rot: (Math.round(a * 10) / 10 + 360) % 360 }; }
    case 'b': {
      if (m.strokes) { const a = bboxPts(m.strokes.flat()), n = resizeBox(a, hd.k, p, shift); return { ...m, strokes: m.strokes.map(k => k.map(q => mapBox(q, a, n))) }; }
      const b = m.b;
      if (m.rot) { const c = [b.x + b.w / 2, b.y + b.h / 2], q = M.pt(M.rot(-m.rot, ...c), p), n = resizeBox(b, hd.k, q, shift || m.type === 'image' || m.type === 'stamp'), nc = M.pt(M.rot(m.rot, ...c), [n.x + n.w / 2, n.y + n.h / 2]); return { ...m, b: { x: nc[0] - n.w / 2, y: nc[1] - n.h / 2, w: n.w, h: n.h } }; }
      return { ...m, auto: false, b: resizeBox(b, hd.k, p, shift !== (m.type === 'image' || m.type === 'stamp')) };
    }
  }
  return m;
}
/* flytta bara textrutan: pilspetsen och molnet står kvar */
const moveBox = (m, dx, dy) => { const n = moveBy(m, dx, dy); n.leaders = m.leaders?.map((L, i) => ({ tip: L.tip, knee: n.leaders[i].knee })); n.cloud = m.cloud; return n; };
function moveBy(m, dx, dy) {
  const t = p => p && [p[0] + dx, p[1] + dy], n = { ...m };
  if (m.b) n.b = { ...m.b, x: m.b.x + dx, y: m.b.y + dy };
  if (m.pts) n.pts = m.pts.map(t);
  if (m.holes) n.holes = m.holes.map(q => q.map(t));
  if (m.strokes) n.strokes = m.strokes.map(k => k.map(t));
  if (m.quads) n.quads = m.quads.map(q => ({ ...q, x: q.x + dx, y: q.y + dy }));
  if (m.leaders) n.leaders = m.leaders.map(L => ({ tip: t(L.tip), knee: t(L.knee) }));
  if (m.cloud) n.cloud = m.cloud.map(t); if (m.cknee) n.cknee = t(m.cknee);
  return n;
}

/* Tolkar en frihandslinje som en ren form (håll still i slutet av draget) */
function recognise(p) {
  const L = polyLen(p), b = bboxPts(p), gap = dist(p[0], p[p.length - 1]); if (L < 12) return null;
  if (gap / L > .93) return { type: 'line', pts: [p[0], p[p.length - 1]] };
  if (gap < L * .18 && b.w > 8 && b.h > 8) {
    const c = [b.x + b.w / 2, b.y + b.h / 2]; let e = 0, r = 0;
    for (const q of p) { e += Math.abs(Math.hypot((q[0] - c[0]) / (b.w / 2), (q[1] - c[1]) / (b.h / 2)) - 1); r += Math.min(Math.abs(q[0] - b.x), Math.abs(q[0] - b.x - b.w)) / b.w < Math.min(Math.abs(q[1] - b.y), Math.abs(q[1] - b.y - b.h)) / b.h ? Math.min(Math.abs(q[0] - b.x), Math.abs(q[0] - b.x - b.w)) / b.w : Math.min(Math.abs(q[1] - b.y), Math.abs(q[1] - b.y - b.h)) / b.h; }
    return e / p.length < r / p.length * 2.2 ? { type: 'ellipse', b } : { type: 'rect', b };
  }
  return null;
}
