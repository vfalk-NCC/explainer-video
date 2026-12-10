// Garage - a driveway diorama. The ground is cut open at the front (z = Z1) through the pit, so the layers under the
// slab show: subsoil, compacted crushed stone, insulation, the thickened slab edge. A 6 x 4 m timber garage is built
// step by step; its door (on the +x gable) faces the gravel drive. Every naive attempt fails, rewinds, then the fix.
// Coordinates: x along the garage (door at +x), y up, z toward the viewer.
export default function build({ THREE, kit, scene, T, orient }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';
  kit.lights({ sun: [8, 14, 10], extent: 12 });

  // ---------------------------------------------------------------- dimensions
  const X0 = -7, X1 = 9.5, Z0 = -5, Z1 = 2.6, BASE = -1.5;
  const GX = 3.0, GZ = 2.0;                       // outer faces of the wall frames
  const PXa = 3.5, PZa = -2.5;                    // pit: x in [-PXa, PXa], z in [PZa, Z1]
  const SX = 3.1, SZ = 2.1, SY = 0.1;             // slab half size, slab top
  const SEAL = SY + 0.03, SILL = SEAL + 0.045, STUD = 2.6, WT = SILL + STUD + 0.09;
  const OPEN = 1.25, DOORH = 2.1, OT = SILL + DOORH; // door half-width (z), height, opening top
  const RISE = 1.6, RUN = GZ, EAVE = 0.4, RL = Math.hypot(RUN, RISE);
  const footY = WT + 0.08, ridgeY0 = footY + RISE;

  // ---------------------------------------------------------------- materials
  const grassM = kit.mat.grass, sub = kit.mat.mud, top = kit.mat.mudDark, gravelM = kit.mat.gravel, conc = kit.mat.concrete;
  const stoneM = kit.surface(0x9a958c, 'gravel', { scale: 1.2, bump: 1.0 });
  const pine = kit.surface(0xd8b07a, 'concrete', { scale: 2.5, bump: 0.25, roughness: 0.8 });
  const treated = kit.surface(0x9fae7a, 'concrete', { scale: 2.5, bump: 0.25, roughness: 0.8 });
  const glu = kit.surface(0xc98f4e, 'concrete', { scale: 1.6, bump: 0.3, roughness: 0.7 });
  const eps = kit.mat.paint(0xe9eef2, { roughness: 0.95 }), rubberM = kit.mat.paint(0x1d1f22, { roughness: 0.9 });
  const dark = kit.mat.paint(0x2c3036), steelM = kit.mat.paint(0x9aa3ab, { metalness: 0.6, roughness: 0.35 });
  const wrapM = kit.mat.paint(0xf4f6f7, { roughness: 0.7 }), clad = kit.mat.paint(0x3e4a55, { roughness: 0.7 });
  const white = kit.mat.paint(0xf2efe6, { roughness: 0.6 }), roofM = kit.mat.paint(0x3a3d42, { roughness: 0.6 });
  const rawM = kit.surface(0xc9a273, 'concrete', { scale: 2.5, bump: 0.25, roughness: 0.85 });

  // ---------------------------------------------------------------- helpers
  const xa = new THREE.Vector3(), ya = new THREE.Vector3(), za = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const place = (o, a, b, normal) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    xa.copy(B).sub(A).normalize(); za.set(...normal); za.sub(xa.clone().multiplyScalar(za.dot(xa))).normalize(); ya.crossVectors(za, xa);
    m4.makeBasis(xa, ya, za); o.quaternion.setFromRotationMatrix(m4); o.position.copy(A).add(B).multiplyScalar(0.5); o.scale.x = A.distanceTo(B); return o; };
  const unit = new THREE.BoxGeometry(1, 1, 1);
  /** A board from a to b (centre line), w across in its plane, th along `normal`. */
  const stick = (a, b, w, th, mat, normal = [0, 0, 1]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(1, w, th), mat); o.castShadow = o.receiveShadow = true; return place(o, a, b, normal); };
  const up = new THREE.Vector3(0, 1, 0), cylG = new THREE.CylinderGeometry(1, 1, 1, 10);
  const tube = (a, b, r, m) => { const o = new THREE.Mesh(cylG, m); const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.scale.set(r, A.distanceTo(B), r); o.quaternion.setFromUnitVectors(up, B.sub(A).normalize()); o.castShadow = true; return o; };
  const bendBox = (w, h, d, mat, sx, sz, fn) => { const g = new THREE.BoxGeometry(w, h, d, sx, 1, sz), p = g.attributes.position, base = p.array.slice();
    const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true;
    o.bend = (k) => { for (let v = 0; v < p.count; v++) p.setY(v, base[v * 3 + 1] - k * fn(base[v * 3], base[v * 3 + 2])); p.needsUpdate = true; g.computeVertexNormals(); }; return o; };
  const B = (x0, x1, y0, y1, z0, z1, m) => kit.box(x1 - x0, y1 - y0, z1 - z0, m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  const parts = [];
  const add = (o, t, drop = 0.5, parent = scene) => { parent.add(o); parts.push({ o, t, base: o.position.clone(), drop }); return o; };
  const times = (a, b, n) => Array.from({ length: n }, (_, i) => lerp(a, b, n > 1 ? i / (n - 1) : 0));
  const rew = (t, a0, r0, r1) => (t < r0 ? t : t < r1 ? lerp(r0, a0, kit.ease.inOut((t - r0) / (r1 - r0))) : a0);
  const pivotRot = (g, piv, rx, rz, dy = 0) => { g.position.set(0, 0, 0); g.rotation.set(rx, 0, rz); g.updateMatrix();
    const v = new THREE.Vector3(...piv).applyEuler(new THREE.Euler(rx, 0, rz)); g.position.set(piv[0] - v.x, piv[1] - v.y + dy, piv[2] - v.z); };

  // ================================================================ ground (ring around the pit + pit fill)
  scene.add(B(X0, X1, BASE, -0.5, Z0, Z1, sub));
  const ring = (y0, y1, m, inset = 0) => [
    B(X0 + inset, -PXa - inset, y0, y1, Z0 + inset, Z1 - inset, m), B(PXa + inset, X1 - inset, y0, y1, Z0 + inset, Z1 - inset, m),
    B(-PXa, PXa, y0, y1, Z0 + inset, PZa - inset, m)].forEach(o => scene.add(o));
  ring(-0.5, -0.3, sub); ring(-0.3, -0.06, top); ring(-0.06, 0, grassM, 0.03);
  const pitSub = B(-PXa, PXa, -0.5, -0.3, PZa, Z1, sub), pitTop = B(-PXa, PXa, -0.3, -0.06, PZa, Z1, top), pitGrass = B(-PXa + 0.03, PXa - 0.03, -0.06, 0, PZa + 0.03, Z1 - 0.03, grassM);
  scene.add(pitSub, pitTop, pitGrass);
  const pile = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), top); pile.position.set(-5.3, 0, -3.6); pile.castShadow = true; scene.add(pile);
  const fabricM = new THREE.MeshBasicMaterial({ color: 0xf2f2ee, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const fabric = new THREE.Mesh(new THREE.PlaneGeometry(2 * PXa, Z1 - PZa), fabricM); fabric.rotation.x = -Math.PI / 2; fabric.position.set(0, -0.49, (Z1 + PZa) / 2); scene.add(fabric);
  const layers = [0, 1, 2].map((i) => { const o = B(-PXa, PXa, -0.5 + i * 0.1, -0.4 + i * 0.1, PZa, Z1, stoneM); scene.add(o); return o; });
  // backfill around the slab (after the pour), 4 strips between the pit edge and the edge elements
  const bf = [B(-PXa, PXa, -0.2, -0.0, SZ + 0.08, Z1, stoneM), B(-PXa, PXa, -0.2, -0.0, PZa, -SZ - 0.08, stoneM),
    B(-PXa, -SX - 0.08, -0.2, 0, -SZ - 0.08, SZ + 0.08, stoneM), B(SX + 0.08, PXa, -0.2, 0, -SZ - 0.08, SZ + 0.08, stoneM)];
  bf.forEach(o => add(o, E('rebar') + 0.4, 0.3));
  // gravel drive
  scene.add(B(PXa + 0.03, X1 - 0.03, 0, 0.1, -1.4, 1.4, gravelM));
  for (let i = 0; i < 3; i++) { const tr = kit.models.tree({ seed: 4 + i * 6, height: 3 + rand(i, 2) }); tr.position.set(-6.2 + i * 1.1, 0, -4.3 + rand(i, 5) * 0.6); scene.add(tr); }
  { const tr = kit.models.tree({ seed: 30, height: 3.6 }); tr.position.set(5.6, 0, -3.9); scene.add(tr); }

  // ================================================================ ch2: slab build-up
  const insul = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) insul.push(add(B(-2.8 + i * 1.4, -2.8 + (i + 1) * 1.4 - 0.005, -0.2, -0.05, -1.8 + j * 1.8, -1.8 + (j + 1) * 1.8 - 0.005, eps), S('insul') + 0.3 + (i * 2 + j) * 0.18, 0.4));
  const edgeT = S('insul') + 1.8;
  [B(-SX - 0.08, SX + 0.08, -0.2, SY, SZ, SZ + 0.08, eps), B(-SX - 0.08, SX + 0.08, -0.2, SY, -SZ - 0.08, -SZ, eps),
   B(-SX - 0.08, -SX, -0.2, SY, -SZ, SZ, eps), B(SX, SX + 0.08, -0.2, SY, -SZ, SZ, eps)].forEach((o, i) => add(o, edgeT + i * 0.2, 0.4));
  const rebar = new THREE.Group(); scene.add(rebar);
  for (let z = -1.9; z <= 1.91; z += 0.38) rebar.add(tube([-2.95, -0.0, z], [2.95, -0.0, z], 0.008, steelM));
  for (let x = -2.9; x <= 2.91; x += 0.38) rebar.add(tube([x, 0.016, -1.95], [x, 0.016, 1.95], 0.008, steelM));
  const pourT = S('rebar') + 1.6;
  const slab = new THREE.Group(); scene.add(slab);
  [B(-SX, SX, -0.05, SY, -SZ, SZ, conc), B(-SX, SX, -0.2, -0.05, 1.8, SZ, conc), B(-SX, SX, -0.2, -0.05, -SZ, -1.8, conc),
   B(-SX, -2.8, -0.2, -0.05, -1.8, 1.8, conc), B(2.8, SX, -0.2, -0.05, -1.8, 1.8, conc)].forEach(o => slab.add(o));

  // ================================================================ ch3: sill seal, sill plates, anchor bolts, walls
  const sillT = times(S('sill') + 0.3, S('sill') + 2.0, 4), boltT = S('sill') + 2.4;
  const sideRun = [[-GX, GX, GZ - 0.12, GZ], [-GX, GX, -GZ, -GZ + 0.12], [-GX, -GX + 0.12, -GZ + 0.12, GZ - 0.12], [GX - 0.12, GX, -GZ + 0.12, GZ - 0.12]];
  sideRun.forEach(([x0, x1, z0, z1], i) => {
    const doorGap = i === 3;
    const segs = doorGap ? [[z0, -OPEN], [OPEN, z1]] : [[z0, z1]];
    segs.forEach(([a, b]) => {
      const zz0 = i < 2 ? z0 : a, zz1 = i < 2 ? z1 : b;
      add(B(x0 + 0.01, x1 - 0.01, SY, SEAL, zz0 + 0.01, zz1 - 0.01, rubberM), sillT[i], 0.3);
      add(B(x0, x1, SEAL, SILL, zz0, zz1, treated), sillT[i] + 0.25, 0.4);
    });
  });
  const bolts = [];
  [[-2.4, GZ - 0.06], [0, GZ - 0.06], [2.4, GZ - 0.06], [-2.4, -GZ + 0.06], [0, -GZ + 0.06], [2.4, -GZ + 0.06], [-GX + 0.06, -1.2], [-GX + 0.06, 1.2], [GX - 0.06, -1.7], [GX - 0.06, 1.7]].forEach(([x, z], i) => {
    const g = new THREE.Group(); g.add(tube([x, SY - 0.15, z], [x, SILL + 0.06, z], 0.012, steelM), tube([x, SILL + 0.005, z], [x, SILL + 0.03, z], 0.028, steelM));
    add(g, boltT + i * 0.08, 0.3); bolts.push(g); });
  // wall frames (time-lapse): long walls in their own groups so they can bow out under the roof push
  const wallF = new THREE.Group(), wallB = new THREE.Group(), wallS = new THREE.Group(); scene.add(wallF, wallB, wallS);
  const SD = 0.12, SWd = 0.045, wallT = (k) => S('term3') - 0.1 + k * 0.55;
  const longWall = (zc, g, k) => {
    const xs = [-GX + 0.0225]; for (let x = -2.4; x <= 2.41; x += 0.6) xs.push(x); xs.push(GX - 0.0225);
    const w = new THREE.Group();
    xs.forEach((x) => w.add(B(x - SWd / 2, x + SWd / 2, SILL, SILL + STUD, zc - SD / 2, zc + SD / 2, pine)));
    w.add(B(-GX, GX, SILL + STUD, SILL + STUD + 0.045, zc - SD / 2, zc + SD / 2, pine), B(-GX, GX, SILL + STUD + 0.045, WT, zc - SD / 2, zc + SD / 2, pine));
    add(w, wallT(k), 1.0, g);
  };
  longWall(GZ - SD / 2, wallF, 0); longWall(-GZ + SD / 2, wallB, 1);
  const gableStuds = (xc, door) => {
    const zs = door ? [-1.8575, -1.4, 1.4, 1.8575] : [-1.8575, -1.2, -0.6, 0, 0.6, 1.2, 1.8575];
    const w = new THREE.Group();
    zs.forEach((z) => w.add(B(xc - SD / 2, xc + SD / 2, SILL, SILL + STUD, z - SWd / 2, z + SWd / 2, pine)));
    const z0 = -GZ + SD, z1 = GZ - SD;
    w.add(B(xc - SD / 2, xc + SD / 2, SILL + STUD + 0.045, WT, z0, z1, pine));
    if (!door) w.add(B(xc - SD / 2, xc + SD / 2, SILL + STUD, SILL + STUD + 0.045, z0, z1, pine));
    else { w.add(B(xc - SD / 2, xc + SD / 2, SILL + STUD, SILL + STUD + 0.045, z0, -1.4 - SWd / 2, pine), B(xc - SD / 2, xc + SD / 2, SILL + STUD, SILL + STUD + 0.045, 1.4 + SWd / 2, z1, pine)); }
    return w;
  };
  add(gableStuds(-GX + SD / 2, false), wallT(2), 1.0, wallS);
  add(gableStuds(GX - SD / 2, true), wallT(3), 1.0, wallS);
  const gxc = GX - SD / 2;
  // the plain top plate over the door (naive, droops), and the real fix
  const plainTop = bendBox(SD, 0.045, 2.8 - SWd, pine, 1, 24, (x, z) => Math.max(0, 1 - (z / 1.38) ** 2)); plainTop.position.set(gxc, SILL + STUD + 0.0225, 0); scene.add(plainTop);
  const gT = times(S('glulam') + 0.3, E('glulam') - 0.3, 3);
  add(B(gxc - SD / 2, gxc + SD / 2, SILL, OT, -OPEN - SWd - 0.003, -OPEN - 0.003, pine), gT[0], 0.4, wallS);
  add(B(gxc - SD / 2, gxc + SD / 2, SILL, OT, OPEN + 0.003, OPEN + SWd + 0.003, pine), gT[0] + 0.2, 0.4, wallS);
  const glulam = add(B(gxc - 0.055, gxc + 0.055, OT, SILL + STUD - 0.003, -1.4 + SWd / 2 + 0.003, 1.4 - SWd / 2 - 0.003, glu), gT[1], 0.8, wallS);
  // garage door (roller): panel + drum
  const doorM = kit.mat.paint(0xeef0f1, { roughness: 0.45 });
  const doorG = new THREE.Group(); doorG.position.set(GX - SD - 0.04, OT, 0); scene.add(doorG);
  const doorP = new THREE.Group(); doorG.add(doorP);
  const doorPanel = B(-0.02, 0.02, -DOORH, 0, -OPEN + 0.03, OPEN - 0.03, doorM); doorP.add(doorPanel);
  const ribM = kit.mat.paint(0xd4d8db), ribs = Array.from({ length: 6 }, () => { const o = kit.box(0.1, 0.024, 2 * OPEN - 0.12, ribM, [0, 0, 0]); doorP.add(o); return o; });
  const drum = B(-0.18, 0.06, -0.04, 0.25, -OPEN, OPEN, kit.mat.paint(0xcfd3d6)); doorG.add(drum);

  // ================================================================ ch5: trusses, straps, roofing
  const RX = [-2.9775, -2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4, 2.9775];
  const rafters = RX.map((x) => { const pair = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.BoxGeometry(1, 0.17, 0.045), pine); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }); return { x, pair }; });
  const tT = times(S('truss') + 0.3, E('truss') - 0.3, RX.length);
  const ties = RX.map((x, i) => { const g = new THREE.Group();
    g.add(stick([x, footY - 0.03, -GZ - 0.1], [x, footY - 0.03, GZ + 0.1], 0.12, 0.045, pine, [1, 0, 0]));
    g.add(stick([x, footY + 0.02, -0.7], [x, footY + 0.56 + RISE * 0.32, -0.05], 0.09, 0.045, pine, [1, 0, 0]), stick([x, footY + 0.02, 0.7], [x, footY + 0.56 + RISE * 0.32, 0.05], 0.09, 0.045, pine, [1, 0, 0]));
    add(g, tT[i], 0.5); return g; });
  const strapT = times(S('strap') + 0.2, E('strap') - 0.2, RX.length);
  RX.forEach((x, i) => [1, -1].forEach((s) => add(B(x - 0.03, x + 0.03, WT - 0.45, footY + 0.05, Math.min(s * (GZ + 0.003), s * (GZ + 0.03)), Math.max(s * (GZ + 0.003), s * (GZ + 0.03)), steelM), strapT[i], 0.3).userData.strap = true));
  // roof covering both slopes + ridge
  const slope = Math.atan2(RISE, RUN), slopeLen = RL * (RUN + EAVE) / RUN;
  const cover = (s, off, th, m, ext) => { const o = new THREE.Mesh(new THREE.BoxGeometry(2 * GX + 2 * ext, th, slopeLen + 0.04), m); o.castShadow = o.receiveShadow = true;
    o.rotation.x = s * slope; const n = new THREE.Vector3(0, 1, 0).applyEuler(o.rotation);
    o.position.set(0, (footY - EAVE * RISE / RUN + ridgeY0) / 2, s * (RUN + EAVE) / 2).addScaledVector(n, 0.085 + off + th / 2); return o; };
  const coverT = S('term5') - 0.2;
  [1, -1].forEach((s, i) => { add(cover(s, 0, 0.03, kit.mat.paint(0x30343a), 0.3), coverT + i * 0.3, 0.4); add(cover(s, 0.035, 0.04, roofM, 0.32), coverT + 0.7 + i * 0.3, 0.4); });
  add(B(-GX - 0.34, GX + 0.34, ridgeY0 + 0.1, ridgeY0 + 0.2, -0.14, 0.14, roofM), coverT + 1.4, 0.3);

  // ================================================================ ch6: wrap, battens, cladding, gutters
  const WR = 0.03, BAT = 0.025, BTH = 0.03, BW = 0.17, GP = 0.01;
  const wrapT = times(S('wrap') + 0.2, S('wrap') + 1.4, 4);
  const gableTop = (z) => footY - 0.12 + (RUN - Math.abs(z)) * RISE / RUN;
  add(B(-GX, GX, SILL - 0.03, WT, GZ + 0.003, GZ + 0.003 + WR, wrapM), wrapT[0], 0.3);
  add(B(-GX, GX, SILL - 0.03, WT, -GZ - 0.003 - WR, -GZ - 0.003, wrapM), wrapT[1], 0.3);
  const gableWrap = (s) => { const sh = new THREE.Shape(); sh.moveTo(-GZ, SILL - 0.03); sh.lineTo(GZ, SILL - 0.03); sh.lineTo(GZ, WT); sh.lineTo(0, gableTop(0)); sh.lineTo(-GZ, WT); sh.closePath();
    if (s > 0) { const h = new THREE.Path(); h.moveTo(-OPEN, SILL - 0.03); h.lineTo(-OPEN, OT); h.lineTo(OPEN, OT); h.lineTo(OPEN, SILL - 0.03); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: WR, bevelEnabled: false }); const o = new THREE.Mesh(g, wrapM); o.castShadow = o.receiveShadow = true;
    o.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; o.position.set(s * (GX + 0.003), 0, 0); return o; };
  add(gableWrap(1), wrapT[2], 0.3); add(gableWrap(-1), wrapT[3], 0.3);
  const boardsOn = (side, off, t0, t1, bottom, m, parent, list) => {
    const along = side === 'F' || side === 'B' ? 2 * GX : 2 * GZ;
    const n = Math.floor(along / (BW + GP)), w0 = -(n * (BW + GP) - GP) / 2;
    for (let i = 0; i < n; i++) {
      const u = w0 + i * (BW + GP) + BW / 2, k = i / (n - 1);
      const tp = side === 'F' || side === 'B' ? WT : gableTop(Math.abs(u) + BW / 2);
      const segs = side === 'R' && Math.abs(u) < OPEN + BW / 2 ? [[OT + 0.06, tp]] : [[bottom, tp]];
      segs.forEach(([y0, y1]) => {
        let o;
        if (side === 'F') o = B(u - BW / 2, u + BW / 2, y0, y1, GZ + off, GZ + off + BTH, m);
        if (side === 'B') o = B(u - BW / 2, u + BW / 2, y0, y1, -GZ - off - BTH, -GZ - off, m);
        if (side === 'R') o = B(GX + off, GX + off + BTH, y0, y1, u - BW / 2, u + BW / 2, m);
        if (side === 'L') o = B(-GX - off - BTH, -GX - off, y0, y1, u - BW / 2, u + BW / 2, m);
        list.push(o); add(o, lerp(t0, t1, k), 0.5, parent);
      });
    }
  };
  const cl = new THREE.Group(); scene.add(cl); const fin = [];
  const offB = 0.003 + WR + 0.003 + BAT;
  for (let x = -2.7; x <= 2.71; x += 0.6) { add(B(x - 0.0225, x + 0.0225, SILL, WT, GZ + 0.006 + WR, GZ + 0.006 + WR + BAT, pine), wrapT[3] + 0.3, 0.3, cl); add(B(x - 0.0225, x + 0.0225, SILL, WT, -GZ - 0.006 - WR - BAT, -GZ - 0.006 - WR, pine), wrapT[3] + 0.4, 0.3, cl); }
  boardsOn('F', offB, S('wrap') + 2.0, S('gutter') + 0.2, SILL - 0.03, clad, cl, fin);
  boardsOn('R', offB, S('wrap') + 2.4, S('gutter') + 0.6, SILL - 0.03, clad, cl, fin);
  boardsOn('B', offB, S('wrap') + 2.6, S('gutter') + 0.8, SILL - 0.03, clad, cl, fin);
  boardsOn('L', offB, S('wrap') + 2.8, S('gutter') + 1.0, SILL - 0.03, clad, cl, fin);
  // corner trims and door trim
  const co = offB + BTH;
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { add(B(sx * GX - 0.06, sx * GX + 0.06, SILL - 0.03, WT, sz * (GZ + co + 0.03) - 0.025, sz * (GZ + co + 0.02) + 0.025, white), S('gutter') + 1.2, 0.3, cl);
    add(B(sx * (GX + co + 0.03) - 0.025, sx * (GX + co + 0.02) + 0.025, SILL - 0.03, WT, sz * GZ - 0.06, sz * GZ + 0.06, white), S('gutter') + 1.2, 0.3, cl); });
  add(B(GX + co + 0.005, GX + co + 0.045, OT - 0.04, OT + 0.08, -OPEN - 0.1, OPEN + 0.1, white), S('gutter') + 1.3, 0.3, cl);
  // gutters + downpipes (front and back eaves), outlet to a splash block
  const eaveY = footY - EAVE * RISE / RUN, gutM = kit.mat.paint(0xdfe3e6, { roughness: 0.4, metalness: 0.3 });
  const gutG = new THREE.CylinderGeometry(0.07, 0.07, 2 * GX + 0.7, 14, 1, true, 0, Math.PI);
  [1, -1].forEach((s, i) => {
    const g = new THREE.Group();
    const gut = new THREE.Mesh(gutG, gutM); gut.rotation.z = Math.PI / 2; gut.rotation.x = Math.PI; gut.position.set(0, eaveY - 0.02, s * (GZ + EAVE + 0.05)); gut.material.side = THREE.DoubleSide; g.add(gut);
    g.add(tube([GX + 0.25, eaveY - 0.06, s * (GZ + EAVE + 0.05)], [GX + 0.25, eaveY - 0.3, s * (GZ + 0.2)], 0.045, gutM));
    g.add(tube([GX + 0.25, eaveY - 0.3, s * (GZ + 0.2)], [GX + 0.25, 0.35, s * (GZ + 0.2)], 0.045, gutM));
    g.add(tube([GX + 0.25, 0.38, s * (GZ + 0.2)], [GX + 0.25, 0.18, s * (GZ + 0.45)], 0.045, gutM));
    add(g, S('gutter') + 0.4 + i * 0.5, 0.4);
  });
  add(B(GX + 0.08, GX + 0.42, 0.1, 0.16, GZ + 0.35, GZ + 0.9, kit.mat.concreteLight), S('gutter') + 1.1, 0.3);

  // ================================================================ naive attempts
  // ch1: slab on the lawn, two halves settle and crack
  const n1aM = B(-SX, 0.38, 0, 0.12, -SZ, SZ, conc), n1bM = B(0.42, SX, 0, 0.12, -SZ, SZ, conc);
  const n1a = new THREE.Group(), n1b = new THREE.Group(); n1a.add(n1aM); n1b.add(n1bM); scene.add(n1a, n1b);
  // ch2: thin plain slab on the stone, corner snaps
  const n2 = new THREE.Group(); scene.add(n2);
  n2.add(B(-SX, 2.2, -0.2, -0.12, -SZ, SZ, conc), B(2.2, SX, -0.2, -0.12, -SZ, 1.3, conc));
  const corner = new THREE.Group(); corner.add(B(2.22, SX, -0.2, -0.12, 1.32, SZ, conc)); scene.add(corner);
  const frostM = new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0, depthWrite: false });
  const frost = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), frostM); frost.position.set(2.7, -0.3, 1.9); scene.add(frost);
  // ch3: a wall straight on the slab
  const n3 = new THREE.Group(); scene.add(n3);
  { const xs = [-GX + 0.0225]; for (let x = -2.4; x <= 2.41; x += 0.6) xs.push(x); xs.push(GX - 0.0225);
    xs.forEach((x) => n3.add(B(x - SWd / 2, x + SWd / 2, SY + 0.045, SY + 0.045 + STUD, GZ - SD, GZ, pine)));
    n3.add(B(-GX, GX, SY, SY + 0.045, GZ - SD, GZ, pine), B(-GX, GX, SY + 0.045 + STUD, SY + 0.09 + STUD, GZ - SD, GZ, pine)); }
  const dampM = new THREE.MeshBasicMaterial({ color: 0x2a1c0c, transparent: true, opacity: 0, depthWrite: false });
  const damp = new THREE.Mesh(new THREE.BoxGeometry(2 * GX + 0.02, 1, SD + 0.03), dampM); damp.position.set(0, 0, GZ - SD / 2); n3.add(damp);
  // ch6: boards straight on the frame (front + door gable)
  const n6 = new THREE.Group(); scene.add(n6); const n6b = [];
  boardsOn('F', 0.0, 0, 0, SILL - 0.03, rawM, n6, n6b); boardsOn('R', 0.0, 0, 0, SILL - 0.03, rawM, n6, n6b);
  n6b.forEach((o) => parts.splice(parts.findIndex(p => p.o === o), 1));
  const wetM = new THREE.MeshBasicMaterial({ color: 0x1d2a33, transparent: true, opacity: 0, depthWrite: false });
  const wet = new THREE.Mesh(new THREE.BoxGeometry(2 * GX + 0.1, 1, 0.06), wetM); wet.position.set(0, 0, GZ + 0.03); scene.add(wet);

  // ---------------------------------------------------------------- people, compactor, car, particles, arrows
  const worker = kit.models.person({ vest: 0xff7a1a }); scene.add(worker);
  const comp = new THREE.Group(); comp.add(kit.box(0.5, 0.06, 0.45, dark, [0, 0.03, 0]), kit.box(0.32, 0.26, 0.3, kit.mat.paint(0xe8b320), [0, 0.2, 0]), kit.box(0.2, 0.14, 0.2, dark, [0.02, 0.4, 0]));
  comp.add(stick([0.15, 0.3, 0], [0.75, 0.95, 0], 0.035, 0.035, dark, [0, 0, 1])); scene.add(comp);
  const car = kit.models.car({ color: 0x2f6fb3 }); car.rotation.y = Math.PI; scene.add(car);
  const rainM = new THREE.MeshBasicMaterial({ color: 0x9cc7ee });
  const rain = kit.particles(300, { radius: 0.022, material: rainM }); scene.add(rain);
  const arrows = Array.from({ length: 5 }, () => { const a = kit.arrow(0xe0453a, 0.06); scene.add(a); return a; });
  const wind = Array.from({ length: 4 }, () => { const a = kit.arrow(0x8fb8d8, 0.05); scene.add(a); return a; });
  const snowM = kit.mat.paint(0xf6f8fb, { roughness: 0.9 });
  const snow = [0, 1].map(() => { const o = new THREE.Mesh(unit, snowM); o.castShadow = true; scene.add(o); return o; });

  // ---------------------------------------------------------------- 2D close-ups
  const detailBase = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="160" width="1000" height="540" fill="#7a5a3a"/>
      <rect x="0" y="130" width="160" height="30" fill="#5f9e4f"/><rect x="840" y="130" width="160" height="30" fill="#5f9e4f"/><rect x="0" y="160" width="160" height="120" fill="#3f2c1c"/><rect x="840" y="160" width="160" height="120" fill="#3f2c1c"/>
      <rect x="160" y="${440}" width="680" height="6" fill="#f2f2ee" ${kit.fade(p * 5 - 0.5)}/>
      ${[0, 1, 2].map(i => `<rect x="160" y="${440 - (i + 1) * 70}" width="680" height="70" fill="${['#8f8a80', '#9a958c', '#a5a096'][i]}" ${kit.fade(p * 4 - 1 - i * 0.6)}/>`).join('')}
      <rect x="${200 + 560 * clamp(p * 1.4 - 0.4)}" y="${200}" width="70" height="20" fill="#2c3036" ${kit.fade(p * 4 - 1.2)}/>
      <g font-weight="900"><text x="20" y="230" font-size="26" fill="#ffffff">TOPSOIL</text><text x="20" y="560" font-size="28" fill="#ffffff">FIRM GROUND</text>
      <text x="500" y="475" text-anchor="middle" font-size="26" fill="#ffffff" ${kit.fade(p * 5 - 0.5)}>FABRIC</text>
      <text x="500" y="345" text-anchor="middle" font-size="30" fill="#2b2b2b" ${kit.fade(p * 3 - 1.2)}>CRUSHED STONE, LAYER BY LAYER</text>
      <text x="500" y="110" text-anchor="middle" font-size="30" fill="#2b2b2b" ${kit.fade(p * 3 - 1.6)}>COMPACT EVERY LAYER</text></g>`);
  const detailSlab = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="480" width="1000" height="220" fill="#9a958c"/>
      <rect x="260" y="380" width="740" height="100" fill="#e9eef2" ${kit.fade(p * 4)}/>
      <path d="M120 300 H200 V480 H120 Z" fill="#e9eef2" ${kit.fade(p * 4 - 0.6)}/><path d="M120 480 H260 V500 H120 Z" fill="#e9eef2" ${kit.fade(p * 4 - 0.6)}/>
      <path d="M200 300 H1000 V380 H260 V480 H200 Z" fill="#b9b6b0" ${kit.fade(p * 3 - 1.2)}/>
      ${Array.from({ length: 12 }, (_, i) => `<circle cx="${300 + i * 60}" cy="340" r="7" fill="#55606b" ${kit.fade(p * 3 - 1.0)}/>`).join('')}
      <circle cx="230" cy="440" r="8" fill="#55606b" ${kit.fade(p * 3 - 1.0)}/><circle cx="230" cy="330" r="8" fill="#55606b" ${kit.fade(p * 3 - 1.0)}/>
      <g font-weight="900"><text x="600" y="440" text-anchor="middle" font-size="28" fill="#2b2b2b" ${kit.fade(p * 4)}>INSULATION</text>
      <text x="40" y="270" font-size="26" fill="#2b2b2b" ${kit.fade(p * 4 - 0.6)}>EDGE ELEMENT</text>
      <text x="600" y="290" text-anchor="middle" font-size="28" fill="#2b2b2b" ${kit.fade(p * 3 - 1.2)}>CONCRETE + STEEL MESH</text>
      <text x="420" y="560" font-size="28" fill="#ffffff">CRUSHED STONE</text>
      <text x="40" y="620" font-size="26" fill="#2f7d4f" ${kit.fade(p * 3 - 1.6)}>THICK EDGE = A BEAM</text></g>`);
  const detailSill = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="470" width="1000" height="230" fill="#b9b6b0"/>
      <rect x="380" y="${450}" width="260" height="20" fill="#1d1f22" ${kit.fade(p * 4)}/>
      <rect x="380" y="380" width="260" height="70" fill="#9fae7a" ${kit.fade(p * 4 - 0.6)}/>
      <rect x="500" y="300" width="20" height="300" fill="#9aa3ab" ${kit.fade(p * 4 - 1.0)}/><rect x="470" y="355" width="80" height="25" fill="#9aa3ab" ${kit.fade(p * 4 - 1.2)}/>
      <rect x="420" y="40" width="180" height="340" fill="#d8b07a" opacity=".35" ${kit.fade(p * 4 - 1.6)}/>
      <g font-weight="900"><text x="680" y="468" font-size="28" fill="#1d1f22" ${kit.fade(p * 4)}>RUBBER STRIP</text>
      <text x="680" y="425" font-size="28" fill="#5c7a3a" ${kit.fade(p * 4 - 0.6)}>SILL PLATE</text>
      <text x="80" y="345" font-size="28" fill="#55606b" ${kit.fade(p * 4 - 1.0)}>ANCHOR BOLT</text>
      <text x="80" y="560" font-size="28" fill="#ffffff">DAMP CONCRETE</text>
      <text x="420" y="30" font-size="24" fill="#8a6d3b" ${kit.fade(p * 4 - 1.6)}>STUD</text></g>`);
  const detailTruss = (p) => { const s = 60 * clamp(p * 3); const k = clamp(p * 3 - 1.3);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <g ${kit.fade(1.6 - p * 3)}><path d="M${150 - s} 560 L500 220 L${850 + s} 560" stroke="#d8b07a" stroke-width="24" fill="none"/>
      <path d="M${150 - s} 560 v100 M${850 + s} 560 v100" stroke="#d8b07a" stroke-width="30"/>
      <path d="M${120 - s} 520 h-80 M${880 + s} 520 h80" stroke="#e0453a" stroke-width="10"/><path d="M${40 - s} 506 l-24 14 l24 14 z M${960 + s} 506 l24 14 l-24 14 z" fill="#e0453a"/>
      <text x="500" y="640" text-anchor="middle" font-size="30" font-weight="900" fill="#e0453a">WALLS PUSHED APART</text></g>
      <g ${kit.fade(k * 3)}><path d="M150 560 L500 220 L850 560 Z M330 560 L500 400 L670 560" stroke="#2f7d4f" stroke-width="24" fill="none" stroke-linejoin="round"/>
      <path d="M150 560 v100 M850 560 v100" stroke="#d8b07a" stroke-width="30"/>
      <text x="500" y="640" text-anchor="middle" font-size="30" font-weight="900" fill="#2f7d4f">THE TIE TAKES THE PUSH</text></g>`); };
  const detailWall = (p) => { const k = clamp(p * 2.4 - 0.2);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="140" y="40" width="140" height="560" fill="#d8b07a"/>
      <rect x="280" y="40" width="22" height="${560 * clamp(p * 3)}" fill="#f4f6f7" stroke="#c9cfd4" stroke-width="2"/>
      <rect x="302" y="40" width="40" height="${560 * clamp(p * 3 - 0.6)}" fill="#c9a273"/>
      <rect x="370" y="40" width="34" height="${560 * clamp(p * 3 - 1.0)}" fill="#3e4a55"/>
      ${[0, 1, 2].map(i => `<path d="M356 ${560 - ((p * 380 + i * 170) % 500)} v-60 m0 0 l-10 16 m10 -16 l10 16" stroke="#2f7fd0" stroke-width="5" fill="none" ${kit.fade(k * 2 - 1)}/>`).join('')}
      <path d="M700 120 q60 0 60 50 v40" stroke="#9aa3ab" stroke-width="26" fill="none" ${kit.fade(p * 3 - 1.5)}/><path d="M600 100 h160" stroke="#dfe3e6" stroke-width="30" ${kit.fade(p * 3 - 1.5)}/>
      <g font-weight="900"><text x="60" y="660" font-size="26" fill="#8a6d3b">STUD</text>
      <text x="430" y="200" font-size="28" fill="#7d8790" ${kit.fade(p * 3)}>WINDPROOF WRAP</text>
      <text x="430" y="300" font-size="28" fill="#2f7fd0" ${kit.fade(p * 3 - 1)}>AIR GAP</text>
      <text x="430" y="400" font-size="28" fill="#3e4a55" ${kit.fade(p * 3 - 1.2)}>CLADDING</text>
      <text x="610" y="270" font-size="28" fill="#55606b" ${kit.fade(p * 3 - 1.5)}>GUTTER</text></g>`); };

  // ---------------------------------------------------------------- rewind windows
  const R1 = [E('crack') - 0.2, S('dig') + 0.3], R2 = [E('frost') - 0.2, S('insul') + 0.2], R3 = [E('slide') - 0.2, S('sill') + 0.2];
  const R4 = [E('droop') - 0.2, S('glulam') + 0.2], R5 = [E('spread') - 0.2, S('truss') + 0.2], R6 = [E('leak') - 0.2, S('wrap') + 0.1];
  const buildIn = (list, t, a, b) => list.forEach((o, i) => { if (!o.userData.base) o.userData.base = o.position.clone();
    const ti = lerp(a, b, i / Math.max(1, list.length - 1)); o.visible = t >= ti; o.position.copy(o.userData.base); o.position.y += 0.6 * (1 - ramp(t, ti, ti + 0.3, 'out')); });

  // ================================================================= per frame
  function update(t) {
    let shake = 0;
    for (const p of parts) { p.o.visible = t >= p.t && !(p.o.userData.strap && t > S('clad')); if (!p.o.visible) continue; p.o.position.copy(p.base); p.o.position.y += p.drop * (1 - ramp(t, p.t, p.t + 0.35, 'out')); }

    // ---------------- ch1: naive slab on the lawn
    const te1 = rew(t, S('naive'), R1[0], R1[1]);
    const n1on = t > S('naive') + 0.4 && t < R1[1];
    const pour1 = ramp(te1, S('naive') + 0.4, E('naive') - 0.2, 'out'), set1 = ramp(te1, S('crack') + 1.0, E('crack') - 0.5, 'in');
    [n1a, n1b].forEach((o) => { o.visible = n1on; const m = o.children[0]; m.scale.y = Math.max(0.02, pour1); m.position.y = 0.06 * m.scale.y; });
    if (n1on) { pivotRot(n1a, [-SX, 0, 0], 0.04 * set1, -0.05 * set1, -0.02 * set1); pivotRot(n1b, [SX, 0, 0], -0.03 * set1, 0.08 * set1, -0.06 * set1);
      n1a.position.y += 0.06 * pour1 * 0 ; }
    shake += 0.4 * kit.window(t, E('crack') - 0.7, E('crack') - 0.1, 0.05, 0.4);
    // dig: pit fill goes, pile grows (time-lapse)
    const dg = ramp(t, S('dig') + 0.3, S('dig') + 2.2, 'inOut');
    pitGrass.visible = dg < 0.35; pitTop.visible = dg < 0.7; pitSub.visible = dg < 0.999;
    pitGrass.scale.y = Math.max(0.01, 1 - dg / 0.35); pitTop.scale.y = Math.max(0.01, 1 - clamp((dg - 0.2) / 0.5)); pitSub.scale.y = Math.max(0.01, 1 - clamp((dg - 0.6) / 0.4));
    pitTop.position.y = -0.3 + 0.24 * pitTop.scale.y / 2; pitSub.position.y = -0.5 + 0.2 * pitSub.scale.y / 2; pitGrass.position.y = -0.06 + 0.06 * pitGrass.scale.y / 2;
    pile.scale.set(1.0 + 0.6 * dg, 0.05 + 1.1 * dg, 0.8 + 0.4 * dg);
    fabricM.opacity = 0.85 * ramp(t, S('dig') + 2.3, S('dig') + 2.8) * (1 - ramp(t, S('compact') - 0.2, S('compact') + 0.2));
    // stone layers: tip in 0.14 thick, compact to 0.1 as the plate passes
    const lt = [S('dig') + 3.0, S('compact') + 0.2, S('compact') + 1.9], passD = 1.5;
    let compX = null, compZ = 0;
    layers.forEach((o, i) => { const a = lt[i]; o.visible = t > a;
      const k = ramp(t, a + 0.35, a + 0.35 + passD); const th = lerp(1.4, 1.0, k); o.scale.y = o.visible ? th * ramp(t, a, a + 0.3, 'out') + 0.001 : 1; o.position.y = -0.5 + i * 0.1 + 0.05 * o.scale.y;
      if (t > a + 0.35 && t < a + 0.35 + passD) { compX = lerp(-3.1, 3.1, k); compZ = 0.9 - i * 0.9; } });
    comp.visible = compX !== null || (t > S('dig') + 2.8 && t < E('term1'));
    const layerTop = (n) => -0.5 + 0.1 * n + 0.04 * (1 - ramp(t, lt[n - 1] + 0.35, lt[n - 1] + 0.35 + passD));
    const nDone = lt.filter(a => t > a).length || 0;
    const cy = nDone ? layerTop(nDone) : -0.5;
    const cx = compX ?? 3.1; comp.position.set(cx, cy, compZ); comp.rotation.y = Math.PI; comp.position.y += 0.004 * Math.sin(t * 90);

    // ---------------- ch2: thin slab, frost, corner snaps under a car wheel
    const te2 = rew(t, S('thin'), R2[0], R2[1]);
    const n2on = t > S('thin') + 0.2 && t < R2[1];
    n2.visible = corner.visible = n2on;
    if (n2on) { const k = ramp(te2, S('thin') + 0.2, S('thin') + 1.2, 'out'); n2.scale.y = corner.scale.y = Math.max(0.02, k);
      const snap = ramp(te2, S('frost') + 2.6, S('frost') + 3.4, 'in'); pivotRot(corner, [2.22, -0.12, 1.32], 0.5 * snap, -0.3 * snap, -0.08 * snap); }
    frost.visible = n2on; frostM.opacity = 0.55 * ramp(te2, S('frost') + 0.2, S('frost') + 1.8);
    frost.scale.set(0.8 * ramp(te2, S('frost') + 0.2, S('frost') + 1.8) + 0.01, 0.25, 0.5);
    arrows[0].set([2.7, 1.3, 1.75], [0, -1, 0], 1.1, kit.window(te2, S('frost') + 1.6, S('frost') + 3.6, 0.3, 0.3) * (t < R2[1] ? 1 : 0));
    shake += 0.4 * kit.window(t, S('frost') + 3.2, S('frost') + 3.9, 0.05, 0.4);
    rebar.visible = t > S('rebar') + 0.1 && t < pourT + 0.6;
    rebar.children.forEach((r, i) => { r.visible = t > S('rebar') + 0.1 + i * 0.03; });
    const pour = ramp(t, pourT, pourT + 1.4, 'inOut');
    slab.visible = t > pourT; slab.scale.y = Math.max(0.01, pour); slab.position.y = (1 - pour) * -0.2 * 0;

    // ---------------- ch3: wall on bare concrete: damp, then slides off
    const te3 = rew(t, S('stand'), R3[0], R3[1]);
    n3.visible = t > S('stand') + 0.2 && t < R3[1];
    const dk = ramp(te3, S('wick') + 0.6, E('wick'), 'linear');
    dampM.opacity = 0.6 * dk; damp.scale.y = 0.05 + 0.5 * dk; damp.position.y = SY + (0.05 + 0.5 * dk) / 2;
    const slide = ramp(te3, S('slide') + 0.6, S('slide') + 1.6, 'in'), tip = ramp(te3, S('slide') + 1.4, E('slide') - 0.1, 'in');
    if (n3.visible) { pivotRot(n3, [0, SY, GZ], 1.25 * tip, 0); n3.position.z += 0.25 * slide; n3.position.y -= 0.1 * tip;
      n3.children.forEach((c, i) => { if (c === damp) return; if (!c.userData.base) c.userData.base = c.position.clone(); const ti = lerp(S('stand') + 0.3, E('stand') - 0.3, i / n3.children.length);
        c.visible = te3 > ti; c.position.copy(c.userData.base); c.position.y += 0.8 * (1 - ramp(te3, ti, ti + 0.3, 'out')); }); }
    wind.forEach((w, i) => { const u = fract(t * 0.9 + i * 0.29); w.set([-1.5 + 1.2 * i, 0.8 + 0.5 * i, 3.6 - 0.6 * u], [0, 0, -1], 0.7, kit.window(t, S('slide') + 0.1, E('slide') - 0.2, 0.3, 0.3) * (t < R3[0] ? 1 : 0)); });
    // wind on the cladding (ch6) reuses the same arrows
    if (t > S('leak') - 0.2 && t < R6[0]) wind.forEach((w, i) => { const u = fract(t * 0.9 + i * 0.29); w.set([-2.2 + 1.4 * i, 1.0 + 0.4 * i, GZ + 1.6 - 0.9 * u], [0, -0.1, -1], 0.6, kit.window(t, S('leak') + 0.1, E('leak') - 0.1, 0.3, 0.3)); });
    shake += 0.4 * kit.window(t, E('slide') - 0.5, E('slide') + 0.1, 0.05, 0.4);

    // ---------------- ch4: plain top plate droops, door jams
    const te4 = rew(t, S('wide'), R4[0], R4[1]);
    plainTop.visible = t > S('term3') + 1.6 && t < R4[1] + 0.3;
    const dr = t < R4[1] ? ramp(te4, S('droop') + 0.4, E('droop') - 0.4, 'in') : 0;
    plainTop.bend(0.22 * dr);
    [1, 2, 3].forEach((k) => arrows[k].set([gxc, WT + 0.9, (k - 2) * 0.8], [0, -1, 0], 0.7, kit.window(te4, S('droop') + 0.1, E('droop') - 0.2, 0.3, 0.3) * (t < R4[1] ? 1 : 0)));
    shake += 0.2 * kit.window(t, E('droop') - 0.6, E('droop'), 0.05, 0.4);
    // door: appears with the frame in ch4, jams, then rolls up in the outro
    doorG.visible = t > S('wide') + 0.4;
    const jam = dr, open = ramp(t, S('outro1') + 0.2, S('outro1') + 2.0, 'inOut');
    doorP.rotation.x = 0.06 * jam; doorP.position.y = -0.1 * jam;
    const dh = Math.max(0.02, (1 - open) * DOORH); doorPanel.scale.y = dh / DOORH; doorPanel.position.y = -dh / 2;
    ribs.forEach((r, j) => { const y = -dh + (j + 1) * 0.3; r.position.y = y; r.visible = y < -0.06; });
    drum.visible = t > S('glulam') + 1.2;

    // ---------------- ch5: rafters spread the walls, then trusses
    const te5 = rew(t, S('rafter'), R5[0], R5[1]);
    const sp = t > S('rafter') && t < R5[1] ? ramp(te5, S('spread') + 0.8, E('spread') - 0.2, 'in') : 0;
    const lean = 0.07 * sp;
    pivotRot(wallF, [0, SILL, GZ], lean, 0); pivotRot(wallB, [0, SILL, -GZ], -lean, 0);
    const zf = GZ + (WT - SILL) * Math.sin(lean), yf = footY - (WT - SILL) * (1 - Math.cos(lean));
    const yr = yf + Math.sqrt(Math.max(0.01, RL * RL - zf * zf));
    const rafT = times(S('rafter') + 0.3, E('rafter') - 0.4, RX.length);
    rafters.forEach(({ x, pair }, i) => pair.forEach((o, j) => { const s = j ? -1 : 1;
      const vis = t > rafT[i]; o.visible = vis; if (!vis) return;
      const drop = 0.8 * (1 - ramp(t, rafT[i], rafT[i] + 0.35, 'out'));
      const d = [s * zf, yf - yr], L = Math.hypot(...d), ex = EAVE * RL / RUN;
      const ez = s * zf + d[0] / L * ex, ey = yf + d[1] / L * ex;
      place(o, [x, yr + drop, s * 0.02], [x, ey + drop, ez], [1, 0, 0]); }));
    const snowK = t > S('rafter') && t < R5[1] ? ramp(te5, S('spread') - 0.2, S('spread') + 1.0) : 0;
    snow.forEach((o, j) => { const s = j ? -1 : 1; o.visible = snowK > 0.01; if (!o.visible) return;
      const th = 0.3 * snowK, a = Math.atan2(yr - yf, zf); o.scale.set(2 * GX + 0.4, th, RL * 1.12); o.rotation.set(s * a, 0, 0);
      const n = new THREE.Vector3(0, 1, 0).applyEuler(o.rotation); o.position.set(0, (yr + yf) / 2 + 0.03, s * zf / 2).addScaledVector(n, 0.1 + th / 2); });
    arrows[4].set([0, WT + 0.2, GZ + 0.2], [0, 0, 1], 0.9, kit.window(te5, S('spread') + 0.8, E('spread') - 0.2, 0.3, 0.3) * (t < R5[1] ? 1 : 0));
    shake += 0.3 * kit.window(t, E('spread') - 0.7, E('spread'), 0.05, 0.4);

    // ---------------- ch6: boards straight on the frame; rain blows in, roof water splashes
    const te6 = rew(t, S('clad'), R6[0], R6[1]);
    n6.visible = t > S('clad') + 0.2 && t < R6[1];
    if (n6.visible) buildIn(n6b, te6, S('clad') + 0.3, E('clad') - 0.2);
    const wk = ramp(te6, S('leak') + 1.0, E('leak') - 0.2) * (n6.visible ? 1 : 0);
    wetM.opacity = 0.55 * wk; wet.visible = wk > 0.01; wet.scale.y = 0.05 + 0.5 * wk; wet.position.y = SY + (0.05 + 0.5 * wk) / 2;
    // rain
    const naiveRain = kit.window(t, S('leak') - 0.3, E('leak'), 0.3, 0.2) * (t < R6[0] ? 1 : 0);
    const fixRain = kit.window(t, S('gutter') + 1.2, E('term6') + 0.5, 0.4, 0.4);
    rain.begin();
    const rn = Math.max(naiveRain, fixRain);
    if (rn > 0.01) for (let i = 0; i < 220 * rn; i++) {
      const x = -3.4 + 6.8 * rand(i, 1), z = -0.2 + 3.4 * rand(i, 2), u = fract(t * 0.85 + rand(i, 3));
      const onRoof = Math.abs(x) < GX + 0.3 && z < GZ + EAVE;
      const roofHere = (zz) => footY + 0.12 + (RUN - zz) * RISE / RUN;
      let px = x, py, pz = z;
      if (!onRoof) { py = lerp(5.2, 0.1, u); }
      else if (u < 0.55) py = lerp(5.2, roofHere(z), u / 0.55);
      else if (u < 0.8) { const v = (u - 0.55) / 0.25; pz = lerp(z, GZ + EAVE + 0.05, v); py = roofHere(pz); }
      else {
        const v = (u - 0.8) / 0.2;
        if (fixRain > naiveRain) { // in the gutter: flow to the downpipe at +x, then out of the outlet
          if (v < 0.5) { px = lerp(x, GX + 0.25, v * 2); pz = GZ + EAVE + 0.05; py = eaveY - 0.03; }
          else { const w = (v - 0.5) * 2; px = GX + 0.25; pz = w < 0.8 ? GZ + 0.2 : lerp(GZ + 0.2, GZ + 0.7, (w - 0.8) * 5); py = w < 0.8 ? lerp(eaveY - 0.3, 0.3, w / 0.8) : 0.16; }
        } else { pz = GZ + EAVE + 0.05 + 0.1 * v; py = lerp(eaveY, 0.05, v); if (v > 0.9) { pz -= 0.3 * (v - 0.9) * 10; py = 0.05 + 0.25 * (v - 0.9) * 10 * (1 - (v - 0.9) * 10); } }
      }
      rain.push(px, py, pz, 1);
    }
    rain.end();

    // ---------------- people
    let wx = -4.2, wz = 1.6, wr = 1.2, ww = 0;
    if (compX !== null) { wx = compX + 0.85; wz = compZ; wr = -Math.PI / 2; ww = 1; }
    const wy = compX !== null ? cy : 0;
    worker.visible = t > S('dig') && t < S('outro1');
    worker.position.set(wx, wy, wz); worker.rotation.y = wr; worker.walk(wx / 0.32, ww);
    // car: waits on the drive in ch4 (as a size reference), drives in for the outro
    const drive = ramp(t, S('outro1') + 1.4, E('outro2') - 0.4, 'inOut');
    car.visible = t > S('wide') - 0.3;
    const carX = lerp(6.8, -0.6, drive); car.position.set(carX, SY, 0); car.setWheels(-carX);

    // ---------------------------------------------------------------- camera
    const WIDE = { pos: [8.5, 5.4, 12.5], target: [0.4, 1.4, 0], fov: 40 };
    const CUT = { pos: [4.5, 1.2, 8.2], target: [0.5, -0.3, 1.2], fov: 40 };
    const cam = kit.camKeys(t, [
      { t: 0, pos: [10, 6.5, 15], target: [0.4, 0.6, -0.5], fov: 40 },
      { t: S('naive') + 0.6, pos: [7.5, 3.8, 10], target: [0, 0.1, 0], move: 1.8 },
      { t: S('dig') + 0.6, ...CUT, move: 1.6 },
      { t: S('thin') + 0.6, pos: [7.0, 2.6, 8.4], target: [1.2, 0, 0.8], move: 1.4 },
      { t: S('rebar') + 0.6, pos: [4.0, 4.6, 8.4], target: [0.2, 0, 0], move: 1.6 },
      { t: S('stand') + 0.4, pos: [3.5, 2.4, 9.0], target: [0, 1.0, 1.2], move: 1.4 },
      { t: S('sill') + 0.5, pos: [2.2, 1.6, 5.0], target: [0.4, 0.2, 1.6], move: 1.4 },
      { t: S('term3') + 0.2, ...WIDE, move: 1.4 },
      { t: S('wide') + 0.4, pos: [10.4, 3.4, 8.4], target: [2.8, 1.3, 0], move: 1.6 },
      { t: S('rafter') + 0.4, pos: [6.5, 5.2, 11], target: [0, 2.6, 0], move: 1.6 },
      { t: S('strap') + 0.2, pos: [5.0, 4.4, 8.6], target: [0.8, 2.6, 1.4], move: 1.4 },
      { t: S('term5') + 0.2, ...WIDE, move: 1.4 },
      { t: S('leak') + 0.2, pos: [5.5, 2.6, 9.4], target: [1.0, 1.2, 1.6], move: 1.4 },
      { t: S('gutter') + 0.4, pos: [8.0, 3.2, 8.6], target: [2.0, 1.4, 1.0], move: 1.6 },
      { t: S('outro1') + 0.6, pos: [10, 3.2, 6.0], target: [1.5, 1.0, 0], move: 2.0 },
      { t: E('outro2') + 0.8, ...WIDE, move: 2.4 },
    ]);
    if (P) { cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.3); cam.pos[1] += 0.6; cam.target[1] += 0.3; }

    // ---------------------------------------------------------------- close-ups + labels
    let detail = null;
    const dw = (a, b) => kit.window(t, a, b, 0.4, 0.35);
    const d1 = dw(S('compact') + 0.2, S('term1') + 0.05), d2 = dw(S('insul') + 0.3, S('term2') + 0.05), d3 = dw(S('sill') + 0.6, S('term3') + 0.05);
    const d4 = dw(S('truss') + 0.2, S('strap') + 0.4), d5 = dw(S('wrap') + 0.6, S('term6') + 0.05);
    if (d1 > 0) detail = { svg: detailBase(ramp(t, S('dig') + 0.5, E('compact'), 'linear')), p: d1, anchor: [0, -0.25, Z1], tag: 'CROSS-SECTION' };
    if (d2 > 0) detail = { svg: detailSlab(ramp(t, S('insul') + 0.3, E('rebar'), 'linear')), p: d2, anchor: [-SX, 0, SZ], tag: 'SLAB EDGE' };
    if (d3 > 0) detail = { svg: detailSill(ramp(t, S('sill') + 0.6, E('sill'), 'linear')), p: d3, anchor: [0, SILL, GZ - 0.06], tag: 'WALL FOOT' };
    if (d4 > 0) detail = { svg: detailTruss(ramp(t, S('truss') - 0.4, E('truss'), 'linear')), p: d4, anchor: [0, footY + 0.6, 0], tag: 'FORCES' };
    if (d5 > 0) detail = { svg: detailWall(ramp(t, S('wrap') + 0.6, E('gutter'), 'linear')), p: d5, anchor: [-1.5, 1.2, GZ + 0.1], tag: 'WALL SECTION' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('TOPSOIL', [-4.6, -0.15, Z1 + 0.1], S('crack') + 0.2, E('crack') - 0.6),
      lab('CRACK', [0.4, 0.5, 1.6], E('crack') - 0.8, E('crack') + 0.2),
      lab('TIME-LAPSE', [-3.0, 3.0, -1.5], S('dig') + 0.3, E('compact')),
      lab('FROST', [2.8, 0.3, 2.4], S('frost') + 0.6, S('frost') + 2.4),
      lab('CAR WHEEL', [2.7, 1.6, 1.8], S('frost') + 1.8, S('frost') + 3.4),
      lab('EDGE ELEMENT', [-SX, 0.4, SZ + 0.3], S('insul') + 2.0, E('insul') + 0.3),
      lab('STEEL MESH', [0.5, 0.35, 1.0], S('rebar') + 0.4, S('rebar') + 1.8),
      lab('DAMP', [-1.5, 0.6, GZ + 0.2], S('wick') + 1.0, E('wick')),
      lab('WIND', [-1.0, 2.2, 3.2], S('slide') + 0.2, E('slide') - 0.3),
      lab('TIME-LAPSE', [-3.0, 3.6, -1.5], S('term3'), E('wide') - 0.4),
      lab('WIDER THAN A CAR', [GX + 0.3, OT + 0.3, 0], S('wide') + 0.6, E('wide') + 0.2),
      lab('DROOPS', [GX + 0.2, WT + 0.4, 0], S('droop') + 1.0, E('droop') - 0.2),
      lab('GLULAM BEAM', [GX + 0.2, OT + 0.6, 0.6], S('glulam') + 1.4, E('glulam') + 0.3),
      lab('SNOW', [0, ridgeY0 + 0.5, 1.0], S('spread') + 0.2, S('spread') + 1.6),
      lab('TIE', [0, footY + 0.2, GZ + 0.3], S('truss') + 1.0, E('truss') + 0.2),
      lab('STRAP', [2.4, WT - 0.2, GZ + 0.3], S('strap') + 0.6, E('strap') + 0.2),
      lab('GUTTER', [-1.5, eaveY + 0.25, GZ + EAVE + 0.2], S('gutter') + 0.8, E('gutter') + 0.4),
      lab('STONE', [-2.4, -0.3, Z1 + 0.05], S('outro2') + 0.4, E('outro2') + 0.4),
      lab('BEAM', [GX + 0.2, OT + 0.6, 0.6], S('outro2') + 1.6, E('outro2') + 0.4),
    ];
    return { camera: kit.drift(cam, t, 0.2), sky: ['#8fc3ea', '#eef4f0'], shake, detail, labels };
  }
  return { update };
}
