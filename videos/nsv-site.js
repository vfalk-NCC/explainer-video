// NSV production-method series: ONE shared construction site for all seven films.
// Every film imports this module, starts from stageState(n - 1) and animates only its own step,
// so the last frame of film n is, by construction, the first frame of film n + 1.
//
// Coordinates: x = across the pit (+x = open side / access road), y = up, z = depth (+z = towards camera).
// The model is cut open at z = Z1 (the front face), cutaway style.

export const D = {
  XL: -12, XR: 12, Z0: -7, Z1: 3.5,
  PX0: -5,          // left rock wall of the pit
  PZB: -3,          // back rock wall of the pit
  SLOPE0: 5.2, SLOPE1: 6.6, // natural slope down to the access road (the pit's free face)
  FLOOR: -3.25,     // blasted rock floor
  BOT: -7.2,
  // foundation
  FX: 4.2, FZ0: -2.7, LV: -3.05, SLAB: -2.3, PED: -1.8,
  // steel
  CX: 3.4, CZ: [-2.0, 0.4, 2.8], EAVE: 3.6,
};
D.FRONT = D.Z1 + 0.03;
D.COLS = [[-D.CX, D.CZ[0]], [D.CX, D.CZ[0]], [-D.CX, D.CZ[1]], [D.CX, D.CZ[1]], [-D.CX, D.CZ[2]], [D.CX, D.CZ[2]]];
D.BASE = D.PED + 0.06 + 0.05; // column foot: pedestal + grout + base plate
// conveyor: drive drum inside the building -> head end over the stockpile
D.BELT0 = [-0.3, -1.0, 0.4];
D.BELT1 = [10.4, 1.7, 0.4];

/** The camera shot that ends every film and starts the next one. */
export const HANDOFF = { pos: [15.5, 8.5, 22], target: [0.5, -1.4, 0], fov: 38 };

export const PALETTE = { sky: ['#8fc3ea', '#eaf2f5'] };

/** Build state after film n (0 = untouched hillside). */
export function stageState(n) {
  const s = {
    bench: 1, ob: 0, debris: 0, crushed: 0, loose: 0, bolts: 0, shot: 0, drains: 0,
    clean: 0, level: 0, anchors: 0, marks: 0,
    form: 0, ties: 0, rebar: 0, embeds: 0, templates: 0, concrete: 0, pedestals: 0,
    grout: [0, 0, 0, 0, 0, 0], cols: [0, 0, 0, 0, 0, 0], colLift: [0, 0, 0, 0, 0, 0], colTilt: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]],
    beams: [0, 0, 0, 0, 0, 0, 0], braces: [0, 0, 0, 0, 0, 0], purlins: 0, rack: 0,
    machine: 0, machineY: 0, machineTilt: 0, motorOff: 0, shims: 0, spin: 0,
    belt: 0, beltRun: 0, ore: 0, pile: 0,
    clad: 0, cladAlpha: 1,
    glow: {},
  };
  if (n >= 1) Object.assign(s, { bench: 0, debris: 1, crushed: 1, loose: 1 });
  if (n >= 2) Object.assign(s, { loose: 0, bolts: 1, shot: 1, drains: 1 });
  if (n >= 3) Object.assign(s, { debris: 0, crushed: 0, clean: 1, level: 1, anchors: 1, marks: 1 });
  if (n >= 4) Object.assign(s, { rebar: 1, embeds: 1, concrete: 1, pedestals: 1 });
  if (n >= 5) Object.assign(s, { grout: [1, 1, 1, 1, 1, 1], cols: [1, 1, 1, 1, 1, 1], beams: [1, 1, 1, 1, 1, 1, 1], braces: [1, 1, 1, 1, 1, 1], purlins: 1 });
  if (n >= 6) Object.assign(s, { machine: 1, shims: 1, belt: 1 });
  if (n >= 7) Object.assign(s, { clad: 1, ore: 1, pile: 1 });
  return s;
}

export function createSite({ THREE, kit, scene }) {
  const { clamp, lerp, rand, ramp } = kit;
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, ...o });
  const mats = {
    rock: M(0x737980, { flatShading: true }),
    rockCut: M(0x666b72, { flatShading: true }),
    moss: M(0x7f8f5a, { flatShading: true }),
    gravel: M(0x9b9080),
    crushed: M(0x5b544b, { flatShading: true }),
    stone: M(0x8d867c, { flatShading: true }),
    shot: M(0xa9a59c, { roughness: 0.95 }),
    plate: M(0xd9d4c4, { metalness: 0.3, roughness: 0.5 }),
    level: M(0xb9b4a7),
    found: M(0xc9c4b8, { roughness: 0.9 }),
    rebar: M(0x8a4b2a, { roughness: 0.7, metalness: 0.3 }),
    anchor: M(0x9a5a34, { roughness: 0.6, metalness: 0.4 }),
    bolt: M(0x9aa3ab, { metalness: 0.7, roughness: 0.35 }),
    form: M(0xc58a4a),
    formDark: M(0x8a5a2b),
    mark: M(0xffd23f, { emissive: 0x554400 }),
    grout: M(0x9d9a92),
    steel: M(0x3f6ea6, { metalness: 0.35, roughness: 0.5 }),
    brace: M(0x2f5a8c, { metalness: 0.35, roughness: 0.5 }),
    mach: M(0x2f8f5a, { metalness: 0.3, roughness: 0.5 }),
    machDark: M(0x2b3238, { metalness: 0.5, roughness: 0.45 }),
    drum: M(0x5d666e, { metalness: 0.6, roughness: 0.4 }),
    belt: M(0x24272b, { roughness: 0.8 }),
    frame: M(0x7d868f, { metalness: 0.5, roughness: 0.5 }),
    ore: M(0x4a3f3a, { flatShading: true }),
    clad: M(0xc8cfd6, { metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide }),
    roof: M(0x9aa6b2, { metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide }),
  };
  const groups = {
    rock: [mats.rock, mats.rockCut, mats.crushed],
    support: [mats.shot, mats.plate],
    anchor: [mats.anchor],
    found: [mats.found, mats.rebar, mats.level],
    steel: [mats.steel, mats.brace, mats.grout],
    mach: [mats.mach, mats.machDark, mats.drum, mats.belt, mats.frame],
  };
  const baseEmissive = new Map(Object.values(mats).map(m => [m, m.emissive.clone()]));
  const glowColor = new THREE.Color(0xffc21a);

  const add = (o) => { scene.add(o); return o; };
  const box = (w, h, d, m, p) => add(kit.box(w, h, d, m, p));
  /** box spanning [x0,x1]x[y0,y1]x[z0,z1] */
  const boxB = (x0, x1, y0, y1, z0, z1, m) => box(x1 - x0, y1 - y0, z1 - z0, m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  /** cylinder between two points */
  const cyl = (r, m, seg = 8) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, seg), m); c.castShadow = true; c.receiveShadow = true; return add(c); };
  const up = new THREE.Vector3(0, 1, 0), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function between(mesh, a, b) {
    tmpA.set(...a); tmpB.set(...b);
    const d = tmpB.clone().sub(tmpA), L = d.length();
    mesh.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(up, d.normalize());
    mesh.scale.set(1, Math.max(L, 1e-3), 1);
    return mesh;
  }

  const lights = kit.lights({ sun: [9, 18, 13], extent: 17, intensity: 2.5 });

  // ------------------------------------------------------------------ rock
  const { XL, XR, Z0, Z1, PX0, PZB, SLOPE0, SLOPE1, FLOOR, BOT, FRONT } = D;
  const bump = (x) => (x > PX0 && x < SLOPE1 ? 0.09 * Math.sin(x * 2.3) + 0.06 * Math.sin(x * 5.1 + 1) : 0);
  const rockTop = (x) => FLOOR + bump(x);
  const backRock = add(kit.profile(mats.rock, Z0, PZB));
  backRock.set([[XL, BOT], [XR, BOT], [XR, FLOOR], [SLOPE1, FLOOR], [SLOPE0, 0], [XL, 0]]);
  const frontRock = add(kit.profile(mats.rock, PZB, Z1));
  const bench = add(kit.profile(mats.rock, PZB + 0.001, Z1));
  const road = boxB(SLOPE1, XR, FLOOR, FLOOR + 0.22, Z0, Z1, mats.gravel);
  const mossL = add(kit.profile(mats.moss, Z0, Z1 - 0.001));
  const mossB = boxB(PX0, SLOPE0 - 0.2, 0, 0.12, Z0, PZB - 0.02, mats.moss);
  const crushed = add(kit.profile(mats.crushed, PZB + 0.002, Z1 + 0.002));

  function setRock(s) {
    const ob = s.ob;
    const wall = [];
    for (let i = 0; i <= 12; i++) {
      const y = -i / 12 * -FLOOR * -1; // 0 .. FLOOR
      const yy = (i / 12) * FLOOR;
      const n = 0.6 + 0.25 * Math.sin(i * 1.3) + 0.12 * Math.sin(i * 3.1 + 1);
      wall.push([PX0 - ob * n * (i === 12 ? 0.3 : 1), yy]);
      void y;
    }
    const floor = [];
    for (let x = PX0 + 0.25; x < SLOPE1; x += 0.25) floor.push([x, rockTop(x)]);
    frontRock.set([[XL, BOT], [XR, BOT], [XR, FLOOR], [SLOPE1, FLOOR], ...floor.reverse(), ...wall.slice().reverse(), [XL, 0]]);
    mossL.set([[XL, 0], [PX0 - ob * 0.9, 0], [PX0 - ob * 0.9, 0.12], [XL, 0.12]]);
    bench.visible = s.bench > 0.001;
    if (bench.visible && !bench.custom) bench.set([[PX0, 0], [SLOPE0, 0], [SLOPE1, FLOOR], ...floor.slice().reverse().map(([x, y]) => [x, y]).reverse(), [PX0, FLOOR]]);
    // crushed layer on the floor, removed right-to-left as it is cleaned
    const xc = lerp(SLOPE1, PX0, clamp(s.clean));
    crushed.visible = s.crushed > 0.001 && xc > PX0 + 0.05;
    if (crushed.visible) {
      const top = [], bot = [];
      for (let x = PX0; x <= xc + 1e-6; x += 0.25) { top.push([x, FLOOR + 0.24 + 0.05 * Math.sin(x * 3.7)]); bot.push([x, rockTop(x) - 0.02]); }
      crushed.set([...bot, ...top.reverse()]);
    }
    return xc;
  }

  // loose stones on the blasted floor
  const debris = add(kit.particles(80, { geometry: new THREE.DodecahedronGeometry(0.16, 0), material: mats.stone, cast: true }));
  // loose blocks hanging in the walls after the blast
  const LOOSE = [[PX0 + 0.12, -0.7, -1.6], [PX0 + 0.12, -1.9, 1.2], [PX0 + 0.12, -0.5, 2.6], [-2.5, -1.0, PZB + 0.12], [1.2, -0.4, PZB + 0.12], [3.6, -1.6, PZB + 0.12]];
  const loose = add(kit.particles(LOOSE.length, { geometry: new THREE.DodecahedronGeometry(0.34, 0), material: mats.stone, cast: true }));

  // ------------------------------------------------------------------ rock support
  const SHOT = 0.12;
  const shotL = boxB(PX0, PX0 + SHOT, FLOOR, 0, PZB, Z1 + 0.004, mats.shot);
  const shotB = boxB(PX0, SLOPE0 - 0.15, FLOOR, 0, PZB, PZB + SHOT, mats.shot);
  const BOLTS = [];
  for (const y of [-2.4, -1.45, -0.5]) {
    for (const z of [-2.3, -0.8, 0.7, 2.2]) BOLTS.push({ p: [PX0, y, z], n: [1, 0, 0] });
    for (const x of [-3.8, -1.9, 0, 1.9, 3.8]) BOLTS.push({ p: [x, y, PZB], n: [0, 0, 1] });
    BOLTS.push({ p: [PX0, y, Z1 - 0.28], n: [1, 0, 0], cut: true });
  }
  BOLTS.sort((a, b) => (b.cut - a.cut) || (b.p[1] - a.p[1]) || (a.p[0] + a.p[2]) - (b.p[0] + b.p[2]));
  const plates = BOLTS.map(b => box(b.n[0] ? 0.05 : 0.32, 0.32, b.n[2] ? 0.05 : 0.32, mats.plate, b.p));
  const boltRods = BOLTS.filter(b => b.cut).map(() => cyl(0.045, mats.bolt));
  const DRAINS = [[PX0, -2.7, -1.5, 1], [PX0, -2.7, 0.0, 1], [PX0, -2.7, 1.5, 1], [-3, -2.7, PZB, 0], [-1, -2.7, PZB, 0], [1, -2.7, PZB, 0], [3, -2.7, PZB, 0]];
  const drains = DRAINS.map(() => cyl(0.06, mats.frame));

  // ------------------------------------------------------------------ foundation prep
  const { FX, FZ0, LV, SLAB, PED } = D;
  const level = add(kit.profile(mats.level, FZ0 - 0.15, Z1 + 0.003));
  const ANCH = [];
  D.COLS.forEach(([x, z]) => { ANCH.push([x - 0.18, z]); ANCH.push([x + 0.18, z]); });
  ANCH.push([-D.CX, D.FRONT], [D.CX, D.FRONT], [0, D.FRONT]);
  const anchors = ANCH.map(([x, z]) => { const c = cyl(z === D.FRONT ? 0.06 : 0.05, mats.anchor); between(c, [x, -6.3, z], [x, LV + 0.85, z]); return c; });
  // setting-out marks: slab outline + column grid lines
  const MARKS = [];
  const mk = (x0, x1, z0, z1) => MARKS.push(boxB(x0, x1, LV + 0.004, LV + 0.012, z0, z1, mats.mark));
  mk(-FX, FX, FZ0, FZ0 + 0.05); mk(-FX, -FX + 0.05, FZ0, Z1); mk(FX - 0.05, FX, FZ0, Z1);
  for (const [x] of [[-D.CX], [D.CX]]) mk(x - 0.02, x + 0.02, FZ0 + 0.2, Z1);
  for (const z of D.CZ) mk(-FX + 0.2, FX - 0.2, z - 0.02, z + 0.02);
  mk(-0.02, 0.02, FZ0 + 0.2, Z1);

  // ------------------------------------------------------------------ concrete foundation
  const FH = 0.95; // form height above levelling
  const forms = [
    boxB(-FX - 0.1, FX + 0.1, LV, LV + FH, FZ0 - 0.1, FZ0, mats.form),
    boxB(-FX - 0.1, -FX, LV, LV + FH, FZ0, Z1, mats.form),
    boxB(FX, FX + 0.1, LV, LV + FH, FZ0, Z1, mats.form),
  ];
  // walers + braces outside the form
  const formBraces = [];
  for (const z of [-1.8, 0, 1.8, 3.2]) {
    formBraces.push(between(cyl(0.05, mats.formDark), [-FX - 0.1, LV + 0.7, z], [-FX - 0.9, LV + 0.02, z]));
    formBraces.push(between(cyl(0.05, mats.formDark), [FX + 0.1, LV + 0.7, z], [FX + 0.9, LV + 0.02, z]));
  }
  for (const x of [-3, -1, 1, 3]) formBraces.push(between(cyl(0.05, mats.formDark), [x, LV + 0.7, FZ0 - 0.1], [x, LV + 0.02, FZ0 - 0.85]));
  const ties = [];
  for (const z of [-1.2, 1.0, 3.0]) ties.push(between(cyl(0.022, mats.bolt), [-FX - 0.22, LV + 0.45, z], [FX + 0.22, LV + 0.45, z]));
  ties.push(between(cyl(0.022, mats.bolt), [-2.4, LV + 0.45, FZ0 - 0.22], [-2.4, LV + 0.45, Z1]), between(cyl(0.022, mats.bolt), [2.4, LV + 0.45, FZ0 - 0.22], [2.4, LV + 0.45, Z1]));
  // rebar: two layers of bars in x and z
  const REBAR = [];
  for (const y of [LV + 0.12, SLAB - 0.12]) {
    for (let z = FZ0 + 0.2; z < Z1 - 0.05; z += 0.5) REBAR.push(between(cyl(0.028, mats.rebar, 6), [-FX + 0.12, y, z], [FX - 0.12, y, z]));
    for (let x = -FX + 0.2; x <= FX - 0.15; x += 0.5) REBAR.push(between(cyl(0.028, mats.rebar, 6), [x, y + 0.06, FZ0 + 0.12], [x, y + 0.06, Z1 + 0.006]));
  }
  // cast-in anchor bolt groups + templates
  const EMB = [], TEMPL = [];
  D.COLS.forEach(([x, z]) => {
    for (const [dx, dz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) EMB.push(between(cyl(0.035, mats.bolt), [x + dx, LV + 0.2, z + dz], [x + dx, PED + 0.3, z + dz]));
    TEMPL.push(box(0.78, 0.03, 0.78, mats.frame, [x, PED + 0.22, z]));
  });
  const slab = boxB(-FX, FX, LV, SLAB, FZ0, Z1, mats.found);
  const peds = D.COLS.map(([x, z]) => boxB(x - 0.42, x + 0.42, SLAB, PED, z - 0.42, z + 0.42, mats.found));
  const plinth = boxB(-1.05, 0.45, SLAB, SLAB + 0.42, -0.45, 3.25, mats.found);

  // ------------------------------------------------------------------ steel
  const { EAVE, BASE } = D;
  const grouts = D.COLS.map(([x, z]) => boxB(x - 0.36, x + 0.36, PED, PED + 0.06, z - 0.36, z + 0.36, mats.grout));
  const cols = D.COLS.map(([x, z]) => {
    const g = new THREE.Group();
    const L = EAVE - BASE;
    const part = (w, h, d, p, m = mats.steel) => { const b = kit.box(w, h, d, m, p); g.add(b); return b; };
    part(0.7, 0.05, 0.7, [0, 0.025, 0], mats.frame);                    // base plate
    part(0.34, L, 0.05, [0, L / 2, 0.15]); part(0.34, L, 0.05, [0, L / 2, -0.15]); part(0.04, L, 0.3, [0, L / 2, 0]);
    part(0.42, 0.05, 0.42, [0, L, 0], mats.frame);                       // cap plate
    g.position.set(x, BASE - 0.05, z);
    scene.add(g); return g;
  });
  const N = (i, dx = 0) => [D.COLS[i][0] + dx, EAVE, D.COLS[i][1]];
  const BEAMS = [[0, 2], [2, 4], [1, 3], [3, 5], [0, 1], [2, 3], [4, 5]];
  const beamMesh = BEAMS.map(() => { const g = new THREE.Group(); const L = 1; const w = kit.box(0.06, 0.4, 1, mats.steel, [0, 0, 0]); const f1 = kit.box(0.26, 0.05, 1, mats.steel, [0, 0.18, 0]); const f2 = kit.box(0.26, 0.05, 1, mats.steel, [0, -0.18, 0]); g.add(w, f1, f2); void L; scene.add(g); return g; });
  function placeBeam(g, a, b) {
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz);
    g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2);
    g.rotation.set(0, Math.atan2(dx, dz), 0);
    g.scale.set(1, 1, L - 0.2);
  }
  // bracing: back wall X (bay 0-1), side walls of the back bay (0-2, 1-3)
  const BR = [[[0, 'b'], [1, 't']], [[1, 'b'], [0, 't']], [[0, 'b'], [2, 't']], [[2, 'b'], [0, 't']], [[1, 'b'], [3, 't']], [[3, 'b'], [1, 't']]];
  const braceMesh = BR.map(() => cyl(0.05, mats.brace, 6));
  const purlins = [-2.0, -0.8, 0.4, 1.6, 2.8].map(z => boxB(-D.CX, D.CX, EAVE + 0.2, EAVE + 0.36, z - 0.08, z + 0.08, mats.steel));

  // ------------------------------------------------------------------ machine (conveyor drive) + conveyor
  const machine = new THREE.Group(); scene.add(machine);
  const motorG = new THREE.Group(); machine.add(motorG);
  const MZ = [-0.25, 1.05]; // drum extent in z
  const mBox = (w, h, d, p, m, parent = machine) => { const b = kit.box(w, h, d, m, p); parent.add(b); return b; };
  const mCyl = (r, len, p, axis, m, parent = machine, seg = 20) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m); c.castShadow = true; c.receiveShadow = true; c.position.set(...p); if (axis === 'z') c.rotation.x = Math.PI / 2; if (axis === 'x') c.rotation.z = Math.PI / 2; parent.add(c); return c; };
  // machine local origin: top of plinth, x = -0.3 (drum axis), z = 0
  mBox(1.3, 0.1, 3.5, [0, 0.05, 1.45], mats.frame);                 // base frame
  const drum = mCyl(0.42, 1.3, [0, 0.82, 0.4], 'z', mats.drum);
  mBox(0.18, 0.75, 0.25, [0, 0.45, MZ[0] - 0.2], mats.machDark); mBox(0.18, 0.75, 0.25, [0, 0.45, MZ[1] + 0.2], mats.machDark); // bearing blocks
  const shaft1 = mCyl(0.07, 0.6, [0, 0.82, 1.45], 'z', mats.bolt);
  const gearbox = mBox(0.85, 0.8, 0.75, [0, 0.6, 1.95], mats.mach);
  mBox(0.95, 0.12, 0.85, [0, 0.95, 1.95], mats.machDark);
  const shaft2 = mCyl(0.06, 0.35, [0, 0.62, 2.45], 'z', mats.bolt);
  const coupling = mCyl(0.17, 0.2, [0, 0.62, 2.62], 'z', mats.machDark);
  // motor (own group so it can be misaligned)
  motorG.position.set(0, 0, 0);
  mCyl(0.33, 0.85, [0, 0.62, 3.12], 'z', mats.mach, motorG);
  mBox(0.5, 0.25, 0.75, [0, 0.2, 3.12], mats.machDark, motorG);
  mCyl(0.06, 0.2, [0, 0.62, 2.68], 'z', mats.bolt, motorG);
  const fins = mCyl(0.36, 0.08, [0, 0.62, 3.5], 'z', mats.machDark, motorG);
  const shimsG = [[-0.5, 0.2], [0.5, 0.2], [-0.5, 2.7], [0.5, 2.7]].map(([x, z]) => mBox(0.32, 0.04, 0.32, [x, -0.02, z], mats.plate));
  machine.position.set(-0.3, SLAB + 0.42 + 0.04, 0);
  void shaft1; void shaft2; void gearbox; void fins;

  // conveyor
  const conveyor = new THREE.Group(); scene.add(conveyor);
  const [bx0, by0, bz] = D.BELT0, [bx1, by1] = D.BELT1;
  const bLen = Math.hypot(bx1 - bx0, by1 - by0), bAng = Math.atan2(by1 - by0, bx1 - bx0);
  const beltTop = kit.box(bLen, 0.05, 1.0, mats.belt, [0, 0.43, 0]);
  const beltBot = kit.box(bLen, 0.05, 1.0, mats.belt, [0, -0.43, 0]);
  const strL = kit.box(bLen, 0.14, 0.06, mats.frame, [0, 0.36, 0.56]), strR = kit.box(bLen, 0.14, 0.06, mats.frame, [0, 0.36, -0.56]);
  const conv = new THREE.Group(); conv.add(beltTop, beltBot, strL, strR);
  conv.position.set((bx0 + bx1) / 2, (by0 + by1) / 2 + 0.0, bz); conv.rotation.z = bAng;
  conveyor.add(conv);
  const headDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 20), mats.drum); headDrum.rotation.x = Math.PI / 2; headDrum.position.set(bx1, by1, bz); headDrum.castShadow = true; conveyor.add(headDrum);
  // trestles to the ground
  for (const x of [2.0, 6.0, 9.0]) {
    const y = by0 + (x - bx0) * Math.tan(bAng) - 0.45, g0 = x < 3.4 ? SLAB : D.FLOOR + 0.22;
    for (const dz of [-0.5, 0.5]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, y - g0, 0.1), mats.frame); leg.position.set(x, (y + g0) / 2, bz + dz); leg.castShadow = true; conveyor.add(leg); }
  }
  // feed hopper above the belt (fed from upstream, out of frame)
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.28, 0.8, 4, 1, true), new THREE.MeshStandardMaterial({ color: 0x7d868f, metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }));
  hopper.rotation.y = Math.PI / 4; hopper.position.set(1.6, 0.75, bz); hopper.castShadow = true; conveyor.add(hopper);
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.5), mats.frame); chute.position.set(1.6, 2.4, bz); conveyor.add(chute);
  const cleats = add(kit.particles(90, { geometry: new THREE.BoxGeometry(0.06, 0.03, 0.9), material: mats.frame }));
  const oreP = add(kit.particles(260, { geometry: new THREE.DodecahedronGeometry(0.12, 0), material: mats.ore }));
  const pile = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 9), mats.ore); pile.castShadow = true; pile.receiveShadow = true; add(pile);
  const beltAt = (u) => [lerp(bx0, bx1, u), lerp(by0, by1, u), bz];

  // ------------------------------------------------------------------ cladding (building envelope)
  const PANELS = [];
  const pnl = (x0, x1, y0, y1, z0, z1, m = mats.clad) => PANELS.push(boxB(x0, x1, y0, y1, z0, z1, m));
  for (let i = 0; i < 4; i++) { const y0 = BASE + i * (EAVE - BASE) / 4, y1 = y0 + (EAVE - BASE) / 4 - 0.02; pnl(-D.CX - 0.2, D.CX + 0.2, y0, y1, -2.38, -2.3); }
  for (let i = 0; i < 4; i++) { const y0 = BASE + i * (EAVE - BASE) / 4, y1 = y0 + (EAVE - BASE) / 4 - 0.02; pnl(-D.CX - 0.28, -D.CX - 0.2, y0, y1, -2.3, 3.1); }
  for (let i = 2; i < 4; i++) { const y0 = BASE + i * (EAVE - BASE) / 4, y1 = y0 + (EAVE - BASE) / 4 - 0.02; pnl(D.CX + 0.2, D.CX + 0.28, y0, y1, -2.3, 3.1); }
  for (let i = 0; i < 4; i++) { const z0 = -2.38 + i * 5.48 / 4, z1 = z0 + 5.48 / 4 - 0.02; pnl(-D.CX - 0.28, D.CX + 0.28, EAVE + 0.38, EAVE + 0.48, z0, z1, mats.roof); }
  const cladMats = [mats.clad, mats.roof];

  // ------------------------------------------------------------------ per-frame state
  function set(s, t = 0) {
    const xc = setRock(s);

    debris.begin();
    if (s.debris > 0.001) for (let i = 0; i < 80; i++) {
      const x = PX0 + 0.3 + rand(i, 1) * (SLOPE1 + 1.5 - PX0), z = PZB + 0.3 + rand(i, 2) * (Z1 - PZB - 0.5);
      if (x > xc && x < SLOPE1) continue;
      if (x > SLOPE1 && s.clean > 0.5) continue;
      debris.push(x, (x < SLOPE1 ? FLOOR + 0.3 : FLOOR + 0.3), z, (0.7 + rand(i, 3) * 0.9) * clamp(s.debris), rand(i, 4) * 6, rand(i, 5) * 6);
    }
    debris.end();
    loose.begin();
    if (s.loose > 0.001) LOOSE.forEach((p, i) => loose.push(p[0], p[1], p[2], 1, i, i * 2));
    loose.end();

    // rock support
    const sh = clamp(s.shot);
    shotL.visible = shotB.visible = sh > 0.001;
    const shH = -FLOOR * sh;
    shotL.scale.y = shotB.scale.y = Math.max(sh, 0.001);
    shotL.position.y = shotB.position.y = FLOOR + shH / 2;
    const nb = Math.round(clamp(s.bolts) * BOLTS.length);
    BOLTS.forEach((b, i) => {
      const on = i < nb, pl = plates[i];
      pl.visible = on;
      const off = 0.03 + (sh > 0.5 ? SHOT : 0);
      pl.position.set(b.p[0] + b.n[0] * off, b.p[1], b.p[2] + b.n[2] * off);
    });
    let k = 0;
    BOLTS.forEach((b, i) => { if (!b.cut) return; const r = boltRods[k++]; r.visible = i < nb; between(r, [PX0 - 2.3, b.p[1] - 0.25, FRONT + 0.01], [PX0 + 0.05 + (sh > 0.5 ? SHOT : 0), b.p[1], FRONT + 0.01]); });
    const nd = Math.round(clamp(s.drains) * DRAINS.length);
    DRAINS.forEach((d, i) => { const m = drains[i]; m.visible = i < nd; const L = 0.35; if (d[3]) between(m, [PX0 - 0.1, d[1], d[2]], [PX0 + SHOT + L, d[1] - 0.05, d[2]]); else between(m, [d[0], d[1], PZB - 0.1], [d[0], d[1] - 0.05, PZB + SHOT + L]); });

    // levelling concrete
    level.visible = s.level > 0.001;
    if (level.visible) {
      const top = lerp(FLOOR - 0.15, LV, clamp(s.level)), bot = [], tp = [];
      for (let x = -FX - 0.2; x <= FX + 0.2 + 1e-6; x += 0.2) { const r = rockTop(x) - 0.03; bot.push([x, r]); tp.push([x, Math.max(r + 0.004, top)]); }
      level.set([...bot, ...tp.reverse()]);
    }
    const na = Math.round(clamp(s.anchors) * ANCH.length);
    anchors.forEach((a, i) => { a.visible = i < na; });
    const nm = Math.round(clamp(s.marks) * MARKS.length);
    MARKS.forEach((m, i) => { m.visible = i < nm && s.concrete < 0.02; });

    // formwork, rebar, embeds, concrete
    const nf = Math.round(clamp(s.form) * 3);
    forms.forEach((f, i) => { f.visible = i < nf; });
    formBraces.forEach(b => { b.visible = s.form >= 0.999 && s.ties > 0.5; });
    ties.forEach(b => { b.visible = s.ties > 0.5 && s.concrete < 0.98; });
    const nr = Math.round(clamp(s.rebar) * REBAR.length);
    REBAR.forEach((r, i) => { r.visible = i < nr; });
    const ne = Math.round(clamp(s.embeds) * EMB.length);
    EMB.forEach((e, i) => { e.visible = i < ne; });
    TEMPL.forEach((tm, i) => { tm.visible = s.templates > 0.5 && i * 4 < ne; });
    const c = clamp(s.concrete);
    slab.visible = c > 0.001;
    slab.scale.y = Math.max(c, 0.001); slab.position.y = LV + (SLAB - LV) * c / 2;
    const pd = clamp(s.pedestals);
    peds.forEach(p => { p.visible = pd > 0.001; p.scale.y = Math.max(pd, 0.001); p.position.y = SLAB + (PED - SLAB) * pd / 2; });
    plinth.visible = pd > 0.001; plinth.scale.y = Math.max(pd, 0.001); plinth.position.y = SLAB + 0.21 * pd;

    // steel
    const rackA = Math.atan2(s.rack, EAVE - BASE);
    grouts.forEach((g, i) => { const v = clamp(s.grout[i]); g.visible = v > 0.001; g.scale.x = g.scale.z = Math.max(v, 0.001); });
    cols.forEach((g, i) => {
      g.visible = s.cols[i] > 0.001;
      const [x, z] = D.COLS[i];
      g.position.set(x, BASE - 0.05 + s.colLift[i], z);
      g.rotation.set(s.colTilt[i][0], 0, s.colTilt[i][1] - rackA);
    });
    BEAMS.forEach(([a, b], j) => {
      const g = beamMesh[j]; g.visible = s.beams[j] > 0.001;
      if (!g.visible) return;
      const A = N(a, s.rack), B = N(b, s.rack);
      placeBeam(g, A, B);
      g.position.y += (1 - clamp(s.beams[j])) * 2.5;
    });
    BR.forEach(([[ia, ea], [ib, eb]], k2) => {
      const m = braceMesh[k2]; m.visible = s.braces[k2] > 0.001;
      if (!m.visible) return;
      const P = (i, e) => (e === 't' ? [D.COLS[i][0] + s.rack, EAVE - 0.25, D.COLS[i][1]] : [D.COLS[i][0], BASE + 0.25, D.COLS[i][1]]);
      const a = P(ia, ea), b = P(ib, eb), v = clamp(s.braces[k2]);
      between(m, a, kit.lerp3(a, b, v));
    });
    const np = Math.round(clamp(s.purlins) * purlins.length);
    purlins.forEach((p, i) => { p.visible = i < np; p.position.x = s.rack; });

    // machine + conveyor
    machine.visible = s.machine > 0.001;
    machine.position.y = SLAB + 0.42 + (s.shims > 0.5 ? 0.04 : 0) + s.machineY;
    machine.rotation.set(0, 0, s.machineTilt);
    motorG.position.set(s.motorOff * 0.5, s.motorOff * 0.35, 0);
    motorG.rotation.set(0, s.motorOff * 0.25, 0);
    shimsG.forEach(m => { m.visible = s.shims > 0.5; });
    drum.rotation.y = s.spin;
    coupling.rotation.y = s.spin * 3;
    conveyor.visible = s.belt > 0.001;
    conveyor.scale.setScalar(1);
    cleats.begin(); oreP.begin();
    if (s.belt > 0.001) {
      for (let i = 0; i < 90; i++) {
        const u = kit.fract(i / 90 + s.beltRun / bLen), [x, y] = beltAt(u);
        cleats.push(x - Math.sin(bAng) * 0.47, y + Math.cos(bAng) * 0.47, bz, 1, 0, 0);
      }
      if (s.ore > 0.001) for (let i = 0; i < 260; i++) {
        if (rand(i, 7) > s.ore) continue;
        const u0 = (1.9 - bx0) / (bx1 - bx0);
        const u = u0 + kit.fract(rand(i, 1) + s.beltRun / bLen * 0.999) * (1 - u0);
        const [x, y] = beltAt(u);
        oreP.push(x - Math.sin(bAng) * 0.55, y + Math.cos(bAng) * 0.55, bz + (rand(i, 2) - 0.5) * 0.6, 0.8 + rand(i, 3) * 0.7, rand(i, 4) * 6, rand(i, 5) * 6);
      }
    }
    cleats.end(); oreP.end();
    pile.visible = s.pile > 0.001;
    const ps = 0.4 + 1.3 * clamp(s.pile);
    pile.scale.set(ps * 1.2, ps, ps * 1.2); pile.position.set(bx1 + 0.4, D.FLOOR + 0.22 + ps / 2, bz);
    pile.visible = pile.visible && s.belt > 0.001;

    // cladding
    const nc = Math.round(clamp(s.clad) * PANELS.length);
    PANELS.forEach((p, i) => { p.visible = i < nc; });
    cladMats.forEach(m => { const a = clamp(s.cladAlpha); m.transparent = a < 0.999; m.opacity = a; m.depthWrite = a > 0.5; });

    // highlight glow per layer (finale)
    for (const [m, e] of baseEmissive) m.emissive.copy(e);
    for (const [g, v] of Object.entries(s.glow || {})) {
      if (!(v > 0.001) || !groups[g]) continue;
      for (const m of groups[g]) m.emissive.copy(baseEmissive.get(m)).lerp(glowColor, 0.55 * v);
    }
  }

  /** Camera with drift that fades out at both ends, so hand-off frames match exactly. */
  function camera(t, keys, T) {
    const cam = kit.camKeys(t, keys);
    const amt = kit.window(t, 0, T.duration, 3, 3.5);
    return kit.drift(cam, t, 0.25 * amt);
  }

  return { set, camera, mats, lights, meshes: { backRock, frontRock, bench, crushed, slab, forms, cols, machine, motorG, conveyor, debris, loose, level, peds }, rockTop, bump, LOOSE, beltAt, bAng, bLen, between, cyl, boxB, groups };
}
