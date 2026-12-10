// Filigree slab vs hollow-core slab. One job site, two buildings.
// Left (A): a plain office frame on columns + beams; its floor becomes prestressed hollow-core elements lifted in
// by a mobile crane from a stack. Right (B): an odd plan (skewed corner, balcony, a shaft) on columns only; its
// floor becomes a filigree slab: thin plates with lattice girders, props, cast-in services, top steel, topping.
// Coordinates: x across the site (A at -x, B at +x), y up, z toward the viewer.
export default function build({ THREE, kit, scene, T, orient }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';
  kit.lights({ sun: [10, 16, 12], extent: 14 });

  // ---------------------------------------------------------------- dimensions
  const X0 = -9.5, X1 = 9.5, Z0 = -9.8, Z1 = 5.4, BASE = -1.0;
  const SOF = 3.2, HD = 0.27, PT = 0.06, TH = 0.2;     // slab soffit, hollow-core depth, plate, topping
  const PTOP = SOF + PT, TTOP = PTOP + TH;
  const AX = [-6.4, -5.2, -4.0, -2.8, -1.6], ALEN = 6.3;
  const HOLE = [2.4, 3.2, -2.2, -1.4];                  // shaft opening in the filigree slab (x0,x1,z0,z1)
  const COLB = [[1.4, -2.6], [4, -2.6], [6.6, -2.6], [1.4, 0], [4, 0], [6.6, 0], [1.4, 2.6], [4, 2.6], [6.2, 2.2]];

  // ---------------------------------------------------------------- materials
  const conc = kit.mat.concrete, concL = kit.mat.concreteLight;
  const hdM = kit.surface(0xc4c0b8, 'concrete', { scale: 1.4, bump: 0.3 });
  const plateM = kit.surface(0xb7b3ab, 'concrete', { scale: 1.4, bump: 0.3 });
  const wetM = kit.surface(0x8f8b84, 'concrete', { scale: 1.0, bump: 0.15, roughness: 0.5 });
  const topM = kit.surface(0xc9c5bc, 'concrete', { scale: 1.2, bump: 0.25 });
  const timber = kit.surface(0xc9a273, 'concrete', { scale: 2.5, bump: 0.25, roughness: 0.85 });
  const ply = kit.surface(0xd9b36a, 'concrete', { scale: 3, bump: 0.15, roughness: 0.8 });
  const steelM = kit.mat.paint(0x8d969e, { metalness: 0.6, roughness: 0.35 });
  const propM = kit.mat.paint(0xd23c2c, { roughness: 0.5 }), rebarM = kit.mat.paint(0x6b4a35, { roughness: 0.7 });
  const condM = kit.mat.paint(0xff8a1a, { roughness: 0.5 }), boxM = kit.mat.paint(0x3a7bd5, { roughness: 0.5 });

  // ---------------------------------------------------------------- helpers
  const B = (x0, x1, y0, y1, z0, z1, m) => kit.box(x1 - x0, y1 - y0, z1 - z0, m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  const up = new THREE.Vector3(0, 1, 0), cylG = new THREE.CylinderGeometry(1, 1, 1, 8);
  const setTube = (o, a, b, r) => { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    o.position.copy(A).add(Bv).multiplyScalar(0.5); o.scale.set(r, Math.max(1e-3, A.distanceTo(Bv)), r); o.quaternion.setFromUnitVectors(up, Bv.sub(A).normalize()); return o; };
  const tube = (a, b, r, m) => { const o = new THREE.Mesh(cylG, m); o.castShadow = true; return setTube(o, a, b, r); };
  /** Box with a vertex grid that can sag: f(x, z) in world coordinates, bend(k) lowers each vertex by k*f. */
  const bendBox = (x0, x1, y0, y1, z0, z1, mat, f) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, Math.max(1, Math.ceil((x1 - x0) / 0.2)), 1, Math.max(1, Math.ceil((z1 - z0) / 0.2)));
    const p = g.attributes.position, base = p.array.slice(), o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true;
    o.position.set(cx, (y0 + y1) / 2, cz); let last = 0;
    o.bend = (k) => { if (Math.abs(k - last) < 1e-5) return; last = k;
      for (let v = 0; v < p.count; v++) p.setY(v, base[v * 3 + 1] - k * f(base[v * 3] + cx, base[v * 3 + 2] + cz)); p.needsUpdate = true; g.computeVertexNormals(); };
    return o; };
  /** Flat polygon slab (points [x, z]) from y0, h thick; height scales with .scale.z. */
  const poly = (pts, y0, h, mat, holes = []) => { const sh = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
    holes.forEach((hp) => { const pa = new THREE.Path(); hp.forEach(([x, z], i) => (i ? pa.lineTo(x, -z) : pa.moveTo(x, -z))); sh.holes.push(pa); });
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }), mat); o.rotation.x = -Math.PI / 2; o.position.y = y0; o.castShadow = o.receiveShadow = true; return o; };
  const parts = [];
  const add = (o, t, drop = 0.5, parent = scene) => { parent.add(o); parts.push({ o, t, base: o.position.clone(), drop }); return o; };
  const times = (a, b, n) => Array.from({ length: n }, (_, i) => lerp(a, b, n > 1 ? i / (n - 1) : 0));
  const rew = (t, a0, r0, r1) => (t < r0 ? t : t < r1 ? lerp(r0, a0, kit.ease.inOut((t - r0) / (r1 - r0))) : a0);
  const pivotRot = (g, piv, rx, rz, dy = 0) => { g.position.set(0, 0, 0); g.rotation.set(rx, 0, rz); g.updateMatrix();
    const v = new THREE.Vector3(...piv).applyEuler(new THREE.Euler(rx, 0, rz)); g.position.set(piv[0] - v.x, piv[1] - v.y + dy, piv[2] - v.z); };
  const buildIn = (list, t, a, b, h = 0.6) => list.forEach((o, i) => { if (!o.userData.base) o.userData.base = o.position.clone();
    const ti = lerp(a, b, i / Math.max(1, list.length - 1)); o.visible = t >= ti; o.position.copy(o.userData.base); o.position.y += h * (1 - ramp(t, ti, ti + 0.3, 'out')); });
  const ghost = (color, op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false });

  // hollow-core section: 1.19 x 0.27 with six cores, extruded along z
  const hdGeo = (len, centred) => { const sh = new THREE.Shape(); const w = 0.595;
    sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(w, HD); sh.lineTo(-w, HD); sh.closePath();
    for (let i = 0; i < 6; i++) { const h = new THREE.Path(); h.absarc(-0.495 + i * 0.198, HD / 2, 0.075, 0, Math.PI * 2, true); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 10 }); if (centred) g.translate(0, 0, -len / 2); return g; };
  const hdMesh = (geo) => { const o = new THREE.Mesh(geo, hdM); o.castShadow = o.receiveShadow = true; return o; };

  // ================================================================ ground + both building frames
  scene.add(B(X0, X1, BASE, -0.05, Z0, Z1, kit.mat.mud), B(X0 + 0.03, X1 - 0.03, -0.05, 0, Z0 + 0.03, Z1 - 0.03, kit.mat.gravel));
  scene.add(B(-7.4, -0.6, 0, 0.2, -3.6, 3.6, conc), B(0.6, 7.4, 0, 0.2, -3.4, 3.4, conc));
  [-6.75, -4, -1.25].forEach((x) => [-3, 3].forEach((z) => scene.add(B(x - 0.2, x + 0.2, 0.2, 2.75, z - 0.2, z + 0.2, concL))));
  [-3, 3].forEach((z) => scene.add(B(-7, -1, 2.75, SOF, z - 0.25, z + 0.25, concL)));
  COLB.forEach(([x, z]) => scene.add(B(x - 0.18, x + 0.18, 0.2, SOF - 0.025, z - 0.18, z + 0.18, concL)));
  for (let i = 0; i < 3; i++) { const tr = kit.models.tree({ seed: 3 + i * 5, height: 3.4 + rand(i, 2) }); tr.position.set(-8.6 + i * 0.9, 0, 4.4 - i * 0.5); scene.add(tr); }
  { const tr = kit.models.tree({ seed: 40, height: 4 }); tr.position.set(8.7, 0, -8.6); scene.add(tr); }

  // ================================================================ ch1: hollow-core on A (stack, crane, elements)
  const crane = kit.models.mobileCrane(); crane.position.set(-4, 0, -7.6); crane.setOutriggers(1); scene.add(crane);
  [1.6, 6.7].forEach((x) => scene.add(B(x - 0.08, x + 0.08, 0, 0.1, -6.9, -5.5, timber)));
  const geoA = hdGeo(ALEN, true);
  const hdA = AX.map(() => { const o = hdMesh(geoA); scene.add(o); return o; });
  const STACK = (k) => [4.15, 0.1 + (4 - k) * 0.28, -6.2];
  const slings = [0, 1].map(() => { const o = tube([0, 0, 0], [0, 1, 0], 0.015, kit.mat.paint(0x2b2f33)); scene.add(o); return o; });
  // naive cast-in-place on A: props forest, timber, deck, cast slab
  const form = new THREE.Group(); scene.add(form); const formParts = [];
  for (let x = -6.4; x <= -1.55; x += 0.8) for (let z = -2.4; z <= 2.41; z += 0.8) formParts.push(tube([x, 0.2, z], [x, 3.0, z], 0.03, propM));
  for (let z = -2.4; z <= 2.41; z += 0.8) formParts.push(B(-6.9, -1.1, 3.0, 3.12, z - 0.04, z + 0.04, timber));
  formParts.push(B(-6.97, -1.03, 3.12, SOF, -2.72, 2.72, ply));
  formParts.forEach((o) => form.add(o));
  const castA = B(-7, -1, SOF, SOF + HD, -3.15, 3.15, wetM); scene.add(castA);
  // ch4: the sawn element (two halves + the piece cut out)
  const halfGeo = hdGeo(2.7, false);
  const halves = [[-3.15, -2.75, 1], [0.45, 2.75, -1]].map(([z0, pz, s]) => { const g = new THREE.Group(); const m = hdMesh(halfGeo); m.position.set(-4, SOF, z0); g.add(m); scene.add(g); return { g, pz, s }; });
  const cutPiece = hdMesh(hdGeo(0.9, true)); scene.add(cutPiece);
  const holeMark = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.02, 0.9), ghost(0xe0453a, 0.5)); holeMark.position.set(-4, SOF + HD + 0.02, 0); scene.add(holeMark);

  // ================================================================ ch2: naive hollow-core on B
  const n2 = new THREE.Group(); scene.add(n2); const n2list = [];
  [-2.6, 0].forEach((z) => n2list.push(B(1.0, 7.0, 2.75, SOF, z - 0.25, z + 0.25, concL)));
  n2list.push(B(1.0, 6.45, 2.75, SOF, 2.35, 2.85, concL));
  const BX = [1.6, 2.8, 4.0, 5.2, 6.4];
  BX.forEach((x, i) => { if (i === 1) return; const o = hdMesh(hdGeo(5.8, false)); o.position.set(x, SOF, -2.9); n2list.push(o); });
  const balc = hdMesh(hdGeo(5.75, false)); balc.position.set(2.8, SOF, -2.9); n2list.push(balc);
  const tipG = new THREE.Group(); const tipM = hdMesh(hdGeo(1.35, false)); tipM.position.set(2.8, SOF, 2.85); tipG.add(tipM); n2list.push(tipG);
  n2list.forEach((o) => n2.add(o));
  const misfit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.9), ghost(0xe0453a, 0.55)); misfit.position.set(6.4, SOF + HD + 0.02, 2.45); scene.add(misfit);
  const crackSnap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.05), ghost(0x1a1a1a, 0.9)); scene.add(crackSnap);
  // the plan outline the floor must follow
  const planPts = [[1, -3], [7, -3], [7, 2], [6, 3], [5, 3], [5, 4.2], [2, 4.2], [2, 3], [1, 3]];
  const outline = new THREE.Group(); scene.add(outline);
  planPts.forEach((p, i) => { const q = planPts[(i + 1) % planPts.length]; outline.add(tube([p[0], SOF + HD + 0.06, p[1]], [q[0], SOF + HD + 0.06, q[1]], 0.035, kit.mat.paint(0xffd23f, { emissive: 0x5a4a10 }))); });

  // ================================================================ ch2-5: filigree on B
  const fx = (x) => (x < 1.4 || x > 6.6 ? 0 : Math.sin(Math.PI * (x - 1.4) / 2.6) ** 2);
  const fz = (z) => (Math.abs(z) > 2.6 ? 0 : Math.sin(Math.PI * (z + 2.6) / 2.6) ** 2);
  const sagF = (x, z) => fz(z) * (0.35 + 0.65 * fx(x));
  const plateG = new THREE.Group(); scene.add(plateG);
  const [hx0, hx1, hz0, hz1] = HOLE;
  const plates = [
    bendBox(1, hx0, SOF, PTOP, -3, -0.605, plateM, sagF), bendBox(hx1, 7, SOF, PTOP, -3, -0.605, plateM, sagF),
    bendBox(hx0, hx1, SOF, PTOP, -3, hz0, plateM, sagF), bendBox(hx0, hx1, SOF, PTOP, hz1, -0.605, plateM, sagF),
    bendBox(1, 7, SOF, PTOP, -0.595, 1.795, plateM, sagF),
    poly([[1, 1.805], [7, 1.805], [7, 2.0], [6, 3.0], [1, 3.0]], SOF, PT, plateM),
    B(2, 5, SOF, PTOP, 3.005, 4.2, plateM)];
  const plT = [0, 0, 0, 0, 1, 2, 3].map((k, i) => S('plates') + 0.3 + k * 0.7 + (i < 4 ? i * 0.08 : 0));
  plates.forEach((o, i) => add(o, plT[i], 1.2, plateG));
  // lattice girders: top chord + zigzag, stick up 0.13 from each plate
  const girders = new THREE.Group(); plateG.add(girders);
  const girder = (a, b) => { const g = new THREE.Group(); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.2), y0 = PTOP + 0.005, y1 = PTOP + 0.13;
    const at = (k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    g.add(tube([a[0], y1, a[1]], [b[0], y1, b[1]], 0.011, steelM));
    for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 0.5) / n), r = at((i + 1) / n);
      g.add(tube([p[0], y0, p[1]], [q[0], y1, q[1]], 0.006, steelM), tube([q[0], y1, q[1]], [r[0], y0, r[1]], 0.006, steelM)); }
    return g; };
  const gList = [[[1.15, -2.7], [6.85, -2.7], 0], [[1.15, -1.0], [6.85, -1.0], 0], [[1.15, -0.2], [6.85, -0.2], 4], [[1.15, 0.6], [6.85, 0.6], 4], [[1.15, 1.4], [6.85, 1.4], 4],
    [[1.15, 2.2], [6.65, 2.2], 5], [[1.15, 2.75], [6.1, 2.75], 5], [[2.5, 3.1], [2.5, 4.1], 6], [[3.5, 3.1], [3.5, 4.1], 6], [[4.5, 3.1], [4.5, 4.1], 6]];
  const girderObjs = gList.map(([a, b, pi]) => { const g = girder(a, b); girders.add(g); return { g, pi }; });
  // topping (bends with the plates), plus skew and balcony pieces
  const tops = [
    bendBox(1, hx0, PTOP, TTOP, -3, -0.6, topM, sagF), bendBox(hx1, 7, PTOP, TTOP, -3, -0.6, topM, sagF),
    bendBox(hx0, hx1, PTOP, TTOP, -3, hz0, topM, sagF), bendBox(hx0, hx1, PTOP, TTOP, hz1, -0.6, topM, sagF),
    bendBox(1, 7, PTOP, TTOP, -0.6, 1.8, topM, sagF),
    poly([[1, 1.8], [7, 1.8], [7, 2.0], [6, 3.0], [1, 3.0]], PTOP, TH, topM), B(2, 5, PTOP, TTOP, 3.0, 4.2, topM)];
  tops.forEach((o) => { o.userData.y0 = o.position.y; plateG.add(o); });
  // props + timber beams
  const propRows = [2.2, 3.2, 4.8, 5.8], propList = [];
  propRows.forEach((x) => {
    const zEnd = x < 5 ? 4.1 : 2.9;
    propList.push(B(x - 0.04, x + 0.04, 3.04, SOF, -2.9, zEnd, timber));
    [-2.4, -1.2, 0, 1.2, 2.4, 3.6].filter((z) => z < zEnd).forEach((z) => { const g = new THREE.Group(), base = z > 3.4 ? 0 : 0.2;
      g.add(tube([x, base, z], [x, 3.0, z], 0.03, propM), B(x - 0.07, x + 0.07, 3.0, 3.04, z - 0.07, z + 0.07, steelM)); propList.push(g); });
  });
  propList.forEach((o) => scene.add(o));
  // services (ch4): conduits, boxes, sleeves; opening highlight
  const serv = [];
  const run = (pts) => pts.slice(1).forEach((q, i) => serv.push(tube([pts[i][0], PTOP + 0.025, pts[i][1]], [q[0], PTOP + 0.025, q[1]], 0.018, condM)));
  run([[1.6, -0.4], [2.6, -0.4], [3.6, 0.9], [5.4, 0.9], [5.8, 1.6]]); run([[3.6, -0.4], [3.6, -1.8], [4.6, -2.0]]); run([[1.8, 1.0], [1.8, 2.4], [3.0, 2.6]]); run([[5.0, -0.3], [6.2, -1.5], [6.4, -2.5]]);
  [[2.6, -0.4], [5.8, 1.6], [4.6, -2.0], [3.0, 2.6], [6.4, -2.5]].forEach(([x, z]) => serv.push(B(x - 0.05, x + 0.05, PTOP, PTOP + 0.08, z - 0.05, z + 0.05, boxM)));
  [[5.4, -1.6], [2.2, 1.6], [4.6, 2.4]].forEach(([x, z]) => serv.push(tube([x, PTOP, z], [x, TTOP + 0.02, z], 0.055, kit.mat.paint(0x8a9aa8, { roughness: 0.4 }))));
  serv.forEach((o) => plateG.add(o));
  const openMark = new THREE.Mesh(new THREE.BoxGeometry(hx1 - hx0 + 0.1, 0.02, hz1 - hz0 + 0.1), ghost(0xffd23f, 0.45)); openMark.position.set((hx0 + hx1) / 2, SOF - 0.03, (hz0 + hz1) / 2); scene.add(openMark);
  // top reinforcement (ch5): mats over the columns, edge bars, balcony bars
  const rebar = [];
  const yR = TTOP - 0.035;
  COLB.forEach(([x, z]) => { for (let k = -4; k <= 4; k++) { const d = k * 0.17;
    rebar.push(tube([Math.max(1.05, x - 0.75), yR, z + d], [Math.min(6.95 - Math.max(0, z + d - 2) , x + 0.75), yR, z + d], 0.009, rebarM));
    rebar.push(tube([x + d, yR + 0.018, Math.max(-2.95, z - 0.75)], [x + d, yR + 0.018, Math.min(2.95, z + 0.75)], 0.009, rebarM)); } });
  for (let x = 2.15; x <= 4.86; x += 0.18) rebar.push(tube([x, yR + 0.009, 1.7], [x, yR + 0.009, 4.12], 0.009, rebarM));
  [[[1.08, -2.92], [6.92, -2.92]], [[1.08, -2.92], [1.08, 2.92]], [[6.92, -2.92], [6.92, 1.95]], [[6.92, 1.95], [5.97, 2.92]]].forEach(([a, b]) => rebar.push(tube([a[0], yR - 0.03, a[1]], [b[0], yR - 0.03, b[1]], 0.011, rebarM)));
  rebar.forEach((o) => plateG.add(o));
  // cracks over the columns (ch5 naive)
  const crackM = ghost(0x1a1a1a, 0);
  const cracks = new THREE.Group(); scene.add(cracks);
  COLB.forEach(([x, z], i) => { [0, 1, 2].forEach((j) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.9 + 0.3 * rand(i, j), 0.01, 0.03), crackM);
    o.position.set(x, TTOP + 0.012, z); o.rotation.y = j * 1.05 + rand(i, j + 4) * 0.4; cracks.add(o); }); });

  // ---------------------------------------------------------------- people, particles, arrows
  const w1 = kit.models.person({ vest: 0xff7a1a }); scene.add(w1);
  const w2 = kit.models.person({ vest: 0xffd23f }); scene.add(w2);
  const dustM = new THREE.MeshBasicMaterial({ color: 0xd8d4cc });
  const dust = kit.particles(160, { radius: 0.03, material: dustM }); scene.add(dust);
  const arrows = Array.from({ length: 6 }, () => { const a = kit.arrow(0xe0453a, 0.07); scene.add(a); return a; });

  // ---------------------------------------------------------------- crane aiming
  const hxC = crane.position.x - 0.6, hzC = crane.position.z, LB = 10.5;
  const aim = (px, pz) => {
    const want = Math.atan2(-(pz - hzC), px - hxC), d = Math.hypot(px - hxC, pz - hzC);
    let th = want, c = clamp((d - 0.3) / LB, 0.05, 0.98);
    for (let it = 0; it < 3; it++) {
      crane.house.rotation.y = th; crane.setBoom(Math.acos(c), LB);
      const tp = crane.tip(); const got = Math.atan2(-(tp.z - hzC), tp.x - hxC), r = Math.hypot(tp.x - hxC, tp.z - hzC);
      th += want - got; c = clamp(c + (d - r) / LB, 0.05, 0.98);
    }
    crane.house.rotation.y = th; crane.setBoom(Math.acos(c), LB); return crane.tip();
  };

  // ---------------------------------------------------------------- 2D close-ups
  const svgHD = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="120" y="230" width="760" height="230" rx="6" fill="#c4c0b8"/>
      ${Array.from({ length: 6 }, (_, i) => `<ellipse cx="${190 + i * 124}" cy="335" rx="52" ry="70" fill="#f7f5ef" ${kit.fade(p * 3 - 0.3)}/>`).join('')}
      ${Array.from({ length: 7 }, (_, i) => `<circle cx="${130 + i * 124}" cy="430" r="11" fill="#3a3f45" ${kit.fade(p * 3 - 1.0)}/>`).join('')}
      <g font-weight="900"><text x="500" y="190" text-anchor="middle" font-size="30" fill="#2b2b2b" ${kit.fade(p * 3 - 0.3)}>HOLLOW CORES CUT THE WEIGHT</text>
      <text x="500" y="520" text-anchor="middle" font-size="30" fill="#e0453a" ${kit.fade(p * 3 - 1.0)}>PRESTRESSED STRANDS IN THE BOTTOM</text>
      <text x="500" y="600" text-anchor="middle" font-size="26" fill="#2f7d4f" ${kit.fade(p * 3 - 1.7)}>SPANS BEAM TO BEAM, NO PROPS</text></g>`);
  const svgFil = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="100" y="420" width="800" height="50" fill="#b7b3ab"/>
      ${Array.from({ length: 12 }, (_, i) => `<circle cx="${140 + i * 66}" cy="452" r="8" fill="#6b4a35"/>`).join('')}
      <g ${kit.fade(p * 3 - 0.5)}><path d="${Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${180 + i * 80} ${i % 2 ? 300 : 430}`).join(' ')}" stroke="#7d868e" stroke-width="7" fill="none"/>
      <path d="M260 300 H820" stroke="#7d868e" stroke-width="10"/></g>
      <rect x="100" y="250" width="800" height="170" fill="none" stroke="#2b2b2b" stroke-width="4" stroke-dasharray="14 10" ${kit.fade(p * 3 - 1.2)}/>
      <g font-weight="900"><text x="100" y="530" font-size="28" fill="#2b2b2b">PRECAST PLATE, ABOUT 5 CM</text>
      <text x="100" y="580" font-size="26" fill="#6b4a35">BOTTOM REINFORCEMENT INSIDE</text>
      <text x="500" y="270" text-anchor="middle" font-size="28" fill="#55606b" ${kit.fade(p * 3 - 0.5)}>LATTICE GIRDER</text>
      <text x="500" y="220" text-anchor="middle" font-size="26" fill="#2b2b2b" ${kit.fade(p * 3 - 1.2)}>TOPPING POURED LATER</text></g>`);
  const svgProps = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="80" y="260" width="840" height="120" fill="#8f8b84"/><rect x="80" y="380" width="840" height="30" fill="#b7b3ab"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${150 + i * 140} 110 v110 m-18 -26 l18 26 l18 -26" stroke="#e0453a" stroke-width="8" fill="none" ${kit.fade(p * 4)}/>`).join('')}
      <g ${kit.fade(p * 3 - 1.0)}>${[0, 1, 2, 3].map(i => `<rect x="${190 + i * 200}" y="410" width="24" height="30" fill="#c9a273"/><rect x="${197 + i * 200}" y="440" width="10" height="200" fill="#d23c2c"/>`).join('')}</g>
      <g font-weight="900"><text x="500" y="90" text-anchor="middle" font-size="30" fill="#e0453a" ${kit.fade(p * 4)}>WET CONCRETE: ABOUT 0.5 TONNE PER M²</text>
      <text x="500" y="330" text-anchor="middle" font-size="28" fill="#ffffff">TOPPING</text>
      <text x="500" y="680" text-anchor="middle" font-size="28" fill="#2b2b2b" ${kit.fade(p * 3 - 1.0)}>PROPS CARRY IT UNTIL IT IS STRONG</text></g>`);
  const svgHole = (p) => { const k = clamp(p * 2 - 1);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <g ${kit.fade(1.6 - p * 2.2)}><rect x="100" y="200" width="800" height="300" fill="#c4c0b8"/>
      ${Array.from({ length: 7 }, (_, i) => `<path d="M100 ${220 + i * 43} H900" stroke="#3a3f45" stroke-width="5"/>`).join('')}
      <rect x="390" y="190" width="220" height="320" fill="#f7f5ef" stroke="#e0453a" stroke-width="8"/>
      <text x="500" y="580" text-anchor="middle" font-size="30" font-weight="900" fill="#e0453a">EVERY STRAND CUT = SPAN LOST</text></g>
      <g ${kit.fade(k * 3)}><rect x="100" y="200" width="800" height="300" fill="#b7b3ab"/>
      ${Array.from({ length: 7 }, (_, i) => { const y = 220 + i * 43; return y > 270 && y < 430 ? `<path d="M100 ${y} H380 M620 ${y} H900" stroke="#6b4a35" stroke-width="5"/>` : `<path d="M100 ${y} H900" stroke="#6b4a35" stroke-width="5"/>`; }).join('')}
      <path d="M370 255 H630 M370 445 H630" stroke="#2f7d4f" stroke-width="9"/>
      <rect x="400" y="290" width="200" height="120" fill="#f7f5ef"/>
      <text x="500" y="580" text-anchor="middle" font-size="30" font-weight="900" fill="#2f7d4f">OPENING CAST IN, BARS ROUTED AROUND IT</text></g>`); };
  const svgTop = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M60 300 Q280 380 500 290 Q720 380 940 300 L940 400 Q720 480 500 390 Q280 480 60 400 Z" fill="#c9c5bc"/>
      <rect x="455" y="400" width="90" height="260" fill="#cdc8bc"/>
      <path d="M400 290 Q500 260 600 290" stroke="#e0453a" stroke-width="16" fill="none" ${kit.fade(p * 3)}/>
      <path d="M330 315 H670" stroke="#6b4a35" stroke-width="10" ${kit.fade(p * 3 - 1.2)}/>
      <g font-weight="900"><text x="500" y="230" text-anchor="middle" font-size="30" fill="#e0453a" ${kit.fade(p * 3)}>TENSION AT THE TOP OVER THE COLUMN</text>
      <text x="500" y="560" text-anchor="end" font-size="26" fill="#2b2b2b" transform="translate(-60 0)">COLUMN</text>
      <text x="500" y="140" text-anchor="middle" font-size="30" fill="#6b4a35" ${kit.fade(p * 3 - 1.2)}>TOP STEEL TAKES IT</text></g>`);

  // ---------------------------------------------------------------- rewind windows
  const R1 = [E('slow') - 0.2, S('hdf') + 0.1], R2 = [E('snap') - 0.2, S('plates') + 0.2], R3 = [E('sag') - 0.2, S('props') + 0.2];
  const R4 = [E('saw') - 0.2, S('open') + 0.1], R5 = [E('crack') - 0.2, S('steel') + 0.2];
  const liftA = S('hdf') + 0.1, liftD = (S('walk') + 0.4 - liftA) / 5;

  // ================================================================= per frame
  function update(t) {
    let shake = 0;
    for (const p of parts) { p.o.visible = t >= p.t; if (!p.o.visible) continue; p.o.position.copy(p.base); p.o.position.y += p.drop * (1 - ramp(t, p.t, p.t + 0.4, 'out')); }

    // ---------------- ch1: formwork forest, rewind, then lifts
    const te1 = rew(t, S('naive'), R1[0], R1[1]);
    form.visible = t > S('naive') && t < R1[1];
    if (form.visible) buildIn(formParts, te1, S('naive') + 0.3, E('naive') - 0.6, 0.8);
    const castK = t < R1[1] ? ramp(te1, E('naive') - 0.5, S('slow') + 0.6) : 0;
    castA.visible = castK > 0.01; castA.scale.y = Math.max(0.01, castK); castA.position.y = SOF + HD * castK / 2;
    let hook = null, loaded = null;
    hdA.forEach((o, k) => {
      const a = liftA + k * liftD, u = (t - a) / liftD;
      const Sk = STACK(k), Tk = [AX[k], SOF, 0];
      let p = Sk, yaw = Math.PI / 2;
      if (u >= 0.78) { p = Tk; yaw = 0; }
      else if (u > 0) { const v = u / 0.78;
        if (v < 0.2) { const w = kit.ease.inOut(v / 0.2); p = [Sk[0], lerp(Sk[1], 5.3, w), Sk[2]]; }
        else if (v < 0.75) { const w = kit.ease.inOut((v - 0.2) / 0.55); p = [lerp(Sk[0], Tk[0], w), 5.3, lerp(Sk[2], Tk[2], w)]; yaw = lerp(Math.PI / 2, 0, w); }
        else { const w = kit.ease.inOut((v - 0.75) / 0.25); p = [Tk[0], lerp(5.3, SOF, w), Tk[2]]; yaw = 0; }
        loaded = { p, yaw }; }
      else if (u > -1 && !hook) { hook = { x: Sk[0], z: Sk[2], y: Sk[1] + HD + 1.8 }; }
      if (u > 0.78 && u < 1) { const w = (u - 0.78) / 0.22, nk = Math.min(4, k + 1), Sn = STACK(nk), from = [Tk[0], SOF + HD + 1.8, Tk[2]];
        const to = k < 4 ? [Sn[0], Sn[1] + HD + 1.8, Sn[2]] : [-3.2, 6.8, -4.9];
        const e = kit.ease.inOut(w); hook = { x: lerp(from[0], to[0], e), z: lerp(from[2], to[2], e), y: lerp(from[1], to[1], e) + (k < 4 ? 1.6 * Math.sin(Math.PI * e) : 0) }; }
      o.position.set(...p); o.rotation.y = yaw;
      o.visible = !(k === 2 && t > S('saw') + 0.4 && t < R4[1]);
    });
    if (!hook && !loaded) { const Tl = [-3.2, 6.8, -4.9]; hook = { x: Tl[0], z: Tl[2], y: Tl[1] }; if (t < liftA) { const S0 = STACK(0); hook = { x: S0[0], z: S0[2], y: S0[1] + HD + 1.8 }; } }
    if (loaded) { const tp = aim(loaded.p[0], loaded.p[2]); const hy = loaded.p[1] + HD + 1.8; crane.setHook(tp.y - hy - 0.45);
      const H = [tp.x, hy, tp.z], dx = Math.sin(loaded.yaw) * 2.4, dz = Math.cos(loaded.yaw) * 2.4, ty = loaded.p[1] + HD;
      setTube(slings[0], H, [loaded.p[0] + dx, ty, loaded.p[2] + dz], 0.015); setTube(slings[1], H, [loaded.p[0] - dx, ty, loaded.p[2] - dz], 0.015);
      slings.forEach((s) => { s.visible = true; }); }
    else { const tp = aim(hook.x, hook.z); crane.setHook(tp.y - hook.y - 0.45); slings.forEach((s) => { s.visible = false; }); }

    // ---------------- ch2: naive hollow-core on B: misfit corner, balcony snaps
    const te2 = rew(t, S('naive2'), R2[0], R2[1]);
    n2.visible = t > S('naive2') && t < R2[1];
    if (n2.visible) buildIn(n2list, te2, S('naive2') + 0.2, E('naive2') - 0.8, 1.0);
    const snapK = n2.visible ? ramp(te2, S('snap') + 2.2, E('snap') - 0.4, 'in') : 0;
    if (n2.visible && tipG.visible) { pivotRot(tipG, [2.8, SOF, 2.85], 0.55 * snapK, 0); }
    misfit.visible = n2.visible && te2 > E('naive2') - 1.2; misfit.material.opacity = 0.55 * ramp(te2, E('naive2') - 1.2, E('naive2') - 0.6);
    crackSnap.visible = n2.visible && te2 > S('snap') + 1.2; crackSnap.position.set(2.8, SOF + HD + 0.012, 2.85); crackSnap.material.opacity = 0.9 * ramp(te2, S('snap') + 1.2, S('snap') + 2.0);
    shake += 0.4 * kit.window(t, E('snap') - 0.7, E('snap') - 0.1, 0.05, 0.4);
    outline.visible = t > S('next') + 0.3 && t < S('girders');
    arrows[0].set([2.8, SOF + 1.6, 3.8], [0, -1, 0], 1.0, kit.window(te2, S('snap') + 0.4, S('snap') + 2.6, 0.3, 0.3) * (t < R2[0] ? 1 : 0));

    // ---------------- filigree state: lift (ch3 fix), sag (ch3 naive), pour, crack (ch5 naive)
    const te3 = rew(t, S('pour3'), R3[0], R3[1]), te5 = rew(t, S('notop'), R5[0], R5[1]);
    const pour3 = t > S('pour3') && t < R3[1] ? ramp(te3, S('pour3') + 0.3, E('pour3') - 0.1) : 0;
    const pour5n = t > S('notop') && t < R5[1] ? ramp(te5, S('notop') + 0.2, S('notop') + 1.3) : 0;
    const pourF = ramp(t, S('pour5') + 0.2, E('pour5') - 0.3);
    const pourK = Math.max(pour3, pour5n, pourF);
    const sagK = t > S('pour3') && t < R3[1] ? 0.24 * ramp(te3, S('sag') + 0.2, E('sag') - 0.4, 'in') : 0;
    const crackK = t > S('notop') && t < R5[1] ? ramp(te5, S('crack') + 0.2, E('crack') - 0.6) : 0;
    const k = sagK + 0.05 * crackK;
    shake += 0.35 * kit.window(t, E('sag') - 0.8, E('sag') - 0.1, 0.05, 0.4) + 0.25 * kit.window(t, E('crack') - 0.8, E('crack') - 0.2, 0.05, 0.4);
    const lift = 0.9 * (ramp(t, S('props') + 0.2, S('props') + 0.9, 'inOut') - ramp(t, E('props') - 0.9, E('props') - 0.1, 'inOut'));
    plateG.position.y = lift;
    plates.forEach((o) => o.bend && o.bend(k));
    tops.forEach((o, i) => { o.visible = pourK > 0.01; if (!o.visible) return; if (o.bend) o.bend(k);
      if (i === 5) { o.scale.z = pourK; } else { o.scale.y = pourK; o.position.y = PTOP + TH * pourK / 2; } });
    tops[5].material = tops[0].material = pour3 > 0 || pour5n > 0 ? wetM : topM; tops.forEach((o) => { o.material = tops[0].material; });
    girderObjs.forEach(({ g, pi }) => { g.visible = plates[pi].visible && pourK < 0.5 && k < 0.02; });
    // props: in during ch3 fix, out during ch5 naive (comes back on rewind), out for good after 'strip'
    propList.forEach((o, i) => {
      const tin = lerp(S('props') + 0.7, E('props') - 1.0, i / (propList.length - 1));
      const outN = t > S('notop') && t < R5[1] && te5 > S('notop') + 1.4 + 0.02 * i;
      const outF = t > S('strip') + 0.2 + 0.035 * i;
      if (!o.userData.base) o.userData.base = o.position.clone();
      o.visible = t > tin && !outN && !outF; o.position.copy(o.userData.base); o.position.y += 0.8 * (1 - ramp(t, tin, tin + 0.3, 'out')); });
    crackM.opacity = 0.85 * crackK;
    cracks.visible = crackK > 0.01;
    // services + rebar
    buildIn(serv, t, S('conduits') + 0.2, E('conduits') - 0.4, 0.5); serv.forEach((o) => { o.visible = o.visible && pourK < 0.5; });
    buildIn(rebar, t, S('steel') + 0.2, E('steel') - 0.3, 0.4); rebar.forEach((o) => { o.visible = o.visible && pourK < 0.85; });
    openMark.visible = t > S('open') && t < E('open') + 0.3; openMark.position.y = SOF - 0.03 + lift;
    openMark.material.opacity = 0.5 * kit.window(t, S('open') + 0.2, E('open') + 0.3, 0.3, 0.3);

    // ---------------- ch4: shaft sawn in hollow-core on A
    const te4 = rew(t, S('saw'), R4[0], R4[1]);
    holeMark.visible = t > S('shaft') + 0.5 && t < S('saw') + 0.4;
    const cut = t > S('saw') + 0.4 && t < R4[1];
    const crackH = cut ? ramp(te4, S('saw') + 2.2, E('saw') - 0.4, 'in') : 0;
    halves.forEach(({ g, pz, s }) => { g.visible = cut; if (cut) pivotRot(g, [-4, SOF, pz], s * 0.07 * crackH, 0); });
    const fall = cut ? ramp(te4, S('saw') + 0.9, S('saw') + 1.7, 'in') : 0;
    cutPiece.visible = cut; cutPiece.position.set(-4, lerp(SOF, 0.2, fall), 0); cutPiece.rotation.set(0.25 * fall, 0, 0.1 * fall);
    shake += 0.4 * kit.window(t, E('saw') - 0.9, E('saw') - 0.3, 0.05, 0.4) + 0.2 * kit.window(t, S('saw') + 1.6, S('saw') + 1.9, 0.05, 0.2);
    dust.begin();
    const sawing = kit.window(t, S('shaft') + 1.6, S('saw') + 0.5, 0.2, 0.2);
    if (sawing > 0.01) for (let i = 0; i < 140 * sawing; i++) { const u = fract(t * 1.3 + rand(i, 1)), side = i % 2 ? 0.45 : -0.45;
      dust.push(-4.6 + 1.2 * rand(i, 2), SOF + HD + 0.05 + 0.6 * u, side + (rand(i, 3) - 0.5) * 0.5 * u, 1 - u); }
    dust.end();
    arrows[1].set([-4, SOF + 1.6, -1.6], [0, -1, 0], 0.9, kit.window(te4, S('saw') + 1.8, E('saw') - 0.2, 0.3, 0.3) * (t < R4[0] ? 1 : 0));
    arrows[2].set([-4, SOF + 1.6, 1.6], [0, -1, 0], 0.9, kit.window(te4, S('saw') + 1.8, E('saw') - 0.2, 0.3, 0.3) * (t < R4[0] ? 1 : 0));
    // ch3 sag arrows (wet concrete weight)
    [3, 4, 5].forEach((j, i) => arrows[j].set([2.7 + i * 1.3, TTOP + 1.4, 1.3 - i * 1.3], [0, -1, 0], 0.9, kit.window(te3, S('sag') - 0.2, E('sag') - 0.3, 0.3, 0.3) * (t < R3[0] ? 1 : 0)));

    // ---------------- people
    w1.visible = t > S('walk') - 0.2;
    { let p = [-6.0, 2.2], r = 2.5, wk = 0;
      const wv = ramp(t, S('walk'), E('walk') + 0.3, 'inOut');
      p = [lerp(-6.0, -2.6, wv), lerp(2.2, -1.4, wv)]; r = Math.atan2(3.4, -3.6); wk = wv > 0 && wv < 1 ? 1 : 0;
      if (t > S('shaft') - 0.3) { const v = ramp(t, S('shaft') - 0.3, S('shaft') + 1.4, 'inOut'); p = [lerp(-2.6, -3.1, v), lerp(-1.4, 0.95, v)]; r = lerp(r, -Math.PI / 2 - 0.3, v); wk = v > 0 && v < 1 ? 1 : 0; }
      w1.position.set(p[0], SOF + HD, p[1]); w1.rotation.y = r; w1.walk(t * 3, wk); w1.wave(kit.window(t, S('outro1') + 0.3, E('outro1'), 0.3, 0.3)); }
    w2.visible = t > S('conduits') - 0.4;
    { const v = ramp(t, S('conduits'), E('steel'), 'inOut'); const x = lerp(5.6, 3.6, v), z = lerp(1.2, 0.6, v);
      w2.position.set(x, PTOP + TH * pourK + lift, z); w2.rotation.y = -2.2; w2.walk(v * 20, kit.window(t, S('conduits'), E('steel'), 0.2, 0.2) * 0.6); }

    // ---------------------------------------------------------------- camera
    const WIDE = { pos: [1.2, 8.6, 15], target: [0, 2.4, -0.8], fov: 40 };
    const cam = kit.camKeys(t, [
      { t: 0, pos: [2.5, 11, 19], target: [0, 2.6, -1.6], fov: 40 },
      { t: S('naive') + 0.4, pos: [-0.8, 6.8, 11.5], target: [-4, 2.3, 0], move: 1.8 },
      { t: S('hdf') + 0.2, pos: [3.0, 9.5, 14.5], target: [-1.0, 3.2, -2.8], move: 1.8 },
      { t: S('walk') + 0.2, pos: [-0.8, 7.0, 9.5], target: [-4, 3.3, 0], move: 1.6 },
      { t: S('next') + 0.3, pos: [9.5, 9.0, 12.5], target: [4, 2.9, 0.6], move: 1.8 },
      { t: S('snap') + 0.2, pos: [7.0, 5.6, 10.5], target: [3.2, 2.9, 2.4], move: 1.4 },
      { t: S('plates') + 0.3, pos: [9.5, 8.5, 11.5], target: [4, 3.1, 0.4], move: 1.6 },
      { t: S('girders') + 0.2, pos: [6.8, 6.0, 7.2], target: [3.7, 3.2, 0.8], move: 1.4 },
      { t: S('pour3') + 0.2, pos: [10.5, 4.6, 9.5], target: [4, 2.7, 0], move: 1.6 },
      { t: S('props') + 0.3, pos: [9.6, 3.6, 10.2], target: [4, 2.0, 0.5], move: 1.4 },
      { t: S('shaft') + 0.2, pos: [-0.6, 7.4, 8.4], target: [-4, 3.1, 0], move: 1.8 },
      { t: S('open') + 0.2, pos: [6.0, 7.4, 5.6], target: [3.0, 3.1, -1.2], move: 1.8 },
      { t: S('conduits') + 0.2, pos: [7.6, 7.8, 7.6], target: [3.9, 3.2, -0.2], move: 1.4 },
      { t: S('notop') + 0.2, pos: [9.0, 7.6, 10.0], target: [4, 3.0, 0.2], move: 1.6 },
      { t: S('steel') + 0.2, pos: [6.8, 6.8, 8.4], target: [3.7, 3.3, 1.0], move: 1.4 },
      { t: S('strip') + 0.1, pos: [10.0, 4.4, 10.5], target: [4, 2.2, 0.4], move: 1.4 },
      { t: S('outro1') + 0.2, ...WIDE, move: 2.2 },
      { t: E('outro3') + 1.0, pos: [0.4, 9.4, 16.5], target: [0, 2.4, -0.8], move: 2.4 },
    ]);
    if (P) { cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.3); cam.pos[1] += 0.8; cam.target[1] += 0.4; }

    // ---------------------------------------------------------------- close-ups + labels
    let detail = null;
    const dw = (a, b) => kit.window(t, a, b, 0.4, 0.35);
    const d1 = dw(S('cores'), E('cores') + 0.2), d2 = dw(S('girders') + 0.2, S('term2') + 0.05), d3 = dw(S('hold'), S('term3') + 0.05);
    const d4 = dw(S('saw') + 0.6, E('open') + 0.1), d5 = dw(S('steel') + 0.3, E('steel') + 0.3);
    if (d1 > 0) detail = { svg: svgHD(ramp(t, S('cores'), E('cores'), 'linear')), p: d1, anchor: [AX[1], SOF + HD / 2, 3.15], tag: 'HOLLOW-CORE SECTION' };
    if (d2 > 0) detail = { svg: svgFil(ramp(t, S('girders') + 0.2, E('girders'), 'linear')), p: d2, anchor: [4, PTOP, 1.0], tag: 'FILIGREE SECTION' };
    if (d3 > 0) detail = { svg: svgProps(ramp(t, S('hold'), E('hold'), 'linear')), p: d3, anchor: [3.2, 1.6, 1.2], tag: 'PROPPING' };
    if (d4 > 0) detail = { svg: svgHole(ramp(t, S('saw') + 0.6, E('open'), 'linear')), p: d4, anchor: t < S('open') ? [-4, SOF + HD, 0] : [2.8, PTOP, -1.8], tag: 'OPENINGS, TOP VIEW' };
    if (d5 > 0) detail = { svg: svgTop(ramp(t, S('steel') + 0.3, E('steel'), 'linear')), p: d5, anchor: [4, TTOP, 0], tag: 'OVER A COLUMN' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('WEEKS OF PROPS AND CURING', [-4, 4.4, 0.5], S('slow'), E('slow') - 0.1),
      lab('FROM THE FACTORY', [4.15, 2.2, -6.2], S('hdf'), S('hdf') + 2.4),
      lab('TIME-LAPSE', [-1.5, 7.0, -3.5], S('hdf') + 0.2, E('cores')),
      lab('SAME DAY', [-2.6, 5.6, -1.4], S('walk') + 0.3, E('walk') + 0.2),
      lab('SKEWED CORNER', [6.6, 4.1, 2.6], S('next') + 0.6, E('next') + 0.2),
      lab('BALCONY', [3.5, 4.1, 3.9], S('next') + 1.4, E('next') + 0.2),
      lab('COLUMNS', [1.4, 1.8, 2.6], S('next') + 2.2, E('next') + 0.2),
      lab("WON'T FIT", [6.4, 4.0, 2.6], E('naive2') - 1.0, E('naive2') + 0.3),
      lab('STRANDS AT THE BOTTOM', [2.8, 4.1, 3.6], S('snap') + 0.4, S('snap') + 2.2),
      lab('CUT TO SHAPE', [6.2, 4.0, 2.4], S('plates') + 2.4, E('plates') + 0.2),
      lab('LATTICE GIRDERS', [3.2, 3.9, 1.4], S('girders') + 0.3, S('girders') + 1.6),
      lab('WET CONCRETE', [4, 4.2, -0.4], S('pour3') + 0.4, S('sag') + 0.6),
      lab('SAGS', [4, 2.4, 1.3], S('sag') + 1.0, E('sag') - 0.2),
      lab('PROPS', [2.2, 1.6, 3.6], S('props') + 1.6, E('props') + 0.3),
      lab('SHAFT', [-4, 4.4, 0], S('shaft') + 0.6, S('saw') + 0.4),
      lab('STRANDS CUT', [-4, 4.4, 0], S('saw') + 1.0, E('saw') - 0.3),
      lab('CONDUITS', [3.6, 4.0, 0.9], S('conduits') + 0.8, E('conduits') + 0.2),
      lab('SLEEVES', [5.4, 4.0, -1.6], S('conduits') + 1.4, E('conduits') + 0.2),
      lab('CRACKS', [4, 4.2, 0], S('crack') + 0.8, E('crack') - 0.2),
      lab('TOP STEEL', [3.5, 4.1, 3.4], S('steel') + 0.6, S('steel') + 1.6),
      lab('TIME-LAPSE', [4, 4.8, -1.0], S('pour5') + 0.1, E('strip')),
      lab('HOLLOW-CORE', [-4, 4.6, 0], S('outro1') + 0.2, E('outro3') + 0.6),
      lab('FILIGREE', [4, 4.6, 0], S('outro2') + 0.2, E('outro3') + 0.6),
    ];
    return { camera: kit.drift(cam, t, 0.2), sky: ['#8fc3ea', '#eef4f0'], shake, detail, labels };
  }
  return { update };
}
