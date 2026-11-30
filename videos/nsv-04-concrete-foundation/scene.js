// 04 Concrete foundation: formwork -> reinforcement -> cast-in items -> compaction -> curing.
import { createSite, stageState, HANDOFF, PALETTE, D } from '../nsv-site.js';

export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end, Du = T.dur;
  const site = createSite({ THREE, kit, scene });
  const { Z1, FLOOR, FRONT, FX, FZ0, LV, SLAB, PED } = D;
  const ZM = (FZ0 + Z1) / 2, ZL = Z1 - FZ0;

  // ---------------------------------------------------------------- props
  // naive boards (ch1): pivot at the bottom outer edge
  const boards = [];
  const mkBoard = (w, d, pos, axis, sign) => { const g = new THREE.Group(); const b = kit.box(w, 0.5, d, site.mats.form, [sign * (axis === 'x' ? -w / 2 : 0), 0.25, sign * (axis === 'z' ? -d / 2 : 0)]); g.add(b); g.position.set(...pos); g.userData = { axis, sign }; scene.add(g); boards.push(g); };
  mkBoard(0.04, ZL, [-FX, LV, ZM], 'x', 1);
  mkBoard(0.04, ZL, [FX, LV, ZM], 'x', -1);
  mkBoard(2 * FX, 0.04, [0, LV, FZ0], 'z', 1);
  boards[0].children[0].position.x = -0.02; boards[1].children[0].position.x = 0.02; boards[2].children[0].position.z = -0.02;
  const wet = new THREE.MeshStandardMaterial({ color: 0xa8a397, roughness: 0.35 });
  const spill = kit.profile(wet, FZ0 - 1.5, Z1, { cast: false }); scene.add(spill);
  const pArrows = [0, 1, 2, 3].map(() => { const a = kit.arrow(0xe0453a, 0.08); scene.add(a); return a; });
  // ghost slab + column + cone (ch2, ch3)
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, transparent: true, opacity: 0.4, depthWrite: false });
  const ghostSlab = kit.box(2 * FX, SLAB - LV, ZL, ghostMat, [0, (LV + SLAB) / 2, ZM]); scene.add(ghostSlab);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.75, 14, 1, false), site.mats.found); cone.castShadow = true; scene.add(cone);
  const pullCol = kit.box(0.34, 2.4, 0.34, site.mats.steel, [0, 0, 0]); scene.add(pullCol);
  const pullArrow = kit.arrow(0xe0453a, 0.13); scene.add(pullArrow);
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x2a2622 });
  const cracks = kit.particles(40, { geometry: new THREE.BoxGeometry(1, 0.012, 0.05), material: crackMat }); scene.add(cracks);
  // drill + sparks (ch3)
  const drill = new THREE.Group(); scene.add(drill);
  drill.add(kit.box(0.4, 0.5, 0.3, new THREE.MeshStandardMaterial({ color: 0xd63b2f }), [0, 0.95, 0]));
  const bitM = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), site.mats.bolt); bitM.position.y = 0.35; drill.add(bitM);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  const sparks = kit.particles(80, { geometry: new THREE.SphereGeometry(0.03, 4, 3), material: sparkMat }); scene.add(sparks);
  const xMat = new THREE.MeshBasicMaterial({ color: 0xe0453a });
  const xMark = new THREE.Group(); xMark.add(kit.box(0.8, 0.06, 0.06, xMat, [0, 0, 0]), kit.box(0.8, 0.06, 0.06, xMat, [0, 0, 0])); xMark.children[0].rotation.y = 0.8; xMark.children[1].rotation.y = -0.8; scene.add(xMark);
  // pedestal + plinth forms (ch3 -> stripped in outro)
  const pedForms = [];
  const ring = (x0, x1, z0, z1, h) => { for (const [a, b, c, d] of [[x0 - 0.05, x1 + 0.05, z0 - 0.05, z0], [x0 - 0.05, x1 + 0.05, z1, z1 + 0.05], [x0 - 0.05, x0, z0, z1], [x1, x1 + 0.05, z0, z1]]) pedForms.push(site.boxB(a, b, SLAB, SLAB + h, c, d, site.mats.form)); };
  D.COLS.forEach(([x, z]) => ring(x - 0.42, x + 0.42, z - 0.42, z + 0.42, PED - SLAB));
  ring(-1.05, 0.45, -0.45, 3.25, 0.42);
  // pump truck + boom + concrete stream (ch4)
  const truck = new THREE.Group(); scene.add(truck);
  const red = new THREE.MeshStandardMaterial({ color: 0xd63b2f, roughness: 0.6 });
  truck.add(kit.box(4.2, 0.9, 1.5, red, [0, 1.0, 0]), kit.box(1.2, 1.1, 1.5, red, [2.4, 1.1, 0]));
  for (const x of [-1.5, -0.3, 1.0, 2.4]) for (const z of [-0.7, 0.7]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), site.mats.machDark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.4, z); truck.add(w); }
  truck.position.set(9.2, FLOOR + 0.22, 1.0);
  const boom = [0, 1, 2].map(() => site.cyl(0.1, red));
  const hose = site.cyl(0.08, site.mats.machDark);
  const pourMat = new THREE.MeshStandardMaterial({ color: 0xb4afa3, roughness: 0.9 });
  const pour = kit.particles(300, { geometry: new THREE.SphereGeometry(0.08, 6, 4), material: pourMat }); scene.add(pour);
  // honeycomb holes + bubbles + poker vibrator
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x3a3630 });
  const holes = kit.particles(90, { geometry: new THREE.CircleGeometry(0.07, 8), material: holeMat }); scene.add(holes);
  const bubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, roughness: 0.2 });
  const bubbles = kit.particles(160, { geometry: new THREE.SphereGeometry(0.045, 6, 4), material: bubMat }); scene.add(bubbles);
  const poker = site.cyl(0.06, site.mats.bolt), pokerHose = site.cyl(0.04, site.mats.machDark);
  // winter: snow, frost, cover, heater
  const snowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  const snow = kit.particles(700, { geometry: new THREE.SphereGeometry(0.05, 5, 3), material: snowMat }); scene.add(snow);
  const frost = kit.box(2 * FX, 0.012, ZL, new THREE.MeshStandardMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, roughness: 0.4, depthWrite: false }), [0, SLAB + 0.008, ZM]); scene.add(frost);
  const tarp = kit.box(2 * FX + 1.0, 1.7, ZL + 0.6, new THREE.MeshStandardMaterial({ color: 0x2f6fb4, transparent: true, opacity: 0.85, roughness: 0.7, side: THREE.DoubleSide }), [0, SLAB + 0.85 - 0.3, ZM - 0.3]); scene.add(tarp);
  const heater = new THREE.Group(); scene.add(heater);
  heater.add(kit.box(1.0, 0.7, 0.6, new THREE.MeshStandardMaterial({ color: 0xf2b630 }), [0, 0.35, 0]), kit.box(0.5, 0.4, 0.05, new THREE.MeshStandardMaterial({ color: 0xff6a2a, emissive: 0xff4a10, emissiveIntensity: 1.2 }), [0.25, 0.4, 0.31]));
  heater.position.set(FX + 1.4, FLOOR + 0.22, 2.4);
  const warm = new THREE.PointLight(0xff9a50, 0, 14); warm.position.set(0, SLAB + 1, ZM); scene.add(warm);

  // ---------------------------------------------------------------- close-ups
  const detailPressure = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="380" y="140" width="300" height="430" fill="#b4afa3"/>
      <rect x="350" y="120" width="30" height="460" fill="#c58a4a"/><rect x="680" y="120" width="30" height="460" fill="#c58a4a"/>
      <rect x="300" y="575" width="460" height="30" fill="#737980"/>
      ${[0, 1, 2, 3, 4, 5].map(i => { const y = 180 + i * 70, L = (40 + i * 34) * clamp(p * 3 - i * 0.25); return `<path d="M710 ${y} h${L}" stroke="#e0453a" stroke-width="12" stroke-linecap="round"/><path d="M${720 + L} ${y} l-24 -16 v32 z" fill="#e0453a" ${kit.fade(L / 30)}/>`; }).join('')}
      <g ${kit.fade(p * 3 - 1.3)}><text x="40" y="250" font-size="36" font-weight="900" fill="#2b2b2b">2.4 ×</text><text x="40" y="290" font-size="24" font-weight="700" fill="#6d685c">heavier than water</text>
      <text x="40" y="440" font-size="30" font-weight="900" fill="#e0453a">PUSHES</text><text x="40" y="475" font-size="30" font-weight="900" fill="#e0453a">HARDEST AT</text><text x="40" y="510" font-size="30" font-weight="900" fill="#e0453a">THE BOTTOM</text></g>`);
  const detailTension = (p) => {
    const a = clamp(p * 2.2), b = clamp(p * 2.2 - 1.1);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <text x="250" y="110" text-anchor="middle" font-size="34" font-weight="900" fill="#2b2b2b">SQUEEZE</text>
      <rect x="170" y="${200 + 40 * a}" width="160" height="${320 - 40 * a}" fill="#c9c4b8"/>
      <path d="M250 140 v${40 + 40 * a}" stroke="#3a9be8" stroke-width="14"/><path d="M228 ${175 + 40 * a} h44 l-22 26 z" fill="#3a9be8"/>
      <text x="250" y="590" text-anchor="middle" font-size="40" font-weight="900" fill="#2b9a5a">STRONG</text>
      <g ${kit.fade(p * 3 - 1.1)}><text x="750" y="110" text-anchor="middle" font-size="34" font-weight="900" fill="#2b2b2b">PULL</text>
      <rect x="670" y="${200 - 40 * b}" width="160" height="${150}" fill="#c9c4b8"/><rect x="670" y="${370 + 20 * b}" width="160" height="150" fill="#c9c4b8"/>
      <rect x="670" y="350" width="160" height="${20 + 60 * b}" fill="#f7f5ef"/>
      <path d="M750 ${190 - 40 * b} v-50" stroke="#e0453a" stroke-width="14"/>
      <text x="750" y="590" text-anchor="middle" font-size="40" font-weight="900" fill="#e0453a" ${kit.fade(p * 3 - 1.8)}>≈ 1/10</text></g>`);
  };
  const detailCover = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="80" y="120" width="560" height="460" fill="#c9c4b8"/>
      ${[0, 1, 2, 3, 4].map(i => `<circle cx="${170 + i * 95}" cy="490" r="20" fill="#8a4b2a" ${kit.fade(p * 4 - i * 0.2)}/><circle cx="${170 + i * 95}" cy="210" r="20" fill="#8a4b2a" ${kit.fade(p * 4 - i * 0.2)}/>`).join('')}
      <path d="M150 530 l20 50 l20 -50 z" fill="#55606b" ${kit.fade(p * 3 - 0.8)}/><path d="M435 530 l20 50 l20 -50 z" fill="#55606b" ${kit.fade(p * 3 - 0.8)}/>
      <path d="M690 510 v70" stroke="#2b2b2b" stroke-width="5" ${kit.fade(p * 3 - 1.2)}/><path d="M670 510 h40 M670 580 h40" stroke="#2b2b2b" stroke-width="5" ${kit.fade(p * 3 - 1.2)}/>
      <g ${kit.fade(p * 3 - 1.2)}><text x="730" y="545" font-size="34" font-weight="900" fill="#2b2b2b">COVER</text><text x="730" y="582" font-size="24" font-weight="700" fill="#6d685c">a few cm of concrete</text></g>
      <g ${kit.fade(p * 3 - 0.8)}><text x="730" y="380" font-size="30" font-weight="900" fill="#55606b">SPACERS</text></g>
      <g ${kit.fade(p * 3 - 0.2)}><text x="730" y="220" font-size="30" font-weight="900" fill="#8a4b2a">REBAR</text></g>`);

  // ---------------------------------------------------------------- per-frame
  function update(t) {
    const s = stageState(3);
    let shake = 0;
    // ---- ch1 formwork
    const boardsUp = ramp(t, S('boards') + 0.2, S('boards') + 1.4) * (1 - ramp(t, S('panels'), S('panels') + 0.6));
    const fill1 = t < S('panels') ? ramp(t, S('boards') + 1.8, E('boards') + 0.4) : 1 - ramp(t, S('panels'), S('panels') + 0.6);
    const burst = t < S('panels') ? ramp(t, S('burst') + 0.5, E('burst') - 0.2, 'in') : 1 - ramp(t, S('panels'), S('panels') + 0.6);
    const formP = ramp(t, S('panels') + 0.8, S('panels') + 2.6, 'linear');
    const tiesOn = t > S('panels') + 3.0 ? 1 : 0;
    // ---- ch2 rebar
    const coneVis = kit.window(t, S('cone') + 0.1, S('cage') + 0.4, 0.5, 0.4);
    const coneUp = t < S('cage') ? ramp(t, S('cone') + 1.3, E('cone') + 0.2, 'in') : 1 - ramp(t, S('cage'), S('cage') + 0.4);
    const rebarP = ramp(t, S('cage') + 0.6, E('cage') + 0.6, 'linear');
    // ---- ch3 cast-in
    const drillVis = kit.window(t, S('drillafter') + 0.1, S('template') + 0.4, 0.4, 0.4);
    const drillDown = ramp(t, S('drillafter') + 0.6, S('drillafter') + 2.2);
    const pedFormP = ramp(t, S('template') + 0.6, S('template') + 1.6, 'linear');
    const embedsP = ramp(t, S('template') + 1.4, E('template') + 0.3, 'linear');
    // ---- ch4 pour + compaction
    const conc = ramp(t, S('pump') + 0.8, E('pump') + 2.2, 'linear');
    const peds = ramp(t, S('air') + 0.3, S('air') + 2.0, 'linear');
    const pumpOn = kit.window(t, S('pump') + 0.2, S('air') + 2.2, 0.6, 0.6);
    const honey = t < S('vibrate') + 1 ? ramp(t, S('air') + 1.6, S('air') + 3.0) : 1 - ramp(t, S('vibrate') + 1.0, E('vibrate'));
    const vib = kit.window(t, S('vibrate') + 0.3, E('vibrate') + 0.3, 0.4, 0.4);
    // ---- ch5 winter
    const winter = kit.window(t, S('frost') - 0.3, S('outro1') + 0.6, 1.0, 1.2);
    const frostP = t < S('heat') ? ramp(t, S('frost') + 1.0, E('freeze')) : 1 - ramp(t, S('heat'), S('heat') + 0.6);
    const crackP = t < S('heat') ? ramp(t, S('freeze') + 0.6, E('freeze') + 0.2) : 1 - ramp(t, S('heat'), S('heat') + 0.6);
    const cover = kit.window(t, S('heat') + 0.4, S('outro1') + 0.4, 0.8, 0.7);
    const strip = ramp(t, S('outro1') + 0.6, S('outro1') + 2.2);

    s.form = burst > 0 || boardsUp > 0 ? 0 : formP;
    s.ties = tiesOn && strip < 0.5 ? 1 : 0;
    s.rebar = rebarP;
    s.embeds = embedsP;
    s.templates = embedsP > 0 && strip < 0.5 ? 1 : 0;
    s.concrete = boardsUp > 0 ? fill1 * 0.75 * (1 - burst * 0.75) : conc;
    s.pedestals = peds;
    if (strip >= 0.5) s.form = 0;
    site.set(s, t);
    // stripping: slide the remaining forms outwards
    const so = strip < 0.5 ? strip * 2 : 0;
    site.meshes.forms.forEach((f, i) => { f.position.x = [0, -FX - 0.05 - so, FX + 0.05 + so][i]; if (i === 0) f.position.z = FZ0 - 0.05 - so; });

    // naive boards bulging + bursting outwards
    boards.forEach((g, i) => {
      g.visible = boardsUp > 0.01;
      g.scale.y = Math.max(boardsUp, 0.01);
      const a = (0.12 * fill1 + 1.25 * burst) * (i === 2 ? 0.6 : 1);
      if (g.userData.axis === 'x') g.rotation.set(0, 0, g.userData.sign * a); else g.rotation.set(-a, 0, 0);
    });
    spill.visible = burst > 0.01;
    if (spill.visible) { const w = 0.3 + 2.2 * burst; spill.set([[-FX - w, LV], [FX + w, LV], [FX + w, LV + 0.06], [-FX - w, LV + 0.06]].map(([x, y]) => [x, Math.max(y, FLOOR + 0.02)])); spill.position.y = 0; }
    pArrows.forEach((a, i) => a.set([FX + 0.15, LV + 0.08 + i * 0.1, FRONT - 0.3 - i * 1.2], [1, 0, 0], 0.4 + 0.5 * (3 - i) * 0.33, fill1 * (1 - burst) * kit.window(t, S('boards') + 2, S('panels'), 0.3, 0.3)));

    // ghost slab: cone pull-out (ch2) and drilling after casting (ch3)
    const ghostOn = Math.max(coneVis, drillVis);
    ghostSlab.visible = ghostOn > 0.01; ghostMat.opacity = 0.45 * ghostOn;
    const [cx, cz] = D.COLS[3];
    cone.visible = pullCol.visible = coneVis > 0.01;
    cone.position.set(cx, SLAB - 0.37 + coneUp * 1.6, cz); cone.rotation.x = Math.PI;
    cone.rotation.set(Math.PI, 0, coneUp * 0.3);
    pullCol.position.set(cx, SLAB + 1.2 + coneUp * 1.6, cz);
    pullArrow.set([cx, SLAB + 2.6 + coneUp * 1.6, cz], [0, 1, 0], 1.3, coneVis);
    shake += 0.3 * kit.window(t, S('cone') + 1.3, S('cone') + 2.0, 0.05, 0.5);
    const [dx, dz] = D.COLS[1];
    drill.visible = drillVis > 0.01;
    drill.position.set(dx + 0.35, SLAB + 0.5 - drillDown * 0.75, dz + 0.15);
    drill.rotation.y = t * 25;
    sparks.begin();
    if (drillDown > 0.6 && drillVis > 0.5) for (let i = 0; i < 80; i++) {
      const a = fract(t * 2.2 + rand(i, 1)) * 0.5, ang = rand(i, 2) * Math.PI * 2, v = 2 + rand(i, 3) * 2;
      sparks.push(dx + 0.35 + Math.cos(ang) * v * a, SLAB + 0.1 + 3 * a - 6 * a * a, dz + 0.15 + Math.sin(ang) * v * a, 1 - a * 2);
    }
    sparks.end();
    xMark.visible = drillVis > 0.5 && drillDown > 0.9;
    xMark.position.set(dx + 0.35, SLAB + 0.02, dz + 0.15);
    // crack lines: edge cracks when drilling (ch3), frost cracks on top (ch5)
    cracks.begin();
    if (drillVis > 0.5 && drillDown > 0.8) for (let i = 0; i < 6; i++) cracks.push(dx + 0.35 + Math.cos(i) * 0.3, SLAB + 0.005, dz + 0.15 + Math.sin(i) * 0.3, 0.6, 0, i);
    cracks.end();
    if (crackP > 0) {
      const drilling = drillVis > 0.5 && drillDown > 0.8;
      if (!drilling) for (let i = 0; i < 6; i++) cracks.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      for (let i = 0; i < 30; i++) {
        const L = (0.6 + rand(i, 5) * 1.6) * clamp(crackP * 1.8 - rand(i, 6) * 0.8);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(-FX + 0.4 + rand(i, 7) * (2 * FX - 0.8), SLAB + 0.02, FZ0 + 0.3 + rand(i, 8) * (ZL - 0.6)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(i, 9) * 3, 0)), new THREE.Vector3(Math.max(L, 0.001), 1, 1));
        cracks.setMatrixAt(i + 6, m);
      }
      cracks.count = 36; cracks.instanceMatrix.needsUpdate = true;
    }

    // pedestal forms
    const nPF = Math.round(pedFormP * pedForms.length);
    pedForms.forEach((f, i) => { f.visible = i < nPF && strip < 0.5; f.position.y = SLAB + (PED - SLAB) / 2 + (i >= 24 ? (0.42 - (PED - SLAB)) / 2 : 0) + strip * 0.6; });

    // pump truck + boom
    truck.visible = kit.window(t, S('pump') - 0.6, S('vibrate'), 0.6, 0.6) > 0.01;
    boom.forEach(b => { b.visible = truck.visible; }); hose.visible = truck.visible;
    const tip = [lerp(FX - 0.6, -FX + 0.6, fract(conc * 1.0)) * (conc < 1 ? 1 : 0) + (conc >= 1 ? (peds < 1 ? D.COLS[Math.floor(peds * 5.99)][0] : 0) : 0), SLAB + 2.0, conc < 1 ? 0.5 + Math.sin(t * 1.3) * 2 : (peds < 1 ? D.COLS[Math.floor(peds * 5.99)][1] : 1)];
    const b0 = [8.2, FLOOR + 1.8, 1.0], b1 = [6.5, 5.5, 0.6], b2 = [lerp(b1[0], tip[0], 0.5), 5.2, lerp(b1[2], tip[2], 0.5)];
    site.between(boom[0], b0, b1); site.between(boom[1], b1, b2); site.between(boom[2], b2, tip); site.between(hose, tip, [tip[0], tip[1] - 0.9, tip[2]]);
    pour.begin();
    if (pumpOn > 0.3 && (conc < 1 || peds < 1)) for (let i = 0; i < 300; i++) { const u = fract(t * 2 + rand(i, 1)); const yb = conc < 1 ? LV + (SLAB - LV) * conc : PED; pour.push(tip[0] + (rand(i, 2) - 0.5) * 0.25, lerp(tip[1] - 0.9, yb, u), tip[2] + (rand(i, 3) - 0.5) * 0.25, 1); }
    pour.end();

    // honeycomb on the cut face + vibration
    holes.begin();
    if (honey > 0.01 && conc > 0.9) for (let i = 0; i < 90; i++) {
      if (rand(i, 11) > honey) continue;
      holes.push(-FX + 0.2 + rand(i, 12) * (2 * FX - 0.4), LV + 0.08 + rand(i, 13) * (SLAB - LV - 0.16), Z1 + 0.012, 0.6 + rand(i, 14) * 1.2);
    }
    holes.end();
    poker.visible = pokerHose.visible = vib > 0.01;
    const px = lerp(-3, 3, fract((t - S('vibrate')) * 0.25)), pz = 2.6;
    site.between(poker, [px, SLAB + 0.15 - 0.55 * vib, pz], [px, SLAB + 1.0 - 0.55 * vib, pz]);
    site.between(pokerHose, [px, SLAB + 1.0 - 0.55 * vib, pz], [px + 0.8, SLAB + 2.4, pz + 0.5]);
    bubbles.begin();
    if (vib > 0.01) for (let i = 0; i < 160; i++) { const u = fract(t * 0.9 + rand(i, 21)); bubbles.push(px + (rand(i, 22) - 0.5) * 3, LV + u * (SLAB - LV + 0.05), Z1 + 0.04, vib * (1 - u * 0.4)); }
    bubbles.end();
    shake += 0.06 * vib;

    // winter
    snow.begin();
    if (winter > 0.01) for (let i = 0; i < 700; i++) { const x = -11 + rand(i, 31) * 22, z = -6.8 + rand(i, 32) * 10, y = 9 - fract(t * 0.18 + rand(i, 33)) * 13; if (y < FLOOR + 0.3) continue; snow.push(x + Math.sin(t + i) * 0.3, y, z, winter); }
    snow.end();
    frost.material.opacity = 0.85 * frostP;
    frost.visible = frostP > 0.01;
    tarp.visible = cover > 0.01;
    tarp.material.opacity = 0.88 * cover;
    tarp.scale.y = Math.max(0.01, cover);
    heater.visible = cover > 0.01;
    warm.intensity = 18 * cover;
    const cold = winter * (1 - 0.6 * cover);
    site.lights.dir.intensity = lerp(2.5, 1.4, cold);
    site.lights.hemi.intensity = lerp(1.15, 0.9, cold);
    const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
    const sky = [mix(PALETTE.sky[0], '#8a9db0', winter), mix(PALETTE.sky[1], '#dde4ea', winter)];

    // ---------------------------------------------------------------- camera
    const cam = site.camera(t, [
      { t: 0, ...HANDOFF },
      { t: S('liquid') + 1.0, pos: [10, 4, 15], target: [0, -2.6, 0.5], move: 2.0 },
      { t: S('burst') + 0.6, pos: [12, 3, 13], target: [2, -2.8, 0], move: 1.6 },
      { t: S('panels') + 1.4, pos: [9, 5, 14], target: [0, -2.6, 0.2], move: 1.6 },
      { t: S('cone') + 0.6, pos: [9, 2.5, 9], target: [2.5, -1.5, 0], move: 1.6 },
      { t: S('cage') + 1.0, pos: [6, 4.5, 12], target: [0, -2.6, 0.8], move: 1.6 },
      { t: S('cover') + 0.6, pos: [2, -1.6, 9.5], target: [0, -2.7, 3], move: 1.6 },
      { t: S('drillafter') + 0.8, pos: [8, 2.0, 5], target: [3.4, -2.2, -1.6], move: 1.6 },
      { t: S('template') + 1.2, pos: [7, 4, 12], target: [0, -2.2, 0.4], move: 1.6 },
      { t: S('pump') + 1.0, pos: [14, 7, 18], target: [2, -1.5, 0.5], move: 1.6 },
      { t: S('air') + 1.6, pos: [3, -1.8, 11], target: [0, -2.7, 3.4], move: 1.4 },
      { t: S('vibrate') + 2.5, pos: [4, -0.8, 12], target: [0, -2.5, 3], move: 1.4 },
      { t: S('frost') + 1.0, pos: [12, 6, 18], target: [0, -2, 0.5], move: 1.8 },
      { t: S('freeze') + 0.8, pos: [6, 3, 11], target: [0, -2.4, 0.5], move: 1.4 },
      { t: S('heat') + 1.0, pos: [12, 6, 18], target: [0, -2, 0.5], move: 1.4 },
      { t: E('outro1') + 1.8, ...HANDOFF, move: 3.4 },
    ], T);

    let detail = null;
    const d1 = kit.window(t, S('boards') + 2.0, S('burst') + 0.3, 0.4, 0.35);
    const d2 = kit.window(t, S('squeeze'), E('squeeze') + 0.4, 0.4, 0.35);
    const d3 = kit.window(t, S('cover') + 0.1, S('term2') + 0.1, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailPressure(ramp(t, S('boards') + 2.0, E('boards'), 'linear')), p: d1, anchor: [FX, LV + 0.3, ZM], tag: 'FRESH CONCRETE' };
    if (d2 > 0) detail = { svg: detailTension(ramp(t, S('squeeze'), E('squeeze'), 'linear')), p: d2, anchor: [0, SLAB, 1], tag: 'CONCRETE' };
    if (d3 > 0) detail = { svg: detailCover(ramp(t, S('cover'), E('cover'), 'linear')), p: d3, anchor: [0, LV + 0.15, Z1], tag: 'CROSS-SECTION' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('TIES', [0, LV + 0.6, -1.2], S('panels') + 3.0, S('term1') + 1),
      lab('TEMPLATE', [D.COLS[3][0], PED + 0.7, D.COLS[3][1]], S('template') + 2.4, S('term3')),
      lab('HONEYCOMBING', [0, SLAB + 0.5, Z1], S('air') + 2.6, S('vibrate') + 0.5),
    ];
    return { camera: cam, sky, shake, detail, labels };
  }
  return { update };
}
