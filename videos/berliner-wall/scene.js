// Berliner wall (soldier piles + timber lagging) - a cut-away city street.
// Coordinates: x across (street and house at -x, the pit at +x), y up (street level 0), z along the wall (toward the viewer).
// The wall line is x = 0. The front face (z = Z1) is cut open: soil, piles, anchors and groundwater show in section.
// Story: piles first -> boards lift by lift -> waler + tieback anchors -> dewatering -> keep loads back + monitoring
// -> basement, backfill, piles pulled. Every failure is computed from a rewound time `te` and plays backwards.
export default function build({ THREE, kit, scene, T, orient }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';

  // ---------------------------------------------------------------- dimensions
  const X0 = -9, X1 = 9, Z0 = -5.4, Z1 = 5.4, BASE = -8;
  const FRONT = Z1 + 0.04;
  const PILE_TOP = 0.45, PILE_TOE = -7, PILE_L = PILE_TOP - PILE_TOE;
  const PZ = [4.5, 2.7, 0.9, -0.9, -2.7, -4.5];                 // pile positions along the wall
  const COLS = [[4.53, Z1], [2.73, 4.47], [0.93, 2.67], [-0.87, 0.87], [-2.67, -0.93], [-4.47, -2.73], [Z0, -4.53]];
  const BAYS = [3.6, 1.8, 0, -1.8, -3.6];                        // anchor positions (bay centres)
  const BH = 0.2, NROW = 21;                                     // board height, rows down to -4.2
  const WT0 = -3.0;                                              // groundwater table before dewatering
  const WALER_Y = -1.0, ANCH_DIR = [-Math.cos(0.35), -Math.sin(0.35)], ANCH_L = 5.4, BOND = 2.3;
  const EXC_WORK = [4.4, 1.0], EXC_PARK = [7.0, 2.8], TRUCK_POS = [7.2, -1.8];

  kit.lights({ sun: [8, 16, 12], extent: 17 });

  // ---------------------------------------------------------------- materials
  const soilMatL = kit.surface(0x80603f, 'soil', { scale: 0.5, transparent: true });
  const asphaltM = kit.surface(0x3c3f44, 'gravel', { scale: 1.4, bump: 0.6 });
  const walkM = kit.mat.concreteLight;
  const steelM = kit.mat.paint(0x5c656e, { roughness: 0.5, metalness: 0.3 });
  const walerM = kit.mat.paint(0x3f6f9a, { roughness: 0.5 });
  const woodM = kit.surface(0xb5865a, 'grass', { scale: 1.6, bump: 0.6 });
  const darkM = new THREE.MeshBasicMaterial({ color: 0x24170e });
  const tendonM = kit.mat.paint(0x9aa3ab, { metalness: 0.4, roughness: 0.4 });
  const groutM = kit.surface(0xb9b4aa, 'concrete', { scale: 1.2 });
  const yellowM = kit.M({ color: 0xffd23f, emissive: 0x6a5200, emissiveIntensity: 0.5 });
  const waterFilm = new THREE.MeshBasicMaterial({ color: 0x3aa0ff, transparent: true, opacity: 0, depthWrite: false });
  const waterLine = new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0, depthWrite: false });
  const flowM = new THREE.MeshStandardMaterial({ color: 0x8fd0ff, emissive: 0x1d5f99, emissiveIntensity: 0.5, roughness: 0.2 });
  const sandM = kit.surface(0xc9a66b, 'soil', { scale: 1.5 });
  const fillM = kit.mat.gravel;

  // ---------------------------------------------------------------- ground: retained side (left), pit side (right)
  const soilL = kit.solid(kit.profile(soilMatL, Z0, Z1), 'ground');
  const wedge = kit.profile(soilMatL, Z0, Z1);
  const soilR = kit.solid(kit.profile(kit.mat.mud, Z0, Z1), 'ground');
  const asphalt = kit.solid(kit.profile(asphaltM, Z0 - 0.03, Z1 + 0.03), 'ground');
  const walk = kit.solid(kit.profile(walkM, Z0 - 0.03, Z1 + 0.03), 'ground');
  const walk2 = kit.solid(kit.box(0.8, 0.16, Z1 - Z0 + 0.06, walkM, [-5.0, 0.08, 0]), 'ground');
  const slab = kit.profile(asphaltM, Z0 - 0.03, Z1 + 0.03);       // broken pavement riding the slumping wedge (ch1)
  scene.add(soilL, wedge, soilR, asphalt, walk, walk2, slab);
  // groundwater on the cut face (a transparent film + a bright line at the water table)
  const filmL = kit.profile(waterFilm, Z1 + 0.01, Z1 + 0.025, { cast: false, receive: false });
  const filmR = kit.profile(waterFilm, Z1 + 0.01, Z1 + 0.025, { cast: false, receive: false });
  const wline = kit.profile(waterLine, Z1 + 0.03, Z1 + 0.045, { cast: false, receive: false });
  const pool = kit.profile(kit.water({ top: -3, bottom: -4.5 }), Z0 + 0.05, Z1 - 0.05, { cast: false, receive: false });
  scene.add(filmL, filmR, wline, pool);
  // cavity behind the boards (ch4) on the cut face, and the sinkhole on the street
  const cavity = kit.profile(darkM, Z1 + 0.02, Z1 + 0.05, { cast: false, receive: false }); scene.add(cavity);
  const sink = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.6, 0.06, 24), darkM); scene.add(sink);
  const sinkRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 24), asphaltM); sinkRim.rotation.x = Math.PI / 2; scene.add(sinkRim);

  // ---------------------------------------------------------------- the house next door + street props
  const house = kit.solid(new THREE.Group(), 'house'); scene.add(house);
  const facade = kit.mat.paint(0xd8c7a4, { roughness: 0.8 }), trim = kit.mat.paint(0x8a5a44);
  house.add(kit.box(3.0, 4.4, 7.6, facade, [-7.1, 2.2, 0]), kit.box(3.2, 0.3, 7.8, trim, [-7.1, 4.55, 0]));
  for (let f = 0; f < 3; f++) for (let w = 0; w < 5; w++) house.add(kit.box(0.06, 0.7, 0.8, kit.mat.glass, [-5.6 + 0.02, 0.9 + f * 1.3, -3 + w * 1.5]));
  house.add(kit.box(0.06, 0.94, 0.9, trim, [-5.58, 0.53, 0]));
  const crackM = new THREE.MeshBasicMaterial({ color: 0x2b1d16 });
  const cracks = kit.particles(10, { geometry: new THREE.BoxGeometry(0.03, 0.42, 0.05), material: crackM }); house.add(cracks);
  for (const [x, z, s] of [[-5.0, -3.0, 1], [-5.0, 4.7, 7], [-8.6, 4.9, 3]]) { const tr = kit.models.tree({ seed: s, height: 1.6 }); tr.position.set(x, 0.16, z); scene.add(tr); }
  const barriers = Array.from({ length: 6 }, (_, i) => { // concrete barriers along the street, 2.4 m from the edge
    const b = new THREE.Group(); b.add(kit.box(0.3, 0.18, 1.6, kit.mat.concreteLight, [0, 0.09, 0]), kit.box(0.2, 0.34, 1.6, kit.mat.concreteLight, [0, 0.35, 0]), kit.box(0.26, 0.08, 1.4, kit.mat.paint(0xe0453a), [0, 0.42, 0]));
    b.position.set(-2.6, 0.1, -4.5 + i * 1.8); scene.add(b); return kit.solid(b, 'barrier'); });
  const barrierHi = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 10.8), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0, depthWrite: false }));
  barrierHi.position.set(-2.6, 0.45, 0); scene.add(barrierHi);

  // ---------------------------------------------------------------- the wall: piles, boards, waler, anchor heads
  const wall = new THREE.Group(); wall.position.set(0, PILE_TOE, 0); scene.add(wall);   // pivot at the pile toe (leaning)
  function makePile() {
    const g = new THREE.Group(); // origin at the pile TOP, hanging down
    g.add(kit.box(0.04, PILE_L, 0.36, steelM, [0.16, -PILE_L / 2, 0]), kit.box(0.04, PILE_L, 0.36, steelM, [-0.16, -PILE_L / 2, 0]));
    g.add(kit.box(0.28, PILE_L - 0.03, 0.03, steelM, [0, -PILE_L / 2 - 0.015, 0]));
    const prism = new THREE.Group(); prism.position.set(0.2, -0.12, 0); g.add(prism); // survey prism on a bracket on the front flange
    prism.add(kit.box(0.08, 0.06, 0.06, kit.mat.paint(0x2c3036), [0.04, 0, 0]), kit.box(0.04, 0.16, 0.16, kit.mat.paint(0xff8c1a, { emissive: 0x552200 }), [0.1, 0, 0]));
    g.prism = prism;
    scene.add(g); return g;
  }
  const piles = PZ.map(() => makePile());
  const prismGlow = kit.particles(6, { geometry: new THREE.SphereGeometry(0.16, 12, 8), material: new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.7, depthWrite: false }) }); scene.add(prismGlow);

  const boardGeo = new THREE.BoxGeometry(0.11, BH - 0.012, 1);
  const boards = new THREE.InstancedMesh(boardGeo, woodM, NROW * COLS.length); boards.castShadow = boards.receiveShadow = true; boards.frustumCulled = false; wall.add(boards);
  const waler = kit.box(0.3, 0.3, Z1 - Z0 - 0.1, walerM, [0.35, WALER_Y - PILE_TOE, 0]); wall.add(waler);
  const heads = BAYS.map(z => { const h = new THREE.Group(); h.position.set(0.53, WALER_Y - PILE_TOE, z); wall.add(h);
    h.add(kit.box(0.06, 0.4, 0.4, steelM, [0, 0, 0]), new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 6), yellowM)); h.children[1].rotation.z = Math.PI / 2; h.children[1].position.x = 0.1; return h; });
  // anchors in the ground (seen in x-ray / on the cut face)
  const cyl = (r, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10), m); o.castShadow = true; scene.add(o); return o; };
  const seg = (o, a, b, vis = true) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); o.visible = vis && L > 0.02; if (!o.visible) return;
    o.position.copy(A).add(B).multiplyScalar(0.5); o.scale.set(1, L, 1); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
  const tendons = BAYS.map(() => cyl(0.035, tendonM)), bonds = BAYS.map(() => cyl(0.15, groutM));
  const tendonCut = cyl(0.04, tendonM), bondCut = cyl(0.16, groutM);   // the row, drawn on the cut face
  const tArrows = BAYS.map(() => { const a = kit.arrow(0xffd23f, 0.06); scene.add(a); return a; });

  // ---------------------------------------------------------------- machines and people
  const exc = kit.solid(kit.models.excavator(), 'excavator').digsInto('ground'); scene.add(exc);
  const truck = kit.solid(kit.models.truck(), 'truck'); truck.rotation.y = Math.PI / 2; scene.add(truck);
  const truck2 = kit.solid(kit.models.truck({ color: 0xd9dbde, cabColor: 0x7a1f1a }), 'truck2'); truck2.rotation.y = -Math.PI / 2; scene.add(truck2);
  truck2.setLoad([[kit.mat.gravel, 0.95]]);
  const rig = kit.solid(kit.models.pileRig({ mastLength: 9 }), 'rig'); scene.add(rig);
  const arig = kit.solid(kit.models.pileRig({ mastLength: 3.4, mastY: 0.96, mastZ: -0.3, color: 0xe8902e }), 'arig'); scene.add(arig);
  const drillRod = cyl(0.04, kit.mat.paint(0x8a949e, { metalness: 0.5 }));
  const worker = kit.solid(kit.models.person(), 'worker'); scene.add(worker);
  const surveyor = kit.solid(kit.models.person({ vest: 0xffd23f }), 'surveyor'); scene.add(surveyor);
  const station = new THREE.Group(); scene.add(station);
  for (const a of [0, 2.1, 4.2]) { const leg = kit.box(0.04, 1.3, 0.04, kit.mat.paint(0xd9a23a), [Math.cos(a) * 0.22, 0.62, Math.sin(a) * 0.22]); leg.rotation.set(Math.sin(a) * 0.17, 0, -Math.cos(a) * 0.17); station.add(leg); }
  station.add(kit.box(0.22, 0.28, 0.2, kit.mat.paint(0xf2f2ee), [0, 1.42, 0]), kit.box(0.08, 0.12, 0.24, kit.mat.paint(0x2c3036), [0, 1.62, 0]));
  station.position.set(-4.95, 0.16, -4.45); surveyor.position.set(-4.95, 0.16, -4.95);
  const beamM = new THREE.MeshBasicMaterial({ color: 0x6fe3ff, transparent: true, opacity: 0.8, depthWrite: false });
  const beam = cyl(0.02, beamM); beam.castShadow = false;

  // ---------------------------------------------------------------- particles: soil runs, water jets, sand heaps
  const sandP = kit.particles(900, { radius: 0.06, material: sandM }); scene.add(sandP);
  const jetP = kit.particles(700, { radius: 0.055, material: flowM }); scene.add(jetP);
  const heapGeo = new THREE.ConeGeometry(1, 1, 12);
  const heaps = new THREE.InstancedMesh(heapGeo, sandM, 8); heaps.frustumCulled = false; heaps.castShadow = true; scene.add(heaps);
  const wellFlow = kit.particles(80, { radius: 0.05, material: flowM }); scene.add(wellFlow);
  const arrows = Array.from({ length: 7 }, () => { const a = kit.arrow(0xe0453a, 0.08); scene.add(a); return a; });

  // dewatering wells (3 in the street + the one drawn in section on the cut face)
  const WELLS = [-3.0, 0.4, 3.0];
  const wellPipes = WELLS.map(() => cyl(0.09, kit.mat.paint(0x3f6f9a)));
  const pumps = WELLS.map(z => { const g = new THREE.Group(); g.add(kit.box(0.4, 0.34, 0.4, kit.mat.paint(0x2f7d4f), [0, 0.17, 0]), kit.box(0.14, 0.1, 0.5, kit.mat.paint(0x2c3036), [0, 0.39, 0])); g.position.set(-1.6, 0.1, z); scene.add(g); return g; });
  const wellCut = kit.profile(kit.mat.paint(0x3f6f9a), Z1 + 0.07, Z1 + 0.1, { cast: false }); scene.add(wellCut);

  // basement, backfill and the new street on top (ch6)
  const bSlab = kit.solid(kit.box(8.2, 0.3, Z1 - Z0, kit.mat.concrete, [4.9, -4.05, 0]), 'basement');
  const bWall = kit.solid(kit.box(0.3, 3.25, Z1 - Z0, kit.mat.concrete, [0.95, -2.275, 0]), 'basement');
  const bCols = [4.2, 7.0].map(x => kit.solid(kit.box(0.35, 3.25, 0.35, kit.mat.concrete, [x, -2.275, 0]), 'basement'));
  const bRoof = kit.solid(kit.box(8.2, 0.3, Z1 - Z0, kit.mat.concrete, [4.9, -0.5, 0]), 'basement');
  scene.add(bSlab, bWall, ...bCols, bRoof);
  const backfill = kit.solid(kit.profile(fillM, Z0, Z1), 'ground'); scene.add(backfill);
  const newTop = kit.solid(kit.profile(asphaltM, Z0 - 0.03, Z1 + 0.03), 'ground'); scene.add(newTop);

  // ---------------------------------------------------------------- timing helpers
  /** Rewound time for a fail -> rewind: real time until r0, then back from r0 to a0 during [r0, r1], frozen at a0 after. */
  const rew = (t, a0, r0, r1) => (t < r0 ? t : t < r1 ? lerp(r0, a0, kit.ease.inOut((t - r0) / (r1 - r0))) : a0);
  const R1 = [E('slump') - 0.5, S('piles') + 0.5];          // ch1 rewind window
  const R2 = [E('run') - 0.4, S('lift') + 0.4];             // ch2
  const R3 = [E('lean') - 0.4, S('waler') + 0.4];           // ch3
  const R4 = [E('leak') - 0.4, S('wells') + 0.5];           // ch4
  const R5 = [E('load') - 0.4, S('keep') + 0.4];            // ch5
  const inRew = (t) => [R1, R2, R3, R4, R5].some(([a, b]) => t > a && t < b);

  // lifts: [dig start, dig end, level, boards start, boards end]
  const LIFTS = [
    [S('lift') + 0.2, E('lift') + 0.1, -0.8, S('boards') + 0.1, E('boards') - 0.2],
    [S('repeat') + 0.1, S('repeat') + 1.1, -1.6, S('repeat') + 1.1, S('repeat') + 2.1],
    [S('repeat') + 2.1, S('repeat') + 3.0, -2.4, S('repeat') + 3.0, E('repeat') + 0.2],
    [S('deeper') + 0.2, S('deeper') + 1.7, -2.8, S('deeper') + 1.7, E('deeper') + 0.1],
    [S('sheet') + 0.0, S('sheet') + 1.2, -3.6, S('sheet') + 1.2, S('sheet') + 2.4],
    [S('sheet') + 2.4, S('sheet') + 3.4, -4.2, S('sheet') + 3.4, E('sheet') + 0.4],
  ];
  const rowsFor = (lvl) => Math.round(-lvl / BH);
  // install time of every board: column by column, rows top-down within each lift
  const boardT = new Float32Array(NROW * COLS.length).fill(1e9);
  { let prev = 0, li = 0; for (const [, , lvl, b0, b1] of LIFTS) { const r1 = rowsFor(lvl), n = (r1 - prev) * COLS.length; let k = 0;
      for (let cc = 0; cc < COLS.length; cc++) { const c = li % 2 ? COLS.length - 1 - cc : cc; for (let r = prev; r < r1; r++) boardT[r * COLS.length + c] = b0 + (k++ / n) * (b1 - b0); }
      prev = r1; li++; } }
  const liftLevel = (t) => { let d = 0; for (const [a, b, lvl] of LIFTS) { if (t < a) break; d = lerp(d, lvl, ramp(t, a, b, 'linear')); } return d; };

  // dig windows for the excavator: [start, end, timeFn]
  const te1 = (t) => rew(t, S('naive'), R1[0], R1[1]), te2 = (t) => rew(t, S('gaps'), R2[0], R2[1]), te4 = (t) => rew(t, S('leak'), R4[0], R4[1]);
  const DIGW = [[S('naive') + 0.6, E('naive') + 0.3, te1], [S('gaps') + 0.3, E('gaps') + 0.4, te2], [S('leak') + 0.3, S('leak') + 2.0, te4],
    ...LIFTS.map(([a, b]) => [a, b, (t) => t])];

  /** dig level of the pit at time t */
  function digLevel(t) {
    if (t < R1[1]) return -2.0 * ramp(te1(t), S('naive') + 0.6, E('naive') + 0.3, 'linear');
    if (t < S('gaps')) return 0;
    if (t < R2[1]) return -2.4 * ramp(te2(t), S('gaps') + 0.3, E('gaps') + 0.4, 'linear');
    if (t >= S('leak') && t < R4[1]) return -2.8 - 1.0 * ramp(te4(t), S('leak') + 0.3, S('leak') + 2.0, 'linear');
    return liftLevel(t);
  }

  // ---------------------------------------------------------------- pile installation / removal schedule
  const RIG_X = 1.6;
  const IN0 = S('piles') + 1.6, IN1 = E('deep') - 0.2, INS = (IN1 - IN0) / 6;
  const OUT0 = S('pull') + 0.3, OUT1 = E('outro1') - 0.2, OUTS = (OUT1 - OUT0) / 6;
  const STACK = [[-3.05, 0.64], [-3.45, 0.64], [-3.85, 0.64], [-3.05, 0.28], [-3.45, 0.28], [-3.85, 0.28]];
  const ROOF = -0.35;

  // ---------------------------------------------------------------- 2D close-ups
  const detailBoards = (p) => { // plan view: two H-beams, boards behind the front flanges, wedges
    const beam = (x) => `<rect x="${x - 70}" y="300" width="140" height="18" fill="#5c656e"/><rect x="${x - 70}" y="432" width="140" height="18" fill="#5c656e"/><rect x="${x - 8}" y="318" width="16" height="114" fill="#5c656e"/>`;
    const n = Math.floor(clamp(p * 1.4) * 4.999);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="0" width="1000" height="340" fill="#9a7a57"/>
      <text x="40" y="70" font-size="30" font-weight="900" fill="#ffffff">SOIL / STREET SIDE</text>
      <text x="40" y="660" font-size="30" font-weight="900" fill="#6d685c">PIT SIDE</text>
      <path d="M120 120 v90 M330 120 v90 M540 120 v90 M750 120 v90" stroke="#e0453a" stroke-width="12" ${kit.fade(p * 3)}/>
      ${[120, 330, 540, 750].map(x => `<path d="M${x - 22} 205 l22 34 l22 -34 z" fill="#e0453a" ${kit.fade(p * 3)}/>`).join('')}
      ${beam(220)}${beam(780)}
      <rect x="236" y="${400}" width="528" height="${n > 0 ? 32 : 0}" fill="#c8955f" stroke="#7a5230" stroke-width="3"/>
      <rect x="236" y="368" width="528" height="${n > 0 ? 30 : 0}" fill="#c8955f" opacity="0"/>
      <path d="M700 400 l60 0 l0 30 z" fill="#ffd23f" stroke="#8a6d00" stroke-width="3" ${kit.fade(p * 3 - 1.4)}/>
      <path d="M300 400 l-60 0 l0 30 z" fill="#ffd23f" stroke="#8a6d00" stroke-width="3" ${kit.fade(p * 3 - 1.4)}/>
      <g ${kit.fade(p * 3 - 0.4)}><text x="500" y="500" text-anchor="middle" font-size="34" font-weight="900" fill="#2b2b2b">TIMBER BOARD</text>
      <text x="500" y="540" text-anchor="middle" font-size="24" font-weight="700" fill="#6d685c">rests on the backs of the front flanges</text></g>
      <g ${kit.fade(p * 3 - 1.6)}><text x="780" y="600" text-anchor="middle" font-size="30" font-weight="900" fill="#b08a00">WEDGE</text></g>
      <text x="220" y="270" text-anchor="middle" font-size="28" font-weight="900" fill="#ffffff" ${kit.fade(p * 3)}>H-BEAM</text>
      <text x="780" y="270" text-anchor="middle" font-size="28" font-weight="900" fill="#ffffff" ${kit.fade(p * 3)}>H-BEAM</text>`);
  };
  const detailAnchor = (p) => { // section: wall, free length in a sleeve, grout body, jack + lock nut
    const k = clamp(p * 1.6 - 0.5);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M0 90 H840 V700 H0 Z" fill="#9a7a57"/>
      <rect x="840" y="90" width="22" height="610" fill="#5c656e"/><rect x="862" y="250" width="40" height="70" fill="#3f6f9a"/>
      <path d="M902 285 L120 560" stroke="#9aa3ab" stroke-width="10"/>
      <path d="M840 300 L470 430" stroke="#e8e4da" stroke-width="26" opacity=".75"/>
      <path d="M470 430 L120 560" stroke="#b9b4aa" stroke-width="56" stroke-linecap="round"/>
      <rect x="902" y="262" width="${60 * clamp(p * 3 - 1.2)}" height="46" fill="#e0453a"/>
      <path d="M520 470 l-60 22 M380 515 l-60 22 M240 560 l-60 22" stroke="#ffd23f" stroke-width="8" ${kit.fade(p * 3 - 1.5)}/>
      <g ${kit.fade(p * 3 - 0.2)}><text x="660" y="440" text-anchor="middle" font-size="30" font-weight="900" fill="#ffffff">FREE LENGTH</text>
      <text x="660" y="475" text-anchor="middle" font-size="22" font-weight="700" fill="#f2e6d6">stretches like a spring</text></g>
      <g ${kit.fade(p * 3 - 0.8)}><text x="250" y="650" text-anchor="middle" font-size="30" font-weight="900" fill="#ffffff">GROUT BODY</text>
      <text x="250" y="685" text-anchor="middle" font-size="22" font-weight="700" fill="#f2e6d6">grips firm ground</text></g>
      <g ${kit.fade(p * 3 - 1.6)}><text x="930" y="210" text-anchor="middle" font-size="28" font-weight="900" fill="#e0453a">JACK</text>
      <text x="930" y="370" text-anchor="middle" font-size="24" font-weight="900" fill="#2b2b2b">LOCK-OFF</text></g>
      <text x="960" y="60" text-anchor="end" font-size="26" font-weight="900" fill="#2b2b2b">${k > 0.5 ? 'TENSIONED, THEN LOCKED' : 'DRILLED AND GROUTED'}</text>`);
  };
  const detailStruts = (p) => { // plan of the pit with struts between walers
    const s = clamp(p * 1.5);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="120" y="140" width="760" height="440" fill="#c9b08c"/>
      <rect x="150" y="170" width="700" height="380" fill="#e9e3d4" stroke="#5c656e" stroke-width="14"/>
      <rect x="168" y="180" width="18" height="360" fill="#3f6f9a"/><rect x="814" y="180" width="18" height="360" fill="#3f6f9a"/>
      ${[240, 360, 480].map(y => `<rect x="186" y="${y - 9}" width="${628 * s}" height="18" fill="#5c656e"/>`).join('')}
      <text x="500" y="110" text-anchor="middle" font-size="32" font-weight="900" fill="#2b2b2b">STRUTS ACROSS THE PIT</text>
      <text x="500" y="640" text-anchor="middle" font-size="24" font-weight="700" fill="#6d685c" ${kit.fade(p * 3 - 1)}>when anchors can't go under the neighbours</text>
      <text x="500" y="300" text-anchor="middle" font-size="26" font-weight="900" fill="#5c656e" ${kit.fade(p * 3 - 1.2)}>PLAN VIEW</text>`);
  };
  const detailSheet = (p) => { // plan: Berliner (gaps) vs interlocked sheet piles
    const wave = Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${560 + i * 50} ${i % 2 ? 470 : 410}`).join(' ');
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <text x="250" y="120" text-anchor="middle" font-size="32" font-weight="900" fill="#2b2b2b">BERLINER WALL</text>
      <rect x="60" y="420" width="380" height="22" fill="#c8955f"/>
      ${[80, 250, 420].map(x => `<rect x="${x - 30}" y="404" width="60" height="12" fill="#5c656e"/><rect x="${x - 30}" y="446" width="60" height="12" fill="#5c656e"/><rect x="${x - 5}" y="416" width="10" height="30" fill="#5c656e"/>`).join('')}
      ${[150, 330].map(x => `<path d="M${x} 360 v150" stroke="#3d9be9" stroke-width="10" stroke-dasharray="14 10" ${kit.fade(p * 3)}/>`).join('')}
      <text x="250" y="580" text-anchor="middle" font-size="26" font-weight="800" fill="#3d9be9" ${kit.fade(p * 3)}>water gets through</text>
      <g ${kit.fade(p * 3 - 1)}><text x="760" y="120" text-anchor="middle" font-size="32" font-weight="900" fill="#2b2b2b">SHEET PILES</text>
      <path d="${wave}" stroke="#5c656e" stroke-width="16" fill="none" stroke-linejoin="round"/>
      <text x="760" y="580" text-anchor="middle" font-size="26" font-weight="800" fill="#2f7d4f">interlocked: watertight</text></g>
      <path d="M500 160 V620" stroke="#d6d0c2" stroke-width="4"/>`);
  };
  const detailChart = (p) => { // wall movement against alarm limits (EXAMPLE values)
    const pts = Array.from({ length: 13 }, (_, i) => [140 + i * 60, 560 - 230 * (1 - Math.exp(-i / 4)) - 8 * Math.sin(i * 1.7)]);
    const n = Math.max(2, Math.ceil(clamp(p * 1.5) * pts.length));
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M140 140 V560 H900" stroke="#2b2b2b" stroke-width="5" fill="none"/>
      <path d="M140 240 H900" stroke="#e0453a" stroke-width="6" stroke-dasharray="20 12"/>
      <path d="M140 300 H900" stroke="#ffb020" stroke-width="5" stroke-dasharray="14 12"/>
      <text x="900" y="225" text-anchor="end" font-size="26" font-weight="900" fill="#e0453a">ALARM LIMIT</text>
      <text x="900" y="290" text-anchor="end" font-size="22" font-weight="800" fill="#c98500">WARNING</text>
      <polyline points="${pts.slice(0, n).map(q => q.join(',')).join(' ')}" fill="none" stroke="#3d9be9" stroke-width="8" stroke-linejoin="round"/>
      <circle cx="${pts[n - 1][0]}" cy="${pts[n - 1][1]}" r="12" fill="#3d9be9"/>
      <text x="150" y="120" font-size="26" font-weight="900" fill="#2b2b2b">WALL MOVEMENT</text>
      <text x="900" y="610" text-anchor="end" font-size="24" font-weight="800" fill="#6d685c">weeks of digging</text>
      <text x="150" y="660" font-size="22" font-weight="800" fill="#8a8478">EXAMPLE</text>`);
  };

  // ---------------------------------------------------------------- helpers
  const v3 = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), m4 = new THREE.Matrix4(), zAx = new THREE.Vector3(0, 0, 1);
  const rotP = (x, y, a) => { // rotate a point of the wall about the pile toe (lean)
    const dx = x, dy = y - PILE_TOE, c = Math.cos(a), s = Math.sin(a); return [dx * c + dy * s, PILE_TOE - dx * s + dy * c]; };
  const polar = (cx, cz, p) => [Math.hypot(p[0] - cx, p[2] - cz), Math.atan2(p[2] - cz, p[0] - cx), p[1]];
  const unpolar = (cx, cz, [r, a, y]) => [cx + r * Math.cos(a), y, cz + r * Math.sin(a)];
  const unwrap = (a, ref) => { while (a - ref > Math.PI) a -= 2 * Math.PI; while (a - ref < -Math.PI) a += 2 * Math.PI; return a; };

  // ================================================================= per frame
  function update(t) {
    let shake = 0, flash = 0;
    const D = digLevel(t);

    // ---------------- ch1: slump of an unsupported vertical cut
    const t1 = te1(t), k1 = t < R1[1] ? ramp(t1, S('slump') + 1.3, S('slump') + 2.5, 'in') : 0;
    shake += 0.5 * kit.window(t, S('slump') + 2.2, S('slump') + 3.0, 0.05, 0.6);
    // ---------------- ch2: soil runs out between the piles
    const t2 = te2(t), k2 = t >= S('gaps') && t < R2[1] ? ramp(t2, S('run') + 0.2, S('run') + 2.8, 'linear') : 0;
    shake += 0.3 * kit.window(t, S('run') + 1.8, S('run') + 2.8, 0.1, 0.5);
    // ---------------- ch3: lean (cantilever) + ch5 lean from the truck
    const t3 = rew(t, S('lean'), R3[0], R3[1]);
    const k3 = t >= S('lean') - 0.1 && t < R3[1] ? ramp(t3, S('lean') + 0.6, S('lean') + 2.4, 'in') : 0;
    shake += 0.45 * kit.window(t, S('lean') + 2.0, S('lean') + 2.9, 0.05, 0.5);
    const t5 = rew(t, S('load'), R5[0], R5[1]);
    const truckIn = t >= S('load') && t < R5[1] ? ramp(t5, S('load') + 0.2, S('load') + 2.2) : 0;
    const k5 = t >= S('load') && t < R5[1] ? ramp(t5, S('load') + 2.6, S('load') + 3.8, 'in') : 0;
    shake += 0.3 * kit.window(t, S('load') + 3.3, S('load') + 4.1, 0.05, 0.5);
    const lean = 0.075 * k3 + 0.04 * k5;
    // ---------------- ch4: water
    const t4 = te4(t), wOn = ramp(t, S('table') + 0.1, S('table') + 1.0) * (1 - ramp(t, S('basement'), S('basement') + 1.0));
    const k4 = t >= S('leak') && t < R4[1] ? ramp(t4, S('leak') + 2.0, S('leak') + 5.6, 'linear') : 0;
    const sinkK = t >= S('leak') && t < R4[1] ? ramp(t4, S('leak') + 4.4, S('leak') + 5.4, 'in') : 0;
    shake += 0.5 * kit.window(t, S('leak') + 5.0, S('leak') + 6.0, 0.05, 0.5);
    const draw = ramp(t, S('wells') + 1.8, E('wells') + 0.2);
    const WT = (x) => WT0 - 1.9 * draw * (x > -1.6 ? 1 : 1 - 0.6 * clamp((-1.6 - x) / 6.4) ** 0.7);
    // ---------------- ch6
    const bK = ramp(t, S('basement') - 0.1, S('basement') + 1.6), fillK = ramp(t, S('basement') + 1.2, E('basement') + 0.2);
    const topK = ramp(t, S('outro2') + 1.6, E('outro2') + 0.6);
    const xray = Math.max(kit.window(t, S('waler') + 1.0, E('term3'), 0.6, 0.6), kit.window(t, S('pull') - 0.3, S('pull') + 2.4, 0.4, 0.5));

    // ---------------- ground on the street side
    const sag = (x) => { const near = Math.exp(-((x / 1.6) ** 2)), mid = Math.exp(-(((x + 0.6) / 2.2) ** 2));
      return 0.3 * k2 * near + 0.5 * k3 * mid + 0.25 * k5 * mid; };
    const topL = (x) => -sag(x);
    const edgeX = (y) => 0.02 + rotP(0, y, lean)[0];               // soil face follows the leaning boards
    const XS = []; for (let x = -4.6; x < -0.05; x += 0.25) XS.push(x);
    const dTop = Math.min(0, D);
    let leftPts;
    const slipX = -1.6, w1 = t < R1[1] && D < -0.05;
    if (w1) leftPts = [[X0, BASE], [0.02, BASE], [0.02, D], [slipX, 0], [X0, 0]];
    else {
      const face = []; for (let y = D; y <= 0.001; y += 0.4) face.push([edgeX(y), y]); face.push([edgeX(0), topL(edgeX(0))]);
      leftPts = [[X0, BASE], [0.02, BASE], ...face.slice(0, -1).map(([x, y]) => [x, y]), face.at(-1), ...[...XS].reverse().map(x => [x, topL(x)]), [X0, 0]];
    }
    soilL.set(leftPts.filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-3));
    soilMatL.opacity = 1 - 0.55 * xray; soilMatL.depthWrite = xray < 0.05;
    // the ch1 wedge: slides into the pit as a heap
    wedge.visible = w1; slab.visible = w1;
    if (w1) {
      const sl = (f) => [slipX + (0.02 - slipX) * f, D * f];
      const A0 = [[slipX, 0], [0.02, 0], [0.02, D * 0.5], [0.02, D]], A1 = [sl(0.55), [0.9, D + 0.75], [2.8, D], [0.02, D]];
      const W = A0.map((p, i) => [lerp(p[0], A1[i][0], k1), lerp(p[1], A1[i][1], k1)]);
      wedge.set(W);
      const e1 = W[0], e2 = W[1];
      slab.set([[e1[0], e1[1]], [e2[0], e2[1]], [e2[0], e2[1] + 0.12], [e1[0], e1[1] + 0.12]]);
    }
    // pavement and sidewalk
    const aEnd = w1 ? slipX : -0.5;
    const AX = XS.filter(x => x < aEnd); AX.push(aEnd);
    asphalt.set([...AX.map(x => [x, topL(x)]), ...[...AX].reverse().map(x => [x, topL(x) + 0.1])]);
    walk.visible = !w1;
    if (!w1) { const e0 = edgeX(0), wx = [-0.5, -0.25, e0]; walk.set([...wx.map(x => [x, topL(x)]), ...[...wx].reverse().map(x => [x, topL(x) + 0.16])]); }
    // pit side
    soilR.set([[0.02, BASE], [X1, BASE], [X1, D], [0.02, D]]);

    // ---------------- groundwater (on the cut face)
    const WXl = []; for (let x = X0; x <= 0.02; x += 0.5) WXl.push(x); WXl.push(0.02);
    waterFilm.opacity = 0.5 * wOn; waterLine.opacity = 0.95 * wOn;
    filmL.visible = filmR.visible = wline.visible = wOn > 0.01;
    if (wOn > 0.01) {
      filmL.set([[X0, BASE], [0.02, BASE], ...[...WXl].reverse().map(x => [x, WT(x)])]);
      const wr = Math.min(WT(1), D - 0.02);
      filmR.set([[0.02, BASE], [X1, BASE], [X1, wr], [0.02, wr]]);
      wline.set([...WXl.map(x => [x, WT(x) + 0.03]), ...[...WXl].reverse().map(x => [x, WT(x) - 0.03])]);
    }
    const poolTop = Math.min(WT0 - 0.15, D + 0.45 * k4);
    pool.visible = k4 > 0.02 && D < WT0 - 0.1;
    if (pool.visible) pool.set([[0.14, D + 0.005], [X1 - 0.03, D + 0.005], [X1 - 0.03, poolTop], [0.14, poolTop]]);
    // cavity behind the boards on the cut face + sinkhole in the street
    cavity.visible = k4 > 0.05;
    if (cavity.visible) { const r = 0.25 + 0.9 * k4, cx = -0.45 - 0.35 * k4, cy = WT0 + 0.2 + 1.2 * sinkK; const pts = [];
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; pts.push([Math.min(0.0, cx + Math.cos(a) * r * 0.9), cy + Math.sin(a) * r * (0.7 + 0.8 * sinkK)]); } cavity.set(pts); }
    sink.visible = sinkRim.visible = sinkK > 0.02;
    sink.scale.set(0.2 + 0.7 * sinkK, 1, 0.2 + 0.7 * sinkK); sink.position.set(-1.1, 0.1 + 0.02, 3.9);
    sinkRim.scale.set(0.2 + 0.7 * sinkK, 0.2 + 0.7 * sinkK, 1); sinkRim.position.set(-1.1, 0.12, 3.9);

    // ---------------- the wall: lean, boards, piles
    wall.rotation.z = -lean;
    let nb = 0;
    for (let r = 0; r < NROW; r++) for (let c = 0; c < COLS.length; c++) {
      const tb = boardT[r * COLS.length + c], y = -BH * (r + 0.5);
      if (t < tb || y < D - 0.05) continue;
      const slide = 1 - ramp(t, tb, tb + 0.25, 'out'), [za, zb] = COLS[c];
      m4.compose(v3.set(0.075 + 0.7 * slide, y - PILE_TOE, (za + zb) / 2), q.identity(), sc.set(1, 1, zb - za));
      boards.setMatrixAt(nb++, m4);
    }
    boards.count = nb; boards.instanceMatrix.needsUpdate = true;
    // waler drops in, anchor heads
    const walerK = ramp(t, S('waler') + 0.1, S('waler') + 1.3);
    waler.visible = t > S('waler') && t < S('basement') + 1.8;
    waler.position.y = WALER_Y - PILE_TOE + 3.5 * (1 - walerK);

    // piles: stack -> rig -> ground (ch1); ground -> rig -> stack (ch6)
    const rigState = { x: RIG_X, y: 0, z: -9, head: 8.6, on: false };
    piles.forEach((pl, i) => {
      const lie = (j) => { const [sx, sy] = STACK[j]; pl.position.set(sx, sy, 3.72); pl.rotation.set(Math.PI / 2, 0, 0); };
      const inWall = () => { const [x, y] = rotP(0, PILE_TOP, lean); pl.position.set(x, y, PZ[i]); pl.rotation.set(0, 0, -lean); };
      const a = IN0 + i * INS;
      pl.prism.visible = t > a + 1.75 && t < OUT0;
      if (t < a + 0.35) lie(i);
      else if (t < a + 0.75) { // swing up from the stack into the mast
        const u = kit.ease.inOut(ramp(t, a + 0.35, a + 0.75, 'linear')), [sx, sy] = STACK[i];
        pl.position.set(lerp(sx, 0, u), lerp(sy, PILE_L, u) + 1.2 * Math.sin(Math.PI * u), lerp(3.72, PZ[i], u)); pl.rotation.set(Math.PI / 2 * (1 - u), 0, 0);
      } else if (t < a + 1.75) { const u = ramp(t, a + 0.75, a + 1.75, 'linear'); pl.position.set(0, lerp(PILE_L, PILE_TOP, u), PZ[i]); pl.rotation.set(0, 0, 0); }
      else if (t < OUT0 + i * OUTS + 0.3) inWall();
      else { // pulled: up out of the ground, then laid back on the stack (reverse order: bottom row first)
        const b = OUT0 + i * OUTS, j = [3, 4, 5, 0, 1, 2][i];
        if (t < b + 1.0) { const u = ramp(t, b + 0.3, b + 1.0, 'linear'); pl.position.set(0, lerp(PILE_TOP, PILE_L + ROOF + 0.1, u), PZ[i]); pl.rotation.set(0, 0, 0); }
        else if (t < b + OUTS) { const u = kit.ease.inOut(ramp(t, b + 1.0, b + OUTS - 0.05, 'linear')), [sx, sy] = STACK[j];
          pl.position.set(lerp(0, sx, u), lerp(PILE_L + ROOF + 0.1, sy, u) + 1.2 * Math.sin(Math.PI * u), lerp(PZ[i], 3.72, u)); pl.rotation.set(Math.PI / 2 * u, 0, 0); }
        else { const [sx, sy] = STACK[j]; pl.position.set(sx, sy, 3.72); pl.rotation.set(Math.PI / 2, 0, 0); }
      }
    });
    // pile rig position + head
    {
      let x = RIG_X, y = 0, z = -9, head = 8.6, vis = false;
      if (t > S('piles') + 0.4 && t < S('term1') + 1.4) {
        vis = true;
        if (t < IN0) z = lerp(-8.5, PZ[0], ramp(t, S('piles') + 1.0, IN0 - 0.05));
        else if (t < IN1 + 0.1) {
          const i = Math.min(5, Math.floor((t - IN0) / INS)), a = IN0 + i * INS;
          z = i === 0 ? PZ[0] : lerp(PZ[i - 1], PZ[i], ramp(t, a, a + 0.35));
          head = t < a + 0.75 ? lerp(1.0, PILE_L - 0.35, ramp(t, a, a + 0.6)) : lerp(PILE_L - 0.35, PILE_TOP - 0.35, ramp(t, a + 0.75, a + 1.75, 'linear'));
          if (i === 0 && t < a + 0.75) head = lerp(8.6, PILE_L - 0.35, ramp(t, a, a + 0.6));
        } else { z = lerp(PZ[5], -9.5, ramp(t, E('deep'), S('term1') + 1.3)); head = lerp(0.1, 4, ramp(t, IN1, IN1 + 0.6)); }
      } else if (t > E('basement') - 0.5 && t < E('outro2') + 0.5) {
        vis = true; y = ROOF;
        if (t < OUT0) z = lerp(-9.5, PZ[0], ramp(t, E('basement') - 0.4, OUT0 - 0.05));
        else if (t < OUT1 + 0.1) {
          const i = Math.min(5, Math.floor((t - OUT0) / OUTS)), b = OUT0 + i * OUTS;
          z = i === 0 ? PZ[0] : lerp(PZ[i - 1], PZ[i], ramp(t, b - 0.05, b + 0.3));
          head = t < b + 0.3 ? lerp(PILE_L - 0.1, PILE_TOP - ROOF - 0.35, ramp(t, b - 0.05, b + 0.3)) : t < b + 1.0 ? lerp(PILE_TOP - ROOF - 0.35, PILE_L - 0.25, ramp(t, b + 0.3, b + 1.0, 'linear')) : PILE_L - 0.1;
          if (i === 0 && t < b + 0.3) head = lerp(4, PILE_TOP - ROOF - 0.35, ramp(t, b - 0.05, b + 0.3));
        } else z = lerp(PZ[5], -9.5, ramp(t, S('outro2') + 0.2, S('outro2') + 1.5));
      }
      rig.visible = vis && z > Z0 - 1.2; rig.position.set(x, y, z); rig.setHead(head);
    }

    // ---------------- anchors: drilling rig on the pit floor, grout bodies, tension
    const AN0 = S('waler') + 1.4, AN1 = E('grout') - 0.6, ANS = (AN1 - AN0) / BAYS.length;
    const ARX = 2.2;
    let arVis = false, arZ = -9;
    if (t > S('waler') + 0.2 && t < E('struts') + 0.4) {
      arVis = true;
      if (t < AN0) arZ = lerp(-9.5, BAYS[0], ramp(t, S('waler') + 0.3, AN0 - 0.05));
      else if (t < AN1) { const i = Math.min(BAYS.length - 1, Math.floor((t - AN0) / ANS)), a = AN0 + i * ANS; arZ = i === 0 ? BAYS[0] : lerp(BAYS[i - 1], BAYS[i], ramp(t, a, a + 0.3)); }
      else arZ = lerp(BAYS.at(-1), -9.5, ramp(t, S('struts') + 0.2, E('struts') + 0.3));
    }
    arig.visible = arVis && arZ > Z0 - 1.2; arig.position.set(ARX, D, arZ + 0.3); arig.setTilt(-(Math.PI / 2 - 0.35));
    const entryOf = (z) => [0.5, WALER_Y, z];
    const drillDepth = (i) => { const a = AN0 + i * ANS; return ANCH_L * ramp(t, a + 0.35, a + ANS - 0.35, 'linear'); };
    drillRod.visible = false;
    if (arVis && t > AN0 && t < AN1) {
      const i = Math.min(BAYS.length - 1, Math.floor((t - AN0) / ANS)), d = drillDepth(i), a = AN0 + i * ANS;
      const inDrill = t > a + 0.3;
      arig.setHead(inDrill ? lerp(3.0, 0.5, fract(d / 1.8 + 0.001)) : 3.0);
      if (inDrill) { const hp = arig.headPoint(), e = entryOf(BAYS[i]); seg(drillRod, hp, [e[0] + ANCH_DIR[0] * d, e[1] + ANCH_DIR[1] * d, e[2]]); }
    } else arig.setHead(3.0);
    const tensK = (i) => ramp(t, S('grout') + 1.0 + i * 0.5, S('grout') + 1.6 + i * 0.5);
    const releaseK = ramp(t, S('pull') + 0.2, S('pull') + 1.6);
    BAYS.forEach((z, i) => {
      const a = AN0 + i * ANS, done = t > a + ANS - 0.35, d = t > a + 0.35 ? drillDepth(i) : 0;
      const e = entryOf(z), tip = [e[0] + ANCH_DIR[0] * d, e[1] + ANCH_DIR[1] * d, z];
      const placed = t > a + 0.35 && t < S('pull') + 2.6;
      seg(tendons[i], e, tip, placed && done);
      const gK = done ? ramp(t, a + ANS - 0.35, a + ANS + 0.4) : 0, b0 = ANCH_L - BOND;
      seg(bonds[i], [e[0] + ANCH_DIR[0] * b0, e[1] + ANCH_DIR[1] * b0, z], [e[0] + ANCH_DIR[0] * (b0 + BOND * gK), e[1] + ANCH_DIR[1] * (b0 + BOND * gK), z], placed && gK > 0.02);
      heads[i].visible = t > a + ANS - 0.2 && t < S('basement') + 1.8;
      heads[i].children[1].material = tensK(i) > 0.5 && releaseK < 0.5 ? yellowM : steelM;
      const ta = kit.window(t, S('grout') + 1.0 + i * 0.5, E('grout') + 0.2, 0.3, 0.4) * (t < S('struts') ? 1 : 0);
      tArrows[i].set([0.75, WALER_Y + 0.35, z], [ANCH_DIR[0], ANCH_DIR[1], 0], 1.0, ta);
    });
    // the anchor row drawn on the cut face (cut-away convention)
    const cutOn = t > AN0 + ANS && t < S('pull') + 2.6;
    const e0 = [0.5, WALER_Y, FRONT + 0.02], b0 = ANCH_L - BOND;
    seg(tendonCut, e0, [e0[0] + ANCH_DIR[0] * ANCH_L, e0[1] + ANCH_DIR[1] * ANCH_L, e0[2]], cutOn);
    seg(bondCut, [e0[0] + ANCH_DIR[0] * b0, e0[1] + ANCH_DIR[1] * b0, e0[2]], [e0[0] + ANCH_DIR[0] * ANCH_L, e0[1] + ANCH_DIR[1] * ANCH_L, e0[2]], cutOn);

    // ---------------- dewatering wells
    const wellK = (i) => ramp(t, S('wells') + 0.2 + i * 0.4, S('wells') + 1.4 + i * 0.4);
    const wellsOn = t > S('wells') && t < S('basement') + 1.6;
    WELLS.forEach((z, i) => { const k = wellK(i); seg(wellPipes[i], [-1.6, 0.15, z], [-1.6, 0.15 - 6.3 * k, z], wellsOn && k > 0.01); pumps[i].visible = wellsOn && k > 0.98; });
    wellCut.visible = wellsOn && wellK(1) > 0.01;
    if (wellCut.visible) { const bot = 0.1 - 6.3 * wellK(1); wellCut.set([[-1.7, bot], [-1.5, bot], [-1.5, 0.1], [-1.7, 0.1]]); }
    wellFlow.begin();
    if (wellsOn && draw > 0.01) for (let i = 0; i < 40; i++) { const u = fract(t * 0.7 + rand(i, 3)); const y = lerp(WT(-1.6), 0.0, u); wellFlow.push(-1.6, y, FRONT + 0.1, 0.8); }
    wellFlow.end();

    // ---------------- particles: running soil (ch2), water jets + sand (ch4), heaps
    sandP.begin(); jetP.begin();
    if (k2 > 0.01) {
      const run = kit.window(t2, S('run') + 0.2, S('run') + 3.2, 0.3, 0.6);
      for (let i = 0; i < 500; i++) {
        const c = 1 + (i % 5), [za, zb] = COLS[c], u = fract(t2 * 0.9 + rand(i, 7));
        const y0 = lerp(-0.2, D + 0.1, rand(i, 8)), x = 0.05 + 0.9 * u * rand(i, 9) + 0.2 * u, y = Math.max(D + 0.05, y0 - 3.5 * u * u);
        sandP.push(x, y, lerp(za + 0.2, zb - 0.2, rand(i, 10)), run * (0.7 + 0.6 * rand(i, 11)));
      }
    }
    if (k4 > 0.01 && D < WT0) {
      const jet = Math.min(1, k4 * 3) * (t < R4[0] + 0.3 ? 1 : 0);
      for (let i = 0; i < 600; i++) {
        const c = 1 + (i % 5), zc = (COLS[c][0] + COLS[c][1]) / 2 + (rand(i, 12) - 0.5) * 1.2, u = fract(t4 * 1.3 + rand(i, 13));
        const y0 = lerp(WT0 - 0.1, D + 0.1, rand(i, 14)), vx = 1.2 + 1.2 * rand(i, 15);
        const x = 0.14 + vx * u, y = Math.max(poolTop, y0 - 2.5 * u * u);
        (i % 4 ? jetP : sandP).push(x, y, zc, jet * (0.8 + 0.4 * rand(i, 16)));
      }
    }
    sandP.end(); jetP.end();
    let nh = 0;
    const heapK = Math.max(k2, 0);
    for (let c = 1; c <= 5 && heapK > 0.02; c++) { const zc = (COLS[c][0] + COLS[c][1]) / 2;
      m4.compose(v3.set(0.6, D + 0.25 * heapK, zc), q.identity(), sc.set(0.7 * heapK, 0.5 * heapK, 0.8 * heapK)); heaps.setMatrixAt(nh++, m4); }
    heaps.count = nh; heaps.instanceMatrix.needsUpdate = true;

    // ---------------- house: tilt + cracks
    const hk = Math.max(k3, k5 * 0.6);
    house.rotation.z = -0.025 * hk; house.position.x = 0;
    cracks.begin();
    if (hk > 0.05) for (let i = 0; i < 6; i++) cracks.push(-5.56, 1.0 + i * 0.36 * hk, 1.9 + 0.18 * Math.sin(i * 2.3), 1, 0.4 * Math.sin(i * 1.9), 0);
    cracks.end();
    barrierHi.material.opacity = 0.45 * kit.window(t, S('keep') + 0.2, E('keep') + 0.3, 0.3, 0.4);

    // ---------------- excavator + truck in the pit
    let ex = EXC_WORK, exVis = t < S('basement') + 0.6, exRot = 0;
    const parked = (t > S('piles') + 1.0 && t < S('gaps') - 0.4) || (t > S('lean') + 0.2 && t < S('table') - 0.2) || t > S('load');
    const toPark = (a, b) => lerp(EXC_WORK[0], EXC_PARK[0], ramp(t, a, b));
    if (parked) ex = [EXC_PARK[0], EXC_PARK[1]];
    // drive between the work spot and the park spot
    const DRV = [[S('piles') + 0.45, S('piles') + 1.0, 1], [S('gaps') - 0.4, S('gaps') + 0.25, -1], [S('lean') - 0.6, S('lean') + 0.2, 1], [S('table') - 0.6, S('table') + 0.2, -1], [S('load') - 0.6, S('load') + 0.1, 1]];
    for (const [a, b, dir] of DRV) if (t > a && t < b) { const u = ramp(t, a, b); const k = dir > 0 ? u : 1 - u; ex = [lerp(EXC_WORK[0], EXC_PARK[0], k), lerp(EXC_WORK[1], EXC_PARK[1], k)]; }
    // leave the site (ch6)
    const leaveK = ramp(t, S('term5') + 0.3, S('basement') + 0.5);
    exRot = -Math.PI / 2 * ramp(t, S('term5') + 0.3, S('term5') + 0.7);
    if (leaveK > 0) ex = [EXC_PARK[0], lerp(EXC_PARK[1], -10, ramp(t, S('term5') + 0.7, S('basement') + 0.5))];
    exc.visible = exVis && ex[1] > Z0 - 1.0;
    exc.position.set(ex[0], D, ex[1]); exc.rotation.y = exRot;
    truck.visible = t < S('basement') && TRUCK_POS[1] - 9 * ramp(t, S('term5'), S('term5') + 1.4) > Z0 - 0.5;
    truck.position.set(TRUCK_POS[0], D, TRUCK_POS[1] - 9 * ramp(t, S('term5'), S('term5') + 1.4));
    exc.updateMatrixWorld(true); truck.updateMatrixWorld(true);
    // work cycle
    let dumps = 0, posed = false;
    for (const [a, b, tf] of DIGW) {
      const tt = tf(t); if (tt < a || tt > b + 0.01 || parked) continue;
      const n = Math.max(1, Math.round((b - a) / 1.9)), cy = kit.cycles(tt, a, (b - a) / n, n);
      dumps = cy.i + (cy.u > 0.82 ? 1 : 0);
      const cx = ex[0], cz = ex[1], fl = D;
      const dp = truck.dumpPoint(0.9);
      const P0 = polar(cx, cz, [0.8, fl + 0.4, cz]), P1 = polar(cx, cz, [0.8, fl - 0.15, cz]), P2 = polar(cx, cz, [2.2, fl - 0.12, cz]), P3 = polar(cx, cz, [2.5, fl + 1.5, cz]);
      const PD = polar(cx, cz, dp); PD[1] = unwrap(PD[1], P3[1]);
      const k = kit.keys(cy.u, [[0, [...P0, -0.9]], [0.2, [...P1, -0.6]], [0.45, [...P2, 0.3]], [0.58, [...P3, 1.3]], [0.75, [...PD, 1.3]], [0.86, [...PD, -0.9]], [1, [...P0, -0.9]]]);
      exc.aim(unpolar(cx, cz, k.slice(0, 3)), k[3]);
      exc.setLoad(cy.u > 0.42 && cy.u < 0.84 ? 1 : 0, kit.mat.mud);
      posed = true; break;
    }
    if (!posed) { exc.aim([ex[0] - 2.3, D + 0.3, ex[1] + (exRot ? -0.0 : 0)], 0.4); exc.setLoad(0); }
    if (exRot) exc.aim(exc.localToWorld(new THREE.Vector3(-2.3, 0.3, 0)).toArray(), 0.4);
    // truck load: grows per bucket within a dig window (time-lapse resets between lifts)
    truck.setLoad([[kit.mat.mud, Math.min(0.95, dumps * 0.32)]]);

    // ---------------- worker setting boards
    // the worker sets boards bay by bay (front -> back, then back -> front on the next lift) and waits at that end while the excavator digs
    const ZF = 4.85, ZB = -4.85, colZ = (c) => clamp((COLS[c][0] + COLS[c][1]) / 2, ZB, ZF);
    let wz = ZF, wWalk = 0;
    LIFTS.forEach(([, , , b0, b1], li) => {
      if (t < b0) return;
      const u = clamp((t - b0) / (b1 - b0)), cf = clamp(u * COLS.length - 0.5, 0, COLS.length - 1);
      const c0 = Math.floor(cf), c1 = Math.min(COLS.length - 1, c0 + 1), f = kit.ease.inOut(clamp((cf - c0 - 0.6) / 0.4));
      const zA = lerp(colZ(c0), colZ(c1), f);
      wz = li % 2 ? -zA : zA; wWalk = wz / 0.32;
      if (t > b1) wz = li % 2 ? ZF : ZB;
    });
    const wk = { x: 0.75, z: wz, walk: wWalk, face: -Math.PI / 2 };
    worker.visible = t > S('lift') - 0.2 && t < S('basement');
    worker.position.set(wk.x, D, wk.z); worker.rotation.y = wk.face; worker.walk(wk.walk, 0.6);

    // ---------------- street truck (ch5)
    const keepK = ramp(t, S('keep') + 0.3, E('keep') + 0.2);
    let t2x = -1.45, t2z = lerp(-9.5, 0.6, truckIn);
    if (t >= R5[1]) { t2x = -3.7; t2z = lerp(-9.5, 0.6, keepK); }
    t2z -= 10 * ramp(t, S('term5') + 1.1, S('basement') + 0.9);
    truck2.visible = t > S('load') && t < S('basement') + 1.0 && t2z > Z0 - 2.0;
    truck2.position.set(t2x, Math.max(topL(t2x - 0.95), topL(t2x + 0.95)) + 0.1 + 0.06 * k5, t2z);

    // ---------------- survey: prisms and the total station
    const sOn = t > S('prisms') - 0.2 && t < S('term5') + 1.0;
    surveyor.visible = station.visible = sOn;
    prismGlow.begin();
    beam.visible = false;
    if (sOn) {
      const i = Math.floor(fract((t - S('prisms')) / 3.0) * 6);
      piles.forEach((pl, j) => { pl.updateMatrixWorld(true); const p = pl.prism.localToWorld(new THREE.Vector3(0.1, 0, 0)); prismGlow.push(p.x, p.y, p.z, (j === i ? 1 : 0.5) * kit.window(t, S('prisms'), S('term5') + 0.8, 0.3, 0.3)); });
      const pp = piles[i].prism.localToWorld(new THREE.Vector3(0.1, 0, 0)).toArray(), sp = [station.position.x, station.position.y + 1.62, station.position.z];
      seg(beam, sp, pp, t > S('prisms') + 0.4);
      surveyor.rotation.y = Math.atan2(5.2, 0.5);
    }
    prismGlow.end();

    // ---------------- ch6: basement, backfill, new street
    const bVis = t > S('basement') - 0.15;
    bSlab.visible = bVis; bSlab.scale.y = Math.max(0.01, ramp(t, S('basement') - 0.1, S('basement') + 0.4)); bSlab.position.y = -4.2 + 0.15 * bSlab.scale.y;
    const wallK = ramp(t, S('basement') + 0.3, S('basement') + 1.2);
    bWall.visible = bCols[0].visible = bCols[1].visible = bVis && wallK > 0.01;
    [bWall, ...bCols].forEach(o => { o.scale.y = Math.max(0.01, wallK); o.position.y = -3.9 + 3.25 * wallK / 2; });
    bRoof.visible = bVis && ramp(t, S('basement') + 1.2, S('basement') + 1.6) > 0.01; bRoof.position.y = -0.5;
    backfill.visible = fillK > 0.01;
    if (backfill.visible) { const yb = lerp(-4.15, ROOF, fillK); backfill.set([[0.14, -4.2], [0.8, -4.2], [0.8, yb], [0.14, yb]]); }
    newTop.visible = topK > 0.01;
    if (newTop.visible) newTop.set([[0.02, ROOF], [X1, ROOF], [X1, lerp(ROOF + 0.01, 0.1, topK)], [0.02, lerp(ROOF + 0.01, 0.1, topK)]]);

    // ---------------- force arrows (red)
    const pA = kit.window(t, S('deeper') + 0.6, R3[0] + 0.3, 0.5, 0.4);
    const sA = kit.window(t, S('load') + 2.2, R5[0] + 0.3, 0.5, 0.4);
    for (let i = 0; i < 5; i++) { const y = -0.35 - i * 0.55, L = 0.3 + 0.32 * (-y);
      arrows[i].set([-0.2 - L - 0.1, y, FRONT + 0.06], [1, 0, 0], L, Math.max(pA, sA * (i < 3 ? 1 : 0.3))); }
    arrows[5].set([-1.45, 3.9, 0.6], [0, -1, 0], 1.5, sA);
    arrows[6].set([-0.3, -1.0, FRONT + 0.06], [1, 0, 0], 0.01, 0);

    // ---------------------------------------------------------------- camera
    const WIDE = { pos: [13, 6.5, 19], target: [-0.6, -1.8, 0], fov: 38 };
    const STREET = { pos: [9.5, 3.2, 14], target: [-1.8, -0.6, 0.5], fov: 38 };
    const PIT = { pos: [10, 2.6, 13], target: [0.8, -1.6, 0.8], fov: 38 };
    const SECT = { pos: [4.5, 0.2, 17.5], target: [-1.2, -2.2, 3], fov: 38 };
    const RIGV = { pos: [12, 7, 15], target: [0.2, 1.6, 0], fov: 40 };
    const FACE = { pos: [8.5, 0.6, 10], target: [0.1, -1.5, 0.8], fov: 40 };
    const XRAY = { pos: [5.5, 2.2, 16], target: [-2.2, -1.9, 1.5], fov: 38 };
    const WATER = { pos: [4, -1.2, 16.5], target: [-0.8, -3.3, 3], fov: 38 };
    const TOPV = { pos: [5, 6.5, 13], target: [-2.4, -0.3, -0.5], fov: 40 };
    const cam = kit.camKeys(t, [
      { t: 0, ...STREET },
      { t: S('naive') + 1.0, ...PIT, move: 2.0 },
      { t: S('slump') + 1.0, ...SECT, move: 1.6 },
      { t: S('piles') + 1.4, ...RIGV, move: 1.6 },
      { t: S('deep') + 1.0, pos: [10, 3, 15], target: [0, -2.4, 1.0], move: 2.0 },
      { t: S('term1') + 0.6, ...WIDE, move: 1.4 },
      { t: S('gaps') + 1.0, ...PIT, move: 1.4 },
      { t: S('run') + 0.6, ...FACE, move: 1.4 },
      { t: S('boards') + 0.6, pos: [7, 0.4, 8.5], target: [0.1, -0.7, 1.4], move: 1.4 },
      { t: S('repeat') + 1.0, ...PIT, move: 1.6 },
      { t: S('term2') + 0.8, ...FACE, move: 1.6 },
      { t: S('deeper') + 1.0, ...SECT, move: 1.6 },
      { t: S('lean') + 1.0, pos: [6, 2.4, 17], target: [-2.2, -1.2, 2.5], move: 1.4 },
      { t: S('waler') + 1.4, ...XRAY, move: 1.8 },
      { t: S('struts') + 0.8, ...PIT, move: 1.6 },
      { t: S('table') + 0.6, ...WATER, move: 1.6 },
      { t: S('wells') + 1.0, pos: [5.5, 0.5, 17], target: [-1.6, -2.6, 2.5], move: 1.6 },
      { t: S('sheet') + 1.2, ...PIT, move: 1.6 },
      { t: S('load') + 1.0, ...TOPV, move: 1.6 },
      { t: S('prisms') + 1.0, pos: [7, 4.5, 14], target: [-1.8, -0.3, -0.5], move: 1.6 },
      { t: S('basement') + 0.6, ...WIDE, move: 1.6 },
      { t: S('pull') + 0.6, ...RIGV, move: 1.6 },
      { t: S('outro1') + 2.0, pos: [10, 2.2, 13], target: [-1.5, 0.2, 0], move: 2.0 },
      { t: E('outro2') + 0.8, pos: [14, 7.5, 20], target: [-0.6, -0.8, 0], move: 3.0 },
    ]);
    if (P) { cam.target = [cam.target[0] + 0.3, cam.target[1] - 0.4, cam.target[2]]; cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.3); cam.pos[1] += 2.2; }

    // ---------------------------------------------------------------- close-ups + labels
    let detail = null;
    const dw = (a, b) => kit.window(t, a, b, 0.4, 0.35);
    const d1 = dw(S('boards') + 1.2, S('repeat') + 0.4), d2 = dw(S('grout') + 0.6, S('struts') + 0.1), d3 = dw(S('struts') + 0.2, S('term3') + 0.05);
    const d4 = dw(S('sheet') + 0.2, S('term4') + 0.05), d5 = dw(S('prisms') + 1.3, S('term5') + 0.05);
    if (d1 > 0) detail = { svg: detailBoards(ramp(t, S('boards') + 1.2, E('boards'), 'linear')), p: d1, anchor: [0.1, -0.5, 1.8], tag: 'PLAN VIEW' };
    if (d2 > 0) detail = { svg: detailAnchor(ramp(t, S('grout') + 0.6, E('grout'), 'linear')), p: d2, anchor: [-2.0, -1.9, 3.6], tag: 'TIEBACK ANCHOR' };
    if (d3 > 0) detail = { svg: detailStruts(ramp(t, S('struts') + 0.2, E('struts'), 'linear')), p: d3, anchor: [2.5, -1.0, 0], tag: 'ALTERNATIVE' };
    if (d4 > 0) detail = { svg: detailSheet(ramp(t, S('sheet') + 0.2, E('sheet'), 'linear')), p: d4, anchor: [0.15, -3.0, 2], tag: 'PLAN VIEW' };
    if (d5 > 0) detail = { svg: detailChart(ramp(t, S('prisms') + 1.3, E('prisms'), 'linear')), p: d5, anchor: [0.2, 0.33, 0.9], tag: 'MONITORING' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('STREET', [-2.2, 0.6, 1.5], S('hook') + 0.4, E('hook') + 0.2),
      lab("NEIGHBOUR'S HOUSE", [-7, 4.9, 0], S('hook') + 0.9, E('hook') + 0.2),
      lab('SLIP', [-0.8, -0.8, FRONT], S('slump') + 2.6, E('slump') - 0.6),
      lab('TIME-LAPSE', [-6, 6, -2], S('piles') + 0.6, IN1),
      lab('H-BEAM', [0, 1.4, PZ[1]], S('piles') + 3.0, S('deep') + 0.5),
      lab('FUTURE FLOOR', [0.9, -4.2, FRONT], S('deep') + 0.6, E('deep')),
      lab('LIFT', [1.2, -0.4, 1.8], S('lift') + 0.4, E('lift') + 0.4),
      lab('TIME-LAPSE', [-6, 6, -2], S('repeat') + 0.1, E('repeat') + 0.2),
      lab('WALER', [0.4, -0.5, -2.0], S('waler') + 1.0, S('grout')),
      lab('ANCHOR', [-2.0, -1.4, 3.6], S('waler') + 3.0, S('grout') + 0.4),
      lab('GROUNDWATER', [-4.5, WT0 + 0.35, FRONT], S('table') + 0.6, E('leak') - 0.6),
      lab('WELL', [-1.6, 1.0, 0.4], S('wells') + 1.2, E('wells')),
      lab('TIME-LAPSE', [-6, 6, -2], S('sheet') + 0.1, E('sheet')),
      lab('BARRIER', [-2.6, 0.9, -1.0], S('keep') + 0.3, E('keep') + 0.3),
      lab('PRISM', [0.25, 0.75, PZ[2]], S('prisms') + 0.4, S('prisms') + 2.6),
      lab('BASEMENT', [4.5, -2.0, FRONT], S('basement') + 0.8, E('basement') + 0.3),
      lab('TIME-LAPSE', [-6, 6, -2], S('basement') + 0.1, E('pull')),
    ];
    return { camera: kit.drift(cam, t, 0.22), sky: ['#9cc9ec', '#e9f1f4'], shake, detail, labels, flash };
  }
  return { update };
}
