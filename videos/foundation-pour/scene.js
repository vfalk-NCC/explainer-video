// Pad foundation for a precast column - one excavation pit, cut open on the camera side (front face z = ZC).
// Coordinates (metres): y up, ground surface y = 0, the pit is centred on x = z = 0, the camera looks from +z.
export default function build({ THREE, kit, scene, T, renderer }) {
  const { ramp, clamp, lerp, rand, fract, mat, M } = kit;
  const S = T.start, E = T.end, D = T.dur;
  const win = kit.window;

  // ---------------------------------------------------------------- dimensions
  const YP = -1.9;                 // excavation bottom
  const SB = 0.3, YS = YP + SB;    // sub-base thickness / top of sub-base (= underside of footing)
  const HW = 1.5, FH = 0.7;        // footing half width, footing height
  const YF = YS + FH;              // top of footing
  const FT = YS + 0.85;            // top of formwork
  const PF = 3.6, SL = 5.5;        // pit floor half width, top of slope half width
  const ZC = 3.6;                  // cut face of the diorama
  const GX = 24, GZ = -12;         // ground extents
  const BOLT = 0.15;               // anchor bolt offset from the column axis
  const COLW = 0.45, COLH = 5;     // precast column
  const COLY = YF + 0.06;          // underside of the column when set on its leveling nuts

  renderer.localClippingEnabled = true;
  const lights = kit.lights({ sun: [9, 15, 11], extent: 16 });

  const add = (o) => { scene.add(o); return o; };
  const UPV = new THREE.Vector3(0, 1, 0), tv = new THREE.Vector3();
  /** Place a unit-height (along y) mesh between points a and b. */
  const stick = (m, a, b) => {
    tv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = tv.length();
    m.visible = L > 1e-4;
    if (!m.visible) return m;
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.setFromUnitVectors(UPV, tv.normalize());
    m.scale.set(1, L, 1);
    return m;
  };
  const rodMesh = (r, m, seg = 8) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, seg), m); o.castShadow = true; o.receiveShadow = true; return o; };
  const barMesh = (w, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), m); o.castShadow = true; o.receiveShadow = true; return o; };
  const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
  const lerpAng = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };

  // ---------------------------------------------------------------- materials
  const soil = M({ color: 0x8a6a48 });
  const soilWet = M({ color: 0x5f4630 });
  const rim = M({ color: 0x9c8b70 });
  const fillSoil = M({ color: 0x9a7a56 });
  const stone = M({ color: 0xa8a399, flatShading: true });
  const ply = M({ color: 0x9a5b34, roughness: 0.8 });
  const wood = M({ color: 0xd6ad6a });
  const rebarM = M({ color: 0x7b4a32, roughness: 0.55, metalness: 0.45 });
  const boltM = M({ color: 0xa9b2ba, roughness: 0.3, metalness: 0.8 });
  const darkSteel = M({ color: 0x3c434a, roughness: 0.45, metalness: 0.6 });
  const conc = M({ color: 0x8e8a82, roughness: 0.4 });
  const ghostConc = M({ color: 0xbdb8ad, roughness: 0.85 });
  const precast = M({ color: 0xdcd7cb, roughness: 0.7 });
  const grout = M({ color: 0xb9b4a8 });
  const spacerM = M({ color: 0x8d8a85 });
  const paint = M({ color: 0xffd23f, emissive: 0x3a2c00 });
  const laserM = new THREE.MeshBasicMaterial({ color: 0xff3b2f });
  const plastic = new THREE.MeshStandardMaterial({ color: 0xdfeef7, roughness: 0.2, transparent: true, opacity: 0.55, depthWrite: false });
  const tarp = M({ color: 0x2f6db5, roughness: 0.75 });
  const white = M({ color: 0xf1f1ee, roughness: 0.6 });
  const orange = M({ color: 0xec7a2a, roughness: 0.6 });
  const black = M({ color: 0x23262a, roughness: 0.9 });
  const glass = M({ color: 0x2b3d4f, roughness: 0.15, metalness: 0.3 });
  const water = mat.water;

  // ---------------------------------------------------------------- the site (static)
  add(kit.box(2 * GX, YP + 3.6, ZC - GZ, soil, [0, (YP - 3.6) / 2, (ZC + GZ) / 2]));
  add(kit.box(2 * GX, 1.6, ZC - GZ, mat.bedrock, [0, -4.4, (ZC + GZ) / 2]));
  const slopeL = add(kit.profile(soil, GZ, ZC)); slopeL.set([[-GX, YP], [-PF, YP], [-SL, 0], [-GX, 0]]);
  const slopeR = add(kit.profile(soil, GZ, ZC)); slopeR.set([[PF, YP], [GX, YP], [GX, 0], [SL, 0]]);
  const slopeB = add(kit.profile(soil, -GX, GX)); slopeB.rotation.y = Math.PI / 2; slopeB.set([[PF, YP], [-GZ, YP], [-GZ, 0], [SL, 0]]);
  add(kit.box(GX - SL, 0.06, ZC - GZ, rim, [-(GX + SL) / 2, 0.03, (ZC + GZ) / 2]));
  add(kit.box(GX - SL, 0.06, ZC - GZ, rim, [(GX + SL) / 2, 0.03, (ZC + GZ) / 2]));
  add(kit.box(2 * SL, 0.06, -SL - GZ, rim, [0, 0.03, (GZ - SL) / 2]));
  // wet, soft excavation bottom + puddles
  add(kit.box(2 * PF, 0.02, PF + ZC, soilWet, [0, YP + 0.01, (ZC - PF) / 2]));
  const puddles = [[-1.6, -1.2, 0.7], [1.3, 0.9, 0.55], [2.2, -2.0, 0.45], [-2.4, 2.2, 0.5]].map(([x, z, r]) => {
    const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 24), water)); m.position.set(x, YP + 0.025, z); return m;
  });

  // ---------------------------------------------------------------- sub-base (crushed stone)
  const subBase = add(kit.box(2 * (PF + 0.3), 1, PF + 0.3 + ZC, stone, [0, YP, (ZC - PF - 0.3) / 2]));
  const NB = 26;
  const bumps = add(kit.particles(NB * NB, { geometry: new THREE.DodecahedronGeometry(0.06, 0), material: stone, cast: false }));
  const stoneStream = add(kit.particles(220, { geometry: new THREE.DodecahedronGeometry(0.07, 0), material: stone, cast: true }));

  // naive footing on the soft bottom (chapter 1 failure)
  const naiveL = add(kit.box(HW, FH, 2 * HW, ghostConc)), naiveR = add(kit.box(HW, FH, 2 * HW, ghostConc));

  // ---------------------------------------------------------------- formwork
  const formG = add(new THREE.Group());
  const sides = [
    { pos: [0, FT, HW], yaw: 0, w: 2 * HW + 0.12 },          // front
    { pos: [HW, FT, 0], yaw: Math.PI / 2, w: 2 * HW },        // right
    { pos: [0, FT, -HW], yaw: Math.PI, w: 2 * HW + 0.12 },    // back
    { pos: [-HW, FT, 0], yaw: -Math.PI / 2, w: 2 * HW },      // left
  ].map((s) => {
    const piv = new THREE.Group(); piv.position.set(...s.pos); piv.rotation.y = s.yaw; formG.add(piv);
    const panel = kit.box(s.w, 0.85, 0.06, ply, [0, -0.425, 0.03]); piv.add(panel);
    const walers = [-0.65, -0.23].map((y) => { const w = kit.box(s.w + 0.28, 0.1, 0.08, wood, [0, y, 0.1]); piv.add(w); return w; });
    const braces = [-0.9, 0.9].map((x) => {
      const b = barMesh(0.07, 0.07, wood); piv.add(stick(b, [x, -0.23, 0.15], [x, -0.85, 1.0]));
      const st = kit.box(0.07, 0.32, 0.07, wood, [x, -0.75, 1.03]); piv.add(st);
      return [b, st];
    });
    return { ...s, piv, panel, walers, braces };
  });
  // top ties across the form
  const ties = [];
  for (const k of [-1.1, 1.1]) {
    ties.push(stick(formG.add(rodMesh(0.018, darkSteel)) && formG.children.at(-1), [-HW - 0.16, FT - 0.04, k], [HW + 0.16, FT - 0.04, k]));
    ties.push(stick(formG.add(rodMesh(0.018, darkSteel)) && formG.children.at(-1), [k, FT - 0.02, -HW - 0.16], [k, FT - 0.02, HW + 0.16]));
  }
  const oilMist = add(kit.particles(160, { radius: 0.035, material: new THREE.MeshStandardMaterial({ color: 0xf3e3a2, transparent: true, opacity: 0.6, depthWrite: false }) }));

  // concrete inside the form: section in the (z, y) plane, extruded along x (so the front edge can crumble)
  const concrete = add(kit.profile(conc, -HW, HW));
  concrete.rotation.y = Math.PI / 2;  // local x = -world z, local z = world x
  const concShape = (h, notch = 0) => {
    const top = YS + h;
    if (notch < 0.01) return [[-HW, YS], [HW, YS], [HW, top], [-HW, top]];
    const n = notch * 0.22;
    return [[-HW, YS], [HW, YS], [HW, top], [-HW + n * 1.1, top], [-HW + n * 0.55, top - n * 0.35], [-HW + n * 0.7, top - n * 0.7], [-HW, top - n * 1.2]];
  };
  const spill = add(kit.box(2.6, 0.05, 1, conc));
  const blobs = add(kit.particles(160, { geometry: new THREE.IcosahedronGeometry(0.08, 0), material: conc }));
  const pArrows = Array.from({ length: 5 }, () => add(kit.arrow(0xe0453a, 0.04)));

  // ---------------------------------------------------------------- reinforcement
  function bars(list, r, m) {
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 6), m, list.length);
    im.castShadow = true; im.receiveShadow = true;
    const o = new THREE.Object3D();
    list.forEach(([a, b], i) => { stick(o, a, b); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    return im;
  }
  const BR = 0.022, grid = Array.from({ length: 10 }, (_, j) => -1.35 + 0.3 * j);
  const meshList = (y0) => [
    ...grid.map((z) => [[-1.42, y0, z], [1.42, y0, z]]),
    ...grid.map((x) => [[x, y0 + 2 * BR, -1.42], [x, y0 + 2 * BR, 1.42]]),
  ];
  const rebarBot = add(new THREE.Group()); rebarBot.add(bars(meshList(0), BR, rebarM));
  const rebarTop = add(new THREE.Group()); rebarTop.add(bars(meshList(0), BR * 0.8, rebarM));
  const CHAIR = 0.47;   // top mesh to bottom mesh
  rebarTop.add(bars([[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75], [-1.2, 0], [1.2, 0], [0, -1.2], [0, 1.2]]
    .map(([x, z]) => [[x, 0, z], [x, -CHAIR, z]]), BR * 0.8, rebarM));
  const spacerPts = [];
  for (const x of [-1.2, -0.45, 0.45, 1.2]) for (const z of [-1.05, -0.45, 0.45, 1.05]) spacerPts.push([x, z]);
  const MISSING = spacerPts.findIndex(([x, z]) => x === 1.2 && z === 1.05);
  const spacers = spacerPts.map(([x, z]) => { const s = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.06, 10), spacerM)); s.position.set(x, YS + 0.03, z); s.castShadow = true; return s; });
  const missRing = add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 32), mat.danger)); missRing.rotation.x = Math.PI / 2;

  // ---------------------------------------------------------------- cast-in items: anchor bolts + template
  const castG = add(new THREE.Group());
  const boltPts = [[-BOLT, -BOLT], [BOLT, -BOLT], [-BOLT, BOLT], [BOLT, BOLT]];
  const BOLT_BOT = YS + 0.22, BOLT_TOP = YF + 0.28;
  const bolts = boltPts.map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, BOLT_BOT, z); castG.add(g);
    const r = rodMesh(0.024, boltM, 10); g.add(stick(r, [0, 0, 0], [0, BOLT_TOP - BOLT_BOT, 0]));
    g.add(kit.box(0.1, 0.025, 0.1, boltM, [0, 0, 0]));
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 6), darkSteel);
    nut.position.y = FT + 0.075 - BOLT_BOT; g.add(nut);
    return g;
  });
  const tplG = new THREE.Group(); castG.add(tplG);
  const tplM = M({ color: 0x4a525a, roughness: 0.45, metalness: 0.6 });
  for (const z of [-0.25, 0.25]) tplG.add(kit.box(2 * HW + 0.24, 0.04, 0.06, tplM, [0, FT + 0.02, z]));
  const tplPlate = kit.box(0.6, 0.02, 0.6, boltM, [0, FT + 0.05, 0]); tplG.add(tplPlate);
  const levelNuts = boltPts.map(([x, z]) => { const n = add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 6), darkSteel)); n.position.set(x, COLY - 0.02, z); return n; });
  const topNuts = boltPts.map(([x, z]) => { const n = add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 6), darkSteel)); n.position.set(x, COLY + 0.05, z); return n; });
  const groutPad = add(kit.box(COLW + 0.1, 1, COLW + 0.1, grout));
  // painted grid lines on the sub-base + surveying instrument
  const gridLines = [add(kit.box(2 * PF - 0.1, 0.006, 0.05, paint, [0, YS + 0.004, 0])), add(kit.box(0.05, 0.006, PF + ZC - 0.1, paint, [0, YS + 0.004, (ZC - PF) / 2]))];
  function tripod(headMat) {
    const g = add(new THREE.Group());
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; g.add(stick(rodMesh(0.02, black), [Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38], [0, 1.25, 0])); }
    const head = kit.box(0.2, 0.22, 0.16, headMat, [0, 1.38, 0]); g.add(head);
    g.head = head; return g;
  }
  const station = tripod(paint);
  const stationBeam = add(rodMesh(0.012, laserM, 6));
  const laser = tripod(orange);
  const laserBeam = add(rodMesh(0.012, laserM, 6));

  // ---------------------------------------------------------------- precast column
  const colG = add(new THREE.Group());
  colG.add(kit.box(COLW, COLH, COLW, precast, [0, COLH / 2, 0]));
  boltPts.forEach(([x, z]) => colG.add(kit.box(0.15, 0.22, 0.15, darkSteel, [x * 1.08, 0.12, z * 1.08])));
  colG.add(stick(rodMesh(0.03, darkSteel), [0, COLH, 0], [0, COLH + 0.25, 0]));
  const cable = add(rodMesh(0.02, black, 6));

  // ---------------------------------------------------------------- curing: cracks, wind, plastic, blanket, sensor
  const crackGeo = new THREE.BoxGeometry(1, 1, 1);
  const cracks = add(new THREE.InstancedMesh(crackGeo, M({ color: 0x2d2a26 }), 120)); cracks.frustumCulled = false;
  const crackSegs = [];
  for (let c = 0; c < 14; c++) {
    let x = (rand(c, 1) - 0.5) * 2.5, z = (rand(c, 2) - 0.5) * 2.5, a = rand(c, 3) * 6.28;
    for (let s = 0; s < 7; s++) {
      a += (rand(c * 9 + s, 4) - 0.5) * 1.4;
      const L = 0.1 + rand(c * 9 + s, 5) * 0.12, nx = clamp(x + Math.cos(a) * L, -1.45, 1.45), nz = clamp(z + Math.sin(a) * L, -1.45, 1.45);
      crackSegs.push({ c, s, x: (x + nx) / 2, z: (z + nz) / 2, len: Math.hypot(nx - x, nz - z), ang: Math.atan2(nz - z, nx - x) });
      x = nx; z = nz;
    }
  }
  const wind = add(kit.particles(70, { geometry: new THREE.BoxGeometry(0.7, 0.014, 0.014), material: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }) }));
  const sheet = add(kit.box(2 * HW + 0.2, 0.01, 2 * HW + 0.2, plastic)); sheet.castShadow = false;
  const blanketG = add(new THREE.Group());
  blanketG.add(kit.box(3.6, 0.06, 3.6, tarp, [0, 0, 0]));
  for (const [x, z, w, d] of [[0, 1.78, 3.6, 0.04], [0, -1.78, 3.6, 0.04], [1.78, 0, 0.04, 3.6], [-1.78, 0, 0.04, 3.6]]) blanketG.add(kit.box(w, 0.34, d, tarp, [x, -0.17, z]));
  const sensor = add(new THREE.Group());
  sensor.add(kit.box(0.16, 0.1, 0.08, paint, [0, 0, 0]));
  sensor.add(stick(rodMesh(0.01, black, 5), [0, 0, 0], [0.25, -0.35, -0.2]));
  const bubbles = add(kit.particles(160, { radius: 0.025, material: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, transparent: true, opacity: 0.85 }) }));
  const ripples = Array.from({ length: 3 }, () => { const r = add(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: 0xd9d4c8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }))); r.rotation.x = -Math.PI / 2; return r; });
  const chunks = add(kit.particles(30, { geometry: new THREE.DodecahedronGeometry(0.07, 0), material: ghostConc, cast: true }));
  const concStream = add(kit.particles(160, { radius: 0.06, material: conc }));
  const soilStream = add(kit.particles(220, { geometry: new THREE.DodecahedronGeometry(0.09, 0), material: fillSoil, cast: true }));
  const backfill = add(kit.box(1, 1, 1, fillSoil));

  // ---------------------------------------------------------------- machines
  function wheels(g, xs, z, r = 0.5) {
    for (const x of xs) for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.35, 16), black); w.rotation.x = Math.PI / 2; w.position.set(x, r, s * z); w.castShadow = true; g.add(w);
    }
  }
  // excavator: local +x = forward
  const exc = add(new THREE.Group());
  exc.add(kit.box(3.2, 0.7, 0.6, black, [0, 0.35, 0.9]), kit.box(3.2, 0.7, 0.6, black, [0, 0.35, -0.9]));
  const house = new THREE.Group(); house.position.y = 0.75; exc.add(house);
  house.add(kit.box(2.5, 0.9, 2.2, orange, [-0.4, 0.45, 0]), kit.box(1.0, 1.0, 0.9, glass, [0.25, 1.35, 0.55]), kit.box(1.04, 0.08, 0.94, orange, [0.25, 1.88, 0.55]));
  const EXL = [3.6, 2.8, 0.9], EXP = [0.6, 0.75];  // boom, arm, bucket lengths; boom pivot (in house)
  const excSeg = [barMesh(0.34, 0.34, orange), barMesh(0.26, 0.26, orange), barMesh(0.6, 0.7, darkSteel)];
  excSeg.forEach((s) => house.add(s));
  // pump truck: local +x = towards the cab
  const pump = add(new THREE.Group());
  pump.add(kit.box(8.4, 0.5, 2.3, darkSteel, [0, 1.05, 0]), kit.box(2.0, 1.7, 2.3, white, [3.4, 2.15, 0]), kit.box(1.6, 0.7, 2.32, glass, [3.75, 2.45, 0]));
  pump.add(kit.box(5.0, 0.6, 2.0, white, [-0.8, 1.6, 0]), kit.box(1.2, 0.9, 1.6, white, [-3.7, 1.2, 0]));
  pump.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.6, 16), orange)); pump.children.at(-1).position.set(-2, 2.2, 0);
  wheels(pump, [-3.0, -1.7, 1.2, 3.3], 1.0);
  const outriggers = [-2.6, 2.2].flatMap((x) => [-1, 1].map((s) => { const o = new THREE.Group(); pump.add(o); o.x = x; o.s = s; o.add(kit.box(0.25, 0.25, 1, white, [0, 0, 0])); o.foot = kit.box(0.5, 0.06, 0.5, darkSteel); pump.add(o.foot); o.leg = barMesh(0.16, 0.16, darkSteel); pump.add(o.leg); return o; }));
  const PB = [4.6, 4.6, 3.0];
  const boom = PB.map((L, i) => add(new THREE.Mesh(new THREE.BoxGeometry(L, 0.3 - i * 0.05, 0.3 - i * 0.05), orange)));
  boom.forEach((b) => { b.castShadow = true; b.rotation.order = 'YZX'; });
  const hose = add(rodMesh(0.07, black, 8));
  // mixer truck
  const mixer = add(new THREE.Group());
  mixer.add(kit.box(7, 0.5, 2.3, darkSteel, [0, 1.05, 0]), kit.box(1.8, 1.7, 2.3, white, [2.6, 2.15, 0]), kit.box(1.4, 0.7, 2.32, glass, [2.9, 2.45, 0]));
  wheels(mixer, [-2.4, -1.2, 2.4], 1.0);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 4.2, 12), orange); drum.rotation.z = Math.PI / 2 + 0.22; drum.position.set(-0.8, 2.4, 0); drum.castShadow = true; mixer.add(drum);
  const drumStripe = kit.box(0.2, 4.3, 0.2, white, [0, 0, 1.0]); drum.add(drumStripe);
  mixer.add(stick(barMesh(0.3, 0.12, darkSteel), [-3.0, 1.6, 0], [-3.9, 1.1, 0]));
  // mobile crane (chapter 8)
  const crane = add(new THREE.Group());
  crane.add(kit.box(2.3, 0.6, 6.5, darkSteel, [0, 1.0, 0]), kit.box(2.2, 1.4, 2.6, orange, [0, 2.0, 0.8]), kit.box(2.3, 1.5, 1.4, glass, [0, 2.1, 3.0]));
  const craneBoom = add(barMesh(0.42, 0.42, orange));
  const CRANE_TIP = [0, 11.5, 0];

  // ---------------------------------------------------------------- people
  function worker(vest, helmet) {
    const g = add(new THREE.Group());
    const pants = M({ color: 0x2f3a4a }), skin = M({ color: 0xe0b08a }), vm = M({ color: vest }), hm = M({ color: helmet });
    const hip = new THREE.Group(); hip.position.y = 0.85; g.add(hip);
    const legs = [-0.11, 0.11].map((x) => { const l = new THREE.Group(); l.position.x = x; l.add(kit.box(0.14, 0.85, 0.16, pants, [0, -0.425, 0])); l.add(kit.box(0.16, 0.1, 0.24, black, [0, -0.8, 0.04])); hip.add(l); return l; });
    const body = new THREE.Group(); hip.add(body);
    body.add(kit.box(0.44, 0.62, 0.27, vm, [0, 0.31, 0]), kit.box(0.45, 0.06, 0.28, white, [0, 0.22, 0]), kit.box(0.45, 0.06, 0.28, white, [0, 0.4, 0]));
    const arms = [-0.29, 0.29].map((x) => { const a = new THREE.Group(); a.position.set(x, 0.58, 0); a.add(kit.box(0.12, 0.6, 0.13, vm, [0, -0.27, 0])); a.add(kit.box(0.1, 0.1, 0.1, skin, [0, -0.6, 0])); body.add(a); return a; });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), skin); head.position.y = 0.77; body.add(head);
    const hel = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hm); hel.position.y = 0.82; hel.castShadow = true; body.add(hel);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 16), hm); brim.position.y = 0.82; body.add(brim);
    const tablet = kit.box(0.26, 0.18, 0.02, darkSteel, [0, 0.36, 0.32]); tablet.rotation.x = -0.9; body.add(tablet);
    const staff = kit.box(0.05, 2.2, 0.05, white, [0.42, 0.25, 0.25]); body.add(staff);
    const sprayer = kit.box(0.06, 0.06, 0.5, paint, [0.2, 0.3, 0.45]); body.add(sprayer);
    g.tools = { tablet, staff, sprayer };
    g.pose = ({ x, y, z, yaw = 0, walk = 0, crouch = 0, arms: af = 0, tool = null, tt = 0 }) => {
      g.position.set(x, y, z); g.rotation.y = yaw;
      hip.position.y = 0.85 - 0.4 * crouch;
      const sw = Math.sin(tt * 7.5) * 0.55 * walk;
      legs[0].rotation.x = sw - 1.25 * crouch; legs[1].rotation.x = -sw - 0.9 * crouch;
      body.rotation.x = 0.45 * crouch;
      arms[0].rotation.x = -sw * 0.8 - af; arms[1].rotation.x = sw * 0.8 - af;
      for (const k in g.tools) g.tools[k].visible = k === tool;
    };
    return g;
  }
  const W1 = worker(0xff7a1a, 0xffffff), W2 = worker(0xc8e639, 0xffd23f), W3 = worker(0x2f6db5, 0xffffff);

  /** worker path: keys [{t, x, z, yaw, move}] - reaches key at t after travelling `move` seconds. */
  function wpath(t, keys) {
    let x = keys[0].x, z = keys[0].z, yaw = keys[0].yaw ?? 0, walk = 0;
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i], mv = k.move ?? 1.4, u = clamp((t - (k.t - mv)) / mv);
      if (u <= 0) break;
      const a = kit.ease.inOut(u), px = x, pz = z;
      x = lerp(px, k.x, a); z = lerp(pz, k.z, a);
      const moving = u > 0 && u < 1 && Math.hypot(k.x - px, k.z - pz) > 0.05;
      const travel = Math.atan2(k.x - px, k.z - pz);
      yaw = moving ? lerpAng(lerpAng(yaw, k.yaw ?? yaw, a), travel, Math.sin(Math.PI * u)) : lerpAng(yaw, k.yaw ?? yaw, a);
      walk = moving ? Math.sin(Math.PI * u) : 0;
    }
    return { x, z, yaw, walk };
  }

  // ---------------------------------------------------------------- 2D close-ups
  const tick = (x, y, p, s = 1) => `<path d="M${x - 16 * s} ${y} l${12 * s} ${13 * s} l${24 * s} ${-28 * s}" fill="none" stroke="#2fa84f" stroke-width="${9 * s}" stroke-linecap="round" stroke-linejoin="round" ${kit.draw(p, 70 * s)}/>`;
  const cross = (x, y, p) => `<g ${kit.fade(p)} stroke="#e0453a" stroke-width="9" stroke-linecap="round"><path d="M${x - 15} ${y - 15} l30 30"/><path d="M${x + 15} ${y - 15} l-30 30"/></g>`;

  const detailTension = (p) => {
    const crack = clamp(p * 3 - 1.2), steel = clamp(p * 3 - 2);
    const arrowsIn = `<path d="M70 250 h70 M100 222 l40 28 l-40 28" stroke="#4a90c8" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M430 250 h-70 M400 222 l-40 28 l40 28" stroke="#4a90c8" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const gap = 26 * crack;
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <g ${kit.fade(p * 4)}>
        <rect x="160" y="170" width="180" height="160" rx="6" fill="#c9c4b8" stroke="#8d877a" stroke-width="4"/>${arrowsIn}
        <text x="250" y="400" text-anchor="middle" font-size="40" font-weight="900" fill="#2b2b2b">SQUEEZED</text>
        <text x="250" y="445" text-anchor="middle" font-size="28" font-weight="700" fill="#2fa84f">very strong</text>
      </g>
      <g ${kit.fade(p * 4 - 0.8)}>
        <rect x="${580 - gap}" y="170" width="${170}" height="160" rx="6" fill="#c9c4b8" stroke="#8d877a" stroke-width="4"/>
        <rect x="${750 + gap}" y="170" width="${170}" height="160" rx="6" fill="#c9c4b8" stroke="#8d877a" stroke-width="4"/>
        <path d="M${560 - gap} 250 h-80 M${520 - gap} 222 l-40 28 l40 28" stroke="#e0453a" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M${940 + gap} 250 h40 M${950 + gap} 222 l30 28 l-30 28" stroke="#e0453a" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M750 172 l-10 30 l14 30 l-12 30 l14 30 l-8 36" stroke="#2d2a26" stroke-width="5" fill="none" ${kit.fade(crack * 3)}/>
        <rect x="590" y="300" width="${320 + 2 * gap}" height="12" rx="6" fill="#7b4a32" transform="translate(${-gap} 0)" ${kit.fade(steel * 2)}/>
        <text x="750" y="400" text-anchor="middle" font-size="40" font-weight="900" fill="#2b2b2b">PULLED</text>
        <text x="750" y="445" text-anchor="middle" font-size="28" font-weight="700" fill="#e0453a" ${kit.fade(crack * 2)}>cracks</text>
      </g>
      <g ${kit.fade(steel * 2)}><text x="500" y="560" text-anchor="middle" font-size="36" font-weight="900" fill="#7b4a32">STEEL TAKES THE PULL</text></g>`);
  };

  const detailRust = (p) => {
    const a = clamp(p / 0.55), b = clamp((p - 0.55) / 0.35);
    const rust = clamp(a * 2 - 0.3), crack = clamp(a * 2.2 - 1), spall = clamp(a * 3 - 2);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <g>
        <rect x="60" y="120" width="400" height="330" fill="#c9c4b8"/>
        <path d="M${210 - 30 * spall} 120 l60 ${-10 - 80 * spall} l70 ${10 + 60 * spall} l-30 ${40 + 20 * spall} Z" fill="#f7f5ef" ${kit.fade(spall * 3)}/>
        <rect x="40" y="450" width="440" height="90" fill="#a8a399"/>
        ${Array.from({ length: 12 }, (_, i) => `<circle cx="${60 + i * 36 + rand(i) * 14}" cy="${470 + rand(i, 2) * 50}" r="${9 + rand(i, 3) * 7}" fill="#8f8a80"/>`).join('')}
        <circle cx="260" cy="428" r="${22 + 14 * rust}" fill="#c4621d" opacity="${0.15 + 0.85 * rust}"/>
        <circle cx="260" cy="428" r="22" fill="#7b4a32"/>
        <path d="M240 412 l-40 -70 l-20 -60 M282 410 l36 -80 l20 -90" stroke="#2d2a26" stroke-width="5" fill="none" ${kit.draw(crack, 420)}/>
        <text x="260" y="600" text-anchor="middle" font-size="36" font-weight="900" fill="#e0453a">NO COVER: RUST</text>
      </g>
      <g ${kit.fade(b * 2)}>
        <rect x="540" y="120" width="400" height="330" fill="#c9c4b8"/>
        <rect x="520" y="450" width="440" height="90" fill="#a8a399"/>
        <path d="M715 450 L725 392 L755 392 L765 450 Z" fill="#8d8a85"/>
        <circle cx="740" cy="${428 - 58 * kit.ease.out(b)}" r="22" fill="#7b4a32"/>
        <g ${kit.fade(b * 2 - 1)}>
          <path d="M830 ${392 - 22} V450" stroke="#ffd23f" stroke-width="8"/>
          <path d="M812 ${370} h36 M812 450 h36" stroke="#ffd23f" stroke-width="8"/>
          <text x="860" y="420" font-size="34" font-weight="900" fill="#2b2b2b">COVER</text>
        </g>
        <text x="740" y="600" text-anchor="middle" font-size="36" font-weight="900" fill="#2fa84f">ON A SPACER</text>
      </g>`);
  };

  const detailChecklist = (s) => {
    const row = (y, title, items, state, fail = 0) => `
      <text x="80" y="${y}" font-size="40" font-weight="900" fill="#2b2b2b">${title}</text>
      <text x="80" y="${y + 42}" font-size="26" font-weight="600" fill="#6d685c">${items}</text>
      <rect x="820" y="${y - 50}" width="100" height="100" rx="18" fill="none" stroke="#bbb4a3" stroke-width="5"/>
      ${fail > 0 && state < 0.02 ? cross(870, y, fail) : ''}${tick(872, y + 4, state, 1.3)}`;
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <text x="80" y="90" font-size="30" font-weight="900" fill="#e0453a" letter-spacing="3">BEFORE THE POUR</text>
      ${row(190, 'FORMWORK', 'dimensions · ties · braces · tight joints · clean', s.f)}
      ${row(350, 'REBAR', 'bars · spacing · cover · laps · tied', s.r, s.rx)}
      ${row(510, 'CAST-IN ITEMS', 'position · height · firmly fixed', s.b)}
      <g ${kit.fade(s.sig * 2)}>
        <path d="M90 640 c40 -40 70 20 100 -10 s50 -30 70 0 s40 10 70 -15" fill="none" stroke="#2b5fa8" stroke-width="5" ${kit.draw(s.sig, 400)}/>
        <rect x="560" y="590" width="360" height="80" rx="12" fill="none" stroke="#2fa84f" stroke-width="6" transform="rotate(-4 740 630)"/>
        <text x="740" y="645" text-anchor="middle" font-size="40" font-weight="900" fill="#2fa84f" transform="rotate(-4 740 630)">CLEARED TO POUR</text>
      </g>`);
  };

  const detailHoney = (p) => {
    const air = clamp(p * 2.2), hole = clamp(p * 2.2 - 1.1);
    let bub = '';
    for (let i = 0; i < 26; i++) {
      const x = 120 + rand(i, 1) * 760, y = 160 + rand(i, 2) * 300, r = 6 + rand(i, 3) * 16;
      bub += `<circle cx="${x}" cy="${y}" r="${r * (0.4 + 0.6 * air)}" fill="${hole > 0.5 && i % 3 === 0 ? '#5e5a52' : '#ffffff'}" opacity="${air}"/>`;
    }
    const honey = Array.from({ length: 14 }, (_, i) => `<circle cx="${120 + i * 55 + rand(i, 7) * 20}" cy="${470 + rand(i, 8) * 40}" r="${16 + rand(i, 9) * 14}" fill="#5e5a52"/>`).join('');
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="90" y="120" width="820" height="420" fill="#a9a59c"/>
      ${Array.from({ length: 30 }, (_, i) => `<circle cx="${110 + rand(i, 4) * 780}" cy="${140 + rand(i, 5) * 380}" r="${10 + rand(i, 6) * 10}" fill="#8f8a80"/>`).join('')}
      ${[200, 380, 560, 740].map((x) => `<circle cx="${x}" cy="480" r="20" fill="#7b4a32"/>`).join('')}
      ${bub}
      <g ${kit.fade(hole * 2)}>${honey}<rect x="360" y="462" width="60" height="40" fill="#5e5a52"/><circle cx="380" cy="480" r="20" fill="#c4621d"/></g>
      <text x="90" y="95" font-size="34" font-weight="900" fill="#2b2b2b" ${kit.fade(air * 3)}>TRAPPED AIR</text>
      <g ${kit.fade(hole * 3 - 0.5)} font-weight="900">
        <text x="90" y="610" font-size="40" fill="#e0453a">HONEYCOMBING</text>
        <text x="620" y="610" font-size="34" fill="#c4621d">BARE STEEL</text>
      </g>`);
  };

  const detailPoker = (p) => {
    const down = clamp(p * 3), up = clamp(p * 2.2 - 1.1), depth = 330 * down - 200 * up;
    let bub = '';
    for (let i = 0; i < 16; i++) {
      const u = fract(p * 3 + rand(i, 1)), x = 500 + (rand(i, 2) - 0.5) * 300;
      bub += `<circle cx="${x}" cy="${560 - u * 400}" r="${7 + rand(i, 3) * 6}" fill="#fff" opacity="${(1 - u) * clamp(p * 4 - 0.4)}"/>`;
    }
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="80" y="380" width="840" height="220" fill="#a9a59c"/><rect x="80" y="160" width="840" height="220" fill="#bdb8ad"/>
      <path d="M80 380 H920" stroke="#7d786e" stroke-width="4" stroke-dasharray="18 12"/>
      <text x="100" y="215" font-size="28" font-weight="800" fill="#5c574d">NEW LAYER</text>
      <text x="100" y="585" font-size="28" font-weight="800" fill="#5c574d">LAYER BELOW</text>
      <circle cx="500" cy="${160 + depth}" r="${130 * down}" fill="#ffd23f" opacity="0.18"/>
      <rect x="485" y="40" width="30" height="${120 + depth}" rx="12" fill="#3c434a"/>
      ${bub}
      <g ${kit.fade(down * 3 - 2)}>
        <path d="M600 380 V${Math.max(380, 160 + depth)}" stroke="#e0453a" stroke-width="7"/>
        <path d="M585 380 h30 M585 ${Math.max(380, 160 + depth)} h30" stroke="#e0453a" stroke-width="7"/>
        <text x="630" y="${400 + Math.max(0, depth - 220) / 2}" font-size="30" font-weight="900" fill="#e0453a">10–15 cm into the layer below</text>
      </g>
      <g ${kit.fade(up * 3)}><path d="M420 300 V190 M395 215 l25 -28 l25 28" stroke="#2fa84f" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="130" y="140" font-size="32" font-weight="900" fill="#2fa84f">PULL UP SLOWLY</text></g>`);
  };

  // ---------------------------------------------------------------- per-frame
  function update(t) {
    // ---------- intro: exploded view
    const flyOut = ramp(t, S('real') + 0.25, S('real') + 1.7, 'in');
    const intro = t < S('real') + 1.75;
    const appear = (i) => ramp(t, 0.15 + i * 0.28, 0.75 + i * 0.28, 'outBack');
    const assemble = (i) => ramp(t, S('locked') + 0.2 + (i - 1) * 0.55, S('locked') + 0.75 + (i - 1) * 0.55, 'in');
    const exOff = (i) => (intro ? i * 1.3 * (1 - assemble(i)) + (1 - appear(i)) * 3 + flyOut * (9 + i * 2) : 0);
    const exVis = (i) => intro && appear(i) > 0.01 && flyOut < 0.999;

    // ---------- chapter 1: excavation bottom -> naive -> sub-base
    const sb1 = ramp(t, S('stone') + 0.7, S('stone') + 1.9), sb2 = ramp(t, S('stone') + D('stone') * 0.52, S('stone') + D('stone') * 0.75);
    let sbH = intro ? SB * (appear(0) > 0 ? clamp(appear(0)) : 0) * (1 - flyOut) : SB * 0.5 * (sb1 + sb2);
    const fy = YP + sbH;
    const c1 = ramp(t, S('stone') + 1.9, S('stone') + D('stone') * 0.5, 'linear'), c2 = ramp(t, S('stone') + D('stone') * 0.77, E('level') - 0.2, 'linear');
    const naiveIn = ramp(t, S('naive1') + 0.1, S('naive1') + 0.8, 'outBounce');
    const naiveSink = t < S('stone') ? ramp(t, S('naive1') + D('naive1') * 0.42, E('naive1') + 0.1, 'in') : 1 - ramp(t, S('stone'), S('stone') + 0.5);
    const naiveOut = ramp(t, S('stone') + 0.45, S('stone') + 0.9, 'in');

    // ---------- chapter 2: formwork
    const panIn = (i) => ramp(t, S('box') + 0.3 + i * 0.45, S('box') + 1.1 + i * 0.45, 'out');
    const rew2 = ramp(t, S('brace'), S('brace') + 0.6);
    const gFill = ramp(t, S('liquid') + 0.2, S('liquid') + 1.8) * (t < S('brace') ? 1 : 1 - rew2);
    const bulge = t < S('brace') ? ramp(t, S('burst'), S('burst') + 0.6) : 1 - rew2;
    const burst = t < S('brace') ? ramp(t, S('burst') + 0.55, S('burst') + 1.2, 'in') : 1 - rew2;
    const spillP = t < S('brace') ? ramp(t, S('burst') + 0.9, E('burst') + 0.2) : 1 - rew2;
    const walP = ramp(t, S('brace') + 0.7, S('brace') + 1.5, 'out'), brP = ramp(t, S('brace') + 1.4, S('brace') + 2.4, 'out'), tieP = ramp(t, S('brace') + 2.2, S('brace') + 3.0, 'out');
    const oil = win(t, S('brace') + D('brace') * 0.62, E('brace') + 0.4, 0.3, 0.3);
    const gloss = ramp(t, S('brace') + D('brace') * 0.62, E('brace'));

    // ---------- chapter 3: reinforcement
    const meshIn = ramp(t, S('steel') + 0.4, S('steel') + 2.0, 'out');
    const lift = ramp(t, S('spacers') + 0.3, S('spacers') + 1.3);
    const topIn = ramp(t, S('spacers') + D('spacers') * 0.55, E('spacers') + 0.5, 'out');

    // ---------- chapter 4: cast-in items
    const colPrev = ramp(t, S('carry') + 0.2, S('carry') + 2.2, 'out') - ramp(t, S('bolts') + 0.2, S('bolts') + 1.4, 'in');
    const boltIn = (i) => ramp(t, S('bolts') + 1.2 + i * 0.3, S('bolts') + 1.8 + i * 0.3, 'out');
    const rew4 = ramp(t, S('template'), S('template') + 0.6);
    const drift = t < S('template') ? ramp(t, S('miss') + 0.2, S('miss') + 1.5) : 1 - rew4;
    const missFill = t < S('template') ? ramp(t, S('miss'), S('miss') + 1.3) : 1 - rew4;
    const colMiss = t < S('template') ? ramp(t, S('miss') + 1.1, S('miss') + 2.8, 'out') : 1 - rew4;
    const tplIn = ramp(t, S('template') + 0.7, S('template') + 1.7, 'out');
    const surveying = win(t, S('template') + 1.2, S('stop') + 0.3, 0.3, 0.3);

    // ---------- chapter 5: inspection
    const hlForm = win(t, S('chkform') + 0.1, E('chkform') + 0.2, 0.3, 0.4), hlRebar = win(t, S('chkrebar') + 0.1, E('redx'), 0.3, 0.4), hlBolt = win(t, S('chkbolts') + 0.1, E('chkbolts') + 0.2, 0.3, 0.4);
    const spacerFix = ramp(t, S('redx') + D('redx') * 0.62, S('redx') + D('redx') * 0.78, 'outBack');

    // ---------- chapter 6: pour + vibration
    const L1 = ramp(t, S('pour') + 0.3, S('pour') + D('pour') * 0.5, 'linear'), L2 = ramp(t, S('pour') + D('pour') * 0.55, E('air'), 'linear');
    const L3 = ramp(t, S('bubbles') + 0.2, E('bubbles') + 0.4, 'linear');
    const realFill = 0.24 * L1 + 0.22 * L2 + 0.24 * L3;
    const pouring = (L1 > 0 && L1 < 1) || (L2 > 0 && L2 < 1) || (L3 > 0 && L3 < 1);
    const boomOut = ramp(t, S('pump') + 0.2, S('pump') + 2.6) * (1 - ramp(t, S('term6') + 0.3, S('react') + 2.4));
    const pokerOn = win(t, S('poker') + 0.2, E('bubbles') + 0.5, 0.3, 0.3);

    // ---------- chapter 7: curing
    const cureCol = ramp(t, S('react'), E('term8'));
    const crackP = t < S('cover') ? ramp(t, S('crack') + 0.4, E('crack')) : 1 - ramp(t, S('cover'), S('cover') + 0.6);
    const sun = win(t, S('crack'), S('cover') + 0.8, 0.6, 0.6);
    const sheetIn = ramp(t, S('cover') + 0.6, S('cover') + 1.4, 'out'), blanketIn = ramp(t, S('cover') + 1.4, S('cover') + 2.4, 'out');
    const sensorIn = ramp(t, S('cover') + 2.4, S('cover') + 3.0, 'outBack');

    // ---------- chapter 8: stripping + column + backfill
    const rew8 = ramp(t, S('wait'), S('wait') + 0.6);
    const early = t < S('wait') ? 1 : 1 - rew8;
    const earlyLift = ramp(t, S('early') + 0.05, S('early') + 0.6) * early;
    const earlyPanel = ramp(t, S('early') + 0.4, S('early') + 1.2, 'in') * early;
    const notch = ramp(t, S('early') + 1.1, E('early') - 0.2) * early;
    const days = ramp(t, S('wait') + 0.6, E('wait') + 0.1, 'linear');
    const coverOff = ramp(t, S('strip') + 0.05, S('strip') + 0.8, 'in');
    const tieOut = ramp(t, S('strip') + 0.5, S('strip') + 1.1);
    const tplOut = ramp(t, S('strip') + 0.9, S('strip') + 1.7, 'in');
    const panOut = (i) => ramp(t, S('strip') + 1.5 + i * 0.4, S('strip') + 2.3 + i * 0.4, 'in');
    const colDown = ramp(t, S('column') + 0.2, S('column') + D('column') * 0.45, 'out');
    const nutSpin = ramp(t, S('column') + D('column') * 0.5, S('column') + D('column') * 0.72);
    const groutP = ramp(t, S('column') + D('column') * 0.7, E('column'));
    const hookOff = ramp(t, E('column'), E('column') + 1.5);
    const fillP = ramp(t, S('backfill') + 0.3, E('backfill') + 1.2, 'linear');
    const outro = ramp(t, S('outro1'), S('outro1') + 4);
    const craneIn = ramp(t, S('strip'), S('strip') + 2.5);

    // ================================================================ ground layers
    subBase.visible = sbH > 0.003;
    subBase.scale.y = Math.max(0.001, sbH); subBase.position.y = YP + sbH / 2;
    puddles.forEach((p) => (p.visible = sbH < 0.02));
    // stone bumps: loose until the compactor has passed
    const curC = sb2 > 0 ? c2 : c1;
    const lanes = 5;
    const compactedAt = (x, z) => { const lane = clamp(Math.floor((z + PF) / (PF + ZC) * lanes), 0, lanes - 1), u = (x + PF) / (2 * PF); return (lane + (lane % 2 ? 1 - u : u)) / lanes; };
    bumps.begin();
    if (sbH > 0.01) {
      for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
        const k = i * NB + j, x = -PF + (i + 0.5 + (rand(k, 1) - 0.5) * 0.8) * (2 * PF / NB), z = -PF + (j + 0.5 + (rand(k, 2) - 0.5) * 0.8) * ((PF + ZC) / NB);
        if (z > ZC - 0.08) continue;
        const done = intro ? 1 : (curC > compactedAt(x, z) ? 1 : 0);
        const s = (0.7 + rand(k, 3) * 0.7) * (1 - 0.6 * done);
        bumps.push(x, fy - 0.02 + 0.03 * s, z, s, rand(k, 4) * 3, rand(k, 5) * 3);
      }
    }
    bumps.end();
    // naive footing halves
    const nv = naiveIn > 0.001 && naiveOut < 0.999 && !intro;
    naiveL.visible = naiveR.visible = nv;
    if (nv) {
      const dropY = (1 - naiveIn) * 3 + naiveOut * 8;
      naiveL.position.set(-HW / 2 - 0.04 * naiveSink, YP + FH / 2 + dropY - 0.32 * naiveSink, 0); naiveL.rotation.set(0, 0, 0.13 * naiveSink);
      naiveR.position.set(HW / 2 + 0.03 * naiveSink, YP + FH / 2 + dropY - 0.1 * naiveSink, 0); naiveR.rotation.set(0, 0, -0.05 * naiveSink);
    }

    // ================================================================ formwork
    const formOff = exOff(1);
    const formVisIntro = exVis(1);
    let formAway = 0;
    sides.forEach((s, i) => {
      const inP = intro ? 1 : panIn(i);
      let away = t > S('strip') ? panOut(i) : 0;
      if (i === 0 && t > S('early') && t < S('strip')) away = Math.max(away, earlyPanel * 0.5);
      formAway = Math.max(formAway, away);
      const vis = intro ? formVisIntro : inP > 0.001 && away < 0.999;
      s.piv.visible = vis;
      if (!vis) return;
      const out = [Math.sin(s.yaw), 0, Math.cos(s.yaw)];
      s.piv.position.set(s.pos[0] + out[0] * 1.6 * away, s.pos[1] + (1 - inP) * 2.2 + 2.0 * away * away + formOff, s.pos[2] + out[2] * 1.6 * away);
      s.piv.rotation.x = 0;
      s.piv.rotation.set(i === 0 ? -(0.06 * bulge + 0.95 * burst) : 0, s.yaw, 0, 'YXZ');
      const w = intro ? 0 : walP, b = intro ? 0 : brP;
      s.walers.forEach((m) => { m.visible = w > 0.01; m.scale.set(Math.max(0.01, w), 1, 1); });
      s.braces.forEach(([br, st]) => { br.visible = st.visible = b > 0.01; br.scale.x = br.scale.z = Math.max(0.01, b); st.scale.y = Math.max(0.01, b); });
    });
    ties.forEach((m) => { const v = !intro && tieP > 0.01 && tieOut < 0.99; m.visible = v; if (v) { m.scale.x = m.scale.z = tieP; m.position.y = (m.userData.y0 ??= m.position.y) + tieOut * 1.5; } });
    ply.roughness = lerp(0.8, 0.35, gloss);
    oilMist.begin();
    if (oil > 0) {
      for (let i = 0; i < 160; i++) {
        const side = i % 4, u = fract(t * 1.4 + rand(i, 1)), along = (fract(t * 0.25 + rand(i, 2)) - 0.5) * 2.6;
        const d = HW - 0.15 - 0.35 * (1 - u), y = YS + 0.2 + rand(i, 3) * 0.55;
        const [x, z] = side === 0 ? [along, d] : side === 1 ? [d, along] : side === 2 ? [along, -d] : [-d, along];
        oilMist.push(x, y, z, oil * (1 - u) * 1.2);
      }
    }
    oilMist.end();

    // ================================================================ concrete
    let concH = 0, notchK = 0, concColor = '#8e8a82', concOff = 0, concVis = false;
    if (intro) { concVis = exVis(4); concH = FH; concOff = exOff(4); concColor = '#bdb8ad'; }
    else if (t < S('tension')) { concH = FH * gFill * (1 - 0.55 * spillP); concVis = concH > 0.01; }
    else if (t < S('pump')) { concH = FH * missFill; concVis = concH > 0.01; }
    else { concH = Math.min(FH, realFill); concVis = concH > 0.005; notchK = notch; concColor = mixHex('#8e8a82', '#c2bdb2', cureCol); }
    concrete.visible = concVis;
    if (concVis) { concrete.set(concShape(Math.max(0.01, concH), notchK)); concrete.position.y = concOff; conc.color.set(concColor); conc.roughness = lerp(0.35, 0.85, cureCol); }
    const surfY = YS + concH;
    spill.visible = spillP > 0.01 && t < S('tension');
    if (spill.visible) { const L = 1.9 * spillP; spill.scale.set(1, 1, L); spill.position.set(0, YS + 0.025, HW + 0.06 + L / 2); }
    blobs.begin();
    if (spill.visible) {
      for (let i = 0; i < 160; i++) {
        const u = fract(t * 0.6 + rand(i, 1)), L = 1.9 * spillP;
        blobs.push((rand(i, 2) - 0.5) * 2.4, YS + 0.05 + 0.08 * (1 - u) * rand(i, 3), HW + 0.08 + u * L, 0.8 + rand(i, 4) * 0.8);
      }
    }
    blobs.end();
    const pVis = win(t, S('liquid') + 0.9, S('burst') + 1.1, 0.4, 0.4);
    pArrows.forEach((a, i) => {
      const y = YS + 0.08 + i * 0.13, depth = Math.max(0, surfY - y), app = ramp(t, S('liquid') + D('liquid') * 0.5 + (4 - i) * 0.12, S('liquid') + D('liquid') * 0.5 + 0.4 + (4 - i) * 0.12);
      a.set([-0.5, y, HW + 0.12 + 0.6 * burst], [0, 0, 1], 0.2 + depth * 2.2, pVis * app);
    });

    // ================================================================ reinforcement
    const rbVisIntro = exVis(2);
    const rebarVis = intro ? rbVisIntro : meshIn > 0.001;
    const rebOff = exOff(2);
    rebarBot.visible = rebarVis;
    const botY = intro ? 0.082 : lerp(0.022, 0.082, lift);
    rebarBot.position.y = YS + BR + botY - BR + (intro ? rebOff : (1 - meshIn) * 2.5);
    const topVis = intro ? rbVisIntro : topIn > 0.001;
    rebarTop.visible = topVis;
    rebarTop.position.y = YS + 0.082 + BR + CHAIR + (intro ? rebOff : (1 - topIn) * 2.0);
    spacers.forEach((s, i) => {
      let k = intro ? 1 : ramp(t, S('spacers') + 0.2 + i * 0.04, S('spacers') + 0.6 + i * 0.04, 'outBack');
      if (i === MISSING && !intro) k = spacerFix;
      s.visible = (intro ? rbVisIntro : true) && k > 0.01;
      s.scale.setScalar(Math.max(0.01, k));
      s.position.y = YS + 0.03 + (intro ? rebOff : 0);
    });
    const missV = win(t, S('redx') + 0.2, S('redx') + D('redx') * 0.75, 0.2, 0.3);
    missRing.visible = missV > 0.01;
    missRing.position.set(1.2, YS + 0.03, 1.05); missRing.scale.setScalar((0.8 + 0.25 * Math.sin(t * 9)) * missV);

    // ================================================================ cast-in items
    const castOff = exOff(3);
    let anyBolt = false;
    bolts.forEach((g, i) => {
      const k = intro ? 1 : boltIn(i);
      const vis = (intro ? exVis(3) : k > 0.001);
      g.visible = vis; if (!vis) return; anyBolt = true;
      const [x, z] = boltPts[i];
      const dx = (rand(i, 61) - 0.5) * 0.16 * drift, dz = (rand(i, 62) - 0.5) * 0.16 * drift;
      g.position.set(x + dx, BOLT_BOT + (1 - k) * 1.8 + castOff, z + dz);
      g.rotation.set((rand(i, 63) - 0.5) * 0.35 * drift, 0, (rand(i, 64) - 0.5) * 0.35 * drift);
      g.children[2].visible = intro || tplIn > 0.5;   // template nut
    });
    castG.visible = true;
    const tplK = intro ? 1 : tplIn;
    tplG.visible = (intro ? exVis(3) : tplK > 0.01) && tplOut < 0.999;
    tplG.position.y = (intro ? castOff : (1 - tplK) * 1.5) + tplOut * 3;
    gridLines.forEach((g) => (g.visible = !intro && t > S('template') + 1.4 && sbH > 0.2));
    gridLines.forEach((g) => (g.scale.y = 1));
    const colAlign = colDown > 0 && t > S('column');
    const nutsVis = t > S('strip') + 2.4;
    levelNuts.forEach((n) => (n.visible = nutsVis));
    topNuts.forEach((n, i) => { n.visible = colAlign && colDown > 0.98; n.rotation.y = nutSpin * 12 + i; n.position.y = COLY + 0.05 + 0.06 * (1 - nutSpin); });
    groutPad.visible = groutP > 0.01;
    groutPad.scale.y = 0.06 * Math.max(0.01, groutP); groutPad.position.set(0, YF + 0.03 * groutP, 0);
    // surveying
    station.visible = stationBeam.visible = surveying > 0.01;
    station.position.set(-2.9, fy, 3.05);
    if (station.visible) stick(stationBeam, [-2.9, fy + 1.38, 3.05], [-0.3, FT + 0.07, 0.3]).scale.x = stationBeam.scale.z = surveying;
    const laserOn = win(t, S('level') + 0.1, S('box') + 0.3, 0.3, 0.3);
    laser.visible = laserBeam.visible = laserOn > 0.01;
    laser.position.set(-2.9, fy, -2.6);
    if (laserOn > 0.01) { const a = t * 5; stick(laserBeam, [-2.9, fy + 1.38, -2.6], [-2.9 + Math.cos(a) * 3.2, fy + 1.38, -2.6 + Math.abs(Math.sin(a)) * 3.2]); }

    // ================================================================ column
    let colVis = false;
    if (!intro && t > S('carry') && t < S('stop') && (colPrev > 0.001 || colMiss > 0.001)) {
      colVis = true;
      const yPrev = lerp(9, 1.0, Math.max(0, colPrev)), yMiss = lerp(8, BOLT_TOP + 0.03, colMiss);
      const y = colMiss > 0.001 ? yMiss : yPrev;
      colG.position.set(0.04 * colMiss + Math.sin(t * 2.2) * 0.03 * colMiss, y, -0.03 * colMiss);
      colG.rotation.set(0.05 * colMiss * Math.sin(t * 1.7), 0, 0.06 * colMiss);
    } else if (t > S('column')) {
      colVis = true;
      colG.position.set(0, lerp(9, COLY, colDown), 0); colG.rotation.set(0, 0, 0);
    }
    colG.visible = colVis;
    const colTop = colG.position.y + COLH + 0.25;
    const showCable = colVis && hookOff < 0.999;
    cable.visible = showCable;
    if (showCable) { const tipY = t > S('strip') ? CRANE_TIP[1] : 16; stick(cable, [colG.position.x, colTop + hookOff * 6, colG.position.z], [colG.position.x, tipY, colG.position.z]); }

    // ================================================================ curing
    const cracksOn = crackP > 0.01;
    cracks.count = 0;
    if (cracksOn) {
      const o = new THREE.Object3D(); let n = 0;
      for (const sg of crackSegs) {
        if (sg.s > crackP * 7) continue;
        o.position.set(sg.x, surfY + 0.004, sg.z); o.rotation.set(0, -sg.ang, 0); o.scale.set(sg.len, 0.006, 0.016);
        o.updateMatrix(); cracks.setMatrixAt(n++, o.matrix);
      }
      cracks.count = n; cracks.instanceMatrix.needsUpdate = true;
    }
    wind.begin();
    if (sun > 0.01) for (let i = 0; i < 70; i++) {
      const x = -4 + fract(t * 0.55 + rand(i, 71)) * 8, y = surfY + 0.1 + rand(i, 72) * 0.9, z = -2 + rand(i, 73) * 4.5;
      wind.push(x, y, z, sun);
    }
    wind.end();
    const shtVis = sheetIn > 0.01 && coverOff < 0.999 && !(earlyLift > 0.5);
    sheet.visible = shtVis;
    sheet.position.set(0, YF + 0.012 + (1 - sheetIn) * 1.2 + coverOff * 4 + earlyLift * 3, 0);
    blanketG.visible = blanketIn > 0.01 && coverOff < 0.999 && earlyLift < 0.999;
    blanketG.position.set(0, FT + 0.17 + (1 - blanketIn) * 1.6 + coverOff * 5 + earlyLift * 5, 0);
    sensor.visible = sensorIn > 0.01 && t < S('strip') + 1.5;
    sensor.position.set(-HW - 0.35, FT + 0.12, HW - 0.4); sensor.scale.setScalar(Math.max(0.01, sensorIn));

    // vibration
    let pk = null;
    bubbles.begin();
    ripples.forEach((r) => (r.visible = false));
    if (pokerOn > 0.01) {
      const pts = [[-0.95, 0.95], [0, 0.95], [0.95, 0.95], [0.95, 0], [0.95, -0.95], [0, -0.95], [-0.95, -0.95], [-0.95, 0]];
      const per = 1.7, tt = t - (S('poker') + 0.2), idx = Math.floor(Math.max(0, tt) / per) % pts.length, ph = fract(Math.max(0, tt) / per);
      const down = ramp(ph, 0, 0.25), up = ramp(ph, 0.55, 1.0, 'linear');
      const depth = (concH * 0.9 + 0.05) * (down - up * 0.95);
      pk = { x: pts[idx][0], z: pts[idx][1], tip: surfY - depth, inside: down - up };
      for (let r = 0; r < 3; r++) {
        const u = fract(t * 1.6 + r / 3), m = ripples[r];
        m.visible = pk.inside > 0.2; m.position.set(pk.x, surfY + 0.006, pk.z); m.scale.setScalar(0.05 + u * 0.45); m.material.opacity = 0.55 * (1 - u) * pokerOn;
      }
      const amt = clamp(pk.inside * 1.5) * (t > S('bubbles') ? 1.5 : 1);
      for (let i = 0; i < 160 * Math.min(1, amt); i++) {
        const u = fract(t * 1.8 + rand(i, 81)), a = rand(i, 82) * 6.28, rr = 0.08 + rand(i, 83) * 0.45;
        bubbles.push(pk.x + Math.cos(a) * rr, surfY + 0.01, pk.z + Math.sin(a) * rr, Math.sin(Math.PI * u) * (0.6 + rand(i, 84)));
      }
    }
    bubbles.end();

    // early stripping chunks
    chunks.begin();
    if (notch > 0.01 && t < S('wait') + 0.6) {
      for (let i = 0; i < 30; i++) {
        const t0 = rand(i, 91) * 0.6, a = Math.max(0, notch - t0) * 2.6;
        if (a <= 0) continue;
        const x = (rand(i, 92) - 0.5) * 2.8, y = Math.max(YS + 0.05, YF - 0.05 + 0.4 * a - 2.6 * a * a), z = HW + 0.05 + a * (0.4 + rand(i, 93) * 0.5);
        chunks.push(x, y, z, (0.7 + rand(i, 94) * 0.8) * early, a * 4, a * 3);
      }
    }
    chunks.end();

    // backfill
    const fTop = lerp(YS, YF - 0.12, fillP);
    backfill.visible = fillP > 0.005;
    if (backfill.visible) { const half = PF + 0.35 + (fTop - YP); backfill.scale.set(2 * half, fTop - YS, ZC + half); backfill.position.set(0, (fTop + YS) / 2, (ZC - half) / 2); }

    // ================================================================ machines
    // excavator
    const exIn = ramp(t, S('real') + 0.3, S('pit') + 0.2), exOut = ramp(t, S('level') + 0.3, E('term1') + 1.2), exBack = ramp(t, S('column') + D('column') * 0.45, S('backfill') + 0.2);
    const EXX = lerp(-20, -8.2, exIn * (1 - exOut) + exBack);
    exc.visible = EXX > -19.8;
    exc.position.set(EXX, 0, -0.6);
    let wr = [2.6, 1.0], a3 = -2.3, hyaw = 0;
    const poses = { dig: [[5.4, -1.95], -1.9], lift: [[3.4, 3.0], -0.7], rest: [[2.6, 1.0], -2.3], dump: [[5.6, 0.9], -0.5] };
    const blend = (p, k) => { wr = [lerp(wr[0], p[0][0], k), lerp(wr[1], p[0][1], k)]; a3 = lerp(a3, p[1], k); };
    if (t < S('naive1')) { wr = poses.dig[0].slice(); a3 = poses.dig[1]; blend(poses.lift, ramp(t, S('pit') + 0.4, S('pit') + 2.0)); blend(poses.rest, ramp(t, S('pit') + 2.0, E('pit') + 0.4)); }
    const dumpWin = (a, b, tt) => Math.max(win(tt, a, b, 0.5, 0.5), 0);
    const dmp1 = dumpWin(S('stone') + 0.4, S('stone') + 2.0, t), dmp2 = dumpWin(S('stone') + D('stone') * 0.48, S('stone') + D('stone') * 0.8, t);
    const dmpS = dumpWin(S('backfill') + 0.1, E('backfill') + 1.4, t);
    const dmp = Math.max(dmp1, dmp2, dmpS);
    if (dmp > 0) { blend(poses.dump, dmp); a3 = lerp(a3, -1.9, clamp(dmp * 1.6 - 0.6)); hyaw = Math.sin(t * 1.3) * 0.35 * dmp; }
    house.rotation.y = hyaw;
    {
      const P = EXP, [L1, L2, L3] = EXL, dx = wr[0] - P[0], dy = wr[1] - P[1];
      const d = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.01);
      const a1 = Math.atan2(dy, dx) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const J = [P[0] + L1 * Math.cos(a1), P[1] + L1 * Math.sin(a1)];
      const a2 = Math.atan2(wr[1] - J[1], wr[0] - J[0]);
      const tip = [wr[0] + L3 * Math.cos(a3), wr[1] + L3 * Math.sin(a3)];
      [[P, J], [J, wr], [wr, tip]].forEach(([a, b], i) => { const m = excSeg[i]; stick(m, [a[0], a[1], 0], [b[0], b[1], 0]); });
      // world position of the bucket (house yaw around the excavator centre)
      const c = Math.cos(hyaw), s = Math.sin(hyaw), bx = (wr[0] + tip[0]) / 2;
      exc.bucket = [EXX + bx * c, 0.75 + (wr[1] + tip[1]) / 2, -0.6 - bx * s];
    }
    stoneStream.begin(); soilStream.begin();
    const streamFrom = (ps, amt, floorY, salt) => {
      for (let i = 0; i < 220 * amt; i++) {
        const life = 0.7, a = fract(t / life + rand(i, salt)) * life;
        const x = exc.bucket[0] + (rand(i, salt + 1) - 0.3) * 0.9 + a * 1.2, z = exc.bucket[2] + (rand(i, salt + 2) - 0.5) * 1.0;
        const y = exc.bucket[1] - 0.2 - 4.9 * a * a * 1.6;
        if (y < floorY) continue;
        ps.push(clamp(x, -PF + 0.1, PF - 0.1), y, clamp(z, -PF + 0.1, ZC - 0.15), 0.8 + rand(i, salt + 3) * 0.6, a * 5, a * 3);
      }
    };
    if (dmp1 + dmp2 > 0.3) streamFrom(stoneStream, clamp((dmp1 + dmp2) * 1.4 - 0.5), fy, 100);
    if (dmpS > 0.3) streamFrom(soilStream, clamp(dmpS * 1.4 - 0.5), fTop, 120);
    stoneStream.end(); soilStream.end();

    // pump truck + boom
    const TX = lerp(24, 1, ramp(t, S('stop') + 0.4, S('chkform') + 1.2)) + 25 * ramp(t, S('cover') + 0.4, E('term7') + 1.6, 'in');
    const outR = ramp(t, S('chkform') + 1.2, S('chkform') + 2.6) * (1 - ramp(t, S('react') + 2.3, S('crack') + 0.4));
    pump.visible = TX < 23.8;
    pump.position.set(TX, 0, -8.5);
    outriggers.forEach((o) => {
      const ext = 1.15 + 1.6 * outR;
      o.children[0].position.set(o.x, 1.0, o.s * ext / 2); o.children[0].scale.z = ext;
      o.foot.position.set(o.x, 0.03, o.s * ext); stick(o.leg, [o.x, 1.0, o.s * ext], [o.x, 0.06, o.s * ext]);
    });
    let hoseEnd = null;
    boom.forEach((b) => (b.visible = pump.visible));
    hose.visible = false;
    if (pump.visible) {
      const P0 = [TX - 2, 2.55, -8.5];
      const hx = 0.75 * Math.sin(t * 0.8), hz = 0.65 * Math.sin(t * 0.53 + 1);
      const he = [hx, Math.max(surfY, YS) + 0.55, hz], top = [he[0], he[1] + 1.25, he[2]];
      const dx = top[0] - P0[0], dz = top[2] - P0[2], yawT = Math.atan2(-dz, dx), r = Math.hypot(dx, dz);
      const A3 = -1.25, J3 = [r - PB[2] * Math.cos(A3), top[1] - PB[2] * Math.sin(A3)];
      const d = Math.min(Math.hypot(J3[0], J3[1] - P0[1]), PB[0] + PB[1] - 0.01);
      const sa1 = Math.atan2(J3[1] - P0[1], J3[0]) + Math.acos(clamp((PB[0] ** 2 + d * d - PB[1] ** 2) / (2 * PB[0] * d), -1, 1));
      const J2 = [PB[0] * Math.cos(sa1), P0[1] + PB[0] * Math.sin(sa1)];
      const sa2 = Math.atan2(J3[1] - J2[1], J3[0] - J2[0]);
      const k = boomOut, yaw = lerp(0, yawT, k);
      const ang = [lerp(0.06, sa1, k), lerp(Math.PI - 0.08, sa2, k), lerp(0.1, A3, k)];
      let cx = 0, cy = P0[1];
      const fx = Math.cos(yaw), fz = -Math.sin(yaw);
      ang.forEach((a, i) => {
        const nx = cx + PB[i] * Math.cos(a), ny = cy + PB[i] * Math.sin(a);
        boom[i].position.set(P0[0] + fx * (cx + nx) / 2, (cy + ny) / 2, P0[2] + fz * (cx + nx) / 2);
        boom[i].rotation.set(0, yaw, a);
        cx = nx; cy = ny;
      });
      const tip = [P0[0] + fx * cx, cy, P0[2] + fz * cx];
      hose.visible = boomOut > 0.3;
      hoseEnd = [tip[0], tip[1] - 1.25, tip[2]];
      stick(hose, tip, hoseEnd);
    }
    concStream.begin();
    if (hoseEnd && pouring && boomOut > 0.95) {
      for (let i = 0; i < 160; i++) {
        const u = fract(t * 2.2 + rand(i, 41)), y = hoseEnd[1] - u * (hoseEnd[1] - surfY);
        concStream.push(hoseEnd[0] + (rand(i, 42) - 0.5) * 0.12 * (1 + u), y, hoseEnd[2] + (rand(i, 43) - 0.5) * 0.12 * (1 + u), 1.0 + u * 0.4);
      }
    }
    concStream.end();
    // mixer
    const MX = lerp(-30, -10, ramp(t, S('chkbolts'), S('pump') + 0.4)) - 22 * ramp(t, S('cover') + 0.4, E('term7') + 2.0, 'in');
    mixer.visible = MX > -29.5;
    mixer.position.set(MX, 0, -8.5); mixer.rotation.y = Math.PI;
    drum.rotation.x = t * 1.6;
    // crane
    crane.visible = craneIn > 0.001 && t > S('strip');
    const CX = lerp(26, 9.5, craneIn);
    crane.position.set(CX, 0, -4.5);
    craneBoom.visible = crane.visible;
    if (crane.visible) { const base = [CX - 0.4, 2.6, -4.5]; const tip = [lerp(CX - 6, CRANE_TIP[0], craneIn), lerp(6, CRANE_TIP[1], craneIn), lerp(-4.5, CRANE_TIP[2], craneIn)]; stick(craneBoom, base, tip); }

    // ================================================================ people
    const fyW = Math.max(fy, backfill.visible ? fTop : -9);
    const showW = !intro && t > S('pit') - 0.5;
    [W1, W2, W3].forEach((w) => (w.visible = showW));
    const st = (tk, x, z, yaw = Math.PI, move) => ({ t: tk, x, z, yaw, move });
    // W1: compactor operator -> form -> rebar -> spacer fix -> vibrator -> stripping -> column
    const compK = sb2 > 0 ? c2 : c1, lane = Math.min(lanes - 1, Math.floor(compK * lanes)), lu = compK * lanes - lane;
    const compX = -PF + 0.5 + (lane % 2 ? 1 - lu : lu) * (2 * PF - 1), compZ = -PF + (lane + 0.5) * (PF + ZC) / lanes;
    const compacting = (c1 > 0 && c1 < 1 && sb2 === 0) || (c2 > 0 && c2 < 1);
    let w1 = wpath(t, [st(0, -2.4, 2.8, 0.6), st(S('stone') + 1.9, -PF + 0.5, -PF + 0.7, Math.PI / 2, 1.0), st(S('level') + 1.2, -2.0, 2.9, Math.PI * 0.8),
      st(S('box') + 0.8, -2.2, 2.9, Math.PI * 0.8), st(S('burst') + 0.6, -1.6, 3.1, Math.PI * 0.9, 0.6), st(S('brace') + 1.2, -2.4, 2.9, Math.PI * 0.85),
      st(S('steel') + 1.8, -0.4, 2.15, Math.PI), st(S('carry') + 0.8, -2.0, 3.0, Math.PI * 0.85), st(S('redx') + 0.9, 1.35, 2.05, Math.PI, 1.2), st(S('chkbolts') + 0.5, 2.6, 3.0, Math.PI * 1.2),
      st(S('poker') + 0.2, -0.3, 2.1, Math.PI), st(E('bubbles') + 1.0, -2.7, 0.2, Math.PI / 2, 2.0), st(S('strip') + 1.6, -1.9, 2.4, Math.PI * 0.8), st(S('column') + 0.5, -0.9, 1.0, Math.PI * 0.7), st(S('outro1') + 0.5, -2.2, 2.6, Math.PI * 0.9)]);
    if (compacting) w1 = { x: compX - (lane % 2 ? -0.75 : 0.75), z: compZ, yaw: lane % 2 ? -Math.PI / 2 : Math.PI / 2, walk: 0.6 };
    const crouch1 = Math.max(win(t, S('steel') + 2.0, S('spacers') + 1.6, 0.4, 0.4), win(t, S('redx') + 1.0, S('redx') + D('redx') * 0.85, 0.3, 0.3), win(t, S('brace') + 1.6, E('brace'), 0.3, 0.3));
    W1.pose({ ...w1, y: fyW, crouch: crouch1, arms: Math.max(crouch1 * 0.8, compacting ? 0.9 : 0, pokerOn * 0.7, win(t, S('column') + 1, E('column'), 0.4, 0.4) * 1.6), tt: t });
    // W2: laser staff -> forms -> oil -> rebar -> hose -> column
    let w2 = wpath(t, [st(0, 2.6, 2.9, Math.PI * 1.1), st(S('box') + 0.8, 2.6, -0.2, -Math.PI / 2), st(S('brace') + D('brace') * 0.55, 0, 0.5, Math.PI, 1.6),
      st(S('steel') + 0.4, 1.8, 2.8, Math.PI * 1.1, 1.4), st(S('steel') + 1.8, 0.75, 2.15, Math.PI), st(S('carry') + 0.8, 2.3, 3.0, Math.PI * 1.15),
      st(S('template') + 0.8, -0.9, 2.15, Math.PI), st(S('stop') + 1, 2.0, 3.1, Math.PI * 1.15), st(S('pour'), 0.6, 2.15, Math.PI), st(E('bubbles') + 1.0, 2.7, -0.5, -Math.PI / 2, 2.0),
      st(S('strip') + 1.8, 2.0, 2.4, Math.PI * 1.2), st(S('column') + 0.5, 0.9, 1.0, Math.PI * 1.3), st(S('outro1') + 0.5, 2.3, 2.6, Math.PI * 1.1)]);
    if (t > S('pour') && t < E('bubbles') && hoseEnd) w2 = { ...w2, x: lerp(w2.x, clamp(hoseEnd[0] + 0.35, -1.2, 1.4), ramp(t, S('pour'), S('pour') + 0.8)) };
    const crouch2 = Math.max(win(t, S('steel') + 2.0, S('spacers') + 1.6, 0.4, 0.4), win(t, S('template') + 1.0, E('template'), 0.4, 0.4));
    const sprayOn = oil > 0.05;
    W2.pose({ ...w2, y: fyW, crouch: crouch2, arms: Math.max(crouch2 * 0.8, sprayOn ? 0.9 : 0, (t > S('pour') && t < E('bubbles')) ? 1.5 : 0, win(t, S('column') + 1, E('column'), 0.4, 0.4) * 1.6, laserOn * 0.8),
      tool: laserOn > 0.05 ? 'staff' : sprayOn ? 'sprayer' : null, tt: t });
    // W3: site engineer - surveying, inspection, sensor, bolt check
    const w3 = wpath(t, [st(0, -3.0, 1.8, Math.PI * 0.7), st(S('template') + 1.0, -3.15, 2.6, Math.PI * 0.75),
      st(S('chkform') + 0.3, -1.9, 2.9, Math.PI * 0.85, 1.6), st(S('chkrebar') + 0.8, 0.2, 3.0, Math.PI), st(S('redx') + 0.6, -2.2, 2.9, Math.PI * 0.8), st(S('chkbolts') + 0.6, -2.0, 3.0, Math.PI * 0.85, 1.4), st(S('sign') + 1.0, -2.6, 1.0, Math.PI / 2, 2.0),
      st(S('cover') + 2.2, -2.6, 1.6, Math.PI * 0.6), st(S('strip') + 2.6, 0.9, 2.3, Math.PI), st(S('column') + 0.4, -2.6, 2.6, Math.PI * 0.8)]);
    const tabletOn = t > S('stop') && t < S('pump') + 0.5 || (t > S('strip') + 2.4 && t < S('column'));
    W3.pose({ ...w3, y: fyW, arms: tabletOn ? 0.75 : 0, tool: tabletOn ? 'tablet' : null, tt: t });
    // plate compactor (follows W1) + poker vibrator rod (held by W1)
    compactor.visible = compacting;
    if (compactor.visible) { compactor.position.set(compX, fy + Math.abs(Math.sin(t * 40)) * 0.02, compZ); compactor.rotation.y = lane % 2 ? Math.PI : 0; }
    poker.visible = pokerHose.visible = !!pk;
    if (pk) {
      stick(poker, [pk.x, pk.tip, pk.z], [pk.x, pk.tip + 0.7, pk.z]);
      const hand = [W1.position.x + Math.sin(W1.rotation.y) * 0.45, fyW + 1.05, W1.position.z + Math.cos(W1.rotation.y) * 0.45];
      stick(pokerHose, [pk.x, pk.tip + 0.7, pk.z], hand);
    }

    // ================================================================ highlights (inspection)
    const hl = (m, k, c = 0xffd23f) => { m.emissive.set(c); m.emissiveIntensity = 0.55 * k; };
    hl(ply, hlForm); hl(wood, hlForm); hl(rebarM, hlRebar); hl(boltM, hlBolt); hl(tplM, hlBolt * 0.8);

    // ================================================================ sky + light
    const night = 0.5 - 0.5 * Math.cos(days * Math.PI * 4);
    lights.dir.intensity = lerp(lerp(2.6, 3.4, sun), 0.25, night);
    lights.hemi.intensity = lerp(1.15, 0.35, night);
    lights.dir.color.set(mixHex(mixHex('#fff3e0', '#ffd9a0', sun), '#ffb27a', outro));
    let sky = [mixHex('#8fc3ea', '#6fb4ef', sun), mixHex('#eaf2f5', '#fff2d6', sun)];
    sky = [mixHex(sky[0], '#0f1a33', night), mixHex(sky[1], '#33425e', night)];
    sky = [mixHex(sky[0], '#f0a066', outro * 0.8), mixHex(sky[1], '#fde6c8', outro * 0.8)];

    // ================================================================ camera
    const wide = [9, 5.5, 13.5], wideT = [0, -0.8, 0];
    const cam = kit.camKeys(t, [
      { t: 0, pos: [8.5, 4.5, 11], target: [0, 1.0, 0] },
      { t: S('layers') + 2, pos: [6, 3.2, 10.5], target: [0, 1.2, 0], move: 5 },
      { t: S('locked') + 2.2, pos: [5.5, 2.5, 9], target: [0, -0.6, 0], move: 2.4 },
      { t: S('real') + 1.8, pos: [10, 6, 14], target: [-1, -0.8, 0], move: 2.0 },
      { t: S('pit') + 2.5, pos: [7, 3.5, 11], target: [-1.5, -1.2, 0] },
      { t: S('naive1') + 2.5, pos: [5, 2.2, 9], target: [0, -1.5, 0] },
      { t: S('stone') + 1.5, pos: [8, 4.8, 11], target: [-1, -1.4, 0] },
      { t: S('level') + 0.8, pos: [5, 2.8, 9], target: [-0.5, -1.0, 0] },
      { t: S('box') + 1.5, pos: [6, 3.0, 9], target: [0, -1.2, 0] },
      { t: S('liquid') + 1.2, pos: [5.5, 1.5, 4.5], target: [-0.3, -1.3, 1.3] },
      { t: S('burst') + 1.0, pos: [3.6, 0.6, 8.0], target: [0, -1.4, 1.8] },
      { t: S('brace') + 1.5, pos: [7, 3.2, 9.5], target: [0, -1.2, 0] },
      { t: S('term2') + 0.5, pos: [6, 3.6, 8.5], target: [0, -1.2, 0] },
      { t: S('steel') + 1.2, pos: [3.2, 3.2, 6.2], target: [0, -1.4, 0.3] },
      { t: S('rust') + 1.2, pos: [2.4, 1.6, 5.6], target: [0.3, -1.45, 0.6] },
      { t: S('spacers') + 1.0, pos: [2.0, 1.2, 5.2], target: [0.3, -1.45, 0.8] },
      { t: S('term3') + 0.5, pos: [4.5, 3.0, 7.5], target: [0, -1.2, 0] },
      { t: S('carry') + 1.4, pos: [8, 3.5, 13], target: [0, 1.2, 0] },
      { t: S('bolts') + 2.0, pos: [2.4, 1.6, 4.6], target: [0, -0.9, 0.2] },
      { t: S('miss') + 2.4, pos: [-2.6, 1.8, 6.5], target: [0, -0.4, 0] },
      { t: S('template') + 1.8, pos: [2.0, 1.4, 4.2], target: [0, -0.8, 0.1] },
      { t: S('template') + D('template') - 0.3, pos: [4.5, 2.8, 7.5], target: [-0.8, -1.1, 0.8] },
      { t: S('stop') + 2.5, pos: wide, target: wideT, move: 2.5 },
      { t: S('chkform') + 1.2, pos: [6, 2.4, 8.2], target: [0, -1.1, 0] },
      { t: S('chkrebar') + 1.2, pos: [3.4, 3.4, 6.4], target: [0, -1.3, 0] },
      { t: S('redx') + 1.0, pos: [-0.5, 4.2, 3.0], target: [1.0, -1.4, 0.6] },
      { t: S('chkbolts') + 1.0, pos: [1.8, 1.6, 4.2], target: [0, -0.75, 0] },
      { t: S('sign') + 1.2, pos: [10, 6.5, 14], target: [0, -0.2, -3], move: 1.8 },
      { t: S('pump') + 2.4, pos: [11, 7.5, 15], target: [-1, 0.5, -3.5], move: 2.4 },
      { t: S('pour') + 1.4, pos: [4.5, 2.2, 7.5], target: [0, -1.1, 0] },
      { t: S('poker') + 1.0, pos: [3.4, 1.8, 6.0], target: [0, -1.2, 0.4] },
      { t: S('bubbles') + 2.0, pos: [2.6, 1.2, 5.0], target: [0, -1.1, 0.3] },
      { t: S('react') + 1.0, pos: [5, 3.2, 8], target: [0, -1.0, 0] },
      { t: S('crack') + 1.0, pos: [-2.5, 3.2, 5.5], target: [0, -0.95, 0] },
      { t: S('cover') + 1.6, pos: [5.5, 3.0, 8.5], target: [0, -1.0, 0] },
      { t: S('early') + 1.0, pos: [3.2, 1.0, 6.0], target: [0, -1.1, 1.2] },
      { t: S('wait') + 1.0, pos: [7.5, 4.5, 11], target: [0, -0.8, 0] },
      { t: S('strip') + 1.5, pos: [6.5, 3.0, 9.5], target: [0, -1.0, 0] },
      { t: S('column') + 1.0, pos: [9, 4.5, 13], target: [0, 1.0, 0] },
      { t: S('column') + D('column') * 0.55, pos: [3.0, 0.8, 5.0], target: [0, -0.7, 0] },
      { t: S('backfill') + 1.0, pos: [8, 4, 12], target: [-1, 0, 0] },
      { t: S('outro1') + 3, pos: [7, 1.5, 9], target: [0, 1.4, 0], move: 3 },
      { t: S('outro2') + 6, pos: [-6, 3.5, 11], target: [0, 1.0, 0], move: 6 },
    ]);
    const shake = 0.35 * win(t, S('locked') + 0.7, S('locked') + 3.2, 0.1, 0.4) * (0.5 + 0.5 * Math.sin(t * 9)) + 0.6 * win(t, E('naive1') - 1.2, E('naive1') + 0.2, 0.1, 0.4)
      + 0.7 * win(t, S('burst') + 1.0, S('burst') + 1.8, 0.1, 0.5) + 0.25 * win(t, S('early') + 1.2, E('early'), 0.1, 0.3) + 0.12 * pokerOn * (pk ? clamp(pk.inside) : 0);

    // ================================================================ close-ups
    let detail = null;
    const dT = win(t, S('tension') + 0.1, E('tension') + 0.4, 0.4, 0.35);
    const dR = win(t, S('rust') + 0.2, E('spacers') - 0.2, 0.4, 0.35);
    const dC = win(t, S('chkform') + 0.1, E('sign') + 0.1, 0.4, 0.35);
    const dH = win(t, S('air') + 0.1, E('honey') + 0.1, 0.4, 0.35);
    const dP = win(t, S('poker') + 0.4, E('bubbles') - 0.3, 0.4, 0.35);
    if (dT > 0) detail = { svg: detailTension(ramp(t, S('tension') + 0.1, E('tension'), 'linear')), p: dT, anchor: [0, YS + 0.2, HW], tag: 'WHY STEEL' };
    if (dR > 0) detail = { svg: detailRust(ramp(t, S('rust') + 0.2, E('spacers') - 0.6, 'linear')), p: dR, anchor: [0.4, YS + 0.08, HW - 0.2], tag: 'BOTTOM BAR, SECTION' };
    if (dC > 0) {
      const s = { f: ramp(t, S('chkform') + D('chkform') * 0.6, E('chkform')), r: ramp(t, S('redx') + D('redx') * 0.8, E('redx')), rx: ramp(t, S('redx') + 0.2, S('redx') + 0.6), b: ramp(t, S('chkbolts') + D('chkbolts') * 0.6, E('chkbolts')), sig: ramp(t, S('sign') + 0.3, E('sign') - 0.3, 'linear') };
      detail = { svg: detailChecklist(s), p: dC, anchor: [0, FT, 0], tag: 'PRE-POUR CHECKLIST' };
    }
    if (dH > 0) detail = { svg: detailHoney(ramp(t, S('air') + 0.1, E('honey') - 0.3, 'linear')), p: dH, anchor: [0, surfY - 0.15, HW], tag: 'INSIDE THE CONCRETE' };
    if (dP > 0) detail = { svg: detailPoker(ramp(t, S('poker') + 0.4, E('bubbles') - 0.6, 'linear')), p: dP, anchor: pk ? [pk.x, surfY, pk.z] : [0, surfY, 0], tag: 'POKER VIBRATOR' };

    // ================================================================ labels
    const lab = (text, pos, a, b) => ({ text, pos, p: win(t, a, b, 0.3, 0.3) });
    const lw = D('layers') / 5.2, LX = 2.4;
    const layerLab = (i, text) => lab(text, [LX + 0.4, (i === 0 ? YS - 0.15 : [0, YS + 0.42, YS + 0.3, YS + 0.6, YS + 0.35][i]) + exOff(i), 0.3], S('layers') + i * lw, S('locked') + 0.4);
    const labels = [
      layerLab(0, '1  GROUND'), layerLab(1, '2  FORMWORK'), layerLab(2, '3  REBAR'), layerLab(3, '4  CAST-IN BOLTS'), layerLab(4, '5  CONCRETE'),
      lab('EXCAVATION BOTTOM', [-1.5, YP + 0.05, ZC], S('pit') + 0.8, S('stone') + 0.3),
      lab('CRUSHED STONE', [-2.2, YP + 0.15, ZC], S('stone') + 2.0, E('term1')),
      lab('PLATE COMPACTOR', [compX, fy + 0.9, compZ], S('stone') + 2.2, S('stone') + D('stone') * 0.5),
      lab('LASER LEVEL', [-2.9, fy + 1.75, -2.6], S('level') + 0.3, E('level') + 0.4),
      lab('BRACE', [1.1, YS + 0.3, HW + 0.8], S('brace') + 1.8, S('term2')),
      lab('FORM TIE', [-1.1, FT + 0.08, 0.6], S('brace') + 2.6, S('term2')),
      lab('FORM OIL', [0.4, YS + 0.5, -1.0], S('brace') + D('brace') * 0.65, E('brace') + 0.3),
      lab('SPACER', [-0.45, YS + 0.05, 1.05], S('spacers') + 0.8, E('term3')),
      lab('PRECAST COLUMN', [0.6, colG.position.y + 2.5, 0], S('carry') + 1.0, S('bolts') + 0.4),
      lab('ANCHOR BOLTS', [0.2, BOLT_TOP + 0.15, 0.2], S('bolts') + 2.2, S('miss') + 0.3),
      lab("SHOES WON'T FIT", [0.4, BOLT_TOP + 0.5, 0.3], S('miss') + 2.4, S('template') + 0.1),
      lab('TEMPLATE', [0.3, FT + 0.2, 0.3], S('template') + 1.8, E('term4')),
      lab('GRID LINES', [2.6, YS + 0.05, 0], S('template') + D('template') * 0.6, E('term4')),
      lab('FORMWORK OK', [-1.0, FT + 0.3, HW], S('chkform') + D('chkform') * 0.7, E('chkform') + 0.4),
      lab('MISSING SPACER', [1.2, YS + 0.45, 1.05], S('redx') + 0.3, S('redx') + D('redx') * 0.7),
      lab('PUMP WAITS', [TX - 1, 3.6, -8.5], S('redx') + 0.6, S('redx') + D('redx') * 0.8),
      lab('PUMP TRUCK', [TX - 1, 4.0, -8.5], S('pump') + 0.3, S('pump') + 2.5),
      lab('MIXER', [MX, 3.6, -8.5], S('pump') + 0.6, S('pump') + 2.8),
      lab('POKER VIBRATOR', pk ? [pk.x, surfY + 0.95, pk.z] : [0, 0, 0], S('poker') + 0.6, S('poker') + 2.8),
      lab('REACTS WITH WATER', [0, YF + 0.35, 0.5], S('react') + 0.8, E('react')),
      lab('PLASTIC', [0.9, YF + 0.05, HW - 0.2], S('cover') + 1.0, S('cover') + 2.0),
      lab('INSULATION', [0, FT + 0.45, 0.6], S('cover') + 2.0, E('term7')),
      lab('TEMP SENSOR', [-HW - 0.35, FT + 0.4, HW - 0.4], S('cover') + 2.8, E('term7') + 0.3),
      lab('TOO EARLY', [0, YF + 0.3, HW + 0.3], S('early') + 1.2, S('wait')),
      lab(`DAY ${1 + Math.min(2, Math.floor(days * 3))}`, [-HW - 0.35, FT + 0.45, HW - 0.4], S('wait') + 0.6, E('wait') - 0.6),
      lab('STRENGTH OK', [-HW - 0.35, FT + 0.45, HW - 0.4], E('wait') - 0.5, S('strip') + 0.7),
      lab('BOLT POSITIONS OK', [0, BOLT_TOP + 0.25, 0], S('strip') + D('strip') * 0.7, E('term8')),
      lab('LEVELING NUTS', [0.5, COLY + 0.1, 0.5], S('column') + 0.2, S('column') + 2.0),
      lab('GROUT', [0.5, YF + 0.05, 0.5], S('column') + D('column') * 0.75, E('column') + 0.6),
      lab('BACKFILL', [-2.4, fTop - 0.1, ZC], S('backfill') + 0.8, S('outro1') + 1),
    ];

    return { camera: kit.drift(cam, t, 0.18), sky, shake, detail, labels };
  }

  // tool meshes referenced in update (declared after helpers for readability)
  const compactor = add(new THREE.Group());
  compactor.add(kit.box(0.6, 0.08, 0.5, darkSteel, [0, 0.04, 0]), kit.box(0.4, 0.3, 0.35, orange, [0, 0.25, 0]));
  compactor.add(stick(rodMesh(0.02, black), [0, 0.3, 0], [-0.75, 0.95, 0]));
  const poker = add(rodMesh(0.035, darkSteel, 10));
  const pokerHose = add(rodMesh(0.02, black, 6));

  return { update };
}
