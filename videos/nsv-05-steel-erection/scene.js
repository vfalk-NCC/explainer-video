// 05 Steel erection: grouting -> bracing -> erection sequence.
import { createSite, stageState, HANDOFF, PALETTE, D } from '../nsv-site.js';

export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end, Du = T.dur;
  const site = createSite({ THREE, kit, scene });
  const { FLOOR, FRONT, PED, BASE, EAVE, COLS } = D;
  const H = EAVE - BASE;

  // ---------------------------------------------------------------- props
  const yel = new THREE.MeshStandardMaterial({ color: 0xf2b630, roughness: 0.6 });
  const crane = new THREE.Group(); scene.add(crane);
  crane.add(kit.box(3.2, 1.0, 1.8, site.mats.machDark, [0, 0.5, 0]), kit.box(1.8, 1.0, 1.4, yel, [-0.3, 1.5, 0]));
  const CP = [9.6, FLOOR + 0.22, -1.6]; crane.position.set(...CP);
  const boomM = site.cyl(0.16, yel), line = site.cyl(0.015, site.mats.machDark), hook = kit.box(0.18, 0.25, 0.18, yel, [0, 0, 0]); scene.add(hook);
  const nutMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.5, roughness: 0.4, emissive: 0x332600 });
  const nuts = kit.particles(24, { geometry: new THREE.CylinderGeometry(0.06, 0.06, 0.05, 6), material: nutMat }); scene.add(nuts);
  const plumb = site.cyl(0.02, new THREE.MeshBasicMaterial({ color: 0xffd23f }));
  const missM = kit.box(0.08, 0.08, 0.08, new THREE.MeshBasicMaterial({ color: 0xe0453a }), [0, 0, 0]); scene.add(missM);
  const missBar = site.cyl(0.035, new THREE.MeshBasicMaterial({ color: 0xe0453a }));
  const groutMat = new THREE.MeshStandardMaterial({ color: 0x9d9a92 });
  const groutDrops = kit.particles(60, { geometry: new THREE.SphereGeometry(0.04, 5, 4), material: groutMat }); scene.add(groutDrops);
  const jointMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, depthWrite: false });
  const joints = kit.particles(12, { geometry: new THREE.SphereGeometry(0.2, 12, 8), material: jointMat }); scene.add(joints);
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
  const wind = kit.particles(240, { geometry: new THREE.BoxGeometry(0.9, 0.04, 0.04), material: windMat }); scene.add(wind);
  const windArrow = kit.arrow(0x9ac8ef, 0.16); scene.add(windArrow);
  const triMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-D.CX, BASE + 0.25, COLS[0][1] + 0.01), new THREE.Vector3(D.CX, BASE + 0.25, COLS[0][1] + 0.01), new THREE.Vector3(-D.CX, EAVE - 0.25, COLS[0][1] + 0.01)]), triMat); scene.add(tri);
  const bayBox = kit.box(2 * D.CX + 0.8, H + 0.8, COLS[2][1] - COLS[0][1] + 0.8, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.18, depthWrite: false }), [0, BASE + H / 2, (COLS[0][1] + COLS[2][1]) / 2]); scene.add(bayBox);

  // ---------------------------------------------------------------- close-ups
  const detailBase = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="470" width="1000" height="230" fill="#c9c4b8"/>
      ${[330, 670].map(x => `<rect x="${x - 10}" y="300" width="20" height="260" fill="#9aa3ab"/>`).join('')}
      <rect x="250" y="${400 - 0}" width="500" height="22" fill="#7d868f"/>
      <rect x="430" y="80" width="140" height="320" fill="#3f6ea6"/>
      ${[330, 670].map(x => `<rect x="${x - 26}" y="${428}" width="52" height="22" fill="#ffd23f" ${kit.fade(p * 3)}/><rect x="${x - 26}" y="${376}" width="52" height="22" fill="#55606b"/>`).join('')}
      <rect x="250" y="422" width="500" height="48" fill="#9d9a92" ${kit.fade(p * 3 - 1.4)}/>
      <g ${kit.fade(p * 3 - 0.4)}><text x="765" y="445" font-size="23" font-weight="900" fill="#b38a00">LEVELLING NUTS</text></g>
      <g ${kit.fade(p * 3 - 1.6)}><text x="765" y="510" font-size="23" font-weight="900" fill="#2b2b2b">NON-SHRINK GROUT</text></g>
      <path d="M140 80 V470" stroke="#2b2b2b" stroke-width="4" stroke-dasharray="10 8"/><text x="70" y="70" font-size="24" font-weight="800" fill="#6d685c">PLUMB</text>`);
  const detailTriangle = (p) => {
    const sh = 70 * Math.sin(p * Math.PI * 3) * (1 - clamp(p * 2 - 0.6));
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <text x="250" y="90" text-anchor="middle" font-size="32" font-weight="900" fill="#e0453a">HINGED BOX</text>
      <path d="M120 560 L${120 + sh * 1.6} 170 L${380 + sh * 1.6} 170 L380 560" fill="none" stroke="#3f6ea6" stroke-width="16" stroke-linejoin="round"/>
      ${[[120, 560], [120 + sh * 1.6, 170], [380 + sh * 1.6, 170], [380, 560]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#ffd23f"/>`).join('')}
      <g ${kit.fade(p * 3 - 1)}><text x="750" y="90" text-anchor="middle" font-size="32" font-weight="900" fill="#2b9a5a">TRIANGLE</text>
      <path d="M620 560 L620 170 L880 170 L880 560 Z M620 560 L880 170" fill="none" stroke="#3f6ea6" stroke-width="16" stroke-linejoin="round"/>
      <path d="M620 560 L880 170 L620 170 Z" fill="#ffd23f" opacity=".3"/>
      <text x="750" y="640" text-anchor="middle" font-size="30" font-weight="900" fill="#2b2b2b">CAN'T CHANGE SHAPE</text></g>`);
  };

  // ---------------------------------------------------------------- per-frame
  function update(t) {
    const s = stageState(4);
    let shake = 0;
    const DEMO = 3;
    // ---- ch1: demo column, then the rest of the first bay
    const lower = ramp(t, S('set') + 0.3, S('set') + 2.4, 'out');
    const lean = t < S('nuts') ? ramp(t, S('lean') + 0.3, S('lean') + 1.6) : 1 - ramp(t, S('nuts') + 0.2, S('nuts') + 1.4);
    const nutsP = ramp(t, S('nuts') + 0.2, S('nuts') + 1.0);
    const groutP = ramp(t, S('mortar') + 1.0, E('mortar'), 'linear');
    const others = [0, 1, 2].map(i => ramp(t, S('term1') - 0.2 + i * 0.5, S('term1') + 0.6 + i * 0.5, 'out'));
    // ---- ch2
    const beamsP = [ramp(t, S('beams') + 0.4, S('beams') + 1.2), ramp(t, S('beams') + 0.9, S('beams') + 1.7), ramp(t, S('beams') + 1.4, S('beams') + 2.2), ramp(t, S('beams') + 1.9, S('beams') + 2.7)];
    const hingeP = kit.window(t, S('hinge') + 0.2, S('diag') + 0.2, 0.4, 0.4);
    const windA = kit.window(t, S('fold') - 0.2, S('diag') + 0.4, 0.6, 0.4) + kit.window(t, S('square') + 0.2, S('term2') + 0.6, 0.6, 0.6);
    const rack = t < S('diag') ? ramp(t, S('fold') + 0.6, E('fold'), 'inOut') * 1.5 : (1 - ramp(t, S('diag'), S('diag') + 0.6)) * 1.5;
    const braceP = ramp(t, S('diag') + 0.8, E('diag') + 0.3, 'linear');
    const triP = kit.window(t, S('square') + 0.4, S('term2') + 0.4, 0.4, 0.4);
    // ---- ch3
    const lone = t < S('bay') ? ramp(t, S('random') - 0.6, S('random') + 0.6, 'out') : 0;
    const windB = kit.window(t, S('random') + 1.0, S('bay') + 0.2, 0.5, 0.3);
    const topple = t < S('bay') ? ramp(t, S('random') + 1.8, E('random'), 'in') : 1 - ramp(t, S('bay'), S('bay') + 0.4);
    const bayHi = kit.window(t, S('bay') + 0.3, S('attach') + 0.6, 0.4, 0.4);
    const c4 = ramp(t, S('attach') - 0.2, S('attach') + 0.6, 'out'), j1 = ramp(t, S('attach') + 0.5, S('attach') + 1.1);
    const c5 = ramp(t, S('attach') + 1.1, S('attach') + 1.9, 'out'), j3 = ramp(t, S('attach') + 1.8, S('attach') + 2.4), j6 = ramp(t, S('attach') + 2.3, S('attach') + 2.9);
    const purl = ramp(t, S('term3'), S('outro1') + 1.0, 'linear');

    s.cols[DEMO] = lower > 0 ? 1 : 0;
    s.colLift[DEMO] = (1 - lower) * 4.5 + nutsP * 0.0;
    s.colTilt[DEMO] = [0, -0.085 * lean];
    s.grout[DEMO] = groutP;
    [0, 1, 2].forEach((c, i) => { s.cols[c] = others[i] > 0 ? 1 : 0; s.colLift[c] = (1 - others[i]) * 4.5; s.grout[c] = others[i] >= 1 ? 1 : 0; });
    [0, 2, 4, 5].forEach((j, i) => { s.beams[j] = beamsP[i]; });
    s.rack = rack;
    s.braces = [0, 1, 2, 3, 4, 5].map(k => clamp(braceP * 6 - k));
    // the lone, unbraced column (ch3 failure) or the proper sequence
    if (lone > 0) { s.cols[4] = 1; s.colLift[4] = (1 - lone) * 4.5; s.colTilt[4] = [1.45 * topple, 0]; }
    if (c4 > 0) { s.cols[4] = 1; s.colLift[4] = (1 - c4) * 4.5; s.colTilt[4] = [0, 0]; s.grout[4] = 1; }
    s.beams[1] = j1;
    if (c5 > 0) { s.cols[5] = 1; s.colLift[5] = (1 - c5) * 4.5; s.grout[5] = 1; }
    s.beams[3] = j3; s.beams[6] = j6;
    s.purlins = purl;
    site.set(s, t);
    shake += 0.35 * kit.window(t, E('random') - 0.3, E('random') + 0.4, 0.05, 0.3);

    // crane: hook follows whatever is being lifted
    let load = null;
    const colTop = (i, lift) => [COLS[i][0], BASE + H + lift + 0.3, COLS[i][1]];
    if (lower > 0 && lower < 1) load = colTop(DEMO, s.colLift[DEMO]);
    else [0, 1, 2].forEach((c, i) => { if (others[i] > 0 && others[i] < 1) load = colTop(c, s.colLift[c]); });
    if (lone > 0 && lone < 1) load = colTop(4, s.colLift[4]);
    if (c4 > 0 && c4 < 1) load = colTop(4, s.colLift[4]);
    if (c5 > 0 && c5 < 1) load = colTop(5, s.colLift[5]);
    beamsP.forEach((b, i) => { if (b > 0 && b < 1) { const [a, c] = [[0, 2], [0, 1], [1, 3], [2, 3]][i].map(k => COLS[k]); load = [(a[0] + c[0]) / 2, EAVE + (1 - b) * 2.5 + 0.4, (a[1] + c[1]) / 2]; } });
    const idle = [5.5, 6.5, -0.5];
    const hk = load ?? idle;
    const tip = [hk[0] + 0.6, 9.2, hk[2] - 0.3];
    const piv = [CP[0] - 0.6, CP[1] + 2.0, CP[2]];
    crane.rotation.y = Math.atan2(-(tip[2] - piv[2]), tip[0] - piv[0]) + Math.PI;
    site.between(boomM, piv, tip);
    site.between(line, tip, hk);
    hook.position.set(hk[0], hk[1], hk[2]);
    const cv = Math.min(ramp(t, 0.8, 2.0, 'outBack'), 1 - ramp(t, E('outro2') - 0.6, E('outro2') + 0.4, 'in'));
    crane.visible = boomM.visible = line.visible = hook.visible = cv > 0.02;
    crane.scale.setScalar(Math.max(cv, 0.01));
    if (cv < 1) { const sc = (p) => [CP[0] + (p[0] - CP[0]) * cv, CP[1] + (p[1] - CP[1]) * cv, CP[2] + (p[2] - CP[2]) * cv]; site.between(boomM, sc(piv), sc(tip)); site.between(line, sc(tip), sc(hk)); hook.position.set(...sc(hk)); }

    // levelling nuts under the demo column plate (and grout pouring)
    nuts.begin();
    if (nutsP > 0) for (const [dx, dz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) nuts.push(COLS[DEMO][0] + dx, PED + 0.035, COLS[DEMO][1] + dz, nutsP);
    nuts.end();
    groutDrops.begin();
    if (groutP > 0 && groutP < 1) for (let i = 0; i < 60; i++) { const u = fract(t * 1.6 + rand(i, 1)); groutDrops.push(COLS[DEMO][0] - 0.45 - 0.5 * (1 - u), PED + 0.05 + 0.5 * (1 - u), COLS[DEMO][1] + (rand(i, 2) - 0.5) * 0.3, 1); }
    groutDrops.end();
    // plumb line + miss marker
    const plumbP = kit.window(t, S('lean') + 0.6, S('nuts') + 1.6, 0.4, 0.4);
    plumb.visible = missBar.visible = missM.visible = plumbP > 0.02;
    const [px, pz] = COLS[DEMO];
    site.between(plumb, [px, BASE, pz + 0.3], [px, EAVE + 0.4, pz + 0.3]);
    const topX = px + Math.sin(0.085 * lean) * H;
    site.between(missBar, [px, EAVE, pz + 0.3], [topX + 0.001, EAVE, pz + 0.3]);
    missM.position.set(topX, EAVE, pz + 0.3);
    missBar.visible = missBar.visible && lean > 0.1;

    // joints, wind, triangle, bay highlight
    joints.begin();
    if (hingeP > 0) [0, 1, 2, 3].forEach(i => { joints.push(COLS[i][0] + s.rack, EAVE, COLS[i][1], hingeP * (1 + 0.2 * Math.sin(t * 8))); joints.push(COLS[i][0], BASE + 0.1, COLS[i][1], hingeP * (1 + 0.2 * Math.sin(t * 8))); });
    joints.end();
    const wv = Math.max(windA, windB);
    wind.begin();
    if (wv > 0) for (let i = 0; i < 240; i++) { const u = fract(t * 0.9 + rand(i, 1)); wind.push(-11 + u * 12, BASE + rand(i, 2) * (H + 1.5), -2.8 + rand(i, 3) * 6, wv * (1 - u * 0.4)); }
    wind.end();
    windArrow.set([-8.5, EAVE - 0.6, 0.5], [1, 0, 0], 3, wv);
    tri.visible = triP > 0.02; triMat.opacity = 0.35 * triP;
    bayBox.visible = bayHi > 0.02; bayBox.material.opacity = 0.2 * bayHi;
    shake += 0.12 * windB;

    // ---------------------------------------------------------------- camera
    const cam = site.camera(t, [
      { t: 0, ...HANDOFF },
      { t: S('set') + 1.2, pos: [13, 4, 14], target: [2.5, 0, 0], move: 2.0 },
      { t: S('lean') + 1.0, pos: [10, 2, 9], target: [3.2, 0.6, 0.4], move: 1.4 },
      { t: S('nuts') + 0.6, pos: [6.5, -0.6, 4.5], target: [3.4, -1.7, 0.4], move: 1.6 },
      { t: S('term1') + 0.2, pos: [14, 6, 17], target: [0, 0.5, -0.5], move: 1.6 },
      { t: S('fold') + 0.6, pos: [3, 4, 19], target: [0, 1, -1], move: 1.6 },
      { t: S('diag') + 1.0, pos: [10, 5, 17], target: [0, 1, -1], move: 1.4 },
      { t: S('random') + 0.6, pos: [12, 5, 19], target: [-1, 0.8, 1], move: 1.6 },
      { t: S('attach') + 0.6, pos: [13, 6, 18], target: [0, 1, 0.5], move: 1.4 },
      { t: E('outro2') + 1.6, ...HANDOFF, move: 3.4 },
    ], T);

    let detail = null;
    const d1 = kit.window(t, S('nuts') + 1.2, E('mortar') + 0.3, 0.4, 0.35);
    const d2 = kit.window(t, S('square') - 0.1, E('square') + 0.4, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailBase(ramp(t, S('nuts') + 1.2, E('mortar'), 'linear')), p: d1, anchor: [COLS[DEMO][0], PED + 0.1, COLS[DEMO][1]], tag: 'COLUMN BASE' };
    if (d2 > 0) detail = { svg: detailTriangle(ramp(t, S('square') - 0.1, E('square'), 'linear')), p: d2, anchor: [0, 1, COLS[0][1]], tag: 'WHY BRACING WORKS' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('MISS', [topX + 0.3, EAVE + 0.6, pz + 0.3], S('lean') + 1.4, S('nuts') + 0.4),
      lab('WIND', [-8, EAVE + 0.4, 0.5], S('fold') + 0.2, S('diag')),
      lab('BRACED BAY', [0, EAVE + 1.2, -0.8], S('bay') + 0.5, S('attach') + 0.5),
    ];
    return { camera: cam, sky: PALETTE.sky, shake, detail, labels };
  }
  return { update };
}
