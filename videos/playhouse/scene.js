// Playhouse - a garden diorama: a lawn on a soil block (front face cut open), a tree, a fence.
// A 2.4 x 1.8 m playhouse is built step by step; each "naive" attempt fails, rewinds, and the real part goes in.
// Coordinates: x along the house's long side, y up, z toward the viewer (front wall with the door faces +z).
export default function build({ THREE, kit, scene, T, orient }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';
  kit.lights({ sun: [6, 12, 9], extent: 9 });

  // ---------------------------------------------------------------- dimensions
  const X0 = -6, X1 = 6, Z0 = -4.5, Z1 = 3.6, BASE = -1.4;
  const HX = 1.2, HZ = 0.9;                     // half footprint of the frame (outer faces)
  const PL = 0.33;                              // plinth top
  const BT = PL + 0.17, JT = BT + 0.145, FY = JT + 0.03; // beam top, joist top, floor top
  const WH = 1.4, WT = FY + WH;                 // wall height, top of the top plate
  const PITCH = 0.75 / 0.9, EAVE = 0.3, GAB = 0.22;
  const roofY = (z) => WT + 0.06 + (HZ - Math.abs(z)) * PITCH;       // rafter centre line
  const ROOF_N = 1 / Math.sqrt(1 + PITCH * PITCH);                   // cos of the pitch

  // ---------------------------------------------------------------- materials
  const grassM = kit.mat.grass, soilM = kit.mat.mud, gravelM = kit.mat.gravel, conc = kit.mat.concreteLight;
  const pine = kit.surface(0xd8b07a, 'concrete', { scale: 2.5, bump: 0.25, roughness: 0.8 });
  const treated = kit.surface(0x9fae7a, 'concrete', { scale: 2.5, bump: 0.25, roughness: 0.8 }); // pressure-treated (green tint)
  const ply = kit.surface(0xcfa877, 'concrete', { scale: 4, bump: 0.15, roughness: 0.8 });
  const red = kit.mat.paint(0xa8322a, { roughness: 0.75 }), white = kit.mat.paint(0xf2efe6, { roughness: 0.6 });
  const felt = kit.mat.paint(0x2f3236, { roughness: 0.95 }), dark = kit.mat.paint(0x2c3036);
  const rawM = kit.surface(0xc9a273, 'concrete', { scale: 2.5, bump: 0.25, roughness: 0.85 });

  // ---------------------------------------------------------------- garden
  scene.add(kit.box(X1 - X0, -0.08 - BASE, Z1 - Z0, soilM, [0, (BASE - 0.08) / 2, (Z0 + Z1) / 2]));
  scene.add(kit.box(X1 - X0 - 0.06, 0.08, Z1 - Z0 - 0.06, grassM, [0, -0.04, (Z0 + Z1) / 2]));
  for (let i = 0; i < 3; i++) { const tr = kit.models.tree({ seed: 3 + i * 7, height: 2.6 + rand(i, 2) }); tr.position.set(-4.6 + i * 0.9, 0, -3.2 + rand(i, 5) * 0.8); scene.add(tr); }
  { const tr = kit.models.tree({ seed: 21, height: 3.2 }); tr.position.set(4.4, 0, -3.0); scene.add(tr); }
  // fence at the back
  for (let x = X0 + 0.3; x < X1 - 0.2; x += 0.16) scene.add(kit.box(0.1, 0.9 + 0.05 * Math.sin(x * 9), 0.025, white, [x, 0.45, Z0 + 0.25]));
  scene.add(kit.box(X1 - X0 - 0.4, 0.07, 0.04, white, [0, 0.6, Z0 + 0.21]), kit.box(X1 - X0 - 0.4, 0.07, 0.04, white, [0, 0.25, Z0 + 0.21]));

  // ---------------------------------------------------------------- helpers
  const xa = new THREE.Vector3(), ya = new THREE.Vector3(), za = new THREE.Vector3(), m4 = new THREE.Matrix4();
  /** A board from a to b (centre line), `w` across in its plane, `th` along `normal`. */
  const stick = (a, b, w, th, mat, normal = [0, 0, 1]) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    const o = new THREE.Mesh(new THREE.BoxGeometry(L, w, th), mat); o.castShadow = o.receiveShadow = true;
    xa.copy(B).sub(A).normalize(); za.set(...normal); za.sub(xa.clone().multiplyScalar(za.dot(xa))).normalize(); ya.crossVectors(za, xa);
    m4.makeBasis(xa, ya, za); o.quaternion.setFromRotationMatrix(m4); o.position.copy(A).add(B).multiplyScalar(0.5); return o;
  };
  /** A subdivided box that can bend: set(k) moves vertex y by -k * fn(x, z) (local coords). */
  const bendBox = (w, h, d, mat, sx, sz, fn) => {
    const g = new THREE.BoxGeometry(w, h, d, sx, 1, sz), p = g.attributes.position, base = p.array.slice();
    const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true;
    o.bend = (k) => { for (let v = 0; v < p.count; v++) p.setY(v, base[v * 3 + 1] - k * fn(base[v * 3], base[v * 3 + 2])); p.needsUpdate = true; g.computeVertexNormals(); };
    return o;
  };
  const parts = [];
  const add = (o, t, drop = 0.5, parent = scene) => { parent.add(o); parts.push({ o, t, base: o.position.clone(), drop }); return o; };
  const times = (a, b, n) => Array.from({ length: n }, (_, i) => lerp(a, b, n > 1 ? i / (n - 1) : 0));
  const rew = (t, a0, r0, r1) => (t < r0 ? t : t < r1 ? lerp(r0, a0, kit.ease.inOut((t - r0) / (r1 - r0))) : a0);
  const pivotRot = (g, piv, rx, rz) => { g.position.set(0, 0, 0); g.rotation.set(rx, 0, rz); g.updateMatrix();
    const v = new THREE.Vector3(...piv).applyEuler(new THREE.Euler(rx, 0, rz)); g.position.set(piv[0] - v.x, piv[1] - v.y, piv[2] - v.z); };

  // ================================================================ ch1: gravel bed + plinths
  const gravel = kit.box(2.9, 0.38, 2.2, gravelM, [0, -0.35 + 0.19 + 0.03, 0]); scene.add(gravel); // top at y = 0.03
  const PX = [-1.05, 0, 1.05], PZ = [-0.8, 0.8];
  const plT = times(S('plinth') + 1.2, E('plinth') - 0.3, 6);
  PX.forEach((x, i) => PZ.forEach((z, j) => add(kit.box(0.2, PL - 0.03, 0.2, conc, [x, 0.03 + (PL - 0.03) / 2, z]), plT[i * 2 + j], 0.6)));
  const level = new THREE.Group(); level.add(kit.box(0.6, 0.05, 0.05, kit.mat.paint(0xf2c230), [0, 0, 0]), kit.box(0.1, 0.1, 0.11, kit.mat.paint(0x7fd36b, { emissive: 0x245a1a }), [0, 0, 0]));
  scene.add(level);

  // ================================================================ ch2: beams, joists, floor deck
  const beams = PZ.map((z, j) => add(kit.box(2.3, 0.17, 0.07, treated, [0, PL + 0.085, z]), S('beams') + 0.1 + j * 0.5, 0.6));
  const JX = [-1.1725, -0.6, 0, 0.6, 1.1725];
  const jT = times(S('beams') + 1.2, E('beams') - 0.4, JX.length);
  JX.forEach((x, i) => add(kit.box(0.045, 0.145, 1.71, treated, [x, BT + 0.0725, 0]), jT[i], 0.5));
  [-0.8775, 0.8775].forEach((z) => add(kit.box(2.31, 0.09, 0.045, treated, [0, BT + 0.0725, z]), E('beams') - 0.2, 0.4));
  const deck = add(kit.box(2.35, 0.03, 1.75, ply, [0, JT + 0.015, 0]), S('term2') - 0.4, 0.6);
  // diagonal tapes (transparent, so no flicker with the deck)
  const tapeM = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0, depthWrite: false });
  const diag = Math.hypot(2.4, 1.8), ang = Math.atan2(1.8, 2.4);
  const tapes = [1, -1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(diag, 0.012, 0.03), tapeM); m.position.set(0, JT + 0.02, 0); m.rotation.y = s * ang; scene.add(m); return m; });

  // ================================================================ ch3/4: wall frames (racking group)
  const walls = new THREE.Group(); scene.add(walls); walls.matrixAutoUpdate = false;
  const SW = 0.045, SD = 0.07;                  // stud width (in wall plane) and depth
  const wallT = (k) => S('studs') + 0.2 + k * 0.55;  // time-lapse: wall k goes up
  // front wall (z = +HZ) and back wall (z = -HZ): studs every 0.6, plates in pieces so the door can be cut
  const studXs = [-1.1775, -0.6, 0, 0.6, 1.1775];
  const frontCut = [];                          // stud at x = 0 + bottom plate middle (removed at 'cut')
  const topMid = [];                            // front top plate over the door (sags)
  [HZ, -HZ].forEach((zf, w) => {
    const zc = zf - Math.sign(zf) * SD / 2, t = wallT(w === 0 ? 0 : 1);
    const g = new THREE.Group(); walls.add(g);
    studXs.forEach((x) => { const s = kit.box(SW, WH - 0.09, SD, pine, [x, FY + WH / 2, zc]); g.add(s); if (w === 0 && x === 0) frontCut.push(s); });
    if (w === 0) {
      const bl = kit.box(HX * 2 - 0.5325 - 0.5325 - 0.6675 + 0.6675 - 0.0 - (HX - 0.5325) * 0 , 0, 0, pine); void bl;
      const piece = (x0, x1, y, m = pine) => kit.box(x1 - x0, 0.045, SD, m, [(x0 + x1) / 2, y, zc]);
      g.add(piece(-HX, -0.5325, FY + 0.0225), piece(0.5325, HX, FY + 0.0225));
      const mid = piece(-0.5325, 0.5325, FY + 0.0225); g.add(mid); frontCut.push(mid);
      g.add(piece(-HX, -0.6225, WT - 0.0225), piece(0.6225, HX, WT - 0.0225));
      const tm = bendBox(1.245, 0.045, SD, pine, 16, 1, (x) => Math.max(0, 1 - (x / 0.6225) ** 2)); tm.position.set(0, WT - 0.0225, zc); g.add(tm); topMid.push(tm);
    } else {
      g.add(kit.box(HX * 2, 0.045, SD, pine, [0, FY + 0.0225, zc]), kit.box(HX * 2, 0.045, SD, pine, [0, WT - 0.0225, zc]));
    }
    add(g, t, 0.9, walls);
  });
  // side walls (x = +-HX), between the front and back walls; the right one gets a window
  const sideZs = [-0.8075, -0.2075, 0.3925, 0.8075];
  [-HX, HX].forEach((xf, w) => {
    const xc = xf - Math.sign(xf) * SD / 2, t = wallT(2 + w);
    const g = new THREE.Group(); walls.add(g);
    sideZs.forEach((z) => g.add(kit.box(SD, WH - 0.09, SW, pine, [xc, FY + WH / 2, z])));
    g.add(kit.box(SD, 0.045, 2 * HZ - 2 * SD, pine, [xc, FY + 0.0225, 0]), kit.box(SD, 0.045, 2 * HZ - 2 * SD, pine, [xc, WT - 0.0225, 0]));
    add(g, t, 0.9, walls);
  });
  // bracing (ch3): diagonal boards on the inside faces of the studs
  const bT = times(S('brace') + 0.4, S('brace') + 2.4, 6);
  const fzI = HZ - SD - 0.0115, sxI = HX - SD - 0.0115, by0 = FY + 0.07, by1 = WT - 0.07;
  [[[-HX + 0.05, by0, fzI], [-0.62, by1, fzI], [0, 0, 1]], [[HX - 0.05, by0, fzI], [0.62, by1, fzI], [0, 0, 1]],
   [[-HX + 0.05, by0, -fzI], [0, by1, -fzI], [0, 0, 1]], [[HX - 0.05, by0, -fzI], [0, by1, -fzI], [0, 0, 1]],
   [[-sxI, by0, -HZ + 0.08], [-sxI, by1, 0.75], [1, 0, 0]], [[sxI, by0, -HZ + 0.08], [sxI, by1, -0.23], [1, 0, 0]],
  ].forEach(([a, b, n], i) => add(stick(a, b, 0.095, 0.022, pine, n), bT[i], 0.4, walls));
  // header + jack studs + cripple (ch4), window header + sill
  const hT = times(S('header') + 0.3, E('header') - 0.4, 6);
  const fzc = HZ - SD / 2;
  add(kit.box(SW, 1.1 - 0.045, SD, pine, [-0.555, FY + 0.045 + (1.1 - 0.045) / 2, fzc]), hT[0], 0.4, walls);
  add(kit.box(SW, 1.1 - 0.045, SD, pine, [0.555, FY + 0.045 + (1.1 - 0.045) / 2, fzc]), hT[1], 0.4, walls);
  add(kit.box(1.155, 0.17, SD + 0.0, kit.surface(0xc79a62, 'concrete', { scale: 2.5, bump: 0.25 }), [0, FY + 1.1 + 0.085, fzc]), hT[2], 0.6, walls);
  add(kit.box(SW, WT - 0.045 - (FY + 1.27), SD, pine, [0, (FY + 1.27 + WT - 0.045) / 2, fzc]), hT[3], 0.3, walls);
  const sxc = HX - SD / 2;
  add(kit.box(SD, 0.12, 0.555, pine, [sxc, FY + 1.1 + 0.06, 0.0925]), hT[4], 0.4, walls);
  add(kit.box(SD, 0.045, 0.555, pine, [sxc, FY + 0.6 - 0.0225, 0.0925]), hT[5], 0.4, walls);

  // ================================================================ ch5: roof
  const roof = new THREE.Group(); scene.add(roof);
  const RX = [-1.1775, -0.6, 0, 0.6, 1.1775];
  const rT = times(S('rafters') + 0.2, E('rafters') - 0.3, RX.length);
  RX.forEach((x, i) => {
    const g = new THREE.Group();
    [1, -1].forEach((s) => g.add(stick([x, roofY(s * (HZ + EAVE)), s * (HZ + EAVE)], [x, roofY(0.02 * s), 0.02 * s], 0.12, 0.045, pine, [1, 0, 0])));
    add(g, rT[i], 0.7, roof);
  });
  add(kit.box(2 * HX + 2 * GAB, 0.14, 0.04, pine, [0, roofY(0) + 0.0, 0]), rT[2] + 0.1, 0.6, roof);       // ridge board
  // sheathing + felt on both slopes
  const slopeLen = Math.hypot(HZ + EAVE, (HZ + EAVE) * PITCH);
  const slab = (s, off, th, mat) => { const zc = s * (HZ + EAVE) / 2, yc = (roofY(s * (HZ + EAVE)) + roofY(0)) / 2;
    const o = new THREE.Mesh(new THREE.BoxGeometry(2 * HX + 2 * GAB, th, slopeLen + 0.02), mat); o.castShadow = o.receiveShadow = true;
    o.rotation.x = s * Math.atan(PITCH); o.position.set(0, yc + (0.06 + off + th / 2) / ROOF_N * 1.0 * ROOF_N + (0.06 + off + th / 2) * (1 / ROOF_N - ROOF_N) * 0, zc);
    // move along the slope normal (up and outward)
    const n = new THREE.Vector3(0, 1, 0).applyEuler(o.rotation); o.position.set(0, yc, zc).addScaledVector(n, 0.06 + off + th / 2); return o; };
  const sheath = [1, -1].map((s, i) => add(slab(s, 0, 0.022, ply), S('felt') - 0.6 + i * 0.3, 0.5, roof));
  const feltS = [1, -1].map((s, i) => add(slab(s, 0.026, 0.03, felt), S('felt') + 0.6 + i * 0.5, 0.3, roof));
  add(kit.box(2 * HX + 2 * GAB + 0.02, 0.07, 0.2, felt, [0, roofY(0) + 0.06 / ROOF_N + 0.07, 0]), S('felt') + 1.6, 0.3, roof); // ridge cap
  void sheath; void feltS;

  // ================================================================ ch6: battens + cladding + trim + door/window
  const cl = new THREE.Group(); scene.add(cl);
  const BAT = 0.025, BTH = 0.03, BW = 0.14, GAPB = 0.006;
  const clBottom = PL + 0.02;                   // boards stop above the ground, cover the beam ends
  const gableTop = (z) => roofY(z) - 0.06 / ROOF_N - 0.02;
  const boards = [];                            // {o, x, side}
  const wallBoards = (side, off, t0, t1, bottom, matF, list, parent) => {
    // side: 'F' front (+z), 'B' back, 'L', 'R'. Returns boards placed `off` out from the frame face.
    const along = side === 'F' || side === 'B' ? 2 * HX : 2 * HZ;
    const n = Math.floor(along / (BW + GAPB)), w0 = -(n * (BW + GAPB) - GAPB) / 2;
    for (let i = 0; i < n; i++) {
      const u = w0 + i * (BW + GAPB) + BW / 2;
      let top = side === 'F' || side === 'B' ? WT : gableTop(u + Math.sign(u) * BW / 2);
      const segs = [];
      if (side === 'F' && Math.abs(u) < 0.5325 + BW / 2) { segs.push([FY + 1.27, top]); }
      else if (side === 'R' && u > -0.185 - BW / 2 + 0.01 && u < 0.37 + BW / 2 - 0.01) { segs.push([bottom, FY + 0.555], [FY + 1.22 + 0.02, top]); }
      else segs.push([bottom, top]);
      segs.forEach(([y0, y1]) => {
        const h = y1 - y0, yc = (y0 + y1) / 2, k = (u - w0) / along;
        let o;
        if (side === 'F') o = kit.box(BW, h, BTH, matF, [u, yc, HZ + off + BTH / 2]);
        if (side === 'B') o = kit.box(BW, h, BTH, matF, [u, yc, -HZ - off - BTH / 2]);
        if (side === 'R') o = kit.box(BTH, h, BW, matF, [HX + off + BTH / 2, yc, u]);
        if (side === 'L') o = kit.box(BTH, h, BW, matF, [-HX - off - BTH / 2, yc, u]);
        list.push({ o, k: side + k, u, side }); add(o, lerp(t0, t1, k), 0.6, parent);
      });
    }
  };
  // battens on the stud lines (final)
  const btT = times(S('battens') + 0.2, S('battens') + 1.6, 4);
  studXs.forEach((x) => { if (x !== 0) add(kit.box(0.045, WT - clBottom, BAT, pine, [x, (WT + clBottom) / 2, HZ + 0.003 + BAT / 2]), btT[0], 0.4, cl); add(kit.box(0.045, WT - clBottom, BAT, pine, [x, (WT + clBottom) / 2, -HZ - 0.003 - BAT / 2]), btT[1], 0.4, cl); });
  sideZs.forEach((z) => [-1, 1].forEach((s, j) => add(kit.box(BAT, gableTop(z) - clBottom, 0.045, pine, [s * (HX + 0.003 + BAT / 2), (gableTop(z) + clBottom) / 2, z]), btT[2 + j], 0.4, cl)));
  const finalBoards = [];
  wallBoards('F', BAT + 0.003, S('battens') + 1.8, S('clear') - 0.3, clBottom, rawM, finalBoards, cl);
  wallBoards('R', BAT + 0.003, S('battens') + 2.2, S('clear') + 0.4, clBottom, rawM, finalBoards, cl);
  wallBoards('B', BAT + 0.003, S('battens') + 2.6, S('clear') + 0.8, clBottom, rawM, finalBoards, cl);
  wallBoards('L', BAT + 0.003, S('battens') + 3.0, S('clear') + 1.2, clBottom, rawM, finalBoards, cl);
  // corner + opening trim (white), door leaf, window
  const trimT = S('clear') + 1.4, co = BAT + 0.003 + BTH + 0.025;
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
    add(kit.box(0.1, WT - clBottom, 0.04, white, [sx * (HX - 0.03), (WT + clBottom) / 2, sz * (HZ + co)]), trimT, 0.3, cl);
    add(kit.box(0.04, WT - clBottom, 0.1, white, [sx * (HX + co), (WT + clBottom) / 2, sz * (HZ - 0.03)]), trimT, 0.3, cl);
  });
  add(kit.box(1.2, 0.08, 0.04, white, [0, FY + 1.1 + 0.04 + 0.13, HZ + co]), trimT + 0.2, 0.3, cl);
  [-1, 1].forEach((s) => add(kit.box(0.08, 1.24, 0.04, white, [s * 0.57, FY + 0.6, HZ + co]), trimT + 0.2, 0.3, cl));
  const door = new THREE.Group(); door.position.set(-0.5325, FY + 0.01, HZ - SD / 2);
  door.add(kit.box(1.03, 1.08, 0.03, red, [0.5325, 0.54, 0]), kit.box(0.5, 0.42, 0.09, white, [0.5325, 0.76, 0]), kit.box(0.06, 0.06, 0.1, dark, [0.95, 0.54, 0]));
  add(door, trimT + 0.5, 0.0, cl);
  const winM = new THREE.MeshStandardMaterial({ color: 0xbfe0f2, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const win = new THREE.Group();
  win.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.52, 0.53), winM));
  win.add(kit.box(0.05, 0.07, 0.68, white, [0.02, 0.3, 0]), kit.box(0.05, 0.07, 0.68, white, [0.02, -0.3, 0]), kit.box(0.05, 0.54, 0.07, white, [0.02, 0, 0.3]), kit.box(0.05, 0.54, 0.07, white, [0.02, 0, -0.3]));
  win.position.set(HX + BAT + 0.043, FY + 0.85, 0.0925); add(win, trimT + 0.3, 0.0, cl);
  const paintAt = (b) => S('clear') + 0.2 + 2.4 * ((b.side === 'F' ? 0 : b.side === 'R' ? 0.25 : b.side === 'B' ? 0.5 : 0.75) + 0.25 * (b.u / (2 * HX) + 0.5));

  // ================================================================ naive attempts
  // ch1: floor straight on the lawn
  const n1 = new THREE.Group(); scene.add(n1);
  const n1M = kit.surface(0xc9a273, 'concrete', { scale: 2.5, bump: 0.25, roughness: 0.85 });
  for (let i = 0; i < 12; i++) n1.add(kit.box(2.4 / 12 - 0.01, 0.045, 1.8, n1M, [-1.2 + (i + 0.5) * 0.2, 0.0225 + 0.003, 0]));
  const rotM = new THREE.MeshBasicMaterial({ color: 0x3b2a14, transparent: true, opacity: 0, depthWrite: false });
  const rotPatch = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.05, 1.82), rotM); rotPatch.position.y = 0.025; n1.add(rotPatch);
  const ice = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfe8f5, roughness: 0.3 }));
  ice.position.set(1.15, -0.01, 0.85); scene.add(ice);
  // ch2: a sheet of plywood straight across the plinths, sagging
  const n2 = bendBox(2.44, 0.03, 1.84, ply, 24, 18, (x, z) => Math.max(0, 1 - (z / 0.82) ** 2) * (0.55 + 0.45 * Math.cos(Math.PI * x / 1.05) ** 2) * (1 - 0.2 * Math.abs(x)));
  n2.position.set(0, PL + 0.015, 0); scene.add(n2);
  const n2fn = (x, z) => Math.max(0, 1 - (z / 0.82) ** 2) * (0.55 + 0.45 * Math.cos(Math.PI * x / 1.05) ** 2) * (1 - 0.2 * Math.abs(x));
  // ch5: flat roof board with puddle + snow
  const flat = bendBox(2.6, 0.03, 2.0, ply, 20, 16, (x, z) => Math.max(0, 1 - (x / 1.3) ** 2) * Math.max(0, 1 - (z / 1.0) ** 2));
  flat.position.set(0, WT + 0.015, 0); scene.add(flat);
  const flatFn = (x, z) => Math.max(0, 1 - (x / 1.3) ** 2) * Math.max(0, 1 - (z / 1.0) ** 2);
  const snow = bendBox(2.5, 1, 1.9, kit.mat.paint(0xf6f8fb, { roughness: 0.9 }), 20, 16, flatFn); scene.add(snow);
  const puddleM = new THREE.MeshStandardMaterial({ color: 0x4f8fd0, transparent: true, opacity: 0.0, roughness: 0.05, depthWrite: false });
  const puddle = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.01, 28), puddleM); scene.add(puddle);
  // ch6: boards tight to the frame, down into the grass
  const n6 = new THREE.Group(); scene.add(n6); const n6b = [];
  wallBoards('F', 0.0, 0, 0, 0.0, n1M, n6b, n6); wallBoards('R', 0.0, 0, 0, 0.0, n1M, n6b, n6);
  n6b.forEach((b) => parts.splice(parts.findIndex(p => p.o === b.o), 1));      // driven by buildIn, not by `parts`
  const wetM = new THREE.MeshBasicMaterial({ color: 0x2a1c0c, transparent: true, opacity: 0, depthWrite: false });
  const wetF = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1, 0.03), wetM); wetF.position.set(0, 0, HZ + 0.03); scene.add(wetF);
  const wetR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, 1.82), wetM); wetR.position.set(HX + 0.03, 0, 0); scene.add(wetR);

  // ---------------------------------------------------------------- people, rain, arrows
  const kid = kit.models.person({ vest: 0x4aa3ff, trousers: 0x3a3f8f }); kid.scale.setScalar(0.62); scene.add(kid);
  const adult = kit.models.person({ vest: 0xff7a1a }); scene.add(adult);
  const rainM = new THREE.MeshBasicMaterial({ color: 0x9cc7ee });
  const rain = kit.particles(260, { radius: 0.018, material: rainM }); scene.add(rain);
  const arrows = Array.from({ length: 4 }, () => { const a = kit.arrow(0xe0453a, 0.05); scene.add(a); return a; });
  const airArrows = Array.from({ length: 3 }, () => { const a = kit.arrow(0x7fc8ff, 0.03); scene.add(a); return a; });

  // ---------------------------------------------------------------- 2D close-ups
  const detailPlinth = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="420" width="1000" height="280" fill="#6b4a2f"/><rect x="0" y="400" width="1000" height="26" fill="#5f9e4f"/>
      <rect x="250" y="${430 - 30}" width="500" height="${180}" fill="#9a958c" ${kit.fade(p * 4)}/>
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${270 + (i * 53) % 460}" cy="${420 + (i * 37) % 150}" r="9" fill="#bdb6aa" ${kit.fade(p * 4)}/>`).join('')}
      <rect x="400" y="${200}" width="200" height="200" fill="#c9c6bf" stroke="#8d8a84" stroke-width="4" ${kit.fade(p * 3 - 0.6)}/>
      <rect x="300" y="110" width="400" height="90" fill="#9fae7a" ${kit.fade(p * 3 - 1.2)}/>
      <g ${kit.fade(p * 3 - 1.6)}><path d="M220 360 C 300 320 360 300 380 250" stroke="#4aa3ff" stroke-width="8" fill="none"/><path d="M380 250 l-6 30 m6 -30 l-28 12" stroke="#4aa3ff" stroke-width="8"/>
      <path d="M780 360 C 700 320 640 300 620 250" stroke="#4aa3ff" stroke-width="8" fill="none"/><path d="M620 250 l6 30 m-6 -30 l28 12" stroke="#4aa3ff" stroke-width="8"/></g>
      <rect x="380" y="62" width="240" height="40" rx="8" fill="#f2c230" ${kit.fade(p * 3 - 2)}/><circle cx="500" cy="82" r="11" fill="#7fd36b" ${kit.fade(p * 3 - 2)}/>
      <g font-weight="900"><text x="60" y="560" font-size="30" fill="#ffffff" ${kit.fade(p * 3)}>GRAVEL BED</text>
      <text x="630" y="300" font-size="30" fill="#2b2b2b" ${kit.fade(p * 3 - 0.6)}>CONCRETE BLOCK</text>
      <text x="60" y="170" font-size="30" fill="#2b2b2b" ${kit.fade(p * 3 - 1.2)}>BEAM</text>
      <text x="40" y="300" font-size="28" fill="#2f7fd0" ${kit.fade(p * 3 - 1.6)}>AIR DRIES IT</text>
      <text x="640" y="90" font-size="28" fill="#2f7d4f" ${kit.fade(p * 3 - 2)}>LEVEL</text></g>`);
  const detailSquare = (p) => { const k = clamp(p * 2 - 0.4);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="170" y="140" width="660" height="440" fill="none" stroke="#9fae7a" stroke-width="22"/>
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${170 + i * 165 - 9}" y="140" width="18" height="440" fill="#9fae7a"/>`).join('')}
      <path d="M170 140 L${170 + 660 * k} ${140 + 440 * k}" stroke="#e8a400" stroke-width="8"/>
      <path d="M830 140 L${830 - 660 * k} ${140 + 440 * k}" stroke="#e8a400" stroke-width="8" stroke-dasharray="22 12"/>
      <path d="M170 620 h165 M170 605 v30 M335 605 v30" stroke="#2b2b2b" stroke-width="5"/>
      <text x="252" y="670" text-anchor="middle" font-size="28" font-weight="900" fill="#2b2b2b">60 cm</text>
      <text x="300" y="120" font-size="34" font-weight="900" fill="#e8a400" ${kit.fade(p * 3 - 1.2)}>A</text>
      <text x="680" y="120" font-size="34" font-weight="900" fill="#e8a400" ${kit.fade(p * 3 - 1.2)}>B</text>
      <rect x="560" y="606" width="380" height="64" rx="12" fill="#2f7d4f" ${kit.fade(p * 3 - 2)}/>
      <text x="750" y="650" text-anchor="middle" font-size="32" font-weight="900" fill="#ffffff" ${kit.fade(p * 3 - 2)}>A = B → SQUARE</text>`); };
  const detailBrace = (p) => { const s = 120 * Math.sin(Math.min(1, p * 2.2) * Math.PI / 2);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M80 560 L380 560 L${380 + s} 200 L${80 + s} 200 Z" fill="none" stroke="#e0453a" stroke-width="16"/>
      <path d="M560 560 L860 560 L860 200 L560 200 Z M560 560 L860 200" fill="none" stroke="#2f7d4f" stroke-width="16" ${kit.fade(p * 3 - 1)}/>
      <text x="${230 + s / 2}" y="640" text-anchor="middle" font-size="30" font-weight="900" fill="#e0453a">RECTANGLE FOLDS</text>
      <text x="710" y="640" text-anchor="middle" font-size="30" font-weight="900" fill="#2f7d4f" ${kit.fade(p * 3 - 1)}>TRIANGLE HOLDS</text>
      <path d="M40 200 h${30 + s * 0.6}" stroke="#e0453a" stroke-width="10"/><path d="M${70 + s * 0.6} 186 l24 14 l-24 14 z" fill="#e0453a"/>`); };
  const detailHeader = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="120" y="80" width="760" height="24" fill="#d8b07a"/><rect x="120" y="620" width="230" height="24" fill="#d8b07a"/><rect x="650" y="620" width="230" height="24" fill="#d8b07a"/>
      ${[120, 300, 856].map(x => `<rect x="${x}" y="104" width="24" height="516" fill="#d8b07a"/>`).join('')}<rect x="676" y="104" width="24" height="516" fill="#d8b07a"/>
      <rect x="326" y="250" width="24" height="370" fill="#c79a62" ${kit.fade(p * 3 - 0.3)}/><rect x="650" y="250" width="24" height="370" fill="#c79a62" ${kit.fade(p * 3 - 0.3)}/>
      <rect x="300" y="180" width="400" height="70" fill="#b5864f" ${kit.fade(p * 3 - 0.8)}/>
      <rect x="488" y="104" width="24" height="76" fill="#d8b07a" ${kit.fade(p * 3 - 1.1)}/>
      <g ${kit.fade(p * 3 - 1.5)} stroke="#e0453a" stroke-width="9" fill="none"><path d="M500 30 V160 M500 160 L 340 215 V 600 M500 160 L 660 215 V 600"/></g>
      <g font-weight="900"><text x="500" y="230" text-anchor="middle" font-size="30" fill="#ffffff" ${kit.fade(p * 3 - 0.8)}>HEADER</text>
      <text x="40" y="380" font-size="24" fill="#6d685c" ${kit.fade(p * 3 - 0.3)}>SHORT STUD</text>
      <text x="500" y="450" text-anchor="middle" font-size="34" fill="#9a958c">DOOR</text>
      <text x="720" y="60" font-size="26" fill="#e0453a" ${kit.fade(p * 3 - 1.5)}>LOAD GOES AROUND</text></g>`);
  const detailClad = (p) => { const k = clamp(p * 2.2 - 0.2);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="600" width="1000" height="100" fill="#5f9e4f"/>
      <rect x="240" y="40" width="120" height="480" fill="#d8b07a"/><rect x="200" y="520" width="200" height="80" fill="#9fae7a"/>
      <rect x="360" y="40" width="40" height="${470 * clamp(p * 3)}" fill="#c9a273"/>
      <rect x="440" y="40" width="30" height="${490 * clamp(p * 3 - 0.6)}" fill="#a8322a"/>
      ${[0, 1, 2].map(i => `<path d="M420 ${560 - ((p * 400 + i * 160) % 480)} v-60 m0 0 l-12 18 m12 -18 l12 18" stroke="#2f7fd0" stroke-width="6" fill="none" ${kit.fade(k * 2 - 0.5)}/>`).join('')}
      <path d="M520 530 V600 M505 530 h30 M505 600 h30" stroke="#2b2b2b" stroke-width="5" ${kit.fade(p * 3 - 1.6)}/>
      <g font-weight="900"><text x="60" y="200" font-size="28" fill="#2b2b2b">STUD</text>
      <text x="200" y="680" font-size="28" fill="#ffffff">FRAME ON BLOCKS</text>
      <text x="600" y="150" font-size="30" fill="#c9a273" ${kit.fade(p * 3 - 0.2)}>BATTEN</text>
      <text x="600" y="250" font-size="30" fill="#2f7fd0" ${kit.fade(p * 3 - 1)}>AIR GAP</text>
      <text x="600" y="350" font-size="30" fill="#a8322a" ${kit.fade(p * 3 - 0.8)}>PAINTED BOARD</text>
      <text x="560" y="575" font-size="26" fill="#2b2b2b" ${kit.fade(p * 3 - 1.6)}>CLEAR OF THE GROUND</text></g>`); };

  // ---------------------------------------------------------------- rewind windows
  const R1 = [E('heave') - 0.2, S('plinth') + 0.5], R2 = [E('bounce') - 0.2, S('beams') + 0.1];
  const R3 = [E('rack') - 0.2, S('brace') + 0.35], R4 = [E('sag') - 0.2, S('header') + 0.3];
  const R5 = [E('pool') - 0.2, S('rafters') + 0.2], R6 = [E('trap') - 0.2, S('battens') + 0.2];
  const buildIn = (list, t, a, b) => list.forEach((o, i) => { if (!o.userData.base) o.userData.base = o.position.clone();
    const ti = lerp(a, b, i / Math.max(1, list.length - 1)); o.visible = t >= ti; o.position.copy(o.userData.base); o.position.y += 0.6 * (1 - ramp(t, ti, ti + 0.3, 'out')); });
  const shearM = new THREE.Matrix4();

  // ================================================================= per frame
  function update(t) {
    let shake = 0;
    for (const p of parts) { p.o.visible = t >= p.t; if (!p.o.visible) continue; p.o.position.copy(p.base); p.o.position.y += p.drop * (1 - ramp(t, p.t, p.t + 0.35, 'out')); }
    gravel.visible = t > S('plinth') + 0.2;
    gravel.position.y = -0.16 + 0.03 - 0.4 * (1 - ramp(t, S('plinth') + 0.2, S('plinth') + 1.1, 'out'));
    // spirit level on the plinths (ch1) then on the beams
    const lv = kit.window(t, S('level') - 0.2, E('level') + 0.3, 0.3, 0.3);
    level.visible = lv > 0.01; level.position.set(lerp(-1.05, 1.05, ramp(t, S('level'), E('level'))), PL + 0.025 + 0.4 * (1 - lv), 0.8);

    // ---------------- ch1: floor on the lawn rots + heaves
    const te1 = rew(t, S('naive'), R1[0], R1[1]);
    n1.visible = t < R1[1] && te1 > S('naive') + 0.2;
    const lift = ramp(te1, S('heave') + 0.9, S('heave') + 2.4, 'inOut');
    if (n1.visible) { buildIn(n1.children.filter(c => c !== rotPatch), te1, S('naive') + 0.3, E('naive') - 0.4); pivotRot(n1, [-1.2, 0, -0.9], 0.16 * lift, 0.12 * lift); }
    rotM.opacity = 0.75 * ramp(te1, S('rot') + 0.8, E('rot'), 'linear') * (n1.visible ? 1 : 0);
    ice.visible = n1.visible && lift > 0.01; ice.scale.set(0.9 * lift, 0.7 * lift, 0.9 * lift);
    shake += 0.4 * kit.window(t, S('heave') + 2.1, S('heave') + 2.8, 0.05, 0.4);

    // ---------------- ch2: plywood sheet bounces
    const te2 = rew(t, S('board'), R2[0], R2[1]);
    n2.visible = t > S('board') + 0.2 && t < R2[1];
    const jumpPh = clamp((te2 - S('bounce') - 0.2) / 2.6), hop = Math.abs(Math.sin(jumpPh * Math.PI * 3)) * (jumpPh > 0 && jumpPh < 1 ? 1 : 0);
    const sag = jumpPh > 0 ? (0.05 + 0.14 * (1 - hop)) * Math.min(1, jumpPh * 6) : 0;
    n2.position.y = PL + 0.015 + 0.5 * (1 - ramp(te2, S('board') + 0.2, S('board') + 0.8, 'out')); n2.bend(sag);
    shake += 0.12 * kit.window(t, S('bounce') + 0.4, E('bounce'), 0.1, 0.2);
    tapeM.opacity = 0.95 * kit.window(t, S('square') + 0.3, S('term2') - 0.2, 0.4, 0.3);
    tapes.forEach((m, i) => m.scale.set(ramp(t, S('square') + 0.3 + i * 0.9, S('square') + 1.0 + i * 0.9, 'out') || 0.001, 1, 1));

    // ---------------- ch3: walls rack (shear about the floor)
    const te3 = rew(t, S('rack'), R3[0], R3[1]);
    const rk = t >= S('rack') && t < R3[1] ? ramp(te3, S('rack') + 1.0, E('rack') - 0.3, 'in') : 0;
    const sh = 0.55 * rk;
    shearM.set(1, sh, 0, -sh * FY, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); walls.matrix.copy(shearM); walls.matrixWorldNeedsUpdate = true;
    shake += 0.35 * kit.window(t, E('rack') - 0.8, E('rack'), 0.05, 0.4);

    // ---------------- ch4: door cut, top plate sags
    const te4 = rew(t, S('cut'), R4[0], R4[1]);
    const cutK = t >= S('cut') + 1.2;                    // studs gone from here on
    frontCut.forEach((o) => { if (t >= S('cut') + 1.2) o.visible = false; });
    const sagK = t >= S('sag') && t < R4[1] ? ramp(te4, S('sag') + 0.8, E('sag') - 0.3, 'in') : 0;
    topMid[0].bend(0.18 * sagK); void cutK;
    shake += 0.25 * kit.window(t, E('sag') - 0.8, E('sag'), 0.05, 0.4);

    // ---------------- ch5: flat roof, rain, puddle, snow, drips
    const te5 = rew(t, S('flat'), R5[0], R5[1]);
    flat.visible = t > S('flat') + 0.2 && t < R5[1];
    const snowK = ramp(te5, S('pool') + 1.8, E('pool') - 0.1, 'inOut'), poolK = ramp(te5, S('pool') + 0.3, S('pool') + 2.2);
    flat.position.y = WT + 0.015 + 0.6 * (1 - ramp(te5, S('flat') + 0.2, S('flat') + 0.9, 'out')); flat.bend(0.16 * snowK);
    puddle.visible = flat.visible && poolK > 0.01; puddleM.opacity = 0.7 * poolK * (1 - snowK);
    puddle.scale.set(0.9 * poolK, 1, 0.75 * poolK); puddle.position.set(0, WT + 0.03 - 0.16 * snowK, 0);
    snow.visible = flat.visible && snowK > 0.01; snow.scale.y = 0.02 + 0.18 * snowK; snow.position.set(0, WT + 0.03 + (0.02 + 0.18 * snowK) / 2, 0); snow.bend(0.16 * snowK / (0.02 + 0.18 * snowK));
    // rain: on the flat roof it lands and stops; on the pitched roof it runs off the eaves
    const rainOn = kit.window(t, S('pool') - 0.3, E('pool') + 0.3, 0.3, 0.3) * (t < R5[0] + 0.2 ? 1 : 0) + kit.window(t, S('felt') + 2.0, E('term5') + 0.6, 0.3, 0.4);
    const rainCl = kit.window(t, S('trap') - 0.3, E('trap'), 0.3, 0.3) * (t < R6[0] ? 1 : 0);
    rain.begin();
    if (rainOn > 0.01) for (let i = 0; i < 220 * rainOn; i++) {
      const x = -2.2 + 4.4 * rand(i, 1), z = -1.7 + 3.4 * rand(i, 2), u = fract(t * 0.9 + rand(i, 3));
      const pitched = t > S('rafters') + 0.5, inX = Math.abs(x) < HX + GAB, inZ = Math.abs(z) < HZ + EAVE;
      const hitY = !inX || !inZ ? 0.02 : pitched ? roofY(z) + 0.1 : WT + 0.03;
      let y = lerp(4.6, hitY, u / 0.6), zz = z;
      if (u > 0.6) {
        if (pitched && inX && inZ) { const v = clamp((u - 0.6) / 0.25), ze = Math.sign(z || 1) * (HZ + EAVE + 0.02); zz = lerp(z, ze, v); y = v < 1 ? roofY(zz) + 0.1 : lerp(roofY(ze), 0.02, (u - 0.85) / 0.15); if (v >= 1) zz = ze; }
        else y = hitY;
      }
      rain.push(x, y, zz, 1);
    }
    // drips through the flat roof
    if (flat.visible && te5 > S('pool') + 2.0) for (let i = 0; i < 12; i++) { const u = fract(t * 1.4 + rand(i, 7)); rain.push(-0.5 + rand(i, 8), lerp(WT - 0.05, FY + 0.02, u), -0.4 + 0.8 * rand(i, 9), 1.2); }
    // rain on the naive cladding: splash up from the grass
    if (rainCl > 0.01) for (let i = 0; i < 140 * rainCl; i++) {
      const u = fract(t * 1.1 + rand(i, 11)), x = -1.6 + 3.4 * rand(i, 12), z = HZ + 0.15 + 0.5 * rand(i, 13);
      if (u < 0.7) rain.push(x, lerp(4.2, 0.02, u / 0.7), z, 1); else { const v = (u - 0.7) / 0.3; rain.push(x + 0.1 * rand(i, 14), 0.02 + 0.5 * v * (1 - v) * 2, z - 0.15 * v, 0.7); }
    }
    rain.end();

    // ---------------- ch6: naive cladding gets wet at the bottom
    const te6 = rew(t, S('tight'), R6[0], R6[1]);
    n6.visible = t > S('tight') + 0.3 && t < R6[1];
    if (n6.visible) buildIn(n6b.map(b => b.o), te6, S('tight') + 0.4, E('tight') - 0.3);
    const wk = ramp(te6, S('trap') + 0.8, E('trap') - 0.2, 'linear') * (n6.visible ? 1 : 0);
    wetM.opacity = 0.6 * wk; wetF.visible = wetR.visible = wk > 0.01;
    wetF.scale.y = wetR.scale.y = 0.05 + 0.45 * wk; wetF.position.y = wetR.position.y = (0.05 + 0.45 * wk) / 2;
    // paint sweeps over the final boards
    finalBoards.forEach((b) => { b.o.material = t > paintAt(b) ? red : rawM; });
    airArrows.forEach((a, i) => { const u = fract(t * 0.7 + i / 3); a.set([0.9 - i * 0.6, clBottom + 0.1 + 1.5 * u, HZ + 0.012], [0, 1, 0], 0.35, kit.window(t, S('battens') + 1.2, S('clear') + 0.4, 0.4, 0.4)); });

    // ---------------- arrows: roof load (ch4), push (ch3)
    arrows[0].set([-HX - 0.9, WT - 0.1, 0], [1, 0, 0], 0.75, kit.window(te3, S('rack') + 0.2, E('rack') - 0.4, 0.3, 0.3) * (t < R3[1] ? 1 : 0));
    [1, 2, 3].forEach((k) => arrows[k].set([(k - 2) * 0.4, WT + 0.75, HZ - SD / 2], [0, -1, 0], 0.6, kit.window(te4, S('sag') + 0.1, E('sag') - 0.2, 0.3, 0.3) * (t < R4[1] ? 1 : 0)));

    // ---------------- people
    // kid: watches (ch1), jumps on the sheet (ch2), plays in the finished house (outro)
    let kx = 1.6, kz = 1.3, ky = 0, kr = -0.6, kwalk = 0;
    if (t > S('board') && t < R2[1] + 0.4) { kx = 0; kz = 0; ky = PL + 0.03 - sag * n2fn(0, 0) + 0.35 * hop; kr = 0.3; }
    if (t > R2[1] + 0.4 && t < S('outro1')) { kx = 2.1; kz = -1.3; kr = -2.2; }
    if (t >= S('outro1')) { const w = ramp(t, S('outro1') + 0.2, S('outro1') + 2.6); kx = w < 0.5 ? 2.1 : lerp(2.1, 0, (w - 0.5) * 2); kz = w < 0.5 ? lerp(-1.3, 1.5, w * 2) : lerp(1.5, HZ + 0.35, (w - 0.5) * 2); kr = w < 0.5 ? 0 : w < 1 ? -Math.PI / 2 - 0.4 : 0; kwalk = w < 1 ? 1 : 0; }
    kid.visible = t > S('hook') + 0.4 && !(t > S('heave') - 0.2 && t < S('board'));
    kid.position.set(kx, ky, kz); kid.rotation.y = kr; kid.walk(kx * 6 + kz * 6, kwalk);
    kid.wave(kit.window(t, E('outro1') - 0.2, E('outro2'), 0.4, 0.3) + kit.window(t, S('hook') + 0.6, E('hook') + 0.3, 0.3, 0.3));
    // adult builder: time-lapse helper, pushes the wall in ch3
    let ax = -2.0, az = -0.6, ar = Math.PI / 2;
    if (t > S('rack') - 0.3 && t < R3[1]) { ax = -HX - 0.55; az = 0; ar = Math.PI / 2; }
    adult.visible = t > S('plinth') && t < S('outro1');
    adult.position.set(ax + (t > S('rack') - 0.3 && t < R3[1] ? 0.2 * rk : 0), 0, az); adult.rotation.y = ar;
    adult.wave(t > S('rack') - 0.3 && t < R3[1] ? 0.55 : 0);

    // ---------------------------------------------------------------- camera
    const WIDE = { pos: [4.2, 3.4, 7.4], target: [0, 1.0, 0], fov: 40 };
    const LOW = { pos: [2.6, 1.6, 5.0], target: [0, 0.3, 0], fov: 40 };
    const cam = kit.camKeys(t, [
      { t: 0, pos: [4.0, 3.0, 7.0], target: [0, 0.6, -0.2], fov: 40 },
      { t: S('naive') + 0.8, ...LOW, move: 1.8 },
      { t: S('heave') + 0.6, pos: [3.6, 1.4, 4.4], target: [0.4, 0.25, 0.2], move: 1.4 },
      { t: S('plinth') + 0.8, pos: [3.2, 2.2, 5.2], target: [0, 0.3, 0], move: 1.6 },
      { t: S('board') + 0.6, pos: [3.4, 2.4, 5.4], target: [0, 0.5, 0], move: 1.4 },
      { t: S('square') + 0.4, pos: [1.2, 5.2, 4.2], target: [0, 0.5, 0], move: 1.6 },
      { t: S('studs') + 0.4, ...WIDE, move: 1.6 },
      { t: S('rack') + 0.4, pos: [-1.0, 2.2, 6.4], target: [-0.3, 1.4, 0], move: 1.4 },
      { t: S('cut') + 0.3, pos: [0.6, 1.9, 4.8], target: [0, 1.4, 0.5], move: 1.4 },
      { t: S('flat') + 0.3, pos: [3.8, 4.2, 6.6], target: [0, 1.8, 0], move: 1.6 },
      { t: S('rafters') + 0.6, pos: [5.0, 3.6, 5.8], target: [0, 1.9, 0], move: 1.6 },
      { t: S('tight') + 0.3, pos: [3.6, 1.8, 5.4], target: [0.3, 1.0, 0.2], move: 1.4 },
      { t: S('battens') + 0.6, pos: [3.0, 1.3, 3.6], target: [0.9, 0.9, 0.6], move: 1.4 },
      { t: S('term6') + 0.2, ...WIDE, move: 1.4 },
      { t: S('outro2') + 0.4, pos: [2.6, 0.6, 4.2], target: [0, 0.6, 0], move: 2.0 },
      { t: E('outro2') + 0.8, pos: [5.5, 3.6, 8.6], target: [0, 1.2, 0], move: 2.4 },
    ]);
    if (P) { cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.3); cam.pos[1] += 0.5; cam.target[1] += 0.3; }

    // ---------------------------------------------------------------- close-ups + labels
    let detail = null;
    const dw = (a, b) => kit.window(t, a, b, 0.4, 0.35);
    const d1 = dw(S('level') - 0.2, S('term1') + 0.05), d2 = dw(S('square') + 0.2, S('term2') + 0.05), d3 = dw(S('brace') + 0.3, S('term3') + 0.05);
    const d4 = dw(S('header') + 0.4, S('term4') + 0.05), d5 = dw(S('battens') + 0.8, S('term6') + 0.05);
    if (d1 > 0) detail = { svg: detailPlinth(ramp(t, S('level') - 0.2, E('level'), 'linear')), p: d1, anchor: [1.05, PL, 0.8], tag: 'CROSS-SECTION' };
    if (d2 > 0) detail = { svg: detailSquare(ramp(t, S('square') + 0.2, E('square'), 'linear')), p: d2, anchor: [0, JT, 0], tag: 'FLOOR FRAME' };
    if (d3 > 0) detail = { svg: detailBrace(ramp(t, S('brace') + 0.3, E('brace'), 'linear')), p: d3, anchor: [-0.9, FY + 0.7, fzI], tag: 'WHY IT WORKS' };
    if (d4 > 0) detail = { svg: detailHeader(ramp(t, S('header') + 0.4, E('header'), 'linear')), p: d4, anchor: [0, FY + 1.19, HZ], tag: 'FRONT WALL' };
    if (d5 > 0) detail = { svg: detailClad(ramp(t, S('battens') + 0.8, E('clear'), 'linear')), p: d5, anchor: [HX, 0.8, 0.8], tag: 'WALL SECTION' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('WET GRASS', [-1.8, 0.3, 1.2], S('rot') + 0.2, E('rot')),
      lab('ROT', [0.2, 0.35, 0.9], S('rot') + 1.6, E('rot') + 0.3),
      lab('FROST HEAVE', [1.2, 0.9, 0.9], S('heave') + 1.2, E('heave') - 0.2),
      lab('TIME-LAPSE', [-1.6, 2.4, -0.8], S('plinth') + 0.4, E('plinth')),
      lab('BEAM', [-0.6, PL + 0.3, 1.0], S('beams') + 0.4, S('beams') + 2.2),
      lab('JOISTS 60 CM', [0.3, JT + 0.25, 1.1], S('beams') + 2.0, E('beams') + 0.3),
      lab('STUD', [0.6, FY + 0.9, 1.0], S('studs') + 1.6, E('studs') + 0.2),
      lab('BRACE', [-0.9, FY + 0.8, 0.9], S('brace') + 1.2, E('brace') + 0.2),
      lab('SAGS', [0, WT + 0.25, 1.0], S('sag') + 1.2, E('sag') - 0.2),
      lab('PUDDLE', [0, WT + 0.4, 0.6], S('pool') + 1.0, S('pool') + 2.4),
      lab('EAVES', [0, roofY(HZ + EAVE) - 0.2, HZ + EAVE + 0.2], S('felt') + 1.4, E('felt') + 0.3),
      lab('RIDGE', [0, roofY(0) + 0.35, 0], S('rafters') + 1.4, E('rafters') + 0.2),
      lab('AIR GAP', [0.4, 1.4, HZ + 0.15], S('battens') + 1.4, E('battens') + 0.3),
      lab('BLOCKS', [1.05, 0.2, 1.1], S('outro2') + 0.6, E('outro2') + 0.4),
    ];
    return { camera: kit.drift(cam, t, 0.15), sky: ['#8fc3ea', '#eef4f0'], shake, detail, labels };
  }
  return { update };
}
