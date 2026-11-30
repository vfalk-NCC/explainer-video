// The hidden steel holding a concrete tower together (house-style remake of dywidag-stag).
// Every chapter: naive version -> hidden force -> visible failure -> rewind + fix -> term card.
// Three sets, never on screen together (hard cuts hidden by a soft dip to white):
//   B  the building on its rock cut, at the origin. "Reality" look <-> "BIM" look (bim 0..1).
//   C  exploded view of one bar's components, floating at y = +300.
//   W  a wall-corner section for slipforming / inserting / stressing / grouting, at y = -300.
// Coordinates (building): x = long side, z = gable direction, y = up, ground (rock top) at y = 0.
export default function build({ THREE, kit, scene, renderer, T, orient }) {
  const { ramp, clamp, lerp, rand, mat } = kit;
  const S = T.start, E = T.end, D = T.dur;
  const P = orient === 'portrait';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const C4 = [0, 300, 0], W0 = [0, -300, 0];

  // ---------------------------------------------------------------- dimensions
  const L = 36, DD = 14, H = 32, TW = 0.6, HALF = 16;
  const CROSS = [-9, 0, 9];
  const LEVELS = Array.from({ length: 8 }, (_, i) => 17.5 + i * 1.8);
  const GROUPS = [-12, -3.5, 3.5, 12];                     // vertical bar groups at the crest (back wall)
  const xi = L / 2 - TW / 2, zi = DD / 2 - TW / 2;          // wall centre lines

  renderer.localClippingEnabled = true;
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000); // keeps y <= constant

  // ---------------------------------------------------------------- lights
  const lights = kit.lights({ sun: [-40, 65, 40], intensity: 2.4, extent: 45, shadowSize: 2048 });
  lights.dir.shadow.camera.far = 260; lights.dir.shadow.camera.updateProjectionMatrix();
  scene.add(lights.dir.target);

  // ---------------------------------------------------------------- materials
  const tex = (draw, w = 512, h = 512) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  };
  const slipTex = (seed) => tex((g, w, h) => {
    g.fillStyle = '#c3c5c4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) {                          // vertical slipform stripes
      const l = 150 + Math.floor(rand(i, seed + 2) * 95);
      g.globalAlpha = 0.12 + rand(i, seed + 3) * 0.22; g.fillStyle = `rgb(${l},${l + 2},${l + 3})`;
      g.fillRect(rand(i, seed) * w, 0, 1 + rand(i, seed + 1) * 6, h);
    }
    for (let i = 0; i < 40; i++) {                           // drip stains
      g.globalAlpha = 0.08 + rand(i, seed + 7) * 0.1; g.fillStyle = '#7f8386';
      const x = rand(i, seed + 5) * w, y = rand(i, seed + 6) * h;
      g.fillRect(x, y, 2 + rand(i, seed + 8) * 3, 40 + rand(i, seed + 9) * 160);
    }
    g.globalAlpha = 0.25; g.fillStyle = '#8c9092';           // panel joints + lift lines
    for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, h);
    g.globalAlpha = 0.1; for (let y = 0; y < h; y += 42) g.fillRect(0, y, w, 1.5);
  });
  const threadTex = () => tex((g, w, h) => {
    g.fillStyle = '#7a2e22'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4a1a12'; g.lineWidth = 5;
    for (let y = -w; y < h + w; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + w * 0.35); g.stroke(); }
  }, 64, 256);
  const ringTex = () => tex((g, w, h) => {
    g.fillStyle = '#a7aeb5'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7d858d'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 6);
  }, 32, 256);

  const realMats = [];
  const realMat = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.92, ...o }); realMats.push(m); return m; };
  const tLong = slipTex(1); tLong.repeat.set(3, 2.6);
  const tGable = slipTex(2); tGable.repeat.set(1.2, 2.6);
  const mRealLong = realMat({ map: tLong, color: 0xffffff });
  const mRealGable = realMat({ map: tGable, color: 0xf2f2f2 });
  const mRealRoof = realMat({ color: 0xb9bcbd });
  const mWindow = realMat({ color: 0x3a2c22, roughness: 0.7 });
  const mOpening = realMat({ color: 0x8a5f38, roughness: 0.8 });
  const mTimber = realMat({ color: 0x9c6a3c });
  const mCrane = realMat({ color: 0xe6c64a, roughness: 0.6 });
  const mRock = realMat({ vertexColors: true, flatShading: true, roughness: 1 });

  const clipMats = [];
  const cm = (m) => { m.clippingPlanes = [clip]; clipMats.push(m); return m; };
  const mBimUp = cm(new THREE.MeshStandardMaterial({ color: 0xd9dbde, roughness: 0.8, transparent: true, opacity: 0.32, depthWrite: false }));
  const mBimLow = cm(new THREE.MeshStandardMaterial({ color: 0xd9dbde, roughness: 0.8, transparent: true, opacity: 0.32, depthWrite: false }));
  const mEdgeUp = cm(new THREE.LineBasicMaterial({ color: 0x7d848b, transparent: true, opacity: 0.9 }));
  const mEdgeLow = cm(new THREE.LineBasicMaterial({ color: 0x7d848b, transparent: true, opacity: 0.9 }));
  const mBar = cm(new THREE.MeshStandardMaterial({ color: 0x7a2e22, roughness: 0.55, metalness: 0.3 }));
  const mGlow = cm(new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.BackSide, transparent: true, opacity: 1 }));
  const mGlowV = cm(new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.BackSide, transparent: true, opacity: 1 }));
  const mGlowX = cm(new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.BackSide, transparent: true, opacity: 1 }));
  const mPocket = cm(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
  const mOutline = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 1 });

  // ---------------------------------------------------------------- B: terrain (granite rock cut)
  const B = new THREE.Group(); scene.add(B);
  const REAL = new THREE.Group(); B.add(REAL);
  function rockBlock(w, h, d, c, seed, seg = [24, 8, 20], amp = 1.6) {
    const g = new THREE.BoxGeometry(w, h, d, ...seg);
    const pos = g.attributes.position, cols = [];
    const ca = new THREE.Color(0x8d8b89), cb = new THREE.Color(0xa0908b), cc = new THREE.Color(0x5f5c5b), col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k = Math.round(x * 7) * 0.131 + Math.round(y * 7) * 0.737 + Math.round(z * 7) * 1.913;
      const n = rand(k, seed) - 0.5, n2 = rand(k, seed + 1) - 0.5, n3 = rand(k, seed + 2);
      const top = y > h / 2 - 1e-3;
      if (!top) {
        if (Math.abs(x) > w / 2 - 1e-3) x += Math.sign(x) * n * amp;
        if (Math.abs(z) > d / 2 - 1e-3) z += Math.sign(z) * n * amp;
        y += n2 * amp * 0.8;
      } else { x += n2 * 0.25; z += n * 0.25; }
      pos.setXYZ(i, x, y, z);
      col.copy(ca).lerp(cb, n3);
      if (n3 > 0.86) col.lerp(cc, 0.6);
      if (top) col.lerp(new THREE.Color(0x8f9092), 0.5);
      cols.push(col.r, col.g, col.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mRock); m.position.set(...c); m.castShadow = m.receiveShadow = true;
    return m;
  }
  REAL.add(rockBlock(110, 30, 56, [0, -15, -6], 3));                 // plateau, top at y = 0, front edge z = 22
  REAL.add(rockBlock(130, 24, 50, [0, -24, 46], 4, [26, 6, 12]));     // lower terrace in front, top at -12
  REAL.add(rockBlock(60, 46, 40, [40, 0, -48], 5, [16, 12, 12], 2.4)); // cliff behind, right
  REAL.add(rockBlock(70, 30, 40, [-60, -6, -40], 6, [16, 8, 12], 2.0));

  // ---------------------------------------------------------------- B: reality shell
  const SHELL = new THREE.Group(); REAL.add(SHELL);           // the building itself (rises during slipforming)
  const rbox = (w, h, d, m, p) => { const b = kit.box(w, h, d, m, p); SHELL.add(b); return b; };
  const cbox = (w, h, d, m, p) => { const b = kit.box(w, h, d, m, p); REAL.add(b); return b; };
  rbox(L, H, TW, mRealLong, [0, H / 2, DD / 2 - TW / 2]);
  rbox(L, H, TW, mRealLong, [0, H / 2, -DD / 2 + TW / 2]);
  rbox(TW, H, DD - 2 * TW, mRealGable, [L / 2 - TW / 2, H / 2, 0]);
  rbox(TW, H, DD - 2 * TW, mRealGable, [-L / 2 + TW / 2, H / 2, 0]);
  rbox(L, 0.4, DD, mRealRoof, [0, H - 0.2, 0]);
  rbox(L + 0.3, 0.6, 0.35, mRealRoof, [0, H + 0.1, DD / 2 - 0.1]);   // parapet hint
  // windows: irregular groups on the long front wall and the right gable, a timber grid band below the crest
  for (const [y, h] of [[3.5, 2.6], [8.5, 2.2], [13, 2.2], [19.5, 3.2]]) {
    for (let k = 0; k < 12; k++) {
      const x = -15.5 + k * 2.8 + (rand(k, y) - 0.5) * 0.6;
      if (rand(k + y * 3, 11) < 0.6) continue;
      rbox(1.3 + (y > 19 ? 0.6 : 0), h, 0.12, mOpening, [x, y, DD / 2 + 0.02]);
    }
  }
  for (let k = 0; k < 19; k++) rbox(1.1, 1.3, 0.12, mTimber, [-16.2 + k * 1.8, 29.6, DD / 2 + 0.02]);
  for (const [z, y, w, h] of [[-3, 4, 1.4, 2.4], [2.5, 4, 1.4, 2.4], [-3.5, 13, 1.0, 1.6], [3.2, 9, 1.0, 1.6], [-1, 20, 3.2, 3.0], [3.5, 20, 1.6, 3.0], [-3, 26, 0.8, 1.2], [3, 26, 0.8, 1.2]])
    rbox(0.12, h, w, mOpening, [L / 2 + 0.02, y, z]);
  // tower crane
  cbox(1.0, 52, 1.0, mCrane, [-27, 26, -3]);
  const jib = cbox(40, 0.9, 0.9, mCrane, [-14, 52, -3]); jib.rotation.z = 0.33;
  cbox(10, 0.9, 0.9, mCrane, [-33, 50.5, -3]).rotation.z = 0.33;
  cbox(2.4, 2.6, 2.4, mRealRoof, [-35, 49.5, -3]);
  cbox(0.08, 22, 0.08, mWindow, [4.5, 47, -3]);
  // filled pockets: faint square patches on the real facade (front wall + right gable), staggered like the pockets
  const mPatch = realMat({ color: 0xe4e6e5, roughness: 0.95, emissive: 0x000000 });
  const patchPos = [];
  for (let i = 0; i < 8; i++) {
    const y = 17.5 + i * 1.8, off = i % 2 ? 3.6 : 0;
    for (let k = 0; k < 5; k++) { const x = -14.4 + off + 7.2 * k; if (x < 16) { rbox(0.9, 0.8, 0.06, mPatch, [x, y, DD / 2 + 0.03]); patchPos.push([x, y, DD / 2 + 0.1]); } }
    rbox(0.06, 0.8, 0.9, mPatch, [L / 2 + 0.03, y, i % 2 ? 2.5 : -2.5]);
  }
  // building-scale slipform: a dark band riding the top of the rising walls
  const slipRing = new THREE.Group(); REAL.add(slipRing);
  const mSlipDark = realMat({ color: 0x3d4247, roughness: 0.7 });
  for (const [w, d, x, z] of [[L + 1.4, 0.7, 0, DD / 2 + 0.05], [L + 1.4, 0.7, 0, -DD / 2 - 0.05], [0.7, DD + 1.4, L / 2 + 0.05, 0], [0.7, DD + 1.4, -L / 2 - 0.05, 0]]) slipRing.add(kit.box(w, 1.4, d, mSlipDark, [x, 0, z]));

  // ---------------------------------------------------------------- B: BIM model
  const BIM = new THREE.Group(); B.add(BIM);
  const bimBox = (w, h, d, p, up) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, up ? mBimUp : mBimLow); m.position.set(...p); m.renderOrder = 2;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), up ? mEdgeUp : mEdgeLow); e.position.set(...p);
    BIM.add(m, e);
  };
  for (const up of [0, 1]) {
    const yc = up ? HALF + HALF / 2 : HALF / 2;
    bimBox(L, HALF, TW, [0, yc, zi], up); bimBox(L, HALF, TW, [0, yc, -zi], up);
    bimBox(TW, HALF, DD - 2 * TW, [xi, yc, 0], up); bimBox(TW, HALF, DD - 2 * TW, [-xi, yc, 0], up);
    for (const x of CROSS) bimBox(TW, HALF, DD - 2 * TW, [x, yc, 0], up);
  }
  for (const y of [7.5, 15.8]) bimBox(L - 2 * TW, 0.35, DD - 2 * TW, [0, y, 0], 0);
  bimBox(L - 2 * TW, 0.35, DD - 2 * TW, [0, 23.9, 0], 1);
  bimBox(L, 0.45, DD, [0, H - 0.22, 0], 1);

  // thick yellow outline of the upper half
  const outline = new THREE.Group(); BIM.add(outline);
  {
    const ox = L / 2 + 0.5, oz = DD / 2 + 0.5, y0 = HALF, y1 = H + 0.4, r = 0.2;
    const edge = (a, b) => {
      const va = V(...a), vb = V(...b), len = va.distanceTo(vb);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mOutline);
      m.position.copy(va).add(vb).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(V(0, 1, 0), vb.clone().sub(va).normalize());
      outline.add(m);
    };
    const cs = [[-ox, -oz], [ox, -oz], [ox, oz], [-ox, oz]];
    cs.forEach((c, i) => { const n = cs[(i + 1) % 4]; edge([c[0], y0, c[1]], [n[0], y0, n[1]]); edge([c[0], y1, c[1]], [n[0], y1, n[1]]); edge([c[0], y0, c[1]], [c[0], y1, c[1]]); });
  }

  // bars: closed loop per level (rounded corners) + straight bars through the cross walls
  function roundedRect(y, ax, az, r = 0.6) {
    const p = new THREE.CurvePath();
    const pts = [[-ax + r, az], [ax - r, az], [ax, az - r], [ax, -az + r], [ax - r, -az], [-ax + r, -az], [-ax, -az + r], [-ax, az - r]];
    const corners = [[ax, az], [ax, -az], [-ax, -az], [-ax, az]];
    for (let i = 0; i < 4; i++) {
      const a = pts[i * 2], b = pts[i * 2 + 1], c = corners[i], n = pts[(i * 2 + 2) % 8];
      p.add(new THREE.LineCurve3(V(a[0], y, a[1]), V(b[0], y, b[1])));
      p.add(new THREE.QuadraticBezierCurve3(V(b[0], y, b[1]), V(c[0], y, c[1]), V(n[0], y, n[1])));
    }
    return p;
  }
  const tubePair = (curve, segs, r, glowMat, glowR = 2.6, parent = BIM) => {
    const g = new THREE.TubeGeometry(curve, segs, r, 8, false);
    const m = new THREE.Mesh(g, mBar); m.castShadow = true;
    const o = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, r * glowR, 8, false), glowMat);
    parent.add(m, o);
    const set = (p, glow) => {
      m.visible = p > 0.002; o.visible = m.visible && glow > 0.01;
      const n = Math.floor(g.index.count * clamp(p) / 6) * 6;
      m.geometry.setDrawRange(0, n); o.geometry.setDrawRange(0, Math.floor(o.geometry.index.count * clamp(p) / 6) * 6);
    };
    return { m, o, set };
  };
  const loops = LEVELS.map(y => tubePair(roundedRect(y, xi, zi), 420, 0.16, mGlow));
  const crossBars = LEVELS.map(y => CROSS.map(x => tubePair(new THREE.LineCurve3(V(x, y, -zi), V(x, y, zi)), 20, 0.16, mGlowX)));
  const vBars = GROUPS.flatMap(gx => Array.from({ length: 6 }, (_, k) => {
    const x = gx + (k - 2.5) * 0.75;
    return tubePair(new THREE.LineCurve3(V(x, 19, -zi), V(x, H + 1.3, -zi)), 8, 0.16, mGlowV, 1.8);
  }));
  const vCaps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.3, 0.55), mBar, 24);
  { const d = new THREE.Object3D(); let n = 0; GROUPS.forEach(gx => { for (let k = 0; k < 6; k++) { d.position.set(gx + (k - 2.5) * 0.75, H + 0.1, -zi); d.updateMatrix(); vCaps.setMatrixAt(n++, d.matrix); } }); }
  BIM.add(vCaps);

  // stressing pockets (instanced, per-instance colour), staggered between levels
  const pockets = [];
  LEVELS.forEach((y, i) => {
    const off = i % 2 ? 3.6 : 0;
    for (let k = 0; k < 5; k++) {
      const x = -14.4 + off + 7.2 * k; if (x > 16) continue;
      pockets.push({ lvl: i, k, side: 0, pos: [x, y, DD / 2 - 0.15] });
      pockets.push({ lvl: i, k, side: 1, pos: [x, y, -DD / 2 + 0.15] });
    }
    pockets.push({ lvl: i, k: 9, side: 0, pos: [L / 2 - 0.15, y, i % 2 ? 2.5 : -2.5], gable: 1 });
    pockets.push({ lvl: i, k: 9, side: 1, pos: [-L / 2 + 0.15, y, i % 2 ? -2.5 : 2.5], gable: 1 });
  });
  const pocketMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.7, 0.4), mPocket, pockets.length);
  { const d = new THREE.Object3D(); pockets.forEach((p, n) => { d.position.set(...p.pos); d.rotation.y = p.gable ? Math.PI / 2 : 0; d.updateMatrix(); pocketMesh.setMatrixAt(n, d.matrix); pocketMesh.setColorAt(n, new THREE.Color(0xe07030)); }); }
  BIM.add(pocketMesh);
  const STRESS_ORDER = [0, 4, 2, 6, 1, 5, 3, 7];

  // compression arrows for the stressing overview (per level: both long walls, pointing inward)
  const cArrows = LEVELS.map(() => [0, 1, 2, 3].map(() => { const a = kit.arrow(0xffc21a, 0.16); BIM.add(a); return a; }));

  // ---------------------------------------------------------------- B: plan section (chapter "Why?")
  // flat slice of the walls, laid in the xz plane; local z (extrusion) becomes world y.
  const PLAN = new THREE.Group(); B.add(PLAN);
  const mPlan = new THREE.MeshStandardMaterial({ color: 0xa7adb3, roughness: 0.9 });
  const mPlanBar = new THREE.MeshStandardMaterial({ color: 0x7a2e22, roughness: 0.5, emissive: 0x000000 });
  const planMesh = (m, z0, z1) => { const p = kit.profile(m, z0, z1, { cast: false }); p.rotation.x = -Math.PI / 2; PLAN.add(p); return p; };
  const pFront = planMesh(mPlan, -3, 0), pBack = planMesh(mPlan, -3, 0), pRight = planMesh(mPlan, -3, 0), pLeft = planMesh(mPlan, -3, 0);
  const pCross = CROSS.map(() => planMesh(mPlan, -3, 0));
  const bFront = planMesh(mPlanBar, 0, 0.12), bBack = planMesh(mPlanBar, 0, 0.12), bRight = planMesh(mPlanBar, 0, 0.12), bLeft = planMesh(mPlanBar, 0, 0.12);
  const bCross = CROSS.map(() => planMesh(mPlanBar, 0, 0.12));
  const pushArrows = Array.from({ length: 10 }, () => { const a = kit.arrow(0x3a8ee6, 0.28); PLAN.add(a); return a; });
  const tieArrows = Array.from({ length: 10 }, () => { const a = kit.arrow(0xffc21a, 0.28); PLAN.add(a); return a; });
  // strip polygon (2D, plan coords x,z -> profile coords x,-z) around a polyline
  const strip = (pts, w) => {
    const left = [], right = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      left.push([p[0] - dz * w / 2, -(p[1] + dx * w / 2)]); right.push([p[0] + dz * w / 2, -(p[1] - dx * w / 2)]);
    });
    return [...left, ...right.reverse()];
  };
  const bayBulge = (x) => Math.abs(Math.sin(Math.PI * (x + L / 2) / 9));

  // ---------------------------------------------------------------- C: exploded components
  const C = new THREE.Group(); C.position.set(...C4); scene.add(C);
  const CI = new THREE.Group(); C.add(CI);
  const mSteel = new THREE.MeshStandardMaterial({ color: 0x6f7880, roughness: 0.4, metalness: 0.7 });
  const mDuct = new THREE.MeshStandardMaterial({ map: ringTex(), color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const mHose = new THREE.MeshStandardMaterial({ color: 0x2f5f9e, roughness: 0.5 });
  const mSpiral = new THREE.MeshStandardMaterial({ color: 0x4b4f55, roughness: 0.5, metalness: 0.5 });
  const tThread = threadTex(); tThread.repeat.set(1, 12);
  const mThread = new THREE.MeshStandardMaterial({ map: tThread, roughness: 0.5, metalness: 0.35 });
  const alongX = (m) => { m.rotation.z = Math.PI / 2; return m; };
  const cBarL = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6.6, 20), mThread));
  const cBarR = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6.6, 20), mThread));
  const cDuct = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 10.6, 28, 1, true), mDuct));
  const cCoupler = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.3, 24), mSteel.clone()));
  const cPlate = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.8, 2.8), mSteel);
  const cNut = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.6, 6), mSteel.clone()));
  const helix = new THREE.Curve(); helix.getPoint = (u, tg = new THREE.Vector3()) => tg.set(lerp(-0.9, 0.9, u), Math.cos(u * Math.PI * 2 * 5) * 1.2, Math.sin(u * Math.PI * 2 * 5) * 1.2);
  const cSpiral = new THREE.Mesh(new THREE.TubeGeometry(helix, 240, 0.09, 8, false), mSpiral);
  const hoseCurve = (x, up) => new THREE.CatmullRomCurve3([V(x, 0.7, 0), V(x, 1.6, 0), V(x + up * 0.6, 2.6, 0), V(x + up * 1.6, 3.0, 0)]);
  const cHose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve(4.4, 1), 40, 0.16, 10, false), mHose);
  const cVent = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve(-4.4, -1), 40, 0.16, 10, false), mHose);
  const cVentCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), mSteel);
  CI.add(cBarL, cBarR, cDuct, cCoupler, cPlate, cNut, cSpiral, cHose, cVent, cVentCap);
  [cBarL, cBarR, cCoupler, cPlate, cNut, cSpiral, cHose, cVent].forEach(m => (m.castShadow = true));

  // ---------------------------------------------------------------- W: wall-corner section
  const Wd = new THREE.Group(); Wd.position.set(...W0); scene.add(Wd);
  const WX0 = -6, WX1 = 4.3, WZ1 = -6, WH = 12.2, WT = 0.6;
  const W_LEVELS = [3.0, 5.5, 8.0, 10.5];
  const W_POCKET = [1.5, -2.0, 1.5, -2.0];
  const FEAT = 1, FY = W_LEVELS[FEAT], FX = W_POCKET[FEAT];      // the bar we follow
  const mWall = new THREE.MeshStandardMaterial({ color: 0xd6d8db, roughness: 0.85, transparent: true, opacity: 0.42, depthWrite: false });
  const mWallEdge = new THREE.LineBasicMaterial({ color: 0x80868c });
  const mGround = new THREE.MeshStandardMaterial({ color: 0xc4c7ca, roughness: 0.95 });
  const mRebar = new THREE.MeshStandardMaterial({ color: 0x50555b, roughness: 0.6, metalness: 0.4 });
  const mDuctW = new THREE.MeshStandardMaterial({ color: 0x98a1aa, roughness: 0.5, transparent: true, opacity: 0.5, depthWrite: false });
  const mForm = new THREE.MeshStandardMaterial({ color: 0x6f777f, roughness: 0.6, metalness: 0.3 });
  const mJackHyd = new THREE.MeshStandardMaterial({ color: 0x2f6db3, roughness: 0.4, metalness: 0.3, emissive: 0xffd23f, emissiveIntensity: 0 });
  const mPocketW = new THREE.MeshStandardMaterial({ color: 0xe07030, roughness: 0.6, transparent: true, opacity: 0.6, depthWrite: false });
  const mFill = new THREE.MeshStandardMaterial({ color: 0xc9cbcd, roughness: 0.9, transparent: true, opacity: 0 });
  const mGrout = new THREE.MeshStandardMaterial({ color: 0x5d6670, roughness: 0.9 });

  Wd.add(kit.box(16, 0.4, 13, mGround, [-0.9, -0.2, -2.2]));
  const unitBox = (w, d, x, z) => {
    const g = new THREE.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0);
    const m = new THREE.Mesh(g, mWall); m.position.set(x, 0, z); m.renderOrder = 2;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), mWallEdge); e.position.set(x, 0, z);
    Wd.add(m, e); return [m, e];
  };
  const wallA = unitBox(WX1 - WX0, WT, (WX0 + WX1) / 2, 0);
  const wallB = unitBox(WT, -WZ1 - WT / 2, WX1 - WT / 2, (WZ1 - WT / 2) / 2);
  // rebar: vertical (instanced, unit height) + horizontal rows
  const vReb = [];
  for (let x = WX0 + 0.2; x < WX1 - 0.3; x += 0.4) vReb.push([x, 0.2], [x, -0.2]);
  for (let z = -0.5; z > WZ1 + 0.1; z -= 0.4) vReb.push([WX1 - 0.1, z], [WX1 - 0.5, z]);
  const gV = new THREE.CylinderGeometry(0.025, 0.025, 1, 6); gV.translate(0, 0.5, 0);
  const vRebar = new THREE.InstancedMesh(gV, mRebar, vReb.length); Wd.add(vRebar);
  const hRows = []; for (let y = 0.25; y < WH + 1.5; y += 0.4) hRows.push(y);
  const gHA = new THREE.CylinderGeometry(0.022, 0.022, WX1 - WX0 - 0.2, 6); gHA.rotateZ(Math.PI / 2);
  const gHB = new THREE.CylinderGeometry(0.022, 0.022, -WZ1 - 0.4, 6); gHB.rotateX(Math.PI / 2);
  const hRebA = new THREE.InstancedMesh(gHA, mRebar, hRows.length * 2), hRebB = new THREE.InstancedMesh(gHB, mRebar, hRows.length * 2);
  Wd.add(hRebA, hRebB);
  // slipform rig (group follows the concrete height)
  const form = new THREE.Group(); Wd.add(form);
  const fbox = (w, h, d, p, m = mForm) => { const b = kit.box(w, h, d, m, p); form.add(b); return b; };
  fbox(WX1 - WX0 + 0.3, 1.2, 0.06, [(WX0 + WX1) / 2, 0.35, 0.34]);
  fbox(WX1 - WX0 - 0.3, 1.2, 0.06, [(WX0 + WX1) / 2 - 0.3, 0.35, -0.34]);
  fbox(0.06, 1.2, -WZ1 + 0.3, [WX1 + 0.04, 0.35, (WZ1 + 0.3) / 2]);
  fbox(0.06, 1.2, -WZ1 - 0.3, [WX1 - WT - 0.04, 0.35, (WZ1 - 0.3) / 2]);
  const jacks = [];
  const yoke = (x, z, alongZ) => {
    const o = alongZ ? [0.55, 0] : [0, 0.55];
    fbox(0.12, 2.3, 0.12, [x + o[0], 0.85, z + o[1]]); fbox(0.12, 2.3, 0.12, [x - o[0], 0.85, z - o[1]]);
    fbox(alongZ ? 1.3 : 0.14, 0.2, alongZ ? 0.14 : 1.3, [x, 2.05, z]);
    const j = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.38, 14), mJackHyd); j.position.set(x, 2.35, z); j.castShadow = true;
    form.add(j); jacks.push([x, z]);
  };
  for (const x of [-5, -3, -1, 1, 3]) yoke(x, 0, false);
  for (const z of [-2, -4]) yoke(WX1 - WT / 2, z, true);
  fbox(WX1 - WX0 + 0.6, 0.06, 0.9, [(WX0 + WX1) / 2, 0.98, 0.85]);       // walkway
  fbox(WX1 - WX0 + 0.6, 0.05, 0.05, [(WX0 + WX1) / 2, 1.95, 1.28]);      // railing
  const gRod = new THREE.CylinderGeometry(0.02, 0.02, 1, 6); gRod.translate(0, 0.5, 0);
  const rods = new THREE.InstancedMesh(gRod, mSteel, jacks.length); Wd.add(rods);

  // ducts per level: from the cut end, along the long wall, bent round the corner
  const ductCurve = (y) => {
    const p = new THREE.CurvePath(), xc = WX1 - WT / 2;
    p.add(new THREE.LineCurve3(V(WX0, y, 0), V(xc - 0.6, y, 0)));
    p.add(new THREE.QuadraticBezierCurve3(V(xc - 0.6, y, 0), V(xc, y, 0), V(xc, y, -0.6)));
    p.add(new THREE.LineCurve3(V(xc, y, -0.6), V(xc, y, WZ1)));
    return p;
  };
  const wDucts = W_LEVELS.map(y => {
    const c = ductCurve(y);
    const g = new THREE.TubeGeometry(c, 160, 0.1, 10, false), m = new THREE.Mesh(g, mDuctW);
    const o = new THREE.Mesh(new THREE.TubeGeometry(c, 160, 0.2, 10, false), mOutline.clone()); o.material.side = THREE.BackSide;
    Wd.add(m, o); return { m, o, g };
  });
  // wedge-shaped pocket formers: anchor face perpendicular to the bar, opening along the wall face
  const wedgeGeo = (h = 0.7) => {
    const s = new THREE.Shape([new THREE.Vector2(0, 0.05), new THREE.Vector2(0, -0.3), new THREE.Vector2(1.4, -0.3)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0);
    return g;
  };
  const wPockets = W_LEVELS.map((y, k) => {
    const g = wedgeGeo(); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z);
    const m = new THREE.Mesh(g, mPocketW); m.position.set(W_POCKET[k] + c.x, y + c.y, c.z);
    const o = new THREE.Mesh(g, mOutline.clone()); o.material.side = THREE.BackSide; o.position.copy(m.position); o.scale.setScalar(1.22);
    const f = new THREE.Mesh(g, mFill); f.position.copy(m.position); f.scale.setScalar(1.02);
    Wd.add(m, o, f); return { m, o, f };
  });
  // the featured bar: two threaded lengths, coupler, plate, nut
  const wThreadA = threadTex(), wThreadB = threadTex();
  const mBarA = new THREE.MeshStandardMaterial({ map: wThreadA, roughness: 0.5, metalness: 0.35 });
  const mBarB = new THREE.MeshStandardMaterial({ map: wThreadB, roughness: 0.5, metalness: 0.35 });
  const gUnitX = new THREE.CylinderGeometry(0.06, 0.06, 1, 10); gUnitX.rotateZ(Math.PI / 2); gUnitX.translate(0.5, 0, 0);
  const barA = new THREE.Mesh(gUnitX, mBarA), barB = new THREE.Mesh(gUnitX, mBarB);
  const mCoup = new THREE.MeshStandardMaterial({ color: 0x6f7880, roughness: 0.4, metalness: 0.7, emissive: 0xffd23f, emissiveIntensity: 0 });
  const coupler = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 14), mCoup));
  const coupGlow = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 14), Object.assign(mOutline.clone(), { side: THREE.BackSide })));
  const wPlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.26), mSteel);
  const wNut = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 6), mSteel));
  Wd.add(barA, barB, coupler, coupGlow, wPlate, wNut);
  // hollow-piston jack
  const jackG = new THREE.Group(); Wd.add(jackG);
  const mJack = new THREE.MeshStandardMaterial({ color: 0x2f6db3, roughness: 0.35, metalness: 0.4 });
  const jBody = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 24), mJack));
  const jGlow = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.62, 24), Object.assign(mOutline.clone(), { side: THREE.BackSide })));
  const jPiston = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1, 20), mSteel));
  const jChair = alongX(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.22, 16), mSteel));
  const jPull = new THREE.Mesh(gUnitX, mBar.clone()); jPull.material.clippingPlanes = [];
  const jHose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.3, 0.15, 0.1), V(0.9, 0.12, 0.25), V(1.6, -0.8, 0.45), V(2.3, -FY, 0.7)]), 40, 0.035, 8, false), mHose);
  jackG.add(jBody, jGlow, jPiston, jChair, jPull, jHose);
  // grout: fill along the duct, vent pipe, hose + pump
  const groutPath = new THREE.LineCurve3(V(FX, FY, 0), V(WX0 + 0.4, FY, 0));
  const groutFill = new THREE.Mesh(new THREE.TubeGeometry(groutPath, 60, 0.085, 10, false), mGrout);
  const groutGlow = new THREE.Mesh(new THREE.TubeGeometry(groutPath, 60, 0.15, 10, false), Object.assign(mOutline.clone(), { side: THREE.BackSide }));
  Wd.add(groutGlow);
  const ventPath = new THREE.CatmullRomCurve3([V(WX0 + 0.4, FY, 0), V(WX0 + 0.4, FY + 0.5, 0), V(WX0 + 0.42, FY + 0.75, 0.15), V(WX0 + 0.45, FY + 0.8, 0.55)]);
  const vent = new THREE.Mesh(new THREE.TubeGeometry(ventPath, 30, 0.05, 8, false), mHose);
  const ventFill = new THREE.Mesh(new THREE.TubeGeometry(ventPath, 30, 0.035, 8, false), mGrout);
  const gHosePath = new THREE.CatmullRomCurve3([V(FX + 0.5, FY - 0.05, 0.12), V(FX + 1.1, FY - 0.15, 0.3), V(FX + 1.8, FY - 2.5, 0.7), V(FX + 2.6, 0.5, 1.6), V(FX + 3.0, 0.45, 2.4)]);
  const gHose = new THREE.Mesh(new THREE.TubeGeometry(gHosePath, 60, 0.05, 8, false), mHose);
  const pump = new THREE.Group(); pump.position.set(FX + 3.4, 0, 2.7); Wd.add(pump);
  pump.add(kit.box(1.0, 0.7, 0.7, mForm, [0, 0.35, 0]), kit.box(0.5, 0.35, 0.5, mJack, [0, 0.9, 0]));
  Wd.add(groutFill, vent, ventFill, gHose);
  const blobs = kit.particles(40, { radius: 0.045, material: mGrout }); Wd.add(blobs);

  // ---------------------------------------------------------------- 2D close-up: gauge + elongation + record
  const detailStress = (pr, rec) => {
    const a = (-130 + 200 * pr) * Math.PI / 180, cx = 250, cy = 330, R = 170;
    const ticks = Array.from({ length: 21 }, (_, i) => { const q = (-130 + i * 13) * Math.PI / 180, r0 = i % 5 ? R - 18 : R - 32; return `<line x1="${cx + Math.sin(q) * r0}" y1="${cy - Math.cos(q) * r0}" x2="${cx + Math.sin(q) * R}" y2="${cy - Math.cos(q) * R}" stroke="#2b2b2b" stroke-width="${i % 5 ? 3 : 6}"/>`; }).join('');
    const tq = 70 * Math.PI / 180;
    const dl = 60 + 230 * pr;
    return kit.svg(`
      <rect width="1000" height="700" fill="#f7f5ef"/>
      <circle cx="${cx}" cy="${cy}" r="${R + 22}" fill="#fff" stroke="#3a3f45" stroke-width="14"/>
      ${ticks}
      <path d="M${cx + Math.sin(tq) * (R - 4)} ${cy - Math.cos(tq) * (R - 4)} A ${R - 4} ${R - 4} 0 0 1 ${cx + Math.sin(tq + 0.35) * (R - 4)} ${cy - Math.cos(tq + 0.35) * (R - 4)}" stroke="#ffd23f" stroke-width="16" fill="none"/>
      <line x1="${cx}" y1="${cy}" x2="${cx + Math.sin(a) * (R - 30)}" y2="${cy - Math.cos(a) * (R - 30)}" stroke="#e0453a" stroke-width="10" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="18" fill="#3a3f45"/>
      <text x="${cx}" y="${cy + 100}" text-anchor="middle" font-size="30" font-weight="800" fill="#2b2b2b">PRESSURE</text>
      <text x="${cx}" y="590" text-anchor="middle" font-size="26" font-weight="600" fill="#6d685c">target: as per design</text>
      <g transform="translate(520 150)">
        <text x="0" y="0" font-size="30" font-weight="800" fill="#2b2b2b">ELONGATION</text>
        <rect x="0" y="40" width="400" height="70" fill="#ffe9a6" stroke="#3a3f45" stroke-width="4"/>
        ${Array.from({ length: 21 }, (_, i) => `<line x1="${i * 20}" y1="40" x2="${i * 20}" y2="${i % 5 ? 62 : 80}" stroke="#3a3f45" stroke-width="3"/>`).join('')}
        <rect x="0" y="130" width="${dl}" height="26" fill="#7a2e22"/>
        <path d="M${dl} 118 v50" stroke="#e0453a" stroke-width="6"/>
        <text x="0" y="205" font-size="26" font-weight="600" fill="#6d685c">Δl = as per design</text>
        <g ${kit.fade(rec * 3)}>
          <rect x="0" y="250" width="400" height="190" rx="14" fill="#fff" stroke="#c9c4b8" stroke-width="3"/>
          <text x="24" y="295" font-size="24" font-weight="800" fill="#8a8576">STRESSING RECORD</text>
          ${[0, 1, 2].map(i => `<g ${kit.fade(rec * 4 - i * 0.9)}><text x="24" y="${345 + i * 38}" font-size="24" font-weight="600" fill="#2b2b2b">Bar ${String(i + 12).padStart(2, '0')}  ·  Δl recorded</text><path d="M350 ${337 + i * 38} l10 10 l20 -22" stroke="#2f9e44" stroke-width="6" fill="none"/></g>`).join('')}
        </g>
      </g>`);
  };

  // ---------------------------------------------------------------- helpers
  const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
  const dObj = new THREE.Object3D();
  const v3 = new THREE.Vector3();
  const realState = { t: null };
  const setReal = (o) => {   // fade the "reality" materials: o = opacity
    const tr = o < 0.999;
    if (realState.t !== tr) { realMats.forEach(m => { m.transparent = tr; m.needsUpdate = true; }); realState.t = tr; }
    realMats.forEach(m => { m.opacity = o; m.depthWrite = o > 0.6; });
    REAL.visible = o > 0.003;
  };

  // ---------------------------------------------------------------- extra props for the failures
  // plan: cracks between the cross walls
  const mCrack = new THREE.MeshBasicMaterial({ color: 0xe0453a });
  const cracks = [];
  for (const side of [1, -1]) for (const x of [-13.5, -4.5, 4.5, 13.5]) {
    const g = new THREE.Group();
    [[0, 0, 0.5], [0.3, 0.55, -0.6], [-0.25, -0.55, 0.7]].forEach(([dx, dz, r]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.75), mCrack); b.position.set(dx, 0.1, dz); b.rotation.y = r; g.add(b); });
    PLAN.add(g); cracks.push({ g, x, side });
  }
  const bowArrows = Array.from({ length: 4 }, () => { const a = kit.arrow(0xe0453a, 0.3); PLAN.add(a); return a; });
  // wall section: drill, sparks, rain, water, surface anchors, rust streaks
  const drill = new THREE.Group(); Wd.add(drill);
  { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.2, 16), mSteel); sh.rotation.z = Math.PI / 2; sh.position.x = -1.6 - 0.25;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.5, 16), mSteel); tip.rotation.z = -Math.PI / 2; tip.position.x = -0.25 + 0.25;
    const body = kit.box(1.2, 0.6, 0.5, new THREE.MeshStandardMaterial({ color: 0xe0b020, roughness: 0.5 }), [-3.8, 0, 0]);
    drill.add(sh, tip, body); }
  const mSpark = new THREE.MeshBasicMaterial({ color: 0xffb43a });
  const sparks = kit.particles(160, { radius: 0.035, material: mSpark }); Wd.add(sparks);
  const mRain = new THREE.MeshBasicMaterial({ color: 0x9cc8ef, transparent: true, opacity: 0.7 });
  const rain = kit.particles(500, { geometry: new THREE.BoxGeometry(0.015, 0.35, 0.015), material: mRain }); Wd.add(rain);
  const mWater = new THREE.MeshStandardMaterial({ color: 0x4aa3ff, emissive: 0x1f6fd0, emissiveIntensity: 0.8 });
  const water = kit.particles(90, { radius: 0.04, material: mWater }); Wd.add(water);
  const mRust = new THREE.MeshStandardMaterial({ color: 0x6f7880, roughness: 0.6, metalness: 0.4 });
  const surf = W_LEVELS.map((y, k) => {
    const g = new THREE.Group(); g.position.set(W_POCKET[k] + 0.3, y, 0.3);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.06), mRust); p.position.z = 0.03;
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 6), mRust); n.rotation.x = Math.PI / 2; n.position.z = 0.12;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), mRust); s.rotation.x = Math.PI / 2; s.position.z = 0.25;
    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.01), new THREE.MeshBasicMaterial({ color: 0x9a4a22, transparent: true, opacity: 0.75 }));
    streak.geometry.translate(0, -0.5, 0); streak.position.set(0, -0.25, 0.012);
    g.add(p, n, s, streak); Wd.add(g); return { g, streak };
  });
  const vCol = new THREE.Color();
  vRebar.setColorAt(0, vCol.set(0xffffff));

  // 2D close-up: squeezed vs pulled concrete
  const detailPull = (p) => kit.svg(`
    <rect width="1000" height="700" fill="#f7f5ef"/>
    <g transform="translate(250 330)">
      <rect x="-130" y="-110" width="260" height="220" rx="6" fill="#c9c4b8" stroke="#8d877a" stroke-width="5"/>
      ${[-1, 1].map(s => `<g ${kit.fade(p * 3)}><line x1="${s * 300}" y1="0" x2="${s * 165}" y2="0" stroke="#3a8ee6" stroke-width="16" stroke-linecap="round"/><path d="M${s * 150} 0 l${s * 34} -26 v52z" fill="#3a8ee6"/></g>`).join('')}
      <text x="0" y="175" text-anchor="middle" font-size="40" font-weight="900" fill="#2b2b2b" ${kit.fade(p * 3 - 0.5)}>SQUEEZED</text>
      <text x="0" y="222" text-anchor="middle" font-size="30" font-weight="800" fill="#2f9e44" ${kit.fade(p * 3 - 0.8)}>strong ✓</text>
    </g>
    <g transform="translate(750 330)">
      <rect x="-130" y="-110" width="${120 - 0}" height="220" rx="6" fill="#c9c4b8" stroke="#8d877a" stroke-width="5" transform="translate(${-14 * kit.clamp(p * 2 - 1)} 0)"/>
      <rect x="10" y="-110" width="120" height="220" rx="6" fill="#c9c4b8" stroke="#8d877a" stroke-width="5" transform="translate(${14 * kit.clamp(p * 2 - 1)} 0)"/>
      <path d="M0 -112 L-12 -60 L10 -10 L-8 40 L6 112" stroke="#e0453a" stroke-width="8" fill="none" ${kit.draw(p * 2 - 0.9, 260)}/>
      ${[-1, 1].map(s => `<g ${kit.fade(p * 3 - 1)}><line x1="${s * 160}" y1="0" x2="${s * 290}" y2="0" stroke="#e0453a" stroke-width="16" stroke-linecap="round"/><path d="M${s * 305} 0 l${-s * 34} -26 v52z" fill="#e0453a"/></g>`).join('')}
      <text x="0" y="175" text-anchor="middle" font-size="40" font-weight="900" fill="#2b2b2b" ${kit.fade(p * 3 - 1.4)}>PULLED</text>
      <text x="0" y="222" text-anchor="middle" font-size="30" font-weight="800" fill="#e0453a" ${kit.fade(p * 3 - 1.7)}>cracks ✗</text>
    </g>`);

  // ---------------------------------------------------------------- timeline anchors
  const NX = (id) => T.next(id);
  const cut = { w1: S('how') - 0.3, c: S('parts') - 0.3, w2: S('insert') - 0.3, b2: S('oneside') - 0.3, w3: S('hollow') - 0.3, b3: S('outro1') - 0.3 };
  const setAt = (t) => (t < cut.w1 ? 'B' : t < cut.c ? 'W' : t < cut.w2 ? 'C' : t < cut.b2 ? 'W' : t < cut.w3 ? 'B' : t < cut.b3 ? 'W' : 'B');
  const L0 = S('lay') + 0.7, L1 = NX('term2') - 0.2;                 // slipform climb window
  const hcClimb = (t) => lerp(1.0, WH, ramp(t, L0, L1, 'linear'));
  const ductTime = (y) => L0 + clamp((y - 0.4 - 1.0) / (WH - 1.0)) * (L1 - L0);
  const pocketTime = (k) => S('recess') + 0.4 + k * 0.35;
  const Ins = S('insert'), InsD = D('insert');
  const xrayAt = (t) => Math.max(kit.window(t, E('hook') - 1.8, E('hook') + 0.1, 0.5, 0.5) * 0.6,
                                   ramp(t, S('outro2') + 0.3, S('outro2') + 1.6) * (1 - ramp(t, E('outro2') + 0.2, E('outro2') + 1.4)) * 0.75);

  // ---------------------------------------------------------------- plan geometry (bulge = walls bow out per bay, bow = whole building curves)
  function planSet(t, bulge, bow, crackP) {
    const dz = (x) => -bow * 2.4 * (1 - (x / (L / 2)) ** 2);
    const N = 72, front = [], back = [];
    for (let i = 0; i <= N; i++) { const x = -L / 2 + L * i / N, b = bulge * bayBulge(x); front.push([x, zi + b + dz(x)]); back.push([x, -zi - b + dz(x)]); }
    const right = [], left = [];
    for (let i = 0; i <= 24; i++) { const z = -DD / 2 + DD * i / 24, b = bulge * 0.7 * Math.sin(Math.PI * i / 24); right.push([xi + b, z + dz(xi)]); left.push([-xi - b, z + dz(-xi)]); }
    pFront.set(strip(front, TW)); pBack.set(strip(back, TW)); pRight.set(strip(right, TW)); pLeft.set(strip(left, TW));
    CROSS.forEach((x, j) => pCross[j].set(strip([[x, -zi + dz(x)], [x, zi + dz(x)]], TW)));
    const cl = (pts) => pts.map(([x, z]) => [clamp(x, -xi, xi), z]);
    bFront.set(strip(cl(front), 0.22)); bBack.set(strip(cl(back), 0.22)); bRight.set(strip(right, 0.22)); bLeft.set(strip(left, 0.22));
    CROSS.forEach((x, j) => bCross[j].set(strip([[x, -zi + dz(x)], [x, zi + dz(x)]], 0.22)));
    cracks.forEach(c => {
      c.g.visible = crackP > 0.01;
      c.g.position.set(c.x, 0, c.side * (zi + bulge) + dz(c.x)); c.g.scale.set(1, 1, Math.max(0.01, crackP * (1 + 0.5 * bulge)));
    });
    return dz;
  }

  // ---------------------------------------------------------------- per frame
  function update(t) {
    const set = setAt(t);
    B.visible = set === 'B'; C.visible = set === 'C'; Wd.visible = set === 'W';
    const flash = Object.values(cut).reduce((s, c) => Math.max(s, 0.92 * (1 - clamp(Math.abs(t - c) / 0.32))), 0);
    let shake = 0;

    // ================================================================ B: building
    // reality <-> BIM: BIM from "push" until the outro, plus two x-ray pulses
    const bimMain = ramp(t, S('push') - 0.2, S('push') + 1.0) * (1 - ramp(t, cut.b3 - 0.01, cut.b3));
    const bim = Math.max(bimMain, xrayAt(t));
    setReal(1 - bim);
    BIM.visible = bim > 0.003;
    const lowDim = ramp(t, S('push'), S('push') + 1.2);
    mBimUp.opacity = 0.34 * bim; mEdgeUp.opacity = 0.9 * bim;
    mBimLow.opacity = lerp(0.34, 0.14, lowDim) * bim; mEdgeLow.opacity = lerp(0.9, 0.3, lowDim) * bim;
    mBar.transparent = bim < 0.999; mBar.opacity = bim;
    mPocket.transparent = bim < 0.999; mPocket.opacity = bim;
    outline.visible = false;

    // slipforming: the tower rises out of the rock cut
    const drop = ramp(t, S('slip'), S('slip') + 0.5), rise = ramp(t, S('slip') + 0.5, E('slip') + 0.2, 'linear');
    const grow = t < S('slip') ? 1 : lerp(lerp(1, 0.08, drop), 1, rise);
    SHELL.scale.y = Math.max(0.02, grow);
    slipRing.visible = t > S('slip') + 0.3 && t < E('slip') + 0.4;
    slipRing.position.y = H * grow + 0.1;

    // bars in the 3D model
    const xr = xrayAt(t) > 0.01 && bimMain < 0.01;
    const loopsIn = xr ? 1 : ramp(t, S('squeeze') - 0.2, S('squeeze') + 1.6);
    const endGlow = xr ? 1 : 0;
    const loopGlow = Math.max(kit.window(t, S('squeeze') - 0.2, E('term1') + 0.6, 0.3, 0.6), endGlow);
    mGlow.opacity = loopGlow * bim;
    loops.forEach((lp, i) => lp.set(xr ? 1 : ramp(t, S('squeeze') - 0.3 + i * 0.2, S('squeeze') + 0.3 + i * 0.2), loopGlow));
    mGlowX.opacity = loopGlow * bim;
    crossBars.forEach((row, i) => row.forEach(cb => cb.set(xr ? 1 : ramp(t, S('squeeze') + 0.4 + i * 0.12, S('squeeze') + 0.9 + i * 0.12), loopGlow)));
    const vIn = xr ? 1 : ramp(t, S('squeeze') + 3.0, S('squeeze') + 4.0);
    const vGlow = Math.max(kit.window(t, S('squeeze') + 3.0, E('term1') + 0.6, 0.3, 0.5), endGlow);
    mGlowV.opacity = vGlow * bim;
    vBars.forEach(vb => vb.set(vIn, vGlow));
    vCaps.visible = vIn > 0.5;

    // pockets in the 3D model: orange, light up in the stressing sequence
    const sq0 = S('order') + 1.0, sq1 = E('order') + 0.2, per = (sq1 - sq0) / 8;
    pocketMesh.visible = loopsIn > 0.5 && !xr;
    const col = new THREE.Color(), yel = new THREE.Color(0xffd23f);
    pockets.forEach((p, n) => {
      const ord = STRESS_ORDER.indexOf(p.lvl);
      const tl = sq0 + ord * per + (p.k === 9 ? 4.5 : p.k) * per * 0.12 + p.side * per * 0.06;
      const lit = t >= cut.b2 ? ramp(t, tl, tl + 0.15) : 0;
      col.set(0xe07030).lerp(yel, lit); if (lit > 0.5) col.multiplyScalar(1.25);
      pocketMesh.setColorAt(n, col);
      dObj.position.set(...p.pos); dObj.rotation.set(0, p.gable ? Math.PI / 2 : 0, 0); dObj.scale.setScalar(1 + 0.35 * lit * (1 - ramp(t, tl + 0.15, tl + 0.6)));
      dObj.updateMatrix(); pocketMesh.setMatrixAt(n, dObj.matrix);
    });
    pocketMesh.instanceColor.needsUpdate = true; pocketMesh.instanceMatrix.needsUpdate = true;
    LEVELS.forEach((y, i) => {
      const tl = sq0 + STRESS_ORDER.indexOf(i) * per;
      const a = t >= cut.b2 ? ramp(t, tl + 0.1, tl + 0.6, 'out') * (1 - ramp(t, cut.w3 - 0.6, cut.w3)) : 0;
      const z = DD / 2 + 0.6;
      cArrows[i][0].set([-L / 2 - 3.4, y, z], [1, 0, 0], 3.2, a); cArrows[i][1].set([L / 2 + 3.4, y, z], [-1, 0, 0], 3.2, a);
      cArrows[i][2].set([-L / 2 - 3.4, y, -z], [1, 0, 0], 3.2, a); cArrows[i][3].set([L / 2 + 3.4, y, -z], [-1, 0, 0], 3.2, a);
    });

    // plan section: chapter 1 (bulge + cracks) and chapter 4 (one-sided stressing bends the building)
    const planA = t > S('push') - 0.2 && t < S('squeeze') + 1.2;
    const planB = t >= cut.b2 && t < S('order') + 1.2;
    const planOn = planA || planB;
    let cutY = 1000;
    if (planA) cutY = lerp(H + 2, 25, ramp(t, S('push') - 0.2, S('push') + 1.2)) + (H + 2 - 25) * ramp(t, S('squeeze'), S('squeeze') + 1.2);
    if (planB) cutY = 25 + (H + 2 - 25) * ramp(t, S('order'), S('order') + 1.2);
    clip.constant = planOn && cutY < H + 1.5 ? cutY - 3 : 1000;
    PLAN.visible = planOn && cutY < H + 1.5;
    if (PLAN.visible) {
      PLAN.position.y = cutY;
      const rewind1 = ramp(t, S('ring'), S('ring') + 0.6);
      const bulge = 0.95 * ramp(t, S('crack') - 0.4, S('crack') + 1.6, 'in') * (1 - rewind1);
      const crackP = ramp(t, S('crack') + 0.8, S('crack') + 2.4, 'out') * (1 - rewind1);
      const bow = planB ? ramp(t, S('oneside') + 1.2, S('oneside') + 3.4, 'inOut') * (1 - ramp(t, S('order'), S('order') + 0.6)) : 0;
      const dz = planSet(t, bulge, bow, crackP);
      shake += 0.7 * kit.window(t, S('crack') + 0.9, S('crack') + 2.2, 0.1, 0.5) + 0.5 * kit.window(t, S('oneside') + 2.4, S('oneside') + 3.6, 0.1, 0.5);
      const tens = planA ? ramp(t, S('ring') + 0.5, S('ring') + 1.6) : 0;
      const oneSide = planB ? ramp(t, S('oneside') + 0.4, S('oneside') + 1.2) * (1 - ramp(t, S('order'), S('order') + 0.6)) : 0;
      const hotY = mixHex('#7a2e22', '#ffd23f', Math.max(tens, 0));
      mPlanBar.color.set(hotY); mPlanBar.emissive.set(mixHex('#000000', '#4a3a00', tens));
      bFront.material = oneSide > 0.5 ? mOutline : mPlanBar;
      const pushA = planA ? ramp(t, S('push') + 0.4, S('push') + 1.4, 'out') * (1 - 0.45 * tens) : 0;
      const tieA = planA ? ramp(t, S('ring') + 0.9, S('ring') + 1.9, 'out') : 0;
      [-13.5, -4.5, 4.5, 13.5].forEach((x, i) => {
        pushArrows[i].set([x, 0.6, zi - 4.6 + dz(x)], [0, 0, 1], 3.6, pushA);
        pushArrows[i + 4].set([x, 0.6, -zi + 4.6 + dz(x)], [0, 0, -1], 3.6, pushA);
        tieArrows[i].set([x, 0.6, zi + 5.2 + dz(x)], [0, 0, -1], 3.6, tieA);
        tieArrows[i + 4].set([x, 0.6, -zi - 5.2 + dz(x)], [0, 0, 1], 3.6, tieA);
      });
      pushArrows[8].set([xi - 4.2, 0.6, dz(xi)], [1, 0, 0], 3.0, pushA); pushArrows[9].set([-xi + 4.2, 0.6, dz(-xi)], [-1, 0, 0], 3.0, pushA);
      tieArrows[8].set([xi + 5.2, 0.6, dz(xi)], [-1, 0, 0], 3.0, tieA); tieArrows[9].set([-xi - 5.2, 0.6, dz(-xi)], [1, 0, 0], 3.0, tieA);
      // one-sided stressing: the front wall is squeezed from both ends
      const bA = oneSide;
      bowArrows[0].set([-L / 2 - 5, 0.6, zi + dz(-L / 2)], [1, 0, 0], 4.2, bA); bowArrows[1].set([L / 2 + 5, 0.6, zi + dz(L / 2)], [-1, 0, 0], 4.2, bA);
      bowArrows[2].visible = bowArrows[3].visible = false;
    }

    // ================================================================ C: exploded components
    const ex = ramp(t, S('parts') + 0.2, S('parts') + 2.2);
    const exB = ramp(t, S('parts') + 2.6, S('parts') + 4.2);
    CI.rotation.set(-0.25 + 0.1 * Math.sin(t * 0.3), -0.55 + 0.75 * ramp(t, cut.c, cut.w2, 'linear'), P ? Math.PI / 2 : 0);
    cBarL.position.set(-3.45 - 0.9 * ex, 0, 0); cBarR.position.set(3.45 + 0.9 * ex, 0, 0);
    cDuct.position.set(0, 2.4 * ex, 0);
    cPlate.position.set(5.9 + 1.6 * exB + 0.8 * ex, 0, 0);
    cNut.position.set(6.4 + 3.0 * exB + 0.8 * ex, 0, 0);
    cSpiral.position.set(4.8 + 0.6 * ex, -2.8 * ex, 0);
    cHose.position.set(0, 2.4 * ex + 0.9 * exB, 0); cVent.position.copy(cHose.position);
    cVentCap.position.set(-6.0, 3.0 + 2.4 * ex + 0.9 * exB, 0); cVentCap.rotation.z = Math.PI / 2;
    const hl = (m, on) => { if (m.material.emissive) { m.material.emissive.set(0xffd23f); m.material.emissiveIntensity = 0.45 * on; } };
    hl(cBarL, kit.window(t, S('parts'), S('parts') + 1.9, 0.3, 0.4)); hl(cDuct, 0);
    hl(cCoupler, kit.window(t, S('parts') + 1.5, S('parts') + 3.4, 0.3, 0.3)); hl(cNut, kit.window(t, S('parts') + 3.6, E('parts') + 0.4, 0.3, 0.3));
    const wp = (m, off = [0, 0, 0]) => { v3.copy(m.position).add(V(...off)); CI.localToWorld(v3); return [v3.x, v3.y, v3.z]; };
    C.updateMatrixWorld(true);
    const labOn = (a) => kit.window(t, a, cut.w2 + 0.2, 0.3, 0.2);
    const compLabels = set === 'C' ? [
      { text: 'THREADED BAR', pos: wp(cBarL, [-1, 0.9, 0]), p: labOn(S('parts') + 0.6) },
      { text: 'DUCT', pos: wp(cDuct, [-2.2, 1.1, 0]), p: labOn(S('parts') + 1.0) },
      { text: 'COUPLER', pos: wp(cCoupler, [0, -1.0, 0]), p: labOn(S('parts') + 1.8) },
      { text: 'ANCHOR PLATE', pos: wp(cPlate, [0, 1.9, 0]), p: labOn(S('parts') + 3.2) },
      { text: 'NUT', pos: wp(cNut, [0.6, -1.1, 0]), p: labOn(S('parts') + 3.8) },
      { text: 'SPIRAL REINFORCEMENT', pos: wp(cSpiral, [0, -1.8, 0]), p: labOn(S('parts') + 4.3) },
    ] : [];

    // ================================================================ W: wall section
    // concrete height: finished wall (drill), rewound + climbing (lay), finished afterwards
    const back = ramp(t, S('lay'), S('lay') + 0.6);
    let hc = WH;
    if (t >= S('lay') && t < L1) hc = t < L0 ? lerp(WH, 1.0, back) : hcClimb(t);
    const climbing = t >= S('lay') + 0.5 && t < L1 + 0.2;
    [wallA, wallB].forEach(([m, e]) => { m.scale.y = hc; e.scale.y = hc; });
    const showRebar = t < NX('term2') - 0.1;
    const rebTop = climbing ? Math.min(WH, hc + 1.3) : WH;
    // drill: bores in from the cut end, sparks at every rebar, then backs out on the rewind
    const dP = ramp(t, S('drill') + 0.2, E('drill') - 0.2, 'linear') * (1 - back);
    const tipX = WX0 - 0.6 + dP * 5.2;
    drill.visible = set === 'W' && t > S('how') - 0.3 && t < S('lay') + 0.6;
    drill.position.set(tipX, FY, 0);
    vReb.forEach(([x, z], n) => {
      dObj.position.set(x, 0, z); dObj.rotation.set(0, 0, 0); dObj.scale.set(1, rebTop, 1); dObj.updateMatrix(); vRebar.setMatrixAt(n, dObj.matrix);
      const hit = x < tipX && dP > 0 && Math.abs(z) < 0.3 && x < WX1 - 0.6 ? 1 : 0;
      vRebar.setColorAt(n, vCol.set(hit ? 0xe0453a : 0xffffff));
    });
    vRebar.instanceMatrix.needsUpdate = true; vRebar.instanceColor.needsUpdate = true;
    vRebar.visible = hRebA.visible = hRebB.visible = showRebar;
    let na = 0, nb = 0;
    hRows.forEach(y => {
      if (y > (climbing ? Math.min(WH, hc + 0.9) : WH)) return;
      for (const z of [0.2, -0.2]) { dObj.position.set((WX0 + WX1) / 2 - 0.1, y, z); dObj.scale.set(1, 1, 1); dObj.updateMatrix(); hRebA.setMatrixAt(na++, dObj.matrix); }
      for (const x of [WX1 - 0.1, WX1 - 0.5]) { dObj.position.set(x, y, (WZ1 - 0.4) / 2); dObj.updateMatrix(); hRebB.setMatrixAt(nb++, dObj.matrix); }
    });
    hRebA.count = na; hRebB.count = nb; hRebA.instanceMatrix.needsUpdate = hRebB.instanceMatrix.needsUpdate = true;
    sparks.begin();
    if (dP > 0.02 && dP < 0.999 && t < S('lay')) {
      for (let i = 0; i < 160; i++) {
        const life = 0.45, a = kit.fract(t / life + rand(i, 71)) * life, ang = rand(i, 72) * Math.PI * 2, sp = 1.5 + rand(i, 73) * 2.5;
        sparks.push(tipX + 0.1 + Math.cos(ang) * sp * a * 0.5, FY + Math.abs(Math.sin(ang)) * sp * a - 3 * a * a, 0.25 + rand(i, 74) * 0.6 * a * 3, 1 - a / life);
      }
      shake += 0.25;
    }
    sparks.end();
    // slipform rig + ducts laid level by level
    form.visible = climbing; form.position.y = hc - 0.1;
    rods.visible = climbing;
    jacks.forEach(([x, z], n) => { dObj.position.set(x, 0, z); dObj.scale.set(1, hc + 2.0, 1); dObj.updateMatrix(); rods.setMatrixAt(n, dObj.matrix); });
    rods.instanceMatrix.needsUpdate = true;
    mJackHyd.emissiveIntensity = climbing ? 0.35 * (0.6 + 0.4 * Math.sin(t * 9)) : 0;
    let levelNo = 0;
    const filled = ramp(t, S('fill') + 0.2, S('fill') + 1.4);
    W_LEVELS.forEach((y, k) => {
      const t0 = ductTime(y), p = t < S('lay') ? 0 : ramp(t, t0, t0 + 1.0, 'inOut');
      if (p > 0.5 && climbing) levelNo = k + 1;
      const d = wDucts[k];
      d.m.visible = p > 0.002; d.m.geometry.setDrawRange(0, Math.floor(d.g.index.count * p / 6) * 6);
      const glow = Math.max(kit.window(t, t0, t0 + 2.2, 0.2, 0.6), kit.window(t, S('term2') - 0.3, NX('term2'), 0.3, 0.3)) * (t < NX('term2') ? 1 : 0);
      d.o.visible = d.m.visible && glow > 0.01; d.o.geometry.setDrawRange(0, Math.floor(d.o.geometry.index.count * p / 6) * 6); d.o.material.opacity = glow;
      // pockets: none until "recess"; surface anchors in "stick"
      const pp = ramp(t, pocketTime(k), pocketTime(k) + 0.5, 'outBack');
      const pk = wPockets[k];
      pk.m.visible = pp > 0.01; pk.m.scale.setScalar(Math.max(0.001, pp));
      const pg = kit.window(t, pocketTime(k), NX('term3'), 0.2, 0.4);
      pk.o.visible = pk.m.visible && pg > 0.01; pk.o.material.opacity = pg;
      pk.f.visible = filled > 0.01 && t >= cut.w3;
      const sa = ramp(t, S('stick') + 0.1 + k * 0.15, S('stick') + 0.6 + k * 0.15, 'outBack') * (1 - ramp(t, S('recess'), S('recess') + 0.5));
      surf[k].g.visible = sa > 0.01; surf[k].g.scale.setScalar(Math.max(0.001, sa));
      surf[k].streak.scale.y = Math.max(0.001, 1.6 * ramp(t, S('stick') + 1.8, E('stick') + 0.3));
    });
    mFill.opacity = filled;
    mPocketW.opacity = (t >= cut.w2 ? 0.38 : 0.75) * (1 - (t >= cut.w3 ? filled : 0));
    const rustK = ramp(t, S('stick') + 1.4, E('stick'), 'linear');
    mRust.color.set(mixHex('#6f7880', '#9a4a22', rustK));
    rain.begin();
    const rainOn = kit.window(t, S('stick') + 0.6, S('recess') + 0.4, 0.4, 0.4);
    if (rainOn > 0.01 && set === 'W') for (let i = 0; i < 500 * rainOn; i++) {
      const x = -6.5 + rand(i, 81) * 10, z = 0.4 + rand(i, 82) * 3.5, y = 9 - kit.fract(t * 1.4 + rand(i, 83)) * 9;
      rain.push(x - (9 - y) * 0.05, y, z, 1);
    }
    rain.end();

    // featured bar: insert + couple (insert beat), stress (jack/record), rust + snap (rust), grout (pump), fill
    const fin = t >= cut.w2;
    const gA = fin ? ramp(t, Ins + 0.2, Ins + InsD * 0.55, 'inOut') : 0;
    const sB = fin ? ramp(t, Ins + InsD * 0.55, Ins + InsD * 0.85, 'inOut') : 0;
    const LA = 2.6 * gA, shift = 1.2 * sB;
    const stress = fin ? ramp(t, S('jack') + 1.6, E('record') - 0.5, 'inOut') : 0;
    const dlen = 0.18 * stress * (t < cut.b2 ? 1 : 0);
    const rewind5 = ramp(t, S('pump'), S('pump') + 0.6);
    const rusty = ramp(t, S('rust') + 0.6, S('rust') + D('rust') * 0.65) * (1 - rewind5);
    const snap = ramp(t, S('rust') + D('rust') * 0.68, S('rust') + D('rust') * 0.78, 'out') * (1 - rewind5);
    shake += 0.8 * kit.window(t, S('rust') + D('rust') * 0.68, S('rust') + D('rust') * 0.68 + 0.6, 0.05, 0.5) * (1 - rewind5);
    barA.visible = LA > 0.01; barA.position.set(FX - LA - shift - 0.35 * snap, FY, 0); barA.scale.x = Math.max(0.001, LA);
    wThreadA.repeat.set(1, LA * 6 + 0.01); wThreadA.offset.y = -gA * 26;
    for (const m of [mBarA, mBarB]) { m.color.set(mixHex('#ffffff', '#e08a4a', rusty)); m.emissive.set(0xc0501a); m.emissiveIntensity = 0.55 * rusty; }
    const LB = shift + (sB > 0 ? 0.35 : 0) + dlen;
    barB.visible = sB > 0.001; barB.position.set(FX - shift, FY, 0); barB.scale.x = Math.max(0.001, LB);
    wThreadB.repeat.set(1, LB * 6 + 0.01); wThreadB.offset.y = -sB * 10;
    const cp = fin ? ramp(t, Ins + InsD * 0.8, Ins + InsD * 0.95, 'outBack') : 0;
    coupler.visible = cp > 0.01; coupler.position.set(FX - shift, FY, 0); coupler.scale.setScalar(Math.max(0.001, cp)); coupler.rotation.x = cp * 6;
    const cg = kit.window(t, Ins + InsD * 0.8, E('insert') + 0.8, 0.2, 0.4);
    coupGlow.visible = coupler.visible && cg > 0.01; coupGlow.position.copy(coupler.position); coupGlow.material.opacity = cg;
    const plateIn = fin ? ramp(t, E('insert') - 0.3, E('insert') + 0.3) : 0;
    wPlate.visible = plateIn > 0.01; wPlate.position.set(FX + 0.03, FY, 0.04); wPlate.scale.setScalar(Math.max(0.001, plateIn));
    const lock = ramp(t, E('record') - 0.6, E('record') + 0.2);
    wNut.visible = wPlate.visible; wNut.position.set(FX + 0.12, FY, 0); wNut.rotation.x = plateIn * 4 + lock * 8; wNut.scale.setScalar(Math.max(0.001, plateIn));
    const jOn = fin && t < cut.b2 ? ramp(t, S('jack') - 0.1, S('jack') + 0.9, 'out') * (1 - ramp(t, cut.b2 - 0.4, cut.b2)) : 0;
    jackG.visible = jOn > 0.01;
    const jx = FX + 0.32 + (1 - jOn) * 1.2;
    jChair.position.set(jx, FY, 0.0); jBody.position.set(jx + 0.4, FY, 0.0); jGlow.position.copy(jBody.position);
    jGlow.material.opacity = kit.window(t, S('jack'), E('jack') + 0.4, 0.3, 0.4);
    jPiston.scale.y = 0.12 + dlen; jPiston.position.set(jx + 0.68 + (0.12 + dlen) / 2, FY, 0);
    jPull.position.set(jx - 0.2, FY, 0); jPull.scale.x = 1.15 + dlen;
    jHose.position.set(jx + 0.2, FY, 0);
    // water creeping along the hollow duct
    water.begin();
    const wet = kit.window(t, S('rust') - 0.2, S('pump') + 0.5, 0.4, 0.5);
    if (wet > 0.01 && t >= cut.w3) {
      const reach = ramp(t, S('rust') - 0.2, S('rust') + D('rust') * 0.6, 'linear');
      for (let i = 0; i < 90; i++) {
        const u = kit.fract(rand(i, 91) + t * (0.08 + rand(i, 92) * 0.06));
        if (u > reach) continue;
        water.push(FX - 0.2 - u * (FX - WX0 - 0.6), FY - 0.06 + (rand(i, 93) - 0.5) * 0.05, (rand(i, 94) - 0.5) * 0.1, wet * (0.8 + rand(i, 95) * 0.6));
      }
    }
    water.end();
    // grout
    const gr = t >= cut.w3 ? ramp(t, S('pump') + 0.7, S('pump') + D('pump') * 0.82, 'linear') : 0;
    const gv = t >= cut.w3 ? ramp(t, S('pump') + D('pump') * 0.82, S('pump') + D('pump') * 0.95, 'linear') : 0;
    const groutOn = t >= S('pump') && set === 'W';
    groutFill.visible = gr > 0.002; groutFill.geometry.setDrawRange(0, Math.floor(groutFill.geometry.index.count * gr / 6) * 6);
    const gg = kit.window(t, S('pump') + 0.6, E('pump') + 0.4, 0.3, 0.5);
    groutGlow.visible = groutFill.visible && gg > 0.01; groutGlow.material.opacity = gg; groutGlow.geometry.setDrawRange(0, Math.floor(groutGlow.geometry.index.count * gr / 6) * 6);
    vent.visible = t >= cut.w2; gHose.visible = groutOn; pump.visible = groutOn;
    ventFill.visible = gv > 0.002; ventFill.geometry.setDrawRange(0, Math.floor(ventFill.geometry.index.count * gv / 6) * 6);
    pump.children[1].position.y = 0.9 + (groutOn && gr < 1 ? 0.05 * Math.sin(t * 14) : 0);
    blobs.begin();
    if (gv >= 0.999 && t < S('fill') + 1.2) {
      const tip = ventPath.getPoint(1);
      for (let i = 0; i < 40; i++) {
        const life = 1.1, a = kit.fract(t / life + rand(i, 61)) * life;
        blobs.push(tip.x + (rand(i, 62) - 0.5) * 0.06, Math.max(0.05, tip.y - 0.02 - 1.6 * a * a), tip.z + 0.05 + 0.2 * a, 0.7 + rand(i, 63) * 0.6);
      }
    }
    blobs.end();

    // ================================================================ lights + sky
    const focus = set === 'C' ? C4 : set === 'W' ? W0 : [0, 0, 0];
    const sk = Math.max(bimMain, 0);
    const sun = set === 'B' ? kit.lerp3([-40, 65, 40], [40, 70, 55], sk) : [22, 30, 28];
    lights.dir.position.set(focus[0] + sun[0], focus[1] + sun[1], focus[2] + sun[2]);
    lights.dir.target.position.set(...focus);
    const ext = set === 'W' ? 12 : 45, sc = lights.dir.shadow.camera;
    if (sc.right !== ext) { Object.assign(sc, { left: -ext, right: ext, top: ext, bottom: -ext }); sc.updateProjectionMatrix(); }
    lights.hemi.intensity = set === 'B' ? lerp(1.35, 1.1, sk) : 1.2;
    mPatch.emissive.set(mixHex('#000000', '#8a6a00', kit.window(t, S('outro1') + 2.8, E('outro2') + 0.6, 0.4, 0.6) * (0.75 + 0.25 * Math.sin(t * 5))));
    const real = 1 - bim;
    const sky = set === 'B' ? [mixHex('#e9ebee', '#2f6fd0', real), mixHex('#fbfbfb', '#d3e4f4', real)] : ['#e9ebee', '#fbfbfb'];

    // ================================================================ camera
    const c4 = (x, y, z) => [C4[0] + x, C4[1] + y, C4[2] + z], w = (x, y, z) => [W0[0] + x, W0[1] + y, W0[2] + z];
    const cut0 = 0.001;
    const TH1 = Math.atan2(34, 30);
    let cam;
    if (t < S('slip') + 0.4) {
      const k = ramp(t, 0, S('slip') + 0.4, 'linear');
      const th = lerp(TH1 - 0.9, TH1 - 0.2, k), r = lerp(62, 58, k), y = lerp(8, 14, k);
      cam = { pos: [Math.cos(th) * r, y, Math.sin(th) * r], target: [0, 17, 0], fov: 44 };
    } else {
      cam = kit.camKeys(t, [
        { t: S('slip') + 0.4, pos: [Math.cos(TH1 - 0.2) * 58, 14, Math.sin(TH1 - 0.2) * 58], target: [0, 17, 0], fov: 44 },
        { t: E('slip') + 0.2, pos: [Math.cos(TH1 + 0.35) * 62, 22, Math.sin(TH1 + 0.35) * 62], target: [0, 17, 0], fov: 44, move: D('slip') - 0.4, ease: 'linear' },
        { t: S('push') + 1.2, pos: P ? [22, 76, 0.5] : [0, 76, 12], target: [0, 24, 0], fov: 40, move: 1.6 },
        { t: S('pull') + 0.2, pos: P ? [22, 76, 0.5] : [10, 76, 12], target: P ? [0, 24, 0] : [10, 24, 0], fov: 40, move: 0.8 },
        { t: S('crack') + 0.5, pos: P ? [22, 76, 0.5] : [10, 76, 12], target: P ? [0, 24, 0] : [10, 24, 0], fov: 40, move: 3 },
        { t: S('crack') + 1.4, pos: P ? [23, 74, 1.5] : [0.5, 74, 12.5], target: [0, 24, 0], fov: 40, move: 0.9 },
        { t: S('ring'), pos: P ? [23, 74, 1.5] : [1.5, 74, 13], target: [0, 24, 0], fov: 40, move: 3 },
        { t: S('squeeze') + 1.4, pos: [34, 28, 42], target: [0, 21, 0], fov: 40, move: 1.6 },
        { t: E('term1') + 0.4, pos: [20, 36, 40], target: [-1, 23, 0], fov: 40, move: 4 },
        { t: cut.w1, pos: w(-10, 8, 9.5), target: w(-1, 5, -1.5), fov: 38, move: cut0 },
        { t: S('drill') + 0.6, pos: w(-8.5, 7.2, 5.2), target: w(-3.6, FY, 0), fov: 38, move: 1.4 },
        { t: S('lay') + 0.8, pos: w(-9, 7, 9), target: w(-0.5, 4, -1.5), fov: 38, move: 1.2 },
        { t: L1, pos: w(-8.5, 14, 11), target: w(-0.5, 8.5, -1.5), fov: 38, move: L1 - S('lay') - 1.0 },
        { t: S('grab') + 0.6, pos: w(-1.5, 9.2, 6.5), target: w(0.4, 7.0, 0), fov: 38, move: 1.4 },
        { t: S('recess') + 0.4, pos: w(1.2, 8.8, 5.8), target: w(0.6, 6.8, 0), fov: 38, move: D('stick') },
        { t: NX('term3') - 0.4, pos: w(3, 8.4, 6.8), target: w(0.2, 6.6, 0), fov: 38, move: 3 },
        { t: cut.c, pos: c4(3, 3, 19), target: c4(1, 0.4, 0), fov: 38, move: cut0 },
        { t: cut.w2 - 0.3, pos: c4(-3, 4, 17.5), target: c4(1, 0.4, 0), fov: 38, move: D('parts') },
        { t: cut.w2, pos: w(-2.5, 7.8, 7.5), target: w(-3.0, FY, 0), fov: 36, move: cut0 },
        { t: E('insert'), pos: w(-1.5, 7.0, 6.2), target: w(-2.6, FY, 0), fov: 36, move: InsD },
        { t: S('jack') + 0.7, pos: w(FX + 0.6, FY + 1.2, 3.4), target: w(FX + 1.4, FY - 0.1, 0), fov: 36, move: 1.4 },
        { t: cut.b2 - 0.2, pos: w(FX + 0.9, FY + 1.0, 3.2), target: w(FX + 1.4, FY - 0.1, 0), fov: 36, move: 4 },
        { t: cut.b2, pos: P ? [22, 76, 0.5] : [0, 76, 14], target: [0, 24, 0], fov: 40, move: cut0 },
        { t: S('order') + 1.4, pos: [36, 30, 44], target: [0, 23, 0], fov: 40, move: 1.6 },
        { t: cut.w3 - 0.3, pos: [-30, 32, 46], target: [0, 23, 0], fov: 40, move: cut.w3 - S('order') - 1.8 },
        { t: cut.w3, pos: w(-3.0, 7.6, 7.0), target: w(-3.4, FY, 0), fov: 36, move: cut0 },
        { t: S('rust') + 1.0, pos: w(-2.4, 6.9, 4.8), target: w(-3.0, FY, 0), fov: 36, move: 1.6 },
        { t: S('pump') + 0.6, pos: w(-2.8, 7.6, 6.6), target: w(-3.2, FY, 0), fov: 36, move: 1.0 },
        { t: S('fill'), pos: w(-1.6, 7.3, 6.2), target: w(-2.4, FY + 0.1, 0), fov: 36, move: D('pump') - 0.6 },
        { t: E('fill') + 0.4, pos: w(0.2, 6.6, 4.6), target: w(FX + 0.3, FY, 0), fov: 36, move: 1.2 },
        { t: cut.b3, pos: [26, 20, 42], target: [2, 23, 7], fov: 38, move: cut0 },
        { t: S('outro2') + 0.4, pos: [18, 22, 36], target: [0, 23, 7], fov: 38, move: D('outro1') },
        { t: T.duration - 0.2, pos: [30, 4, 40], target: [0, 18, 0], fov: 44, move: T.duration - S('outro2') - 1.4 },
      ]);
    }
    if (P) {
      let f = 1;
      if (set === 'B') f = (planOn && cutY < H + 1.5) ? 1 : 1.35;
      else if (set === 'C') f = 1.7;
      else if (fin) f = t >= S('jack') && t < cut.b2 ? 1.4 : 1.8;
      else f = climbing ? 1.15 : 1.5;
      if (set === 'C') cam = { ...cam, target: [cam.target[0] - 1.6, cam.target[1], cam.target[2]], pos: [cam.pos[0] - 1.6, cam.pos[1], cam.pos[2]] };
      if (fin && set === 'W') cam = { ...cam, target: [cam.target[0], cam.target[1] + 0.5, cam.target[2]] };
      if (f !== 1) cam = { ...cam, pos: cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * f) };
    }

    // ================================================================ close-ups + labels
    let detail = null;
    const d1 = kit.window(t, S('pull') - 0.1, S('crack') + 0.4, 0.4, 0.35);
    if (d1 > 0 && set === 'B') detail = { svg: detailPull(ramp(t, S('pull'), E('pull'), 'linear')), p: d1, anchor: [0, 25, zi], tag: 'CONCRETE' };
    const d2 = kit.window(t, S('jack') + 1.2, cut.b2 - 0.1, 0.4, 0.3);
    if (d2 > 0 && set === 'W') detail = { svg: detailStress(stress, ramp(t, S('record') + 0.4, E('record') - 0.2, 'linear')), p: d2, anchor: [W0[0] + FX + 0.7, W0[1] + FY, 0], tag: 'HYDRAULIC JACK' };

    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const wl = (x, y, z) => [W0[0] + x, W0[1] + y, W0[2] + z];
    let labels = [];
    if (set === 'B' && t < cut.w1) labels = [lab('SLIPFORM', [0, H * grow + 2.5, DD / 2], S('slip') + 1.0, E('slip'))];
    if (set === 'C') labels = compLabels;
    if (set === 'W' && t < cut.c) labels = [
      lab('REBAR', wl(-4.8, FY + 1.6, 0.3), S('drill') + 1.0, E('drill')),
      { text: `BAR LEVEL ${levelNo || 1}`, pos: wl(WX0 - 1.4, hc + 0.4, 0.4), p: climbing && levelNo ? kit.window(t, ductTime(W_LEVELS[0]), L1, 0.4, 0.3) : 0, color: 'rgba(20,24,30,.85)' },
      lab('ANCHOR', wl(W_POCKET[2] + 0.3, W_LEVELS[2] + 0.55, 0.5), S('stick') + 0.5, S('recess')),
    ];
    if (set === 'W' && fin && t < cut.b2) labels = [
      lab('THREADED BAR', wl(FX - 3.2, FY + 0.45, 0), Ins + 0.8, Ins + InsD * 0.7),
      lab('COUPLER', wl(FX - 1.8, FY - 0.45, 0.1), Ins + InsD * 0.82, E('insert') + 0.6),
    ];
    if (set === 'W' && t >= cut.w3) labels = [
      lab('WATER', wl(-3.4, FY - 0.45, 0.1), S('rust') + 0.4, S('rust') + D('rust') * 0.65),
      lab('CEMENT GROUT', wl(-3.0, FY - 0.45, 0.1), S('pump') + 1.0, E('pump') + 0.4),
      lab('VENT', wl(WX0 + 0.5, FY + 1.25, 0.5), S('pump') + D('pump') * 0.8, E('fill')),
    ];
    if (set === 'B' && t >= cut.b3) { const pp = patchPos[12]; labels = [{ text: 'FILLED POCKET', pos: [pp[0], pp[1] + 1.1, pp[2]], p: kit.window(t, S('outro1') + 3.0, S('outro2') + 1.2, 0.3, 0.4) }]; }

    return { camera: kit.drift(cam, t, set === 'B' ? 0.3 : 0.06), sky, shake, detail, labels, flash };
  }

  return { update };
}
