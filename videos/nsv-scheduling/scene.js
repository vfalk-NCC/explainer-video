// NSV scheduling: master schedule -> detail schedule -> lookahead plan -> weekly meeting -> feedback.
// A site with the six NSV areas (741-746) and three schedule boards floating behind it like a cascade.
// Coordinates: x = right, y = up, z = toward the camera.
export default function build({ THREE, kit, scene, T, orient }) {
  const { ramp, clamp, lerp, rand, fract, mat } = kit;
  const S = T.start, E = T.end, D = T.dur, AT = T.at;
  const win = kit.window;
  const M = kit.M;

  const C = { yellow: '#ffd23f', red: '#e0453a', green: '#27ae60', blue: '#2f80ed', grey: '#9aa5b4', navy: '#12325c', ink: '#1d2430', orange: '#f2994a' };
  const SUB = ['#f2994a', '#8e6bd8', '#2bb3a3', '#e86fa8'];
  const col = (h) => new THREE.Color(h);
  const mixHex = (a, b, k) => '#' + col(a).lerp(col(b), clamp(k)).getHexString();
  const DARK = 'rgba(10,14,20,.78)';

  const lights = kit.lights({ sun: [10, 18, 14], extent: 24 });

  // ---------------------------------------------------------------- ground + road
  const gravelMat = kit.surface(0xa89c86, 'gravel', { scale: 0.45, bump: 1.4 });
  const soilMat = kit.surface(0x8c6d4f, 'soil', { scale: 0.5 });
  const ground = kit.box(28, 1, 18, gravelMat, [0, -0.5, 0]);
  const under = kit.box(27.94, 2, 17.94, soilMat, [0, -2.0, 0]);
  const road = kit.box(27.94, 0.1, 2.2, kit.surface(0x55585c, 'concrete', { scale: 0.6, bump: 0.6 }), [0, 0.02, 1.5]);
  scene.add(ground, under, road);
  [ground, under, road].forEach(o => kit.solid(o, 'ground'));
  [[-13, -7.5], [-10.5, -8], [13, -7.6], [-13.2, 7.8], [13.1, 8.0], [-3.8, -7.9], [4.4, -8.1]].forEach(([x, z], i) => {
    const tr = kit.models.tree({ seed: i * 3 + 1, height: 1.4 + 0.5 * rand(i, 9) }); tr.position.set(x, 0, z); scene.add(tr); kit.solid(tr, 'tree' + i);
  });

  // ---------------------------------------------------------------- the six areas
  const concrete = mat.concrete, concreteL = mat.concreteLight;
  const steelMat = M({ color: 0x3f6ea6, metalness: 0.35, roughness: 0.5 });
  const roofMat = M({ color: 0x8796a8, roughness: 0.6 });
  const cladMat = M({ color: 0xd9dee5, roughness: 0.7 });
  const AREAS = [
    { id: '741', name: 'SECTION POCKETS', x: -8, z: -2, kind: 'pockets', p: 0.9 },
    { id: '742', name: 'SCREENING HALL', x: 0, z: -2, kind: 'hall', p: 0.8 },
    { id: '743', name: 'CRUSHING HALL', x: 8, z: -2, kind: 'hall', p: 0.31 },
    { id: '744', name: 'FAN HOUSE', x: -8, z: 5, kind: 'fan', p: 0.55 },
    { id: '745', name: 'THICKENER HOUSE', x: 0, z: 5, kind: 'tank', p: 0.6 },
    { id: '746', name: 'SWITCHGEAR', x: 8, z: 5, kind: 'box', p: 0.3 },
  ];
  const PAD_TOP = 0.2;
  /** a part that grows from its base (geometry shifted so y = 0 is its bottom) */
  const grow = (w, h, d, m, x, z, y = PAD_TOP) => {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; return mesh;
  };
  const growCyl = (r, h, m, x, z, y = PAD_TOP, open = false) => {
    const g = new THREE.CylinderGeometry(r, r, h, 40, 1, open); g.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; return mesh;
  };
  const HALL_COLS = [[-2.2, -1.3], [2.2, -1.3], [-2.2, 0], [2.2, 0], [-2.2, 1.3], [2.2, 1.3]];
  const COL_H = 3.4;
  function makeArea(a) {
    const g = new THREE.Group(); g.position.set(a.x, 0, a.z);
    g.add(kit.box(5.4, 0.19, 3.8, concrete, [0, 0.105, 0]));
    const parts = [];
    const add = (mesh, th) => { g.add(mesh); parts.push({ mesh, th }); };
    if (a.kind === 'pockets') {
      [-1.8, -0.6, 0.6, 1.8].forEach((x, i) => add(grow(1.0, 2.0, 2.8, concreteL, x, 0), 0.1 + i * 0.15));
      add(grow(5.0, 0.18, 0.5, concrete, 0, -1.6, PAD_TOP + 2.0), 0.8);
    } else if (a.kind === 'hall') {
      HALL_COLS.forEach(([x, z], i) => add(grow(0.2, COL_H, 0.2, steelMat, x, z), 0.1 + i * 0.06));
      [-1.3, 0, 1.3].forEach((z, i) => add(grow(4.66, 0.24, 0.14, steelMat, 0, z, PAD_TOP + COL_H), 0.5 + i * 0.05));
      add(grow(5.0, 0.12, 3.2, roofMat, 0, 0, PAD_TOP + COL_H + 0.24), 0.72);
      add(grow(4.6, COL_H, 0.06, cladMat, 0, -1.45), 0.82);
      add(grow(0.06, COL_H, 2.8, cladMat, -2.36, 0), 0.88);
      add(grow(0.06, COL_H, 2.8, cladMat, 2.36, 0), 0.94);
    } else if (a.kind === 'fan') {
      add(grow(2.8, 2.2, 2.6, cladMat, -0.8, 0), 0.15);
      add(grow(3.0, 0.14, 2.8, roofMat, -0.8, 0, PAD_TOP + 2.2), 0.4);
      const duct = growCyl(0.55, 1.6, mat.steel, 1.6, 0); add(duct, 0.55);
      add(growCyl(0.75, 0.3, steelMat, 1.6, 0, PAD_TOP + 1.6), 0.7);
    } else if (a.kind === 'tank') {
      add(growCyl(1.6, 2.0, concreteL, 0, 0, PAD_TOP, false), 0.15);
      add(growCyl(0.25, 2.6, steelMat, 0, 0, PAD_TOP), 0.55);
      add(grow(3.6, 0.12, 0.3, steelMat, 0, 0, PAD_TOP + 2.65), 0.7);
    } else {
      add(grow(4.0, 1.8, 2.6, cladMat, 0, 0), 0.2);
      add(grow(4.2, 0.14, 2.8, roofMat, 0, 0, PAD_TOP + 1.8), 0.5);
      [-1.2, 0, 1.2].forEach((x, i) => add(grow(0.7, 0.9, 0.06, M({ color: 0x5d666e }), x, 1.33, PAD_TOP + 0.3), 0.6 + i * 0.1));
    }
    g.set = (p) => parts.forEach(({ mesh, th }) => { const k = clamp((p - th) / 0.06); mesh.visible = k > 0.01; mesh.scale.y = Math.max(0.001, k); });
    // status frame around the pad
    const fm = M({ color: 0x9aa5b4, emissive: 0x000000, roughness: 0.6 });
    for (const s of [-1, 1]) {
      g.add(kit.box(6.06, 0.12, 0.24, fm, [0, 0.07, s * 2.08]));
      g.add(kit.box(0.24, 0.12, 3.92, fm, [s * 2.88, 0.07, 0]));
    }
    g.frameMat = fm;
    scene.add(g); kit.solid(g, 'area ' + a.id);
    g.set(a.p);
    return g;
  }
  AREAS.forEach(a => { a.g = makeArea(a); });
  const A = Object.fromEntries(AREAS.map(a => [a.id, a]));

  // planned state of 743 (the plan says: all columns and beams this week) as a blue wireframe ghost
  const ghostMat = new THREE.LineBasicMaterial({ color: 0x4ea3ff, transparent: true, opacity: 0 });
  const ghost = new THREE.Group(); ghost.position.set(A['743'].x, 0, A['743'].z);
  const edges = (w, h, d, x, y, z) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), ghostMat); e.position.set(x, y, z); ghost.add(e); };
  HALL_COLS.forEach(([x, z]) => edges(0.24, COL_H, 0.24, x, PAD_TOP + COL_H / 2, z));
  [-1.3, 0, 1.3].forEach(z => edges(4.7, 0.26, 0.18, 0, PAD_TOP + COL_H + 0.12, z));
  scene.add(ghost);
  // point cloud of what is actually built in 743
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0.95 });
  const cloud = kit.particles(700, { geometry: new THREE.SphereGeometry(0.035, 5, 3), material: cloudMat }); scene.add(cloud);

  // ---------------------------------------------------------------- crane, truck, people, cabin
  const crane = kit.models.crane({ height: 8, jibLength: 9 });
  crane.position.set(12.4, 0, -2.0); scene.add(crane); kit.solid(crane, 'crane');
  const JIB_BUSY = -2.11, JIB_743 = -Math.PI;
  const truck = kit.models.truck(); scene.add(truck); kit.solid(truck, 'truck');
  const bundle = new THREE.Group();
  for (let i = 0; i < 6; i++) bundle.add(kit.box(2.8, 0.16, 0.18, steelMat, [0, 0.12 + Math.floor(i / 3) * 0.19, -0.42 + (i % 3) * 0.42]));
  bundle.position.set(-0.6, 0.86, 0); truck.add(bundle);
  const TRUCK0 = -11.5, TRUCK1 = 6.6;

  const cab = kit.models.cabin({ w: 2.6, h: 1.3, d: 1.4 }); cab.position.set(-12.3, 0, -3.0); scene.add(cab); kit.solid(cab, 'cabin');
  const cab2 = kit.models.cabin({ w: 2.6, h: 1.3, d: 1.4 }); cab2.position.set(-12.3, 1.39, -3.0); scene.add(cab2); kit.solid(cab2, 'cabin2');
  // the big screen of the meeting
  const screen = new THREE.Group();
  const scrMat = M({ color: 0x2f80ed, emissive: 0x2f80ed, emissiveIntensity: 0.5 });
  screen.add(kit.box(2.2, 1.25, 0.08, M({ color: 0x1d2430 }), [0, 1.7, 0]), kit.box(2.0, 1.07, 0.06, scrMat, [0, 1.7, 0.05]));
  for (const x of [-0.8, 0.8]) screen.add(kit.box(0.08, 1.1, 0.08, M({ color: 0x2c3036 }), [x, 0.55, -0.09]));
  screen.position.set(-12.2, 0, -1.25); scene.add(screen); kit.solid(screen, 'screen');

  let nP = 0;
  const person = (vest) => { const g = kit.models.person({ vest }); scene.add(g); kit.solid(g, 'person' + nP++); return g; };
  const crew = [0, 1, 2, 3].map(i => ({ g: person(SUB[1]), x0: 12.4 + (i % 2) * 0.95, z0: 0.95 + Math.floor(i / 2) * 1.0, x1: 10.4 + (i % 2) * 0.95 }));
  const MEET = [
    { vest: 0x12325c, x: -13.0, z: -0.5 }, { vest: 0xf2f4f5, x: -12.2, z: -0.4 }, { vest: 0xf2994a, x: -11.4, z: -0.5 },
    { vest: 0x2bb3a3, x: -12.6, z: 0.15 }, { vest: 0xe86fa8, x: -11.8, z: 0.15 },
  ].map(p => ({ ...p, g: person(p.vest) }));

  // flags for action points (overdue = red, closed = green)
  const flagMat = [M({ color: 0xe0453a, emissive: 0xe0453a, emissiveIntensity: 0.3 }), M({ color: 0xe0453a, emissive: 0xe0453a, emissiveIntensity: 0.3 })];
  const flags = ['743', '745'].map((id, i) => {
    const f = new THREE.Group();
    f.add(kit.box(0.06, 1.6, 0.06, M({ color: 0x2c3036 }), [0, 0.8, 0]), kit.box(0.7, 0.45, 0.04, flagMat[i], [0.38, 1.35, 0]));
    const a = A[id]; f.position.set(a.x - 2.3, PAD_TOP, a.z + 1.55); scene.add(f); kit.solid(f, 'flag' + id);
    return f;
  });

  // ---------------------------------------------------------------- schedule boards
  const ZB = -9, FACE = ZB + 0.085, BAR_Z = ZB + 0.2, TOPZ = ZB + 0.26;
  const ux = (u) => -8.4 + 16.8 * u;
  const navyMat = M({ color: 0x12325c, roughness: 0.6 });
  const whiteMat = M({ color: 0xf4f5f7, roughness: 0.7 });
  function makeBoard(cy, h) {
    const g = new THREE.Group();
    g.add(kit.box(19.2, h + 0.5, 0.1, navyMat, [0, 0, ZB]), kit.box(18.8, h + 0.1, 0.1, whiteMat, [0, 0, ZB + 0.035]));
    g.position.y = cy; scene.add(g); return g;
  }
  const MB = { cy: 13.7, h: 2.6 }, DB = { cy: 9.55, h: 3.4 }, LB = { cy: 5.45, h: 2.9 };
  const master = makeBoard(MB.cy, MB.h), detail = makeBoard(DB.cy, DB.h), look = makeBoard(LB.cy, LB.h);
  const barMat = (c, e = 0) => M({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.55 });
  const bar = (board, u0, u1, y, h, m) => { const b = kit.box(16.8 * (u1 - u0), h, 0.08, m, [ux((u0 + u1) / 2), y, BAR_Z]); board.add(b); return b; };

  // master: four phases + milestones
  const MPH = [[0.03, 0.35], [0.12, 0.5], [0.3, 0.8], [0.55, 0.95]];
  const mRowY = (r) => MB.h / 2 - 0.85 - r * 0.45;
  const mBars = MPH.map(([a, b], r) => bar(master, a, b, mRowY(r), 0.28, barMat(0x2f5a8c)));
  const MS = [0.5, 0.6, 0.97];
  const msMats = MS.map((_, i) => barMat(i === 2 ? 0xffd23f : 0x12325c, 0.2));
  const diamonds = MS.map((u, i) => { const d = kit.box(0.3, 0.3, 0.08, msMats[i], [ux(u), MB.h / 2 - 0.38, BAR_Z]); d.rotation.z = Math.PI / 4; master.add(d); return d; });

  // detail: activities per area, with dependency links
  const DBARS = [
    [[0.05, 0.2, 0], [0.22, 0.38, 1], [0.4, 0.47, 2], [0.5, 0.62, 3]],
    [[0.08, 0.25, 0], [0.27, 0.42, 2], [0.44, 0.56, 1], [0.6, 0.8, 3]],
    [[0.12, 0.3, 0], [0.32, 0.4, 2], [0.42, 0.58, 1], [0.62, 0.85, 3]],
    [[0.18, 0.33, 0], [0.36, 0.46, 1], [0.49, 0.63, 2], [0.66, 0.88, 3]],
    [[0.15, 0.34, 0], [0.37, 0.5, 2], [0.52, 0.7, 1], [0.73, 0.92, 3]],
    [[0.3, 0.44, 0], [0.47, 0.6, 2], [0.63, 0.78, 1], [0.8, 0.96, 3]],
  ];
  const dRowY = (r) => DB.h / 2 - 0.42 - r * 0.5;
  const dBars = DBARS.map((row, r) => row.map(([a, b], i) => {
    const thread = r === 2 && i === 2;
    const m = barMat(thread ? 0xffd23f : 0x7d8ea3, thread ? 0.35 : 0);
    return { mesh: bar(detail, a, b, dRowY(r), 0.26, m), m, a, b, r, i };
  }));
  const linkMat = barMat(0x3b4656);
  const links = [];
  DBARS.forEach((row, r) => row.slice(1).forEach(([a], i) => {
    const b0 = row[i][1];
    const l = kit.box(16.8 * (a - b0) - 0.02, 0.05, 0.04, linkMat, [ux((a + b0) / 2), dRowY(r), BAR_Z - 0.05]);
    detail.add(l); links.push(l);
  }));
  const THREAD_BAR = dBars[2][2];
  // today line (master + detail) and the milestone line between them
  const todayMat = barMat(0xe0453a, 0.4);
  const TODAY = 0.4;
  master.add(kit.box(0.06, MB.h - 0.1, 0.04, todayMat, [ux(TODAY), 0, TOPZ]));
  detail.add(kit.box(0.06, DB.h - 0.1, 0.04, todayMat, [ux(TODAY), 0, TOPZ]));
  const msLineMat = barMat(0xffd23f, 0.5);
  const msLine = new THREE.Group();
  for (let i = 0; i < 16; i++) msLine.add(kit.box(0.07, 0.22, 0.04, msLineMat, [ux(0.6), MB.cy - 1.0 - i * 0.38, TOPZ + 0.02]));
  scene.add(msLine);
  // lookahead window on the detail board (yellow frame) - 6 weeks of 0.02
  const WK = 0.02, WIN0 = TODAY;
  const winMat = barMat(0xffd23f, 0.6);
  const winG = new THREE.Group();
  const winW = 16.8 * WK * 6, winH = DB.h - 0.05;
  winG.add(kit.box(winW, 0.08, 0.05, winMat, [winW / 2, winH / 2, 0]), kit.box(winW, 0.08, 0.05, winMat, [winW / 2, -winH / 2, 0]),
    kit.box(0.08, winH, 0.05, winMat, [0, 0, 0.04]), kit.box(0.08, winH, 0.05, winMat, [winW, 0, 0.04]));
  winG.position.set(ux(WIN0), DB.cy, TOPZ + 0.05); scene.add(winG);

  // lookahead board: rows = areas, columns = weeks (this week + 5)
  const CELL_W = 2.45, CELL_H = 0.3, LX0 = -6.6;
  const lRowY = (r) => LB.h / 2 - 0.5 - r * 0.42;
  const cellX = (c) => LX0 + c * (CELL_W + 0.12) + CELL_W / 2;
  const nowCol = kit.box(CELL_W + 0.1, LB.h - 0.3, 0.04, M({ color: 0xfff1b8 }), [cellX(0), -0.05, FACE + 0.03]);
  look.add(nowCol);
  for (let c = 1; c < 6; c++) look.add(kit.box(0.04, LB.h - 0.3, 0.04, M({ color: 0xc5ccd6 }), [cellX(c) - CELL_W / 2 - 0.06, -0.05, FACE + 0.065]));
  const tabMat = M({ color: 0x2f5a8c });
  const tabs = AREAS.map((_, r) => { const tb = kit.box(1.4, 0.3, 0.08, tabMat, [-8.4, lRowY(r), BAR_Z]); look.add(tb); return tb; });
  const cellOf = (r, g) => { // which sub works in area r in global week g (0 = this week)?
    const u0 = WIN0 + g * WK + 0.002, u1 = WIN0 + (g + 1) * WK - 0.002;
    const hit = DBARS[r].find(([a, b]) => a < u1 && b > u0);
    return hit ? hit[2] : -1;
  };
  const cells = [];
  for (let r = 0; r < 6; r++) for (let g = 0; g < 7; g++) {
    const s = cellOf(r, g); if (s < 0) continue;
    const m = barMat(0x9aa5b4);
    const mesh = kit.box(CELL_W, CELL_H, 0.08, m, [0, lRowY(r), BAR_Z]); look.add(mesh);
    cells.push({ r, g, s, m, mesh, thread: r === 2 && g === 1 });
  }

  // ---------------------------------------------------------------- activity thread (one ID all the way down)
  const threadMat = barMat(0xffd23f, 0.7);
  const seg = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 10), threadMat); scene.add(m); return m; };
  const up = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3();
  const place = (m, p0, p1) => {
    va.set(...p0); vb.set(...p1); const L = va.distanceTo(vb);
    m.visible = L > 0.02; if (!m.visible) return;
    m.position.copy(va).add(vb).multiplyScalar(0.5); m.scale.set(1, L, 1);
    m.quaternion.setFromUnitVectors(up, vb.clone().sub(va).normalize());
  };
  const TP = [
    [ux(0.5), MB.cy + mRowY(2), TOPZ + 0.1],
    [ux(0.5), DB.cy + dRowY(2), TOPZ + 0.1],
    [cellX(1), LB.cy + lRowY(2), TOPZ + 0.1],
    [A['743'].x, PAD_TOP + COL_H + 0.8, A['743'].z + 0.6],
  ];
  const halves = [0, 1, 2].map(() => [seg(), seg()]);
  const pulseMat = new THREE.MeshStandardMaterial({ color: 0xfff3a0, emissive: 0xffd23f, emissiveIntensity: 1.3 });
  const pulses = kit.particles(80, { radius: 0.13, material: pulseMat }); scene.add(pulses);
  const P3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const alongThread = (k) => { const x = clamp(k) * 3, i = Math.min(2, Math.floor(x)); return P3(TP[i], TP[i + 1], x - i); };
  const arrowFix = kit.arrow(0xffd23f, 0.1); scene.add(arrowFix);

  // ---------------------------------------------------------------- the dump (whole detail schedule onto the site)
  const dumpMats = [0x7d8ea3, 0x5f7088, 0xb0bac6];
  const dumps = dumpMats.map(c => { const p = kit.particles(80, { geometry: new THREE.BoxGeometry(0.9, 0.24, 0.5), material: M({ color: c }), cast: true }); scene.add(p); return p; });
  const DROPS = [];
  for (let i = 0; i < 230; i++) {
    const r = i % 6, row = DBARS[r], bsel = row[Math.floor(rand(i, 1) * row.length)];
    const u = lerp(bsel[0], bsel[1], rand(i, 2));
    const x1 = -12.5 + rand(i, 3) * 25, z1 = -4.5 + rand(i, 4) * 12;
    DROPS.push({ x0: ux(u), y0: DB.cy + dRowY(r), z0: BAR_Z, x1, z1, y1: 0.15 + Math.floor(rand(i, 5) * 4) * 0.25 + (Math.abs(x1) < 11 ? 0.0 : 0), d: rand(i, 6), m: i % 3, ry: rand(i, 7) * 6 });
  }

  // ---------------------------------------------------------------- 2D close-ups
  const FS = 1.3;
  const txt = (x, y, s, w, fill, str, anchor = 'start', extra = '') => `<text x="${x}" y="${y}" font-size="${(s * FS).toFixed(1)}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}" ${extra}>${str}</text>`;
  const bg = `<rect x="-300" y="-60" width="1600" height="820" fill="#f7f8fa"/>`;
  const svgD = (body) => kit.svg(body, '0 -50 1000 750');

  const detailCheck = (p) => {
    const sq = Array.from({ length: 13 }, (_, i) => {
      const a = clamp(p * 4 - i * 0.18);
      return `<rect x="${70 + (i % 5) * 70}" y="${170 + Math.floor(i / 5) * 70}" width="56" height="56" rx="8" fill="#9aa5b4" ${kit.fade(a)}/>`;
    }).join('');
    const days = Array.from({ length: 10 }, (_, i) => `<rect x="${470 + i * 48}" y="220" width="44" height="60" rx="6" fill="${i < 2 ? C.red : '#e6eaef'}" ${i < 2 ? kit.fade(ramp(p, .35, .5)) : ''}/>
      ${txt(492 + i * 48, 312, 13, 700, '#6b7684', 'D' + (i + 1), 'middle')}`).join('');
    const no = ramp(p, 0.55, 0.7);
    return svgD(`${bg}${txt(500, 75, 32, 900, C.ink, 'IS THE DURATION REASONABLE?', 'middle')}
      ${txt(70, 140, 24, 800, C.ink, '13 foundations')}${sq}
      ${txt(470, 190, 24, 800, C.ink, 'planned: 2 days')}${days}
      <g ${kit.fade(no)}><rect x="150" y="430" width="700" height="120" rx="20" fill="${C.red}"/>${txt(500, 510, 40, 900, '#fff', 'NOT A REAL PLAN', 'middle')}</g>
      ${txt(500, 625, 22, 700, '#6b7684', 'Every new import gets a sanity check', 'middle', kit.fade(ramp(p, .75, .9)))}`);
  };

  const PRE = ['Drawings', 'Materials', 'Crane and lifts', 'Space and logistics', 'Previous step'];
  const detailPre = (p, flagP) => svgD(`${bg}${txt(60, 75, 32, 900, C.ink, 'BEFORE THE WEEK STARTS')}
    ${PRE.map((n, i) => {
      const a = clamp(p * 6 - i * 1.0), y = 110 + i * 92, bad = i === 1;
      const c = bad ? C.red : C.green;
      return `<g ${kit.fade(clamp(a * 3))}><rect x="60" y="${y}" width="880" height="76" rx="16" fill="#fff" stroke="${bad && flagP > 0 ? C.red : '#dde2e8'}" stroke-width="${bad && flagP > 0 ? 5 : 3}"/>
        <circle cx="110" cy="${y + 38}" r="24" fill="${a > 0.6 ? c : '#e6eaef'}"/>
        ${bad ? `<path d="M100 ${y + 28} l20 20 M120 ${y + 28} l-20 20" stroke="#fff" stroke-width="6" stroke-linecap="round" ${kit.fade(ramp(a, .6, .9))}/>`
              : `<path d="M98 ${y + 38} l9 9 l17 -19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" ${kit.fade(ramp(a, .6, .9))}/>`}
        ${txt(155, y + 50, 30, 800, C.ink, n)}
        ${bad ? `<g ${kit.fade(flagP)}><rect x="640" y="${y + 14}" width="280" height="48" rx="24" fill="${C.red}"/>${txt(780, y + 47, 19, 900, '#fff', 'FLAG → MEETING', 'middle')}</g>` : ''}</g>`;
    }).join('')}`);

  const detailStage = (p, clashP, moveP) => {
    const R = [['741', 60, 120], ['742', 360, 120], ['743', 660, 120], ['744', 60, 400], ['745', 360, 400], ['746', 660, 400]];
    const rects = R.map(([n, x, y]) => `<rect x="${x}" y="${y}" width="280" height="210" rx="12" fill="#fff" stroke="#c5ccd6" stroke-width="4"/>${txt(x + 18, y + 40, 22, 900, '#6b7684', n)}`).join('');
    const road = `<rect x="40" y="345" width="920" height="40" fill="#d3d7dc"/>`;
    const DOTS = [[180, 220, 0], [470, 250, 2], [530, 190, 1], [200, 500, 2], [500, 520, 3], [800, 500, 0], [760, 230, 1]];
    const dots = DOTS.map(([x, y, s], i) => `<circle cx="${x}" cy="${y}" r="30" fill="${SUB[s]}" ${kit.fade(clamp(p * 8 - i))}/>`).join('');
    // the clash: a second crew lands on the same spot in 743, then moves on
    const cx = lerp(800, 850, clashP) + lerp(0, 0, moveP), cy = lerp(110, 240, clashP) + 140 * moveP;
    const clash = clashP > 0.95 && moveP < 0.5;
    return svgD(`${bg}${txt(40, 70, 30, 900, C.ink, 'STAGE PLAN · THIS MONTH')}${road}${rects}${dots}
      <circle cx="${lerp(cx, 820, moveP)}" cy="${lerp(cy, 500 + 30, moveP)}" r="30" fill="${SUB[3]}" ${kit.fade(clashP)}/>
      <g ${kit.fade(clash ? 1 : 0)}><circle cx="790" cy="235" r="78" fill="none" stroke="${C.red}" stroke-width="10"/>
        <rect x="690" y="40" width="200" height="56" rx="28" fill="${C.red}"/>${txt(790, 78, 22, 900, '#fff', 'CLASH', 'middle')}</g>
      <g ${kit.fade(moveP)}><rect x="640" y="40" width="300" height="56" rx="28" fill="${C.green}"/>${txt(790, 78, 20, 900, '#fff', 'SOLVED ON PAPER', 'middle')}</g>`);
  };

  const INPUTS = [['Lookahead plan', 'PDF, per area and week'], ['Stage plan', 'this week\'s work placed on site'], ['Status images', '4D, last week vs this week'],
    ['Planned vs actual', 'model + latest point cloud'], ['Minutes', 'open action points, overdue first']];
  const detailInputs = (p) => svgD(`${bg}${txt(60, 75, 32, 900, C.ink, 'FIVE INPUTS · EVERY WEEK')}
    ${INPUTS.map(([n, s], i) => {
      const a = clamp(p * 6 - i * 1.0), y = 110 + i * 92;
      return `<g ${kit.fade(clamp(a * 3))} transform="translate(${(1 - clamp(a * 2)) * 40} 0)"><rect x="60" y="${y}" width="880" height="78" rx="16" fill="#fff" stroke="#dde2e8" stroke-width="3"/>
        <rect x="80" y="${y + 14}" width="50" height="50" rx="10" fill="${C.navy}"/>${txt(105, y + 49, 22, 900, '#fff', i + 1, 'middle')}
        ${txt(155, y + 50, 29, 800, C.ink, n)}${txt(915, y + 49, 18, 600, '#6b7684', s, 'end')}</g>`;
    }).join('')}`);

  const MIN = [['745', 'Formwork drawings', 'Design', C.green, 'CLOSED'], ['742', 'Lift plan, screen', 'Production', C.blue, 'ONGOING'],
    ['743', 'Steel delivery', 'Subcontractor', C.red, 'NEW DATE'], ['744', 'Access for fan', 'Production', C.blue, 'ONGOING']];
  const detailMinutes = (p) => svgD(`${bg}<rect x="40" y="20" width="920" height="80" rx="16" fill="${C.navy}"/>
    ${txt(70, 73, 28, 900, '#fff', 'MINUTES · ACTION POINTS PER AREA')}
    ${txt(70, 150, 17, 800, '#6b7684', 'AREA')}${txt(190, 150, 17, 800, '#6b7684', 'ACTION')}${txt(560, 150, 17, 800, '#6b7684', 'OWNER')}${txt(930, 150, 17, 800, '#6b7684', 'STATUS', 'end')}
    ${MIN.map(([ar, act, own, c, st], i) => {
      const a = clamp(p * 5.5 - i * 1.1), y = 175 + i * 100;
      return `<g ${kit.fade(clamp(a * 3))}><rect x="40" y="${y}" width="920" height="84" rx="14" fill="#fff" stroke="#dde2e8" stroke-width="3"/>
        ${txt(70, y + 54, 28, 900, C.ink, ar)}${txt(190, y + 54, 26, 700, C.ink, act)}${txt(560, y + 54, 24, 700, C.ink, own)}
        <rect x="${930 - 180}" y="${y + 20}" width="180" height="44" rx="22" fill="${c}" ${kit.fade(ramp(a, .5, .9))}/>${txt(840, y + 50, 17, 900, '#fff', st, 'middle', kit.fade(ramp(a, .5, .9)))}</g>`;
    }).join('')}
    ${txt(500, 640, 20, 600, '#8a94a3', 'EXAMPLE', 'middle')}`);

  const LOOP = ['PREPARE', 'MEET', 'UPDATE', 'SEND'];
  const detailLoop = (p) => {
    const act = Math.floor(clamp(p * 1.15, 0, 0.999) * 4);
    const pos = [[500, 140], [780, 360], [500, 580], [220, 360]];
    const nodes = LOOP.map((n, i) => { const [x, y] = pos[i], on = i === act || p > 0.87;
      return `<g transform="translate(${x} ${y})"><rect x="-130" y="-46" width="260" height="92" rx="46" fill="${on ? C.yellow : '#fff'}" stroke="${on ? C.yellow : '#c5ccd6'}" stroke-width="5"/>${txt(0, 12, 26, 900, C.ink, n, 'middle')}</g>`; }).join('');
    const arc = `<circle cx="500" cy="360" r="220" fill="none" stroke="#dde2e8" stroke-width="12"/>
      <circle cx="500" cy="360" r="220" fill="none" stroke="${C.yellow}" stroke-width="12" transform="rotate(-90 500 360)" ${kit.draw(p * 1.15, 1383)}/>`;
    return svgD(`${bg}${arc}${nodes}${txt(500, 350, 30, 900, C.ink, 'EVERY WEEK', 'middle')}${txt(500, 392, 18, 700, '#6b7684', 'new stage plan every month', 'middle')}`);
  };

  // ---------------------------------------------------------------- per frame
  const TERMS = T.beats.filter(b => b.term);
  const tmp = new THREE.Vector3();
  function update(t) {
    // ---------- boards appear
    const bIn = [ramp(t, S('levels'), S('levels') + 0.8, 'outBack'), ramp(t, AT('levels', 0.35), AT('levels', 0.35) + 0.8, 'outBack'), ramp(t, AT('levels', 0.7), AT('levels', 0.7) + 0.8, 'outBack')];
    [master, detail, look].forEach((b, i) => { b.visible = bIn[i] > 0.01; b.scale.set(Math.max(0.001, bIn[i]), Math.max(0.001, bIn[i]), 1); });

    // ---------- ch1: the detail plan slides past a master milestone
    const slide = t < S('fix1') ? ramp(t, AT('trap1', 0.35), E('trap1')) : 1 - ramp(t, S('fix1'), S('fix1') + 0.9);
    const steel743 = dBars[2][2];
    const fc = ramp(t, S('up') + 0.4, S('up') + 1.6); // feedback: forecast moves the activity a little
    steel743.mesh.position.x = ux((steel743.a + steel743.b) / 2) + 16.8 * (0.1 * slide + 0.03 * fc);
    dBars[2][3].mesh.position.x = ux((dBars[2][3].a + dBars[2][3].b) / 2) + 16.8 * (0.1 * slide + 0.03 * fc);
    const fail1 = slide > 0.7 ? 1 : 0;
    const msOn = win(t, S('trap1'), E('term1') + 0.3, 0.5, 0.5);
    msLine.visible = msOn > 0.01; msLine.children.forEach(m => { m.scale.y = Math.max(0.001, msOn); });
    const msC = fail1 ? C.red : (t > S('up') + 1.0 ? mixHex(C.navy, C.orange, ramp(t, S('up') + 1.0, S('up') + 1.6)) : C.navy);
    msMats[1].color.set(msC); msMats[1].emissive.set(msC); msMats[1].emissiveIntensity = fail1 ? 0.6 + 0.4 * Math.sin(t * 10) : 0.2;
    diamonds[1].position.x = ux(0.6 + 0.03 * fc);
    mBars[2].scale.x = 1 + (0.03 * fc) / 0.5; mBars[2].position.x = ux(0.55) + 16.8 * 0.03 * fc / 2;
    arrowFix.set([ux(0.6), MB.cy - 1.05, TOPZ + 0.2], [0, -1, 0], 2.3, win(t, S('fix1') + 0.5, E('term1'), 0.4, 0.4));

    // ---------- detail board details
    const linkOn = ramp(t, S('detail') + 0.3, S('detail') + 1.3);
    links.forEach((l, i) => { l.visible = linkOn * 12 > i % 12 + 0.5 || linkOn >= 1; });
    const hiDetail = win(t, S('detail'), E('detail') + 0.3, 0.4, 0.4);
    dBars.flat().forEach(b => { if (b === THREAD_BAR) return; b.m.emissive.set(0x2f80ed); b.m.emissiveIntensity = 0.25 * hiDetail * (0.5 + 0.5 * Math.sin(t * 3 + b.r)); });

    // ---------- ch2: the thread, the snap, the same ID
    const grow1 = ramp(t, S('thread'), E('thread') - 0.2, 'linear');
    const snap = t < S('fix2') ? ramp(t, AT('trap2', 0.5), E('trap2')) : 1 - ramp(t, S('fix2'), S('fix2') + 0.9);
    const thrVis = Math.max(win(t, S('thread'), E('term2') + 0.6, 0.3, 0.6), win(t, S('update'), E('term6') + 0.6, 0.6, 0.6), win(t, S('roll') + 1.0, E('term3'), 0.3, 0.3));
    const tc = mixHex(C.yellow, C.red, snap);
    threadMat.color.set(tc); threadMat.emissive.set(tc);
    THREAD_BAR.m.color.set(mixHex(C.yellow, '#c99e1a', 0)); THREAD_BAR.m.emissiveIntensity = 0.35 + 0.3 * thrVis;
    halves.forEach(([h0, h1], i) => {
      const k = clamp(grow1 * 3 - i) * (thrVis > 0.01 ? 1 : 0);
      const reach = k * (1 - 0.75 * snap) * 0.5;
      const p0 = TP[i], p1 = P3(TP[i], TP[i + 1], k);
      const droop = (pp, s) => [pp[0], pp[1] - snap * 0.6 * s, pp[2]];
      place(h0, p0, droop(P3(TP[i], TP[i + 1], reach), 1));
      place(h1, p1, droop(P3(TP[i], TP[i + 1], k - reach), 1));
      if (k <= 0.01) { h0.visible = h1.visible = false; }
      if (thrVis <= 0.01) { h0.visible = h1.visible = false; }
      h0.scale.x = h0.scale.z = h1.scale.x = h1.scale.z = Math.max(0.001, thrVis);
    });
    pulses.begin();
    const down = win(t, S('thread') + 0.4, E('thread') + 0.4, 0.2, 0.3) + win(t, S('fix2') + 0.6, E('fix2'), 0.2, 0.3);
    if (down > 0.01) for (let i = 0; i < 4; i++) { const k = fract(t * 0.45 + i / 4); if (k < grow1) { const p = alongThread(k); for (let j = 0; j < 5; j++) { const q = alongThread(k - j * 0.012); pulses.push(...q, (1 - j * 0.17) * down); } } }
    const upP = ramp(t, S('up'), S('up') + 2.2, 'linear');
    if (upP > 0 && upP < 1) for (let j = 0; j < 6; j++) { const q = alongThread(1 - upP + j * 0.012); pulses.push(...q, 1.3 - j * 0.18); }
    // send: the plan and the minutes fly from the meeting screen to every area
    const sendP = ramp(t, S('send') + 0.2, E('send') + 0.2, 'linear');
    if (sendP > 0 && sendP < 1) AREAS.forEach((a, i) => {
      const k = clamp(sendP * 1.3 - i * 0.06); if (k <= 0 || k >= 1) return;
      const p0 = [-12.2, 2.4, -1.1], p1 = [a.x, 4.2, a.z];
      for (let j = 0; j < 5; j++) { const b = clamp(k - j * 0.02); pulses.push(lerp(p0[0], p1[0], b), lerp(p0[1], p1[1], b) + Math.sin(b * Math.PI) * 3, lerp(p0[2], p1[2], b), 1 - j * 0.17); }
    });
    pulses.end();

    // ---------- ch3: the whole schedule falls onto the site, rewinds, the window
    const drop = t < S('window') ? ramp(t, AT('dump', 0.45), AT('bury', 0.6), 'linear') : 1 - ramp(t, S('window'), S('window') + 1.1, 'linear');
    dumps.forEach(p => p.begin());
    if (drop > 0.001) DROPS.forEach((d, i) => {
      const k = clamp(drop * 1.6 - d.d * 0.6);
      if (k <= 0) return;
      const kk = k * k;
      dumps[d.m].push(lerp(d.x0, d.x1, k), lerp(d.y0, d.y1, kk), lerp(d.z0 + 0.4, d.z1, clamp(k * 2.5)), 1, (1 - k) * d.ry, d.ry * 0.3 + (1 - k) * 3);
    });
    dumps.forEach(p => p.end());
    const winOn = ramp(t, S('window') + 0.6, S('window') + 1.4) * (1 - ramp(t, E('term6') + 1, E('term6') + 2));
    const roll = ramp(t, S('roll') + 0.2, S('roll') + 1.4);
    winG.visible = winOn > 0.01; winG.scale.set(1, Math.max(0.001, winOn), 1);
    winG.position.x = ux(WIN0 + roll * WK);
    const fill = ramp(t, AT('window', 0.5), E('tabs'), 'linear');
    const ueK = ramp(t, S('ue'), S('ue') + 1.2);
    const flagK = win(t, S('flag'), S('ue'), 0.3, 0.4);
    const progK = ramp(t, S('update'), S('update') + 1.5);
    cells.forEach((c) => {
      const colX = c.g - roll;
      const edge = clamp(Math.min(colX + 0.6, 5.6 - colX) * 2);
      const a = clamp(fill * 7 - c.r - c.g * 0.35) * edge;
      c.mesh.visible = a > 0.01;
      c.mesh.position.x = cellX(colX);
      c.mesh.scale.set(Math.max(0.001, a), Math.max(0.001, a), 1);
      let hex = mixHex('#9aa5b4', SUB[c.s], ueK);
      if (c.thread) hex = mixHex(mixHex(hex, C.yellow, thrVis > 0.3 && t < S('crew') ? 1 : 0), C.red, flagK * (0.6 + 0.4 * Math.sin(t * 8)));
      if (colX < 0.5 && progK > 0) hex = mixHex(hex, C.green, progK * 0.8);
      c.m.color.set(hex); c.m.emissive.set(hex); c.m.emissiveIntensity = c.thread ? 0.25 + flagK * 0.4 : 0.08;
    });
    tabs.forEach((tb, r) => { tb.visible = fill * 7 > r; });

    // ---------- ch4: the crew arrives, nothing is ready; rewind; outro: everything is ready
    const walkIn = t < S('checks') ? ramp(t, S('crew') + 0.2, S('crew') + 2.6, 'linear') : (t < S('outro') ? 1 - ramp(t, S('checks'), S('checks') + 1.6, 'linear') : ramp(t, S('outro') - 0.4, S('outro') + 2.2, 'linear'));
    const waiting = t > S('fail4') && t < S('checks') ? 1 : 0;
    crew.forEach((c, i) => {
      const x = lerp(c.x0, c.x1, walkIn), dist = Math.abs(c.x0 - c.x1) * walkIn;
      const moving = walkIn > 0.001 && walkIn < 0.999;
      c.g.position.set(x, 0.07, c.z0);
      const back = (t >= S('checks') && t < S('outro'));
      c.g.rotation.y = moving ? (back ? Math.PI / 2 : -Math.PI / 2) : Math.PI;
      c.g.walk(dist / 0.32, moving ? 1 : 0);
      c.g.wave(waiting * i === 1 ? 0 : 0);
    });
    const tIn = ramp(t, S('loop') - 0.2, E('loop') + 0.4);
    truck.position.set(lerp(TRUCK0, TRUCK1, tIn), 0.07, 1.75);
    const jibK = ramp(t, AT('loop', 0.3), E('loop') + 0.5);
    crane.jib.rotation.y = lerp(JIB_BUSY, JIB_743, jibK) + 0.08 * Math.sin(t * 0.5) * (1 - jibK);
    crane.setHook(lerp(3.4 + 0.5 * Math.sin(t * 0.7), 3.0, jibK));

    // ---------- areas: status frames, highlights
    const areaOrder = ['745', '742', '743', '741', '744', '746'];
    const tour = ramp(t, S('areas'), E('areas'), 'linear');
    const statusK = ramp(t, S('status') + 0.3, S('status') + 1.3) * (1 - ramp(t, S('update'), S('update') + 1));
    const STATUS = { '741': C.green, '742': C.blue, '743': C.red, '744': '#c5ccd6', '745': C.blue, '746': '#c5ccd6' };
    const STATUS_N = { [C.green]: 'DONE', [C.blue]: 'ONGOING', [C.red]: 'DELAYED', '#c5ccd6': 'PLANNED' };
    const siteVis = win(t, S('site'), E('site') + 0.5, 0.3, 0.4);
    AREAS.forEach((a, i) => {
      let hex = '#9aa5b4', e = 0;
      if (siteVis > 0.01) { const k = clamp(siteVis * 6 - i * 0.6); hex = mixHex(hex, C.yellow, k); e = 0.4 * k; }
      if (fail1 && ['742', '743', '745'].includes(a.id)) { hex = C.red; e = 0.5 + 0.4 * Math.sin(t * 10); }
      if (a.id === '743' && waiting) { hex = C.red; e = 0.5; }
      const ti = areaOrder.indexOf(a.id);
      if (tour > 0 && tour < 1 && Math.floor(tour * 6) === ti) { hex = C.yellow; e = 0.6; }
      if (statusK > 0) { hex = mixHex(hex, STATUS[a.id], statusK); e = 0.4 * statusK; }
      a.g.frameMat.color.set(hex); a.g.frameMat.emissive.set(hex); a.g.frameMat.emissiveIntensity = e;
    });

    // ---------- overdue action flags
    const flagIn = ramp(t, S('overdue') + 0.1, S('overdue') + 0.7, 'outBack');
    const flagOut = 1 - ramp(t, E('decide'), E('decide') + 0.6);
    flags.forEach((f, i) => {
      const s = Math.max(0.001, flagIn * flagOut);
      f.visible = s > 0.01; f.scale.setScalar(s);
      const closed = i === 1 ? ramp(t, AT('overdue', 0.55), AT('overdue', 0.7)) : 0;
      const hx = mixHex(C.red, C.green, closed);
      flagMat[i].color.set(hx); flagMat[i].emissive.set(hx);
    });

    // ---------- ch6: plan vs actual in 743 (ghost + point cloud)
    const scanK = win(t, S('update') + 0.3, S('up') + 1.2, 0.6, 0.6);
    const ghostK = Math.max(win(t, S('trap6'), S('up') + 1.2, 0.4, 0.6));
    ghostMat.opacity = ghostK * (0.65 + 0.35 * Math.sin(t * 6));
    ghost.visible = ghostK > 0.01;
    cloud.begin();
    if (scanK > 0.01) {
      const sweep = ramp(t, S('update') + 0.3, S('update') + 2.0, 'linear');
      const a = A['743'];
      for (let i = 0; i < 700; i++) {
        const ci = i % 4, [cx, cz] = HALL_COLS[ci];
        let x, y, z;
        if (i < 480) { x = a.x + cx + (rand(i, 1) - 0.5) * 0.24; y = PAD_TOP + rand(i, 2) * COL_H; z = a.z + cz + 0.13; }
        else { x = a.x + (rand(i, 3) - 0.5) * 5.2; y = PAD_TOP + 0.03; z = a.z + (rand(i, 4) - 0.5) * 3.6; }
        if (y > sweep * 4.2) continue;
        cloud.push(x, y, z, scanK);
      }
    }
    cloud.end();

    // ---------- meeting people face the screen
    MEET.forEach((m) => { m.g.position.set(m.x, 0, m.z); m.g.rotation.y = Math.PI; });
    const meet = win(t, S('room'), E('term5') + 0.5, 0.5, 0.5);
    scrMat.emissiveIntensity = 0.3 + 0.5 * meet;

    // ---------- sky + light
    const red = Math.max(fail1 * 0.6, snap * 0.5, waiting * 0.4, win(t, AT('bury', 0.2), S('window') + 0.3, 0.3, 0.4) * 0.35, ghostK * 0.25 * (t < S('up') ? 1 : 0));
    const end = ramp(t, S('outro') - 0.5, T.duration);
    let sky = [mixHex('#8fc3ea', '#b5473c', red), mixHex('#eaf2f5', '#f3c6c0', red)];
    sky = [mixHex(sky[0], '#3c6fa8', end), mixHex(sky[1], '#fde6c8', end * 0.85)];
    lights.dir.color.set(mixHex('#fff3e0', '#ffc38a', end));
    const shake = 0.45 * win(t, S('fail1'), E('fail1'), 0.1, 0.4) + 0.4 * win(t, AT('trap2', 0.55), E('fail2'), 0.1, 0.4) + 0.35 * win(t, AT('bury', 0.1), E('bury'), 0.1, 0.4);

    // ---------- camera (authored for 16:9)
    const WIDE = { pos: [0, 11, 33], target: [0, 5.5, -3] };
    const BOARDS = { pos: [0, 10.5, 13], target: [0, 9.8, -9] };
    const cam = kit.camKeys(t, [
      { t: 0, pos: [-14, 9, 22], target: [-1, 1, 0] },
      { t: S('site') + 0.4, pos: [2, 9.5, 21], target: [0, 1.2, 0.5], move: 3.0 },
      { t: AT('levels', 0.5), ...WIDE, move: 2.4 },
      { t: S('trap1') + 0.8, pos: [2, 11.6, 8], target: [2, 11.0, -9], move: 1.6 },
      { t: S('fail1') + 0.4, pos: [6, 8, 24], target: [3, 5, -3], move: 1.0 },
      { t: S('fix1') + 0.6, pos: [2, 11.6, 8], target: [2, 11.0, -9], move: 1.2 },
      { t: S('term1') + 0.6, ...BOARDS, move: 1.2 },
      { t: S('detail') + 0.4, pos: [0, 9.6, 9], target: [0, 9.5, -9], move: 1.3 },
      { t: S('thread') + 0.8, pos: [15, 8.5, 15], target: [3.5, 6.5, -5], move: 1.6 },
      { t: S('fail2') + 0.2, pos: [13, 9, 17], target: [3.5, 7, -5], move: 1.2 },
      { t: S('check') + 0.3, pos: [6, 8, 20], target: [2, 7, -5], move: 1.2 },
      { t: S('term2') + 0.4, pos: [13, 8.5, 16], target: [3.5, 6.5, -5], move: 1.2 },
      { t: S('dump') + 0.4, ...BOARDS, move: 1.2 },
      { t: S('bury') + 0.6, pos: [0, 13, 26], target: [0, 2, -1], move: 1.6 },
      { t: S('window') + 1.2, pos: [3, 8.6, 9], target: [3, 7.6, -9], move: 1.4 },
      { t: S('tabs') + 0.4, pos: [-1, 6.4, 6.5], target: [-1, 5.6, -9], move: 1.2 },
      { t: S('term3') + 0.4, pos: [0, 7.8, 11], target: [0, 7.4, -9], move: 1.4 },
      { t: S('crew') + 0.8, pos: [17, 5.5, 11], target: [9.5, 1.6, -0.5], move: 1.6 },
      { t: S('fail4') + 0.6, pos: [15, 7, 9], target: [10, 2.5, -0.5], move: 1.4 },
      { t: S('checks') + 0.8, pos: [12, 7, 14], target: [5, 3, -2], move: 1.4 },
      { t: S('term4') + 0.3, pos: [-1, 6.4, 6.5], target: [-1, 5.6, -9], move: 1.2 },
      { t: S('clash') + 0.5, pos: [0, 16, 22], target: [0, 1, 0], move: 1.6 },
      { t: S('prep') + 0.4, pos: [-4, 6, 12], target: [-10, 1.6, -1], move: 1.6 },
      { t: S('room') + 0.6, pos: [-6.4, 6.0, 0.9], target: [-12.2, 1.3, -1.0], move: 1.4 },
      { t: S('areas') + 0.6, pos: [2, 14, 20], target: [0, 1, 1], move: 1.6 },
      { t: S('overdue') + 0.6, pos: [8, 9, 17], target: [3, 1.2, 1.5], move: 1.4 },
      { t: S('status') + 0.6, pos: [0, 15, 19], target: [0, 1, 1], move: 1.4 },
      { t: S('ahead') + 0.5, pos: [-1, 6.6, 8], target: [-1, 5.6, -9], move: 1.4 },
      { t: S('decide') + 0.4, pos: [-6.4, 6.0, 0.9], target: [-12.2, 1.3, -1.0], move: 1.4 },
      { t: S('term5') + 0.5, pos: [-4, 8, 16], target: [-6, 2, -1], move: 1.4 },
      { t: S('update') + 0.7, pos: [15, 6, 10], target: [8, 2.2, -2], move: 1.5 },
      { t: S('trap6') + 0.6, pos: [14, 10, 16], target: [5, 7, -4], move: 1.4 },
      { t: S('up') + 0.8, pos: [17, 9.5, 17], target: [4, 8, -5], move: 1.4 },
      { t: S('send') + 0.6, ...WIDE, move: 1.6 },
      { t: S('loop') + 1.0, pos: [14, 7, 14], target: [7, 1.6, 0], move: 1.8 },
      { t: S('outro') + 1.5, pos: [16, 4.5, 9], target: [8.5, 1.8, 0], move: 1.8 },
      { t: S('outro2') + 3, pos: [-6, 12, 30], target: [1, 4.5, -2], move: 4 },
    ]);

    // ---------- 2D close-ups
    let detailOut = null;
    const dWin = (a, b) => win(t, a, b, 0.4, 0.35);
    const lin = (a, b) => ramp(t, a, b, 'linear');
    const set = (v, d) => { if (v > 0) detailOut = { ...d, p: v }; };
    set(dWin(S('check') + 0.1, E('check') + 0.3), { svg: detailCheck(lin(S('check') + 0.1, E('check'))), anchor: [ux(0.3), DB.cy, TOPZ], tag: 'SANITY CHECK' });
    set(dWin(S('checks') + 0.6, E('flag') + 0.2), { svg: detailPre(lin(S('checks') + 0.8, E('checks') - 0.3), ramp(t, S('flag'), S('flag') + 0.5)), anchor: [A['743'].x, 2.5, A['743'].z], tag: 'PREREQUISITES' });
    set(dWin(S('clash') + 0.2, E('clash') + 0.4), { svg: detailStage(lin(S('clash') + 0.2, AT('clash', 0.45)), ramp(t, AT('clash', 0.45), AT('clash', 0.65)), ramp(t, AT('clash', 0.85), E('clash') + 0.1)), anchor: [0, 0.5, 1.5], tag: 'STAGE PLAN' });
    set(dWin(S('prep') + 0.1, E('prep') + 0.4), { svg: detailInputs(lin(S('prep') + 0.1, E('prep'))), anchor: [-12.2, 1.8, -1.1], tag: 'BEFORE THE MEETING' });
    set(dWin(S('decide') - 0.1, E('decide') - 0.05), { svg: detailMinutes(lin(S('decide') - 0.1, E('decide') - 0.3)), anchor: [-12.2, 1.8, -1.1], tag: 'MINUTES' });
    set(win(t, S('loop'), E('loop') + 0.3, 0.4, 0.4), { svg: detailLoop(lin(S('loop'), E('loop'))), tag: 'THE RHYTHM' });

    // ---------- labels
    const termOn = Math.max(0, ...TERMS.map(b => win(t, b.start - 0.3, b.end + 1.2, 0.25, 0.3)));
    const lab = (text, pos, a, b, color = DARK) => ({ text, pos, p: win(t, a, b, 0.3, 0.3) * (1 - termOn), color });
    const labels = [
      ...AREAS.map((a, i) => lab(`${a.id} ${a.name}`, [a.x, 4.6, a.z], S('site') + i * 0.25, E('site') + 0.4)),
      lab('MASTER SCHEDULE · POWERPROJECT', [0, MB.cy + MB.h / 2 - 0.12, TOPZ + 0.3], AT('levels', 0.1), E('levels') + 0.3, C.navy),
      lab('DETAIL SCHEDULE · P6', [0, DB.cy + DB.h / 2 - 0.12, TOPZ + 0.3], AT('levels', 0.42), E('levels') + 0.3, C.navy),
      lab('LOOKAHEAD · 4–6 WEEKS', [0, LB.cy + LB.h / 2 - 0.12, TOPZ + 0.3], AT('levels', 0.78), E('levels') + 0.3, C.navy),
      lab('MILESTONE', [ux(0.6), MB.cy + MB.h / 2 + 0.3, TOPZ], AT('trap1', 0.3), E('fail1'), fail1 ? C.red : C.navy),
      lab('WRONG DATE', [3, 4.8, -2], S('fail1') + 0.2, S('fix1') + 0.2, C.red),
      lab('MASTER SCHEDULE RULES', [ux(0.6) + 2.6, MB.cy - 2.4, TOPZ], S('fix1') + 0.6, E('fix1') + 0.4, C.navy),
      lab('TODAY', [ux(TODAY), MB.cy + MB.h / 2 + 0.3, TOPZ], S('detail'), E('detail'), C.red),
      lab(snap > 0.5 ? 'ID ????' : 'ID 743-2040', [TP[1][0] + 1.6, TP[1][1] + 0.6, TP[1][2]], AT('thread', 0.4), E('term2') - 0.3, snap > 0.5 ? C.red : '#b8860b'),
      lab(snap > 0.5 ? 'LINK LOST' : 'ID 743-2040', [TP[3][0], TP[3][1] + 0.6, TP[3][2]], AT('thread', 0.9), E('term2') - 0.3, snap > 0.5 ? C.red : '#b8860b'),
      lab('4D MODEL · STATUS IMAGES', [TP[3][0] - 1, TP[3][1] + 1.5, TP[3][2]], S('fail2'), E('fix2'), snap > 0.5 ? C.red : DARK),
      lab('NOBODY FINDS MONDAY', [0, 3.6, 2], AT('bury', 0.4), S('window') + 0.2, C.red),
      lab('THIS WEEK + 5', [ux(WIN0 + 0.06 + roll * WK), DB.cy + DB.h / 2 + 0.45, TOPZ], S('window') + 1.0, E('roll') + 0.3, '#b8860b'),
      lab('ONE TAB PER AREA', [-8.4, LB.cy + LB.h / 2 + 0.3, TOPZ], S('tabs'), E('tabs') + 0.3),
      lab('ROLLS ONE WEEK', [cellX(3), LB.cy - LB.h / 2 - 0.3, TOPZ], S('roll'), E('roll') + 0.3, '#b8860b'),
      lab('CRANE BUSY', [9.4, 8.6, 1.8], S('fail4'), S('checks') + 0.2, C.red),
      lab('NO STEEL', [8, 1.6, 0.0], AT('fail4', 0.4), S('checks') + 0.2, C.red),
      ...[0, 1, 2, 3].map(s => lab(['SUBCONTRACTOR A', 'SUBCONTRACTOR B', 'SUBCONTRACTOR C', 'SUBCONTRACTOR D'][s], [cellX(0.4 + s * 1.4), LB.cy - LB.h / 2 - 0.35, TOPZ], S('ue') + 0.3 + s * 0.2, E('ue') + 0.3, SUB[s])),
      lab('PRODUCTION PLANNER · LKAB · SUBCONTRACTORS', [-12.2, 3.0, 0.3], S('room') + 0.4, E('room') + 0.3, C.navy),
      ...areaOrder.map((id, i) => lab(id, [A[id].x, 4.4, A[id].z], S('areas') + i * D('areas') / 6, S('areas') + (i + 1) * D('areas') / 6 + 0.1, '#b8860b')),
      lab('OVERDUE', [A['743'].x - 2.0, 2.4, A['743'].z + 1.6], S('overdue') + 0.4, AT('overdue', 0.6), C.red),
      lab('NEW DATE + OWNER', [A['743'].x - 2.0, 2.4, A['743'].z + 1.6], AT('overdue', 0.62), E('overdue') + 0.3, C.red),
      lab('CLOSED', [A['745'].x - 2.0, 2.4, A['745'].z + 1.6], AT('overdue', 0.6), E('overdue') + 0.3, C.green),
      ...AREAS.map(a => lab(STATUS_N[STATUS[a.id]], [a.x, 4.4, a.z], S('status') + 0.6, E('status') + 0.4, STATUS[a.id] === '#c5ccd6' ? '#6b7684' : STATUS[a.id])),
      lab('OBSTACLE → OWNER + DATE', [cellX(1), LB.cy + LB.h / 2 + 0.3, TOPZ], S('ahead') + 0.5, E('ahead') + 0.3, C.red),
      lab('POINT CLOUD · ACTUAL', [A['743'].x + 1.5, 4.6, A['743'].z + 1], S('update') + 0.6, E('update') + 0.3, '#1b8fb3'),
      lab('PLAN: DONE', [A['743'].x - 1.5, 5.0, A['743'].z], S('trap6') + 0.2, S('up') + 0.6, C.blue),
      lab('ACTUAL: HALF', [A['743'].x + 1.8, 3.6, A['743'].z + 0.6], S('trap6') + 0.5, S('up') + 0.6, C.red),
      lab('FORECAST UPDATED', [ux(0.62), MB.cy + MB.h / 2 + 0.3, TOPZ], S('up') + 1.4, E('up') + 0.5, C.orange),
      lab('PLAN + MINUTES', [-6, 6.5, 0], S('send') + 0.3, E('send') + 0.3, C.navy),
      lab('STEEL ON SITE', [TRUCK1 - 0.6, 3.0, 1.5], S('outro'), E('outro') + 0.2, C.green),
      lab('CRANE BOOKED', [8.2, 7.4, -2], S('outro') + 0.3, E('outro') + 0.2, C.green),
    ];

    const flash = 0.3 * win(t, S('fail1'), S('fail1') + 0.3, 0.05, 0.25) + 0.25 * win(t, AT('trap2', 0.55), AT('trap2', 0.55) + 0.3, 0.05, 0.25);
    if (orient === 'portrait') {
      const k = cam.target[2] < -6 ? (cam.target[1] < 7 ? 1.95 : 1.65) : (cam.pos[1] > 13 ? 1.45 : 1.2);
      cam.pos = cam.target.map((v, i) => v + (cam.pos[i] - v) * k);
    }
    return { camera: kit.drift(cam, t, 0.18), sky, shake, detail: detailOut, labels, flash };
  }
  return { update };
}
