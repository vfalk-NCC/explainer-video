// Explainer runtime: loads a video (script + timings + scene), renders it deterministically at any time t.
// Preview:  http://localhost:8080/engine/player.html?v=<slug>
// Render:   tools/render.mjs drives window.__seek(t) frame by frame.
import * as THREE from 'three';
import { createKit } from './kit.js';

const qs = new URLSearchParams(location.search);
const slug = qs.get('v') || window.EXPLAINER?.slug || 'dam-engineering';
// file locations: dev server layout by default, overridable by a standalone bundle (tools/bundle.mjs)
const PATHS = window.EXPLAINER?.paths ?? { script: `/videos/${slug}/script.json`, timings: `/out/${slug}/timings.json`, scene: `/videos/${slug}/scene.js`, audio: `/out/${slug}/narration.wav` };
const RENDER = qs.has('render');
const aspect = qs.get('aspect') || location.hash.slice(1) || '9x16';
const FORMATS = { '9x16': [1080, 1920, 'portrait'], '16x9': [1920, 1080, 'landscape'], '1x1': [1080, 1080, 'square'] };
const [W, H, ORIENT] = FORMATS[aspect] || FORMATS['9x16'];

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
document.body.classList.toggle('render', RENDER);
stage.classList.add(ORIENT);
stage.style.width = W + 'px';
stage.style.height = H + 'px';
stage.style.setProperty('--u', (Math.min(W, H) / 100) + 'px');

function fitPreview() {
  if (RENDER) return;
  const vp = $('#viewport').getBoundingClientRect();
  const s = Math.min(vp.width / W, vp.height / H) * 0.98;
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
}
addEventListener('resize', fitPreview);
fitPreview();

// ---------------------------------------------------------------- data
const script = await (await fetch(PATHS.script)).json();
const TOON = script.style === 'toon'; // kids' cartoons: rounded font, coloured captions per speaker, pop words, no chapter cards
if (TOON) { document.body.classList.add('toon'); script.chapterCards = false; }
const toonCast = TOON ? await (await fetch(new URL('./toon-cast.json', import.meta.url))).json() : {};
let timings;
try {
  const r = await fetch(PATHS.timings, { cache: 'no-store' });
  if (!r.ok) throw 0;
  timings = await r.json();
} catch {
  timings = estimateTimings(script); // lets you preview before running TTS
  console.warn('timings.json missing - using estimated timings. Run the TTS step.');
}

function estimateTimings(s) {
  let t = s.leadIn ?? 0.4; const beats = [], chapters = [];
  s.chapters.forEach((ch, ci) => {
    const cs = t;
    ch.beats.forEach((b, bi) => {
      const d = b.dur ?? (b.say ?? toonCast[b.who]?.signature?.pop ?? '').split(/[\s-]+/).length / 2.6 + 0.3;
      beats.push({ id: b.id, chapter: ci, start: t, end: t + d, say: b.say ?? '' });
      t += d + (bi === ch.beats.length - 1 ? (s.chapterGap ?? .5) : (s.gap ?? .25));
    });
    chapters.push({ title: ch.title, start: cs, end: t });
  });
  return { beats, chapters, duration: t + (s.tail ?? 1.5) };
}

// merge script fields (term, etc.) into timing beats
const scriptBeats = Object.fromEntries(script.chapters.flatMap(c => c.beats).map(b => [b.id, b]));
const beats = timings.beats.map((b, i) => ({ ...scriptBeats[b.id], ...b, index: i }));
const byId = Object.fromEntries(beats.map(b => [b.id, b]));
const DURATION = timings.duration;

// Timeline helper handed to scenes: everything is expressed relative to beat boundaries.
const T = {
  duration: DURATION,
  beats,
  start: (id) => need(id).start,
  end: (id) => need(id).end,
  dur: (id) => need(id).end - need(id).start,
  next: (id) => (beats[need(id).index + 1] || { start: DURATION }).start,
  at: (id, f = 0) => { const b = need(id); return b.start + (b.end - b.start) * f; },
  current: (t) => beats.findLast(b => b.start <= t) || beats[0],
};
function need(id) { if (!byId[id]) throw new Error(`Unknown beat id "${id}"`); return byId[id]; }

// ---------------------------------------------------------------- three
const canvas = $('#gl');
const LOOK = TOON ? await import('./look.js') : null; if (LOOK) !qs.has('hard') && LOOK.softShadows(THREE); const LOOK_URL = JSON.parse(qs.get('look') || '{}'); // toons: soft shadows, bloom, depth of field, colour grade (engine/look.js)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !TOON, alpha: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: !TOON }); // log depth: no z-fighting flicker between near-coplanar faces (toons skip it: 2.5x faster, and they have no thin layers)
renderer.setPixelRatio(+(qs.get('scale') || 1)); // render.mjs --height 720: same layout, fewer pixels
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const post = LOOK ? LOOK.createLook(THREE, renderer) : null;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, W / H, 0.5, 500);
const kit = createKit(THREE, { scene, renderer, camera, W, H, orient: ORIENT });

const mod = await import(new URL(PATHS.scene, location.href).href);
const sceneApi = await mod.default({ THREE, kit, scene, camera, renderer, T, script, orient: ORIENT, W, H });

// framing: scenes are authored for 16:9; taller formats pull the camera back
const ORIENT_K = { landscape: 1.15, square: 1.3, portrait: 1.5 };
// tall formats: put the subject in the upper-middle, leaving the lower third for captions
const VIEW_SHIFT = { landscape: 0, square: 0.04, portrait: 0.09 };

// ---------------------------------------------------------------- overlays
const plateEl = $('#plate'), captionEl = $('#caption'), termEl = $('#term'), detailEl = $('#detail'), labelsEl = $('#labels');
const leaders = $('#leaders'), flashEl = $('#flash'), skyEl = $('#sky');
leaders.setAttribute('viewBox', `0 0 ${W} ${H}`);

const captionChunks = buildCaptionChunks();
function buildCaptionChunks() {
  const out = [];
  beats.forEach((b, i) => {
    if (!b.say || b.signature || b.term || b.caption === false || script.captions === false) return;
    const words = []; let em = false;
    for (const raw of b.say.split(/\s+/)) {
      let w = raw, open = w.startsWith('*'), close = w.replace(/[.,!?;:]+$/, '').endsWith('*');
      if (open) em = true;
      words.push({ text: w.replace(/\*/g, ''), em });
      if (close) em = false;
    }
    const groups = []; let cur = [];
    const maxW = (ORIENT === 'landscape' ? 6 : 4) - (TOON ? 1 : 0), maxC = (ORIENT === 'landscape' ? 34 : 22) - (TOON ? 8 : 0);
    words.forEach((w, k) => {
      cur.push(w);
      const chars = cur.reduce((s, x) => s + x.text.length + 1, 0);
      const punct = /[.,!?;:]$/.test(w.text);
      if (k === words.length - 1 || cur.length >= maxW || chars >= maxC || (punct && cur.length >= 2)) { groups.push(cur); cur = []; }
    });
    const weight = (g) => g.reduce((s, x) => s + x.text.length + 1, 0) + 4;
    const total = groups.reduce((s, g) => s + weight(g), 0);
    let t = b.start;
    const nextStart = (beats[i + 1] || { start: DURATION }).start;
    groups.forEach((g, k) => {
      const d = (b.end - b.start) * weight(g) / total;
      out.push({ start: t, end: k === groups.length - 1 ? Math.min(b.end + 0.35, nextStart) : t + d, words: g, key: `${b.id}:${k}`, color: toonCast[b.who]?.color });
      t += d;
    });
  });
  return out;
}

let lastCaptionKey = null;
function drawCaption(t) {
  const c = captionChunks.find(c => t >= c.start && t < c.end);
  if (!c) { if (lastCaptionKey) { captionEl.innerHTML = ''; lastCaptionKey = null; } return; }
  if (c.key !== lastCaptionKey) {
    captionEl.innerHTML = c.words.map(w => `<span class="w${w.em ? ' em' : ''}">${w.text}</span>`).join(' ');
    captionEl.style.color = c.color ?? '';
    lastCaptionKey = c.key;
  }
  const a = kit.clamp((t - c.start) / 0.14, 0, 1);
  const s = 0.82 + 0.18 * kit.ease.outBack(a);
  captionEl.style.transform = `scale(${s})`;
  captionEl.style.opacity = Math.min(1, a * 1.6);
}

const termBeats = beats.filter(b => b.term).map(b => {
  const plain = b.say.replace(/\*/g, '');
  const idx = plain.toLowerCase().indexOf(b.term.toLowerCase());
  const kicker = b.kicker ?? (idx > 0 ? plain.slice(0, idx).trim().toUpperCase() : '');
  const next = beats[b.index + 1];
  return { ...b, kicker, tIn: b.start - 0.05, tOut: Math.max(b.end + 0.9, next ? Math.min(next.start + 0.4, b.end + 2.5) : b.end + 2) };
});
let lastTerm = null;
function drawTerm(t) {
  const tb = termBeats.find(b => t >= b.tIn && t < b.tOut);
  if (!tb) { termEl.style.opacity = 0; return; }
  if (tb.id !== lastTerm) {
    termEl.querySelector('.term-kicker').textContent = tb.kicker;
    termEl.querySelector('.term-word').textContent = tb.term;
    termEl.querySelector('.term-sub').textContent = tb.termSub ?? '';
    lastTerm = tb.id;
  }
  const a = kit.clamp((t - tb.tIn) / 0.35, 0, 1), o = kit.clamp((tb.tOut - t) / 0.3, 0, 1);
  termEl.style.opacity = Math.min(a * 2, o);
  termEl.style.transform = `scale(${0.6 + 0.4 * kit.ease.outBack(a)}) translateY(${(1 - o) * -20}px)`;
}

let lastDetail = null;
const v3 = new THREE.Vector3();
function project(p) {
  v3.set(p[0], p[1], p[2]).project(camera);
  return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1];
}
function drawDetail(d) {
  leaders.innerHTML = '';
  if (!d || d.p <= 0.001) { detailEl.style.opacity = 0; return; }
  if (d.svg !== lastDetail) { detailEl.querySelector('.detail-inner').innerHTML = d.svg; lastDetail = d.svg; }
  detailEl.querySelector('.detail-tag').textContent = d.tag ?? 'CLOSE-UP';
  const p = kit.ease.out(kit.clamp(d.p, 0, 1));
  detailEl.style.opacity = p;
  detailEl.style.transform = `scale(${0.85 + 0.15 * p})`;
  if (d.anchor) {
    const [ax, ay, vis] = project(d.anchor);
    const r = detailEl.getBoundingClientRect(), sr = stage.getBoundingClientRect(), k = W / sr.width;
    const box = { x: (r.left - sr.left) * k, y: (r.top - sr.top) * k, w: r.width * k, h: r.height * k };
    const cx = kit.clamp(ax, box.x + 30, box.x + box.w - 30), cy = ay > box.y + box.h ? box.y + box.h : (ay < box.y ? box.y : kit.clamp(ay, box.y, box.y + box.h));
    if (vis) {
      const u = Math.min(W, H) / 100;
      leaders.innerHTML = `<g opacity="${p}" fill="none" stroke="#fff" stroke-width="${u * 0.45}">
        <line x1="${cx}" y1="${cy}" x2="${ax}" y2="${ay}" stroke-dasharray="${u} ${u * 0.8}"/>
        <circle cx="${ax}" cy="${ay}" r="${u * 3.2 * (0.6 + 0.4 * p)}"/>
        <circle cx="${ax}" cy="${ay}" r="${u * 0.7}" fill="#fff"/></g>`;
    }
  }
}

function drawLabels(list = []) {
  while (labelsEl.children.length < list.length) labelsEl.appendChild(Object.assign(document.createElement('div'), { className: 'label' }));
  [...labelsEl.children].forEach((el, i) => {
    const l = list[i];
    if (!l || l.p <= 0) { el.style.opacity = 0; return; }
    const [x, y] = project(l.pos);
    if (el.textContent !== l.text) el.textContent = l.text;
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.opacity = l.p;
    if (l.color) el.style.background = l.color;
  });
}

// series badge ("NSV · 01 / 07") and a "next up" card during the tail
const badgeEl = $('#badge'), nextEl = $('#nextup');
if (script.series) badgeEl.innerHTML = `${script.series.label} · <b>${String(script.series.index).padStart(2, '0')}</b> / ${String(script.series.total).padStart(2, '0')}`;
if (script.next) nextEl.innerHTML = `<div class="k">${script.next.kicker ?? 'NEXT EPISODE'}</div><div class="n">${script.next.title}</div>`;
const lastBeatEnd = beats.length ? beats[beats.length - 1].end : 0;
function drawNext(t) {
  if (!script.next) return;
  const a = kit.clamp((t - lastBeatEnd - 0.6) / 0.4, 0, 1);
  nextEl.style.opacity = a;
  nextEl.style.transform = `scale(${0.8 + 0.2 * kit.ease.outBack(a)})`;
}

// numbered chapter cards (on by default; script "chapterCards": false turns them off, chapter "card": false skips one).
// Big card with number, title and chapter.sub (one explaining line) from the chapter start (or the beat chapter.cardAt)
// for ~3 s, then it shrinks into a small "N. Title" tag in the corner for the rest of the chapter.
const chapterEl = $('#chapter');
let chN = 0;
const cards = script.chapterCards === false ? [] : script.chapters.map((c, i) => {
  const tc = timings.chapters?.[i]; if (!tc || c.card === false) return null;
  const a = c.cardAt ? (beats.find(b => b.id === c.cardAt)?.start ?? tc.start) : tc.start;
  return { num: ++chN, title: c.cardTitle ?? c.title.replace(/^\d+\.\s*/, ''), sub: c.sub ?? '', a, b: tc.end };
}).filter(Boolean);
if (script.series) chapterEl.style.marginTop = 'calc(var(--u) * 5)';
let lastCard = null;
function drawChapter(t) {
  const c = cards.find(c => t >= c.a - 0.1 && t < c.b);
  if (!c) { chapterEl.style.opacity = 0; return; }
  if (c !== lastCard) {
    chapterEl.querySelector('.ch-num').textContent = c.num + '.';
    chapterEl.querySelector('.ch-title').textContent = c.title;
    chapterEl.querySelector('.ch-sub').textContent = c.sub;
    lastCard = c;
  }
  const inA = kit.ramp(t, c.a, c.a + 0.45), small = kit.ramp(t, c.a + 3.2, c.a + 3.8), out = 1 - kit.ramp(t, c.b - 0.4, c.b);
  chapterEl.style.opacity = Math.min(inA, out);
  chapterEl.querySelector('.ch-sub').style.opacity = 1 - small;
  chapterEl.style.transform = `translateY(${(1 - kit.ease.out(inA)) * -14}px) scale(${(0.85 + 0.15 * kit.ease.outBack(inA)) * (1 - 0.45 * small)})`;
}

// date clock: the scene returns out.clock = "v.11 · 16 mar 2027" (or {text, p}); the part before " · " is drawn in yellow
const clockEl = $('#dateclock'); let lastClock = null;
function drawClock(c) {
  const text = typeof c === 'string' ? c : c?.text, p = typeof c === 'string' ? 1 : (c?.p ?? 0);
  if (!text || p <= 0.001) { clockEl.style.opacity = 0; return; }
  if (text !== lastClock) { const [a, ...r] = text.split(' · '); clockEl.innerHTML = r.length ? `<b>${a}</b> · ${r.join(' · ')}` : a; lastClock = text; }
  clockEl.style.opacity = p;
}

// text plates: chapter.plate shows for the whole chapter; a scene may override with out.plate = {text, p}
const plates = script.chapters.map((c, i) => c.plate && timings.chapters?.[i] ? { text: c.plate, a: timings.chapters[i].start, b: timings.chapters[i].end } : null).filter(Boolean);
let lastPlate = null;
function drawPlate(t, over) {
  let text = null, p = 0;
  if (over) ({ text, p } = over);
  else { const c = plates.find(c => t >= c.a - 0.1 && t < c.b); if (c) { text = c.text; p = kit.window(t, c.a + 0.15, c.b - 0.05, 0.45, 0.35); } }
  if (!text || p <= 0.001) { plateEl.style.opacity = 0; return; }
  if (text !== lastPlate) { plateEl.textContent = text; lastPlate = text; }
  plateEl.style.opacity = p;
  plateEl.style.transform = `translateY(${(1 - kit.ease.out(p)) * 12}px)`;
}

// pop words (toon): out.pops = [{ text, x, y (0..1 of the frame), color, rot, p }]
const popsEl = $('#pops');
function drawPops(list = []) {
  while (popsEl.children.length < list.length) popsEl.appendChild(Object.assign(document.createElement('div'), { className: 'pop' }));
  [...popsEl.children].forEach((el, i) => {
    const q = list[i]; if (!q || q.p <= 0) { el.style.opacity = 0; return; }
    if (el.dataset.t !== q.text) { // dancing letters: outline layer underneath, fill layer on top, so no outline covers its neighbour
      const row = [...q.text].map((c, k) => `<span style="transform:translateY(${[-4, 5, -2, 6, -5][k % 5]}%) rotate(${[-5, 4, -3, 6, 3][k % 5]}deg)">${c}</span>`).join('');
      el.innerHTML = `<div class="o">${row}</div><div class="f">${row}</div>`; el.dataset.t = q.text;
    }
    el.style.cssText = `opacity:1;left:${q.x * 100}%;top:${q.y * 100}%;color:${q.color ?? '#ffd23f'};transform:translate(-50%,-50%) rotate(${q.rot ?? 0}deg) scale(${q.p * (q.size ?? 1)})`;
  });
}

let lastSky = '';
function drawSky(sky) {
  const s = sky ? `linear-gradient(180deg, ${sky[0]} 0%, ${sky[1]} 100%)` : 'linear-gradient(180deg,#9cc9ec,#e9f1f4)';
  if (s !== lastSky) { skyEl.style.background = s; lastSky = s; }
}

// ---------------------------------------------------------------- frame
const tgt = new THREE.Vector3();
function frame(t) {
  kit.time.value = t; // animated materials (water) follow the timeline, so seeking stays deterministic
  const out = sceneApi.update(t) || {};
  const cam = out.camera;
  if (cam) {
    const k = cam.k?.[ORIENT] ?? ORIENT_K[ORIENT];
    tgt.fromArray(cam.target);
    camera.position.fromArray(cam.pos).sub(tgt).multiplyScalar(k).add(tgt);
    if (out.shake) {
      const s = out.shake;
      camera.position.x += s * Math.sin(t * 53.1) * 0.12; camera.position.y += s * Math.sin(t * 61.7 + 1) * 0.12;
    }
    camera.fov = cam.fov ?? 38;
    const vs = VIEW_SHIFT[ORIENT];
    if (vs) camera.setViewOffset(W, H, 0, H * vs, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.lookAt(tgt);
  }
  if (post) post.render(scene, camera, { ...LOOK.LOOKS.day, ...out.look, ...LOOK_URL }, out.sky, cam?.focus); else renderer.render(scene, camera);
  drawSky(out.sky);
  drawCaption(t);
  drawPlate(t, out.plate);
  drawTerm(t);
  drawNext(t);
  drawChapter(t);
  drawClock(out.clock);
  drawDetail(out.detail);
  drawLabels(out.labels);
  drawPops(out.pops);
  flashEl.style.opacity = out.flash ?? 0;
}

// ---------------------------------------------------------------- z-fighting check
// Two opaque faces that point the same way and lie (almost) in the same plane flicker as the camera moves.
// Checks every box and every extruded profile's front/back face at a few times and warns once per pair.
function zFightCheck(times, eps = 0.025) {
  const faces = [], seen = new Set(), found = [];
  const box = new THREE.Box3(), v = new THREE.Vector3();
  const label = (o) => o.name || `${o.geometry.type === 'BoxGeometry' ? 'box' : 'profile'} #${o.material.color?.getHexString() ?? '?'} @(${o.getWorldPosition(v).toArray().map(n => n.toFixed(2)).join(', ')})`;
  const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  // overlap of two z-faces of extruded profiles: sample the shared bounding rectangle against both outlines
  const profileOverlap = (f, g) => {
    const x0 = Math.max(f.min.x, g.min.x), x1 = Math.min(f.max.x, g.max.x), y0 = Math.max(f.min.y, g.min.y), y1 = Math.min(f.max.y, g.max.y);
    const pf = f.o.userData.profile, pg = g.o.userData.profile, N = 48; let n = 0;
    const off = (o) => o.getWorldPosition(new THREE.Vector3()).applyQuaternion(f.q.clone().invert());
    const of = off(f.o), og = off(g.o);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = x0 + (i + 0.5) / N * (x1 - x0), y = y0 + (j + 0.5) / N * (y1 - y0);
      if ((!pf || inPoly(pf, x - of.x, y - of.y)) && (!pg || inPoly(pg, x - og.x, y - og.y))) n++;
    }
    return n / (N * N) * (x1 - x0) * (y1 - y0);
  };
  for (const t of times) {
    sceneApi.update(t); scene.updateMatrixWorld(true);
    faces.length = 0;
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.visible || !o.geometry) return;
      let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false;
      const m = o.material; if (!vis || !m || m.transparent || m.visible === false) return;
      const type = o.geometry.type;
      if (type !== 'BoxGeometry' && type !== 'ExtrudeGeometry') return;
      // measure each part in its own rotated frame, so tilted groups (cards, machines) are checked exactly;
      // only parts with the same world rotation are compared
      const q = o.getWorldQuaternion(new THREE.Quaternion());
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const toFrame = new THREE.Matrix4().makeRotationFromQuaternion(q.clone().invert()).multiply(o.matrixWorld);
      box.copy(o.geometry.boundingBox).applyMatrix4(toFrame);
      const axes = type === 'BoxGeometry' ? [0, 1, 2] : [2];
      for (const a of axes) for (const side of [-1, 1]) {
        const at = side < 0 ? box.min.getComponent(a) : box.max.getComponent(a);
        faces.push({ o, q, a, side, at, k: o.getWorldScale(new THREE.Vector3()).toArray().reduce((m, x) => Math.min(m, Math.abs(x)), 1), min: box.min.clone(), max: box.max.clone() });
      }
    });
    for (let i = 0; i < faces.length; i++) for (let j = i + 1; j < faces.length; j++) {
      const f = faces[i], g = faces[j];
      // tolerance shrinks with the parts' scale: a model shown at 30 % may keep its layers 30 % as far apart
      const tol = eps * Math.max(0.25, Math.min(f.k, g.k));
      if (f.o === g.o || f.a !== g.a || f.side !== g.side || Math.abs(f.at - g.at) > tol || Math.abs(f.q.dot(g.q)) < 1 - 1e-9) continue;
      let area = 1;
      for (let k = 0; k < 3; k++) if (k !== f.a) area *= Math.max(0, Math.min(f.max.getComponent(k), g.max.getComponent(k)) - Math.max(f.min.getComponent(k), g.min.getComponent(k)));
      if (area >= 1e-4 && (f.o.userData.profile || g.o.userData.profile) && f.a === 2) area = profileOverlap(f, g);
      if (area < 1e-3) continue;
      const key = [f.o.uuid, g.o.uuid, f.a, f.side].sort().join();
      if (seen.has(key)) continue; seen.add(key);
      found.push(`z-fighting risk at t=${t.toFixed(1)}: ${label(f.o)} and ${label(g.o)}, ${'xyz'[f.a]}${f.side > 0 ? '+' : '-'} faces ${Math.abs(f.at - g.at).toFixed(3)} apart - move one >= ${eps} out or make it thinner/thicker`);
    }
  }
  return found;
}
// ---------------------------------------------------------------- motion check
// Objects marked with kit.solid(obj, name, mayEnter) must not pass through each other. Samples points inside every part
// of one solid and tests them against the parts of every other solid (exact outline for profiles, box for the rest).
function motionCheck(times, inset = 0.05) {
  const roots = []; scene.traverse(o => { if (o.userData.solid) roots.push(o); });
  if (roots.length < 2) return [];
  const found = new Map(), v = new THREE.Vector3(), bb = new THREE.Box3();
  const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const allowOf = (o, root) => { const a = new Set(root.userData.mayEnter || []); for (let p = o; p && p !== root; p = p.parent) (p.userData.mayEnter || []).forEach(x => a.add(x)); return a; };
  const nameOf = (o, root) => { for (let p = o; p && p !== root; p = p.parent) if (p.name) return p.name; return 'body'; };
  for (const t of times) {
    sceneApi.update(t); kit.time.value = t; scene.updateMatrixWorld(true);
    const parts = roots.map(root => {
      const list = [];
      root.traverse(o => {
        let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false;
        if (!vis || !o.isMesh || o.isInstancedMesh || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const g = o.geometry.boundingBox, inv = o.matrixWorld.clone().invert();
        const world = bb.copy(g).applyMatrix4(o.matrixWorld).clone();
        const pts = [];
        const ax = [0, 1, 2].map(k => { const lo = g.min.getComponent(k), hi = g.max.getComponent(k); return hi - lo < 2 * inset + 0.02 ? [(lo + hi) / 2] : [lo + inset, (lo + hi) / 2, hi - inset]; });
        for (const x of ax[0]) for (const y of ax[1]) for (const z of ax[2]) pts.push(new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld));
        list.push({ o, inv, world, pts, g, allow: allowOf(o, root), label: nameOf(o, root) });
      });
      return { root, name: root.userData.solid, list, box: new THREE.Box3().setFromObject(root) };
    });
    for (const A of parts) for (const B of parts) {
      if (A === B || A.name === B.name || !A.box.intersectsBox(B.box)) continue;
      for (const a of A.list) {
        if (a.allow.has(B.name)) continue;
        for (const p of a.pts) {
          let hit = null;
          for (const b of B.list) {
            if (!b.world.containsPoint(p)) continue;
            v.copy(p).applyMatrix4(b.inv);
            const pr = b.o.userData.profile, g = b.g;
            const inside = pr ? inPoly(pr, v.x, v.y + 0.03) && inPoly(pr, v.x, v.y - 0.03) && v.z > g.min.z + inset && v.z < g.max.z - inset
              : v.x > g.min.x + 0.03 && v.x < g.max.x - 0.03 && v.y > g.min.y + 0.03 && v.y < g.max.y - 0.03 && v.z > g.min.z + 0.03 && v.z < g.max.z - 0.03;
            if (inside) { hit = b; break; }
          }
          if (hit) {
            const key = `${A.name}.${a.label}>${B.name}.${hit.label}`;
            if (!found.has(key)) found.set(key, { t, p: p.toArray().map(n => n.toFixed(1)).join(', '), ts: new Set() });
            found.get(key).ts.add(t); break;
          }
        }
      }
    }
  }
  return [...found].map(([k, f]) => `collision from t=${f.t.toFixed(1)} (at ${f.ts.size} of ${times.length} sampled times): ${k.replace('>', ' goes into ')} at (${f.p})`);
}
if (RENDER) window.__debug = { scene, sceneApi, kit };
window.__motion = qs.has('zcheck') ? motionCheck(Array.from({ length: 120 }, (_, k) => (k + 0.5) / 120 * DURATION)) : null;
window.__zfight = qs.has('zcheck') ? zFightCheck(Array.from({ length: 40 }, (_, k) => (k + 0.5) / 40 * DURATION)) : null;

// ---------------------------------------------------------------- render API
await document.fonts.load('900 40px Inter');
await document.fonts.load('800 40px Inter');
if (TOON) await document.fonts.load('700 40px Fredoka');
window.__duration = DURATION;
window.__size = [W, H];
window.__seek = (t) => { frame(t); return new Promise(r => requestAnimationFrame(() => r(true))); };
window.__ready = true;

// ---------------------------------------------------------------- preview player
if (!RENDER) {
  const audio = new Audio(PATHS.audio);
  const scrub = $('#scrub'), clock = $('#clock'), playBtn = $('#play'), beatEl = $('#beat');
  $('#aspect').value = aspect;
  $('#aspect').onchange = (e) => {
    if (window.EXPLAINER) { location.hash = e.target.value; location.reload(); return; } // standalone bundle: query strings don't survive
    qs.set('aspect', e.target.value); qs.set('t', tNow.toFixed(2)); location.search = qs;
  };
  let tNow = +(qs.get('t') || 0), playing = false, t0 = 0, wall0 = 0;
  const show = () => {
    frame(tNow);
    scrub.value = (tNow / DURATION) * 1000;
    clock.textContent = tNow.toFixed(1);
    beatEl.textContent = T.current(tNow).id;
  };
  const tick = () => {
    if (!playing) return;
    tNow = audio.readyState >= 2 && !audio.paused ? audio.currentTime : t0 + (performance.now() - wall0) / 1000;
    if (tNow >= DURATION) { playing = false; tNow = DURATION; playBtn.textContent = '\u25B6'; }
    show();
    requestAnimationFrame(tick);
  };
  const toggle = () => {
    playing = !playing; playBtn.textContent = playing ? '\u275A\u275A' : '\u25B6';
    if (playing) { audio.currentTime = tNow; audio.play().catch(() => {}); t0 = tNow; wall0 = performance.now(); tick(); }
    else audio.pause();
  };
  playBtn.onclick = toggle;
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    if (e.code === 'ArrowRight') { tNow = Math.min(DURATION, tNow + 2); audio.currentTime = tNow; show(); }
    if (e.code === 'ArrowLeft') { tNow = Math.max(0, tNow - 2); audio.currentTime = tNow; show(); }
  });
  scrub.oninput = () => { tNow = scrub.value / 1000 * DURATION; audio.currentTime = tNow; t0 = tNow; wall0 = performance.now(); show(); };
  show();
}
