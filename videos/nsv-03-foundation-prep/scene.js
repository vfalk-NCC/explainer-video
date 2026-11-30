// 03 Foundation prep: rock cleaning -> levelling concrete -> rock anchors -> setting out.
import { createSite, stageState, HANDOFF, PALETTE, D } from '../nsv-site.js';

export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end, Du = T.dur;
  const site = createSite({ THREE, kit, scene });
  const { PX0, PZB, Z1, FLOOR, FRONT, FX, FZ0, LV, SLAB, EAVE, SLOPE1 } = D;

  // ---------------------------------------------------------------- props
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, transparent: true, opacity: 0.35, depthWrite: false, roughness: 0.6 });
  const ghostEdge = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  // test block (ch1): a foundation dropped on the crushed layer
  const block = new THREE.Group(); scene.add(block);
  const blockMesh = kit.box(4.2, 0.8, 3.0, site.mats.found, [0, 0.4, 0]); block.add(blockMesh);
  // ghost building on a ghost foundation (ch3)
  const ghost = new THREE.Group(); scene.add(ghost);
  const gFound = new THREE.Mesh(new THREE.BoxGeometry(2 * FX, 0.8, Z1 - FZ0), ghostMat); gFound.position.set(FX, 0.4, 0); ghost.add(gFound);
  const gBuild = new THREE.Mesh(new THREE.BoxGeometry(7.2, EAVE - SLAB + 0.4, 5.2), ghostMat); gBuild.position.set(FX, 0.8 + (EAVE - SLAB + 0.4) / 2, -0.2); ghost.add(gBuild);
  for (const m of [gFound, gBuild]) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), ghostEdge); e.position.copy(m.position); ghost.add(e); }
  ghost.position.set(-FX, LV, (FZ0 + Z1) / 2);          // pivot = windward-left bottom edge -> we rotate about the leeward edge below
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
  const wind = kit.particles(220, { geometry: new THREE.BoxGeometry(0.9, 0.04, 0.04), material: windMat }); scene.add(wind);
  const upArrow = kit.arrow(0xe0453a, 0.14), downArrow = kit.arrow(0x3a9be8, 0.14), holdArrows = [0, 1, 2].map(() => kit.arrow(0xffd23f, 0.1));
  scene.add(upArrow, downArrow, ...holdArrows);
  // water lance + spray (ch1)
  const jetMat = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, emissive: 0x2a6fa8, emissiveIntensity: 0.5, transparent: true, opacity: 0.85, depthWrite: false });
  const jet = kit.particles(500, { geometry: new THREE.SphereGeometry(0.06, 5, 4), material: jetMat }); scene.add(jet);
  const squeeze = kit.particles(60, { geometry: new THREE.DodecahedronGeometry(0.12, 0), material: site.mats.crushed }); scene.add(squeeze);
  const pourMat = new THREE.MeshStandardMaterial({ color: 0xb9b4a7, roughness: 0.9 });
  const pour = kit.particles(300, { geometry: new THREE.SphereGeometry(0.09, 6, 4), material: pourMat }); scene.add(pour);
  // a form panel rocking on the bumpy floor (ch2)
  const panel = kit.box(2.4, 0.9, 0.08, site.mats.form, [0, 0, 0]); scene.add(panel);
  const levelLine = kit.particles(40, { geometry: new THREE.BoxGeometry(0.2, 0.05, 0.02), material: new THREE.MeshBasicMaterial({ color: 0xffd23f }) }); scene.add(levelLine);
  // drill mast (ch3)
  const mast = new THREE.Group(); scene.add(mast);
  const yel = new THREE.MeshStandardMaterial({ color: 0xf2b630, roughness: 0.6 });
  mast.add(kit.box(1.6, 0.5, 1.1, site.mats.machDark, [0, 0.25, 0]), kit.box(1.1, 0.7, 0.9, yel, [-0.2, 0.85, 0]), kit.box(0.16, 3.0, 0.16, yel, [0.75, 1.9, 0]));
  const bit = site.cyl(0.05, site.mats.bolt);
  // total station + laser beams (ch4)
  const station = new THREE.Group(); scene.add(station);
  station.add(kit.box(0.28, 0.32, 0.22, new THREE.MeshStandardMaterial({ color: 0xf2b630 }), [0, 1.5, 0]), kit.box(0.12, 0.12, 0.3, site.mats.machDark, [0, 1.62, 0.1]));
  for (let i = 0; i < 3; i++) { const a = i * 2.1; const leg = site.between(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 5), site.mats.frame), [0, 1.35, 0], [Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45]); station.add(leg); }
  const ST = [7.6, FLOOR + 0.22, 2.4];
  station.position.set(...ST);
  const beam = site.cyl(0.02, new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
  // ghost column base that misses its bolts (ch4)
  const misCol = new THREE.Group(); scene.add(misCol);
  misCol.add(kit.box(0.7, 0.05, 0.7, ghostMat, [0, 0, 0]), kit.box(0.34, 1.8, 0.34, ghostMat, [0, 0.9, 0]));
  const xMat = new THREE.MeshBasicMaterial({ color: 0xe0453a });
  const xMark = new THREE.Group(); xMark.add(kit.box(0.9, 0.08, 0.08, xMat, [0, 0, 0]), kit.box(0.9, 0.08, 0.08, xMat, [0, 0, 0])); xMark.children[0].rotation.y = 0.8; xMark.children[1].rotation.y = -0.8; scene.add(xMark);

  // ---------------------------------------------------------------- close-ups
  const detailLayer = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="420" width="1000" height="280" fill="#737980"/>
      <path d="M0 420 ${Array.from({ length: 21 }, (_, i) => `L${i * 50} ${420 - 10 * Math.sin(i * 1.7)}`).join(' ')} L1000 330 L0 330 Z" fill="#5b544b"/>
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${20 + rand(i, 1) * 960}" cy="${340 + rand(i, 2) * 70}" r="${6 + rand(i, 3) * 12}" fill="#8d867c"/>`).join('')}
      <rect x="${300}" y="${330 - 120 + 40 * clamp(p * 2 - 0.8)}" width="400" height="120" fill="#c9c4b8" transform="rotate(${4 * clamp(p * 2 - 0.8)} 500 330)" ${kit.fade(p * 3 - 0.4)}/>
      <path d="M500 60 V${190 + 40 * clamp(p * 2 - 0.8)}" stroke="#e0453a" stroke-width="14" ${kit.fade(p * 3 - 0.6)}/><path d="M475 ${185 + 40 * clamp(p * 2 - 0.8)} h50 l-25 30 z" fill="#e0453a" ${kit.fade(p * 3 - 0.6)}/>
      <text x="30" y="380" font-size="28" font-weight="900" fill="#fff">CRUSHED LAYER</text>
      <text x="30" y="560" font-size="28" font-weight="900" fill="#fff">SOUND ROCK</text>
      <g ${kit.fade(p * 3 - 1.8)}><text x="740" y="140" font-size="36" font-weight="900" fill="#e0453a">SINKS</text><text x="740" y="180" font-size="36" font-weight="900" fill="#e0453a">+ TILTS</text></g>`);
  const detailUplift = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="500" width="1000" height="200" fill="#737980"/>
      <rect x="250" y="420" width="500" height="80" fill="#c9c4b8"/>
      <rect x="320" y="120" width="360" height="300" fill="none" stroke="#3f6ea6" stroke-width="14"/>
      ${[0, 1, 2, 3].map(i => `<path d="M40 ${150 + i * 70} h${170 * clamp(p * 3 - i * 0.2)}" stroke="#9ac8ef" stroke-width="12" stroke-linecap="round"/>`).join('')}
      <path d="M310 400 V${400 - 160 * clamp(p * 2 - 0.4)}" stroke="#e0453a" stroke-width="16"/><path d="M285 ${400 - 160 * clamp(p * 2 - 0.4)} h50 l-25 -32 z" fill="#e0453a" ${kit.fade(p * 3 - 1)}/>
      <path d="M690 250 V${250 + 160 * clamp(p * 2 - 0.4)}" stroke="#3a9be8" stroke-width="16"/><path d="M665 ${250 + 160 * clamp(p * 2 - 0.4)} h50 l-25 32 z" fill="#3a9be8" ${kit.fade(p * 3 - 1)}/>
      <g ${kit.fade(p * 3 - 1.4)}><text x="40" y="620" font-size="32" font-weight="900" fill="#fff">WINDWARD: PULLS UP</text>
      <text x="960" y="620" text-anchor="end" font-size="32" font-weight="900" fill="#fff">LEEWARD: PUSHES DOWN</text></g>`);

  // ---------------------------------------------------------------- per-frame
  function update(t) {
    const s = stageState(2);
    let shake = 0;
    // ch1
    const blockIn = t < S('wash') ? ramp(t, S('sink') - 0.4, S('sink') + 0.9, 'out') : 0;
    const sinkA = t < S('wash') ? ramp(t, S('sink') + 1.2, E('sink'), 'inOut') : 1 - ramp(t, S('wash'), S('wash') + 0.5);
    const blockVis = t < S('wash') + 0.5 ? kit.window(t, S('sink') - 0.4, S('wash') + 0.5, 0.3, 0.5) : 0;
    const cleanP = ramp(t, S('wash') + 0.8, E('grip') - 0.2, 'linear');
    // ch2
    const rock = kit.window(t, S('bumpy') + 0.6, S('fill') + 0.6, 0.4, 0.4);
    const levelP = ramp(t, S('fill') + 0.6, E('fill') + 0.2, 'inOut');
    // ch3
    const ghostVis = kit.window(t, S('wind') + 0.2, S('term3') + 0.4, 0.6, 0.6);
    const windP = kit.window(t, S('wind') + 0.6, S('bars') + 0.6, 0.6, 0.6) + kit.window(t, S('hold') + 0.2, S('term3') + 0.4, 0.6, 0.6);
    const pullP = kit.window(t, S('pull') + 0.3, S('bars') + 0.4, 0.5, 0.4);
    const lift = t < S('bars') ? ramp(t, S('lift') + 1.0, E('lift') + 0.3, 'inOut') : 1 - ramp(t, S('bars'), S('bars') + 0.6);
    const anchorP = ramp(t, S('bars') + 0.9, E('bars'), 'linear');
    const holdP = kit.window(t, S('hold') + 0.4, S('term3') + 0.5, 0.5, 0.5);
    // ch4
    const missP = kit.window(t, S('fit') + 0.2, S('station') + 0.3, 0.5, 0.4);
    const marksP = ramp(t, S('station') + 1.4, E('station') + 0.4, 'linear');

    s.clean = cleanP;
    s.debris = 1; s.crushed = 1;
    if (cleanP >= 1) { s.debris = 0; s.crushed = 0; }
    s.level = levelP;
    s.anchors = anchorP;
    s.marks = marksP;
    site.set(s, t);
    const xc = lerp(SLOPE1, PX0, cleanP);

    // test block
    block.visible = blockVis > 0.01;
    block.position.set(-0.5, FLOOR + 0.27 + (1 - blockIn) * 4 - sinkA * 0.25, 0.5);
    block.rotation.set(0.05 * sinkA, 0, -0.09 * sinkA);
    squeeze.begin();
    if (sinkA > 0.05) for (let i = 0; i < 60; i++) { const a = rand(i, 1) * Math.PI * 2, r = 2.3 + sinkA * (0.4 + rand(i, 2) * 0.9); squeeze.push(-0.5 + Math.cos(a) * r, FLOOR + 0.3 + rand(i, 3) * 0.1, 0.5 + Math.sin(a) * r * 0.75, sinkA, i, i); }
    squeeze.end();
    shake += 0.4 * kit.window(t, S('sink') + 0.7, S('sink') + 1.4, 0.05, 0.5);

    // water jet at the cleaning front
    jet.begin();
    const jetOn = kit.window(t, S('wash') + 0.6, E('grip') - 0.1, 0.3, 0.3);
    if (jetOn > 0) {
      const nz = [xc + 1.6, FLOOR + 1.6, 0.6 + Math.sin(t * 2.1) * 2.2];
      for (let i = 0; i < 500; i++) {
        const u = fract(t * 2.5 + rand(i, 1)), tx = xc + (rand(i, 2) - 0.5) * 0.6, tz = clamp(nz[2] + (rand(i, 3) - 0.5) * 1.2, PZB + 0.2, Z1 - 0.1);
        if (u < 0.8) jet.push(lerp(nz[0], tx, u / 0.8), lerp(nz[1], FLOOR + 0.3, u / 0.8), lerp(nz[2], tz, u / 0.8), jetOn);
        else { const a = (u - 0.8) / 0.2; jet.push(tx + (rand(i, 4) - 0.5) * a * 1.4, FLOOR + 0.3 + Math.sin(a * Math.PI) * 0.6, tz + (rand(i, 5) - 0.5) * a * 1.4, jetOn * (1 - a)); }
      }
    }
    jet.end();

    // rocking panel + target level line
    panel.visible = rock > 0.01;
    panel.position.set(-1.0, site.rockTop(-1.0) + 0.48, -1.2);
    panel.rotation.set(0, 0, 0.12 * Math.sin(t * 3.2) + 0.08);
    levelLine.begin();
    const ll = kit.window(t, S('flat') + 0.3, S('term2') + 0.6, 0.4, 0.4);
    if (ll > 0) for (let i = 0; i < 30; i++) levelLine.push(-FX + i * 0.3, LV, FRONT + 0.03, ll);
    levelLine.end();
    pour.begin();
    if (levelP > 0 && levelP < 1) for (let i = 0; i < 300; i++) {
      const u = fract(t * 1.8 + rand(i, 1)), x0 = lerp(FX, -FX, levelP);
      pour.push(x0 + (rand(i, 2) - 0.5) * 0.3, lerp(1.8, LV, u), 1.0 + (rand(i, 3) - 0.5) * 0.3, 1);
    }
    pour.end();

    // ghost building: wind lifts the windward edge (rotation about the leeward bottom edge)
    ghost.visible = ghostVis > 0.01;
    ghostMat.opacity = 0.42 * ghostVis; ghostEdge.opacity = 0.9 * ghostVis;
    const ang = lift * 0.2 + Math.sin(t * 9) * 0.006 * lift;
    ghost.position.set(FX - Math.cos(ang) * 2 * FX, LV + Math.sin(ang) * 2 * FX, (FZ0 + Z1) / 2);
    ghost.rotation.set(0, 0, -ang);
    shake += 0.25 * lift;
    wind.begin();
    if (windP > 0) for (let i = 0; i < 220; i++) {
      const u = fract(t * 0.9 + rand(i, 1)), y = SLAB + 0.3 + rand(i, 2) * 5.5, z = -3 + rand(i, 3) * 6.2;
      let x = -11 + u * 14;
      if (x > -FX - 0.4 && y < EAVE + 1.2) { x = -FX - 0.4; }
      wind.push(x, y + (x >= -FX - 0.5 ? (u - 0.5) * 2 : 0), z, windP * (1 - u * 0.5));
    }
    wind.end();
    upArrow.set([-FX + 0.4, SLAB + 0.2, FRONT], [0, 1, 0], 2.0, pullP);
    downArrow.set([FX - 0.4, SLAB + 2.4, FRONT], [0, -1, 0], 2.0, pullP);
    holdArrows.forEach((a, i) => a.set([-D.CX + i * D.CX, -3.8, FRONT + 0.1], [0, -1, 0], 1.5, holdP));
    // drill mast follows the anchor being drilled
    mast.visible = kit.window(t, S('bars') + 0.3, E('bars') + 0.4, 0.4, 0.4) > 0.01;
    const ai = clamp(Math.floor(anchorP * 15), 0, 14);
    const AX = [...D.COLS.flatMap(([x, z]) => [[x - 0.18, z], [x + 0.18, z]]), [-D.CX, FRONT], [D.CX, FRONT], [0, FRONT]][ai];
    mast.position.set(AX[0] - 0.75, LV, Math.min(AX[1], Z1 - 0.6));
    bit.visible = mast.visible;
    const drillDepth = fract(anchorP * 15);
    site.between(bit, [AX[0], LV + 2.8, Math.min(AX[1], Z1 - 0.6)], [AX[0], LV + 0.2 - 2.5 * drillDepth, Math.min(AX[1], Z1 - 0.6)]);

    // setting out
    misCol.visible = xMark.visible = missP > 0.01;
    misCol.position.set(D.COLS[4][0] + 0.45, LV + 0.9, D.COLS[4][1] - 0.3);
    xMark.position.set(D.COLS[4][0] + 0.45, LV + 0.95, D.COLS[4][1] - 0.3); xMark.scale.setScalar(missP);
    station.visible = kit.window(t, S('station') - 0.2, S('outro1') + 1, 0.5, 0.6) > 0.01;
    beam.visible = marksP > 0 && marksP < 1;
    if (beam.visible) { const k = fract(t * 1.3); site.between(beam, [ST[0], ST[1] + 1.62, ST[2]], [lerp(-FX, FX, k), LV + 0.02, lerp(FZ0, Z1 - 0.3, fract(t * 0.71))]); }

    // ---------------------------------------------------------------- camera
    const cam = site.camera(t, [
      { t: 0, ...HANDOFF },
      { t: S('pour') + 1.0, pos: [6, 1.2, 13], target: [-0.5, -2.8, 1.5], move: 2.2 },
      { t: S('layer') + 1.0, pos: [1.5, -1.6, 11], target: [-1, -3.1, 2.5], move: 1.6 },
      { t: S('sink') + 1.0, pos: [6, 1.5, 14], target: [-0.5, -2.4, 1], move: 1.4 },
      { t: S('wash') + 1.5, pos: [9, 4, 15], target: [0, -2.8, 0.5], move: 1.6 },
      { t: S('bumpy') + 0.8, pos: [2, -2.0, 11], target: [-0.5, -3.1, 2.5], move: 1.6 },
      { t: S('fill') + 1.0, pos: [7, 2, 14], target: [0, -2.9, 1], move: 1.6 },
      { t: S('wind') + 1.0, pos: [13, 6, 22], target: [0, 0.5, 0], move: 1.8 },
      { t: S('bars') + 1.0, pos: [8, 2.5, 16], target: [0, -3.5, 1], move: 1.6 },
      { t: S('hold') + 0.6, pos: [12, 5, 21], target: [0, -1, 0], move: 1.4 },
      { t: S('exact') + 1.0, pos: [8, 6, 13], target: [0, -3, 0.5], move: 1.6 },
      { t: S('station') + 1.2, pos: [11, 7, 15], target: [1, -3, 0.5], move: 1.6 },
      { t: E('outro2') + 1.6, ...HANDOFF, move: 3.4 },
    ], T);

    let detail = null;
    const d1 = kit.window(t, S('sink') - 0.2, E('sink') + 0.3, 0.4, 0.35);
    const d2 = kit.window(t, S('pull') + 0.2, E('lift') + 0.2, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailLayer(ramp(t, S('sink') - 0.2, E('sink'), 'linear')), p: d1, anchor: [-0.5, FLOOR + 0.25, FRONT], tag: 'CROSS-SECTION' };
    if (d2 > 0) detail = { svg: detailUplift(ramp(t, S('pull') + 0.2, E('pull') + 1, 'linear')), p: d2, anchor: [0, SLAB, 0], tag: 'WIND ON A BUILDING' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('CRUSHED ROCK', [-2.5, FLOOR + 0.2, FRONT], S('layer') + 0.4, S('sink')),
      lab('SOUND ROCK', [-2.5, FLOOR - 1.2, FRONT], S('grip'), E('grip') + 0.6),
      lab('TARGET LEVEL', [FX - 0.5, LV + 0.35, FRONT], S('flat') + 0.5, S('fill') + 1),
      lab('ROCK ANCHORS', [0, -5.2, FRONT], S('hold') + 0.3, E('term3')),
    ];
    return { camera: cam, sky: PALETTE.sky, shake, detail, labels };
  }
  return { update };
}
