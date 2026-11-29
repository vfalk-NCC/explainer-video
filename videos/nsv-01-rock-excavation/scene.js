// 01 Rock excavation: drill pattern -> delay sequence -> presplitting -> as-built survey.
import { createSite, stageState, HANDOFF, PALETTE, D } from '../nsv-site.js';

export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end, Du = T.dur;
  const site = createSite({ THREE, kit, scene });
  const { PX0, PZB, Z1, FLOOR, FRONT, SLOPE0, SLOPE1 } = D;

  // ------------------------------------------------------------------ blast geometry
  const NC = 8, colX = (c) => -4.45 + c * 1.27;          // hole columns (x), fire right -> left
  const ROWS = [-2.45, -1.25, -0.05, 1.15, 2.35, 3.2];
  const benchTop = (x) => (x < SLOPE0 ? 0 : x > SLOPE1 ? FLOOR : lerp(0, FLOOR, (x - SLOPE0) / (SLOPE1 - SLOPE0)));
  const CH = [];
  for (let c = 0; c < NC; c++) for (let l = 0; l < 4; l++) for (let r = 0; r < 6; r++) {
    const x = colX(c) + (rand(CH.length, 1) - 0.5) * 0.4, y = FLOOR + 0.4 + l * 0.78, z = ROWS[r] - 0.1 + (rand(CH.length, 2) - 0.5) * 0.3;
    if (y > benchTop(x) - 0.3) continue;
    const i = CH.length;
    const x1 = x + 1.4 + rand(i, 3) * 2.2 + (3 - l) * 0.2;
    const y1 = FLOOR + 0.3 + rand(i, 4) * 1.35 * clamp(1 - (x1 - PX0) / 13) + (l > 1 ? 0.25 : 0);
    CH.push({ c, x, y, z, x1, y1: Math.max(FLOOR + 0.3, y1), z1: clamp(z + (rand(i, 5) - 0.5) * 0.5, PZB + 0.35, Z1 - 0.3), h: 1.0 + rand(i, 6) * 1.4, s: 1.05 + rand(i, 7) * 0.5 });
  }
  const chunks = kit.particles(CH.length, { geometry: new THREE.DodecahedronGeometry(0.46, 0), material: site.mats.rock, cast: true });
  scene.add(chunks);
  site.meshes.bench.custom = true;
  const benchMoss = kit.profile(site.mats.moss, PZB + 0.002, Z1 - 0.002); scene.add(benchMoss);
  const fly = kit.particles(60, { geometry: new THREE.DodecahedronGeometry(0.3, 0), material: site.mats.rock, cast: true }); scene.add(fly);
  const boulders = kit.particles(6, { geometry: new THREE.DodecahedronGeometry(0.75, 0), material: site.mats.rock, cast: true }); scene.add(boulders);
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.9 });
  const charge = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x806000, roughness: 0.6 });
  const collars = kit.particles(80, { geometry: new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), material: dark }); scene.add(collars);
  const holeLines = kit.particles(40, { geometry: new THREE.BoxGeometry(1, 1, 0.02), material: dark }); scene.add(holeLines);
  const chargeLines = kit.particles(40, { geometry: new THREE.BoxGeometry(1, 1, 0.02), material: charge }); scene.add(chargeLines);
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.9, depthWrite: false });
  const flashes = kit.particles(60, { geometry: new THREE.SphereGeometry(0.4, 12, 8), material: flashMat }); scene.add(flashes);
  const red = new THREE.MeshBasicMaterial({ color: 0xe0453a });
  const cracks = kit.particles(40, { geometry: new THREE.BoxGeometry(1, 0.07, 0.02), material: red }); scene.add(cracks);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xe0453a, transparent: true, opacity: 0.8, depthWrite: false });
  const rings = kit.particles(400, { geometry: new THREE.SphereGeometry(0.07, 6, 4), material: ringMat }); scene.add(rings);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  const designLine = kit.particles(30, { geometry: new THREE.BoxGeometry(0.06, 0.22, 0.02), material: lineMat }); scene.add(designLine);
  const freeFace = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(freeFace);
  const splitGlow = kit.box(0.12, 0.08, Z1 - PZB, new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), [PX0, 0.06, (PZB + Z1) / 2]); scene.add(splitGlow);

  // loader + scanner + survey points
  const loader = new THREE.Group(); scene.add(loader);
  const yel = new THREE.MeshStandardMaterial({ color: 0xf2b630, roughness: 0.6 });
  loader.add(kit.box(1.6, 0.7, 1.0, yel, [0, 0.75, 0]), kit.box(0.6, 0.6, 0.8, site.mats.frame, [-0.3, 1.4, 0]), kit.box(0.35, 0.5, 1.3, site.mats.frame, [1.15, 0.45, 0]));
  for (const [x, z] of [[-0.5, -0.55], [0.5, -0.55], [-0.5, 0.55], [0.5, 0.55]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 14), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.38, z); loader.add(w); }
  const scanner = new THREE.Group(); scene.add(scanner);
  const head = kit.box(0.25, 0.35, 0.25, site.mats.machDark, [0, 1.45, 0]);
  scanner.add(head);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; const leg = site.between(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 5), site.mats.frame), [0, 1.3, 0], [Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45]); scene.remove(leg); scanner.add(leg); }
  const SCN = [4.6, FLOOR + 0.22, 2.4];
  scanner.position.set(...SCN);
  const BUMPS = [[-2.2, 0.2], [1.3, -1.6], [3.4, 1.6]];
  const bumps = kit.particles(3, { geometry: new THREE.DodecahedronGeometry(0.62, 0), material: site.mats.rock, cast: true }); scene.add(bumps);
  const PTS = [];
  for (let x = PX0 + 0.2; x < SLOPE1 + 1.2; x += 0.32) for (let z = PZB + 0.2; z < Z1 - 0.1; z += 0.32) PTS.push([x, FLOOR + 0.26, z]);
  for (let y = FLOOR + 0.2; y < -0.1; y += 0.32) { for (let z = PZB + 0.1; z < Z1 - 0.1; z += 0.32) PTS.push([PX0 + 0.04, y, z]); for (let x = PX0 + 0.1; x < SLOPE0; x += 0.32) PTS.push([x, y, PZB + 0.04]); }
  const ptGreen = kit.particles(PTS.length, { geometry: new THREE.SphereGeometry(0.045, 5, 4), material: new THREE.MeshBasicMaterial({ color: 0x3ddc84 }) }); scene.add(ptGreen);
  const ptRed = kit.particles(PTS.length, { geometry: new THREE.SphereGeometry(0.06, 5, 4), material: new THREE.MeshBasicMaterial({ color: 0xff3b30 }) }); scene.add(ptRed);
  const nearBump = PTS.map(([x, , z]) => BUMPS.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 0.85));

  // ------------------------------------------------------------------ 2D close-ups
  const detailDelay = (p) => {
    let s = '';
    const order = [];
    for (let c = 0; c < 8; c++) for (let r = 0; r < 4; r++) order.push({ c, r, ms: (7 - c) * 25 + r * 8 });
    order.forEach(({ c, r, ms }) => {
      const x = 120 + c * 95, y = 230 + r * 95, lit = p * 260 > ms;
      s += `<circle cx="${x}" cy="${y}" r="${lit ? 26 : 18}" fill="${lit ? '#ffd23f' : '#2b2b2b'}" stroke="#2b2b2b" stroke-width="4"/>`;
      if (r === 0) s += `<text x="${x}" y="190" text-anchor="middle" font-size="26" font-weight="800" fill="${lit ? '#e0453a' : '#8a8576'}">${(7 - c) * 25}</text>`;
    });
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="70" y="180" width="790" height="400" rx="10" fill="#cfd3d6" opacity=".55"/>
      <rect x="880" y="160" width="100" height="440" fill="#ffd23f" opacity=".55"/>
      <text x="930" y="660" text-anchor="middle" font-size="26" font-weight="900" fill="#2b2b2b">FREE FACE</text>
      ${s}
      <text x="70" y="140" font-size="30" font-weight="900" fill="#2b2b2b">FIRING TIME (ms)</text>
      <path d="M150 640 H820" stroke="#e0453a" stroke-width="10" stroke-linecap="round" ${kit.fade(p * 3 - 0.5)}/>
      <path d="M850 640 l-34 -20 v40 z" fill="#e0453a" ${kit.fade(p * 3 - 0.5)} transform="rotate(180 835 640)"/>
      <text x="480" y="690" text-anchor="middle" font-size="24" font-weight="800" fill="#6d685c" ${kit.fade(p * 3 - 1)}>ROCK MOVES TOWARDS THE OPEN SIDE →</text>`);
  };
  const detailOverbreak = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M0 120 H420 V600 H0 Z" fill="#737980"/>
      <path d="M420 120 L330 120 L360 220 L290 300 L345 390 L300 480 L380 560 L420 600 Z" fill="#f7f5ef" ${kit.fade(p * 3)}/>
      <path d="M420 120 L330 120 L360 220 L290 300 L345 390 L300 480 L380 560 L420 600 Z" fill="#c9c4b8" ${kit.fade(p * 3 - 1.6)}/>
      ${[0, 1, 2, 3, 4].map(i => `<path d="M${330 - i * 18} ${170 + i * 95} l-${70 + i * 9} ${30 - i * 12}" stroke="#e0453a" stroke-width="6" ${kit.draw(p * 3 - 0.5, 140)}/>`).join('')}
      <path d="M420 100 V620" stroke="#ffd23f" stroke-width="10" stroke-dasharray="26 16"/>
      <text x="450" y="160" font-size="34" font-weight="900" fill="#2b2b2b">DESIGN LINE</text>
      <g ${kit.fade(p * 3 - 1)}><text x="450" y="330" font-size="40" font-weight="900" fill="#e0453a">OVERBREAK</text>
      <text x="450" y="375" font-size="26" font-weight="700" fill="#6d685c">rock lost behind the line</text></g>
      <g ${kit.fade(p * 3 - 1.8)}><text x="450" y="500" font-size="34" font-weight="900" fill="#2b2b2b">= extra concrete</text>
      <text x="450" y="545" font-size="26" font-weight="700" fill="#6d685c">+ a cracked, weaker wall</text></g>`);
  const detailScan = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M60 470 H940" stroke="#2b2b2b" stroke-width="6" stroke-dasharray="20 14"/>
      <text x="60" y="520" font-size="26" font-weight="800" fill="#6d685c">MODEL: FLOOR LEVEL</text>
      ${Array.from({ length: 44 }, (_, i) => { const x = 80 + i * 20; const hump = Math.exp(-(((x - 600) / 60) ** 2)) * 120; const y = 462 - hump + Math.sin(i * 1.7) * 6; return `<circle cx="${x}" cy="${y}" r="8" fill="${hump > 20 ? '#ff3b30' : '#3ddc84'}" ${kit.fade(p * 9 - i / 5)}/>`; }).join('')}
      <g ${kit.fade(p * 3 - 1.2)}><rect x="470" y="160" width="270" height="110" rx="18" fill="#111"/>
      <text x="605" y="228" text-anchor="middle" font-size="40" font-weight="900" fill="#ff3b30">TOO HIGH</text></g>
      <path d="M605 270 V320" stroke="#111" stroke-width="6" ${kit.fade(p * 3 - 1.2)}/>`);

  // ------------------------------------------------------------------ helpers
  const chunkAt = (k, tb, mode) => {
    const fc = (NC - 1 - k.c) * 0.28;
    if (mode === 'lock') { const a = clamp(tb / 0.5); return [k.x + (rand(k.c, k.y) - 0.5) * 0.15 * a, k.y + 0.25 * a * (k.y - FLOOR) / 3, k.z, a > 0]; }
    const a = clamp((tb - fc) / 1.0);
    if (tb < fc) return [k.x, k.y, k.z, false];
    const e = kit.ease.out(a);
    return [lerp(k.x, k.x1, e), lerp(k.y, k.y1, kit.ease.inOut(a)) + k.h * 4 * a * (1 - a), lerp(k.z, k.z1, e), true, a];
  };
  const benchUntil = (xEdge) => {
    const pts = [[PX0, 0]];
    for (let x = PX0 + 0.25; x < xEdge; x += 0.25) pts.push([x, benchTop(x)]);
    pts.push([xEdge, benchTop(xEdge)], [xEdge, site.rockTop(xEdge)]);
    for (let x = xEdge - 0.25; x > PX0; x -= 0.25) pts.push([x, site.rockTop(x)]);
    pts.push([PX0, FLOOR]);
    return pts;
  };
  const crater = (d) => {
    const pts = [];
    for (let x = PX0; x <= SLOPE1; x += 0.25) {
      const c = Math.exp(-(((x - 0.6) / 1.9) ** 2)) * 2.3 * d;
      pts.push([x, Math.min(benchTop(x), Math.max(site.rockTop(x) + 0.05, benchTop(x) - c))]);
    }
    for (let x = SLOPE1; x > PX0; x -= 0.25) pts.push([x, site.rockTop(x)]);
    pts.push([PX0, FLOOR]);
    return pts;
  };
  const CRACKS = Array.from({ length: 22 }, (_, i) => {
    const a = -Math.PI * (0.1 + 0.8 * rand(i, 61)), L = 0.6 + rand(i, 62) * 0.9, depth = Math.floor(i / 6);
    return { x: 0.6 + Math.cos(a) * (0.5 + depth * 0.9), y: -1.6 + Math.sin(a) * (0.5 + depth * 1.0), L, a: a + (rand(i, 63) - 0.5) };
  });

  // ------------------------------------------------------------------ per-frame
  function update(t) {
    const s = stageState(0);
    let flash = 0, shake = 0;

    // --- chapter 1: one big hole
    const bigHole = kit.window(t, S('naive') + 0.3, S('grid') + 0.4, 0.5, 0.3);
    const tBoom1 = S('fly') - 0.1;
    const boom1 = t < S('grid') ? ramp(t, tBoom1, tBoom1 + 0.6, 'out') : 1 - ramp(t, S('grid'), S('grid') + 0.7);
    flash += 0.85 * kit.window(t, tBoom1, tBoom1 + 0.35, 0.02, 0.3);
    shake += 0.9 * kit.window(t, tBoom1, tBoom1 + 1.4, 0.05, 1.0);
    const cracksP = t < S('grid') ? ramp(t, S('boulders') + 0.8, E('boulders')) : 1 - ramp(t, S('grid'), S('grid') + 0.6);
    // --- grid of holes
    const gridP = ramp(t, S('grid') + 0.6, S('even') + 0.4, 'linear');
    // --- chapter 2: all at once (lock) then sequence
    const tLock = S('lock') - 0.1;
    const lockP = t >= tLock && t < S('freeface') + 0.4 ? clamp((t - tLock) / 0.5) * (1 - ramp(t, S('freeface'), S('freeface') + 0.4)) : 0;
    flash += 0.8 * kit.window(t, tLock, tLock + 0.3, 0.02, 0.25);
    shake += 1.0 * kit.window(t, tLock, tLock + 2.4, 0.05, 1.6);
    const tSeq = S('seq') + 1.3;
    // blast clock: sequence -> hold -> rewind (presplit chapter) -> refire faster
    const SEQ_END = (NC - 1) * 0.28 + 1.1;
    const tRew0 = S('close') + 0.1, tRew1 = tRew0 + 1.2, tRefire = S('line') + 0.9;
    let tb = -1, speed = 1;
    if (t >= tSeq && t < tRew0) tb = (t - tSeq);
    else if (t >= tRew0 && t < tRefire) tb = SEQ_END * (1 - ramp(t, tRew0, tRew1));
    else if (t >= tRefire) { tb = (t - tRefire) * 1.7; speed = 1.7; }
    if (t >= tRew1 && t < tRefire) tb = -1;
    tb = Math.min(tb, SEQ_END);
    const blasting = tb >= 0;
    // overbreak during the first sequence only
    const ob = t < tRew0 ? ramp(t, S('shatter') + 0.2, E('shatter')) : 1 - ramp(t, tRew0, tRew1);
    // presplit
    const contour = ramp(t, S('close') + 1.4, S('close') + Du('close') * 0.85, 'linear') * (1 - ramp(t, tRefire + 1.6, tRefire + 2.4));
    const tSplit = S('line') + 0.2;
    const splitP = kit.window(t, tSplit, tSplit + 0.9, 0.05, 0.6);
    flash += 0.5 * kit.window(t, tSplit, tSplit + 0.3, 0.02, 0.25);
    // haul + survey
    const haul = ramp(t, S('haul') + 0.2, S('eye') + 0.8, 'linear');
    const scanP = ramp(t, S('scan') + 0.6, S('compare') + 0.6, 'linear');
    const ptsVis = kit.window(t, S('scan') + 0.4, S('outro2') + 0.3, 0.3, 1.0);
    const bumpGone = ramp(t, S('compare') + Du('compare') * 0.65, E('compare') + 0.4);

    // --- bench + chunks
    const fired = (c) => blasting && tb >= (NC - 1 - c) * 0.28;
    if (lockP > 0) { s.bench = 1; site.meshes.bench.custom = true; site.meshes.bench.visible = false; }
    let xEdge = SLOPE1 + 0.3;
    if (blasting) { for (let c = NC - 1; c >= 0; c--) if (fired(c)) xEdge = colX(c) - 0.63; }
    const allFired = blasting && tb >= (NC - 1) * 0.28;
    s.bench = lockP > 0 ? 0 : (allFired ? 0 : 1);
    s.ob = clamp(ob);
    s.crushed = allFired ? 1 : 0;
    s.loose = allFired && t > tRew1 + 0.5 ? 1 : (allFired && t < tRew0 ? 1 : 0);
    if (t > tRefire + 1) s.loose = 1;
    s.debris = ramp(t, S('eye'), S('eye') + 1.2);
    site.set(s, t);
    // custom bench shapes: crater (ch1) or partial bench while firing
    const benchMesh = site.meshes.bench;
    if (lockP > 0) benchMesh.visible = false;
    else if (boom1 > 0) { benchMesh.visible = true; benchMesh.set(crater(boom1)); }
    else if (blasting && !allFired) { benchMesh.visible = true; benchMesh.set(benchUntil(Math.max(PX0 + 0.05, xEdge))); }
    else if (!allFired) { benchMesh.visible = true; benchMesh.set(benchUntil(SLOPE1 + 0.3)); }

    benchMoss.visible = benchMesh.visible && boom1 <= 0 && lockP <= 0;
    if (benchMoss.visible) { const xm = Math.min(SLOPE0, blasting && !allFired ? xEdge : SLOPE0); benchMoss.visible = xm > PX0 + 0.1; if (benchMoss.visible) benchMoss.set([[PX0, 0], [xm, 0], [xm, 0.12], [PX0, 0.12]]); }
    chunks.begin();
    const flashList = [];
    if (lockP > 0) {
      for (const k of CH) { const [x, y, z] = chunkAt(k, (t - tLock), 'lock'); chunks.push(x, y, z, k.s * 1.25, k.c, k.z); }
    } else if (blasting) {
      for (let i = 0; i < CH.length; i++) {
        const k = CH[i]; const [x, y, z, on, a] = chunkAt(k, tb, 'seq');
        if (!on) continue;
        if (x > 6.0 - 16 * haul + 6.5 && haul > 0) continue;
        if (haul > 0 && k.x1 > 12 - 19 * haul) continue;
        chunks.push(x, Math.max(y, FLOOR + 0.25), z, k.s * (a < 1 ? 1.1 : 1), (a ?? 1) * 4 + k.c, (a ?? 1) * 3);
      }
      for (let c = 0; c < NC; c++) { const fc = (NC - 1 - c) * 0.28, f = clamp(1 - (tb - fc) / (0.35 / speed)); if (tb >= fc && f > 0) flashList.push([c, f]); }
    }
    chunks.end();
    if (blasting && t > tSeq && tb < SEQ_END - 1) shake = Math.max(shake, 0.35);

    // flyrock + boulders (chapter 1)
    fly.begin(); boulders.begin();
    if (boom1 > 0 && t < S('grid') + 0.7) {
      const a = (t - tBoom1);
      for (let i = 0; i < 60; i++) {
        const ang = (rand(i, 71) - 0.5) * 1.6, v = 7 + rand(i, 72) * 7;
        const x = 0.6 + Math.sin(ang) * v * a * 0.6, y = -1 + Math.cos(ang) * v * a - 4.9 * a * a * 0.4, z = (rand(i, 73) - 0.5) * 4 + (rand(i, 74) - 0.5) * a * 3;
        if (y < -0.5 || t > S('grid')) continue;
        fly.push(x, y, z, 1, a * 5, a * 3);
      }
      const bl = ramp(t, tBoom1 + 0.2, tBoom1 + 1.5, 'outBounce') * (1 - ramp(t, S('grid'), S('grid') + 0.7));
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1, x = 0.6 + side * (2.4 + rand(i, 81) * 1.4), z = -2 + i * 0.9;
        boulders.push(x, lerp(-0.6, 0.55, bl), z, bl > 0.02 ? 1.0 + rand(i, 82) * 0.6 : 0, i, i * 2);
      }
    }
    fly.end(); boulders.end();

    // cracks on the cut face (ch1)
    const Z0M = new THREE.Matrix4().makeScale(0, 0, 0), zAx = new THREE.Vector3(0, 0, 1);
    const seg = (i, x, y, a, L) => cracks.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2, FRONT + 0.02), new THREE.Quaternion().setFromAxisAngle(zAx, a), new THREE.Vector3(Math.max(L, 1e-3), 1, 1)));
    CRACKS.forEach((c, i) => { const p = clamp(cracksP * 1.6 - i / 22 * 0.6); if (p > 0) seg(i, c.x, c.y, c.a, c.L * p); else cracks.setMatrixAt(i, Z0M); });
    for (let i = 0; i < 12; i++) {
      if (ob <= 0.05) { cracks.setMatrixAt(22 + i, Z0M); continue; }
      const a = Math.PI + (rand(i, 92) - 0.5) * 0.9;
      seg(22 + i, PX0 - 0.6 * ob, -0.3 - i * 0.24, a, (0.5 + rand(i, 91) * 0.9) * ob);
    }
    cracks.count = 34; cracks.instanceMatrix.needsUpdate = true;

    // collars + hole lines on the cut face
    collars.begin(); holeLines.begin(); chargeLines.begin();
    if (bigHole > 0 && boom1 <= 0) {
      collars.push(0.6, 0.02, 0.4, 4 * bigHole);
      holeLines.push(0.6, -1.7, FRONT + 0.01, 1); holeLines.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(0.6, -1.65, FRONT + 0.01), new THREE.Quaternion(), new THREE.Vector3(0.5 * bigHole, 3.3, 1)));
      chargeLines.push(0.6, -2.4, FRONT + 0.02, 1); chargeLines.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(0.6, -2.3, FRONT + 0.02), new THREE.Quaternion(), new THREE.Vector3(0.36 * bigHole, 1.9 * ramp(t, S('naive') + 1.2, S('naive') + 2.2), 1)));
    }
    let nh = 0;
    const holesVis = gridP > 0 && !allFired && lockP <= 0;
    if (holesVis || (blasting && !allFired)) {
      for (let c = 0; c < NC; c++) {
        if (fired(c)) continue;
        if (c / NC > gridP * 1.05) continue;
        for (let r = 0; r < 5; r++) collars.push(colX(c), benchTop(colX(c)) + 0.02, ROWS[r], 1);
        const top = benchTop(colX(c));
        holeLines.setMatrixAt(nh, new THREE.Matrix4().compose(new THREE.Vector3(colX(c), (top + FLOOR - 0.3) / 2, FRONT + 0.01), new THREE.Quaternion(), new THREE.Vector3(0.13, top - FLOOR + 0.3, 1)));
        chargeLines.setMatrixAt(nh, new THREE.Matrix4().compose(new THREE.Vector3(colX(c), (FLOOR - 0.3 + FLOOR + 0.55 * (top - FLOOR)) / 2, FRONT + 0.02), new THREE.Quaternion(), new THREE.Vector3(0.09, 0.55 * (top - FLOOR) + 0.3, 1)));
        nh++;
      }
    }
    // contour holes (presplit) along the left and back walls
    if (contour > 0) {
      const n = Math.floor(contour * 40);
      for (let i = 0; i < Math.min(n, 22); i++) collars.push(PX0 + 0.05, 0.02, PZB + 0.15 + i * 0.3, 0.7);
      for (let i = 0; i < Math.max(0, n - 22); i++) collars.push(PX0 + 0.3 + i * 0.55, 0.02, PZB + 0.05, 0.7);
    }
    if (bigHole > 0 && boom1 <= 0) { holeLines.count = Math.max(1, nh); chargeLines.count = Math.max(1, nh); }
    collars.end();
    holeLines.count = (bigHole > 0 && boom1 <= 0) ? 1 : nh; holeLines.instanceMatrix.needsUpdate = true;
    chargeLines.count = holeLines.count; chargeLines.instanceMatrix.needsUpdate = true;

    // detonation flashes
    flashes.begin();
    for (const [c, f] of flashList) for (let r = 0; r < 5; r++) flashes.push(colX(c), benchTop(colX(c)) + 0.2, ROWS[r], 0.4 + 1.4 * f);
    if (lockP > 0 && t - tLock < 0.35) for (let c = 0; c < NC; c++) for (let r = 0; r < 5; r++) flashes.push(colX(c), 0.2, ROWS[r], 1.6);
    if (boom1 > 0 && t - tBoom1 < 0.4) flashes.push(0.6, 0.3, 0.4, 6 * (1 - (t - tBoom1) / 0.4));
    flashes.end();
    flash += blasting && flashList.length ? 0.12 : 0;

    // vibration rings (lock)
    rings.begin();
    if (lockP > 0) for (let k = 0; k < 4; k++) {
      const age = fract((t - tLock) * 0.7 + k * 0.25), R = 1 + age * 11;
      for (let i = 0; i < 100; i++) { const a = i / 100 * Math.PI * 2, x = 0.5 + Math.cos(a) * R, z = Math.sin(a) * R * 0.8; if (z > Z1 || x < -11.5 || x > 11.5 || z < -6.8) continue; rings.push(x, (x > SLOPE1 ? FLOOR + 0.25 : x < PX0 ? 0.15 : 0.15), z, (1 - age) * 1.2); }
    }
    rings.end();

    // free face + design line
    const ffP = kit.window(t, S('freeface') + 0.4, S('rows') + 0.8, 0.4, 0.5);
    freeFace.visible = ffP > 0.01;
    freeFace.material.opacity = 0.55 * ffP;
    const sl = Math.hypot(SLOPE1 - SLOPE0, -FLOOR);
    freeFace.position.set((SLOPE0 + SLOPE1) / 2 + 0.03, FLOOR / 2 + 0.03, (PZB + Z1) / 2);
    freeFace.scale.set(sl, Z1 - PZB, 1);
    freeFace.rotation.set(-Math.PI / 2, Math.atan2(-FLOOR, SLOPE1 - SLOPE0) * 0 + 0, 0);
    freeFace.rotation.set(0, Math.PI / 2, 0); freeFace.rotateX(0); freeFace.rotateOnAxis(new THREE.Vector3(1, 0, 0), 0);
    freeFace.quaternion.setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -(Math.PI / 2 - Math.atan2(-FLOOR, SLOPE1 - SLOPE0))));
    const dl = kit.window(t, S('walls') + 0.3, S('haul'), 0.4, 0.5);
    designLine.begin();
    if (dl > 0) for (let i = 0; i < 14; i++) designLine.push(PX0, -0.15 - i * 0.235, FRONT + 0.03, dl);
    designLine.end();
    splitGlow.visible = splitP > 0.01;
    splitGlow.scale.set(1 + 2 * splitP, 1, 1);

    // loader
    loader.visible = kit.window(t, S('haul') - 0.3, E('eye') + 0.2, 0.5, 0.5) > 0.01;
    const lx = 12 - 19 * haul + 1.2 + Math.sin(t * 2.4) * 0.6;
    loader.position.set(clamp(lx, PX0 + 1.4, 9), FLOOR + 0.22, 0.6);
    loader.rotation.y = Math.PI;

    // scanner + points + bumps
    scanner.visible = kit.window(t, S('scan') - 0.2, S('outro1') + 0.5, 0.4, 0.5) > 0.01;
    head.rotation.y = t * 3;
    bumps.begin();
    const bumpVis = allFired && haul > 0.6 ? (1 - bumpGone) : 0;
    if (bumpVis > 0.01) BUMPS.forEach(([x, z], i) => bumps.push(x, FLOOR + 0.05, z, bumpVis, i, i * 2));
    bumps.end();
    ptGreen.begin(); ptRed.begin();
    if (ptsVis > 0) {
      const sweep = scanP * Math.PI * 2;
      PTS.forEach((p, i) => {
        const ang = fract(Math.atan2(p[2] - SCN[2], p[0] - SCN[0]) / (Math.PI * 2) + 0.5) * Math.PI * 2;
        if (ang > sweep) return;
        const pulse = 1 + 0.25 * Math.sin(t * 8);
        if (nearBump[i] && bumpGone < 0.9) ptRed.push(p[0], p[1] + 0.35 * (1 - bumpGone) * Math.exp(-(0)), p[2], ptsVis * pulse);
        else ptGreen.push(p[0], p[1], p[2], ptsVis);
      });
    }
    ptGreen.end(); ptRed.end();

    // ---------------------------------------------------------------- camera
    const cam = site.camera(t, [
      { t: 0, ...HANDOFF },
      { t: S('naive') + 1.2, pos: [6, 3.5, 15], target: [0.5, -1.4, 1.5], move: 2.2 },
      { t: S('fly') + 0.6, pos: [12, 8, 21], target: [0.5, 0.5, 0], move: 0.8 },
      { t: S('boulders') + 1.2, pos: [5, 1.5, 17], target: [0.6, -2.2, 1.5], move: 1.6 },
      { t: S('grid') + 1.0, pos: [7, 9, 14], target: [0.5, -1.2, 0.5], move: 1.6 },
      { t: S('same') + 0.6, pos: [11, 7, 19], target: [0.5, -1.2, 0], move: 1.4 },
      { t: S('freeface') + 0.8, pos: [13, 3, 14], target: [4.5, -1.8, 0.5], move: 1.6 },
      { t: S('seq') + 1.0, pos: [10, 6, 19], target: [1.2, -1.6, 0], move: 1.4 },
      { t: S('walls') + 0.8, pos: [1, 0.5, 13], target: [-4.5, -1.6, 2], move: 1.8 },
      { t: S('close') + 1.2, pos: [3, 6, 13], target: [-3.2, -1.2, 0.5], move: 1.4 },
      { t: S('line') + 1.6, pos: [10, 6, 19], target: [0, -1.5, 0], move: 1.2 },
      { t: S('haul') + 1.0, pos: [14, 6, 17], target: [2, -2, 0], move: 1.6 },
      { t: S('scan') + 0.8, pos: [9, 6.5, 13], target: [1, -2.5, 0.5], move: 1.6 },
      { t: E('compare'), pos: [6, 8, 12], target: [0.5, -2.8, 0.5], move: 2.5 },
      { t: E('outro2') + 1.6, ...HANDOFF, move: 3.2 },
    ], T);

    // ---------------------------------------------------------------- overlays
    let detail = null;
    const d1 = kit.window(t, S('rows') - 0.2, E('rows') + 0.5, 0.4, 0.35);
    const d2 = kit.window(t, S('overbreak') + 0.1, E('overbreak') + 0.4, 0.4, 0.35);
    const d3 = kit.window(t, S('compare') + 0.1, E('compare') + 0.3, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailDelay(ramp(t, S('rows') - 0.2, E('rows'), 'linear')), p: d1, anchor: [1, 0, 0], tag: 'SEEN FROM ABOVE' };
    if (d2 > 0) detail = { svg: detailOverbreak(ramp(t, S('overbreak'), E('overbreak'), 'linear')), p: d2, anchor: [PX0 - 0.4, -1.5, FRONT], tag: 'CROSS-SECTION' };
    if (d3 > 0) detail = { svg: detailScan(ramp(t, S('compare'), E('compare') - 0.5, 'linear')), p: d3, anchor: [1.3, FLOOR + 0.4, -1.6], tag: 'SCAN VS MODEL' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('FREE FACE', [6.2, -1.2, 2], S('freeface') + 0.6, E('seq')),
      lab('YOUR LINE', [PX0, 0.6, FRONT], S('walls') + 0.4, S('close')),
      lab('SOLID ROCK', [-8, -3, FRONT], S('intro') + 0.6, E('intro')),
    ];
    return { camera: cam, sky: PALETTE.sky, shake, flash: Math.min(flash, 0.9), detail, labels };
  }
  return { update };
}
