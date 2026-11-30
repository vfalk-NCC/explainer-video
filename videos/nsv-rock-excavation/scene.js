// Rock excavation at NSV (LKAB's new sorting plant, Gällivare) - a cutaway diorama of the building site.
// Coordinates: x = across the site (-10..10), y = up, z = toward the viewer (-6..6). The front (z = Z1) and the
// right side (x = X1) are cut open, so the pit shows its cross-section. The pit is open to the right (truck access).
//
// Reference for PROCESS / CONSTRUCTION-SITE videos (the dam video is the reference for "why is it shaped like this").
// Patterns worth copying:
//  - static fields precomputed once on a grid (R0 natural rock, DS design cut, S0 soil, ER final error) and combined
//    per frame into height arrays (RK rock, MU blasted pile, SO soil) -> heightBlock(): top grid + 4 skirt walls,
//    vertex colours, flatShading for the low-poly look (no normals to recompute).
//  - every process step = a "front" that sweeps across the grid (xs soil strip, blastZ row firing, xL loading).
//  - modes as colour blends on the same mesh: blueprint "model" look, red = rock to remove, green/red deviation check.
//  - machines (excavator dig cycle, truck shuttle, drill rig, drone) placed with place() on the current ground TOP.
export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end, D = T.dur;
  const win = (t, a, b, fi = 0.4, fo = 0.4) => kit.window(t, a, b, fi, fo);

  // ---------------------------------------------------------------- dimensions
  const X0 = -10, X1 = 10, Z0 = -6, Z1 = 6, BASE = -4.5;
  const FLOOR = -1.0, PX = -6, PZ = -3.5, WALL = 7;       // pit floor level, pit left / back edges, wall steepness
  const NX = 101, NZ = 61, DX = (X1 - X0) / (NX - 1), DZ = (Z1 - Z0) / (NZ - 1);
  const FRONT = Z1 + 0.04;

  const lights = kit.lights({ sun: [9, 18, 12], extent: 18 });

  // ---------------------------------------------------------------- materials
  const M = kit.M;
  const rockMat = M({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide });
  const soilMat = M({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide });
  const muckMat = M({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide });
  const machine = M({ color: 0xe8902e, roughness: 0.6 });
  const machine2 = M({ color: 0xd9d4c7, roughness: 0.6 });
  const dark = M({ color: 0x2b2d30, roughness: 0.8 });
  const glass = M({ color: 0x3a5068, roughness: 0.2, metalness: 0.3 });
  const steel = M({ color: 0x8a949e, roughness: 0.4, metalness: 0.6 });
  const muckSolid = M({ color: 0x7c7770, flatShading: true });
  const yellowMat = M({ color: 0xffd23f, emissive: 0x6a5200, emissiveIntensity: 0.6 });
  const whiteMat = M({ color: 0xffffff, emissive: 0x666666 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff4a3a });
  const cyanMat = new THREE.MeshBasicMaterial({ color: 0x6fe3ff });
  const rubberMat = M({ color: 0x24262a, roughness: 1 });
  const vestMat = M({ color: 0xff7a1a, emissive: 0x401800 });
  const shotMat = M({ color: 0xcfcac0, roughness: 1, flatShading: true });
  const treeMat = M({ color: 0x3f6b3a, flatShading: true });
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false });
  const ghostEdge = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  const plantWall = M({ color: 0x5f7f99, roughness: 0.7 });
  const plantRoof = M({ color: 0xd6d9dc, roughness: 0.6 });
  const concrete = kit.mat.concrete;

  // ---------------------------------------------------------------- the ground (static fields on a grid)
  const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const gauss = (x, z, cx, cz, r) => Math.exp(-(((x - cx) ** 2 + (z - cz) ** 2) / (r * r)));
  const lumps = (x, z) => 0.5 * Math.sin(0.9 * x + 0.3 * z) + 0.3 * Math.sin(1.7 * z - 0.6 * x + 1) + 0.22 * Math.sin(2.3 * x + 1.9 * z)
    + 0.6 * gauss(x, z, 3.5, 2.5, 2.2) - 0.5 * gauss(x, z, -3, 3, 2.5) + 0.45 * gauss(x, z, -1, -1, 1.8);
  const ridge = (z) => 2.0 * ss((-z - 1) / 4);
  const R0f = (x, z) => 0.7 + 0.55 * lumps(x, z) + ridge(z) + 0.04 * x;
  const S0f = (x, z, r) => Math.max(r + 0.35, 2.9 + 0.15 * Math.sin(0.4 * x) + 0.1 * Math.cos(0.5 * z));
  const outDist = (x, z) => Math.max(PX - x, PZ - z, 0);
  const Df = (x, z, r) => Math.min(r, FLOOR + WALL * outDist(x, z));
  const errF = (x, z) => 0.75 * gauss(x, z, 3.2, 1.6, 1.0) + 1.3 * gauss(x, z, -2.6, -3.15, 0.55);
  const naiveF = (x, z, r) => Math.min(r, -2.4 + 0.11 * ((x + 0.5) ** 2 + (z - 1.8) ** 2));
  const inner = (x, z) => ss((x + 8.6) / 0.7) * ss((z + 5.3) / 0.7);           // where soil gets stripped

  // boreholes on the front face, and the "guessed" rock line through them
  const BH = [-7.5, -2.5, 2.5, 7.5].map(x => ({ x, z: 5.7, y: R0f(x, 5.7) }));
  const interpBH = (x) => {
    if (x <= BH[0].x) return BH[0].y; if (x >= BH[3].x) return BH[3].y;
    for (let i = 0; i < 3; i++) if (x <= BH[i + 1].x) { const k = (x - BH[i].x) / (BH[i + 1].x - BH[i].x); return lerp(BH[i].y, BH[i + 1].y, k); }
  };
  const Gf = (x, z) => interpBH(x) + ridge(z) - ridge(5.7);

  const N = NX * NZ;
  const gx = (i) => X0 + i * DX, gz = (j) => Z0 + j * DZ;
  const R0 = new Float32Array(N), S0 = new Float32Array(N), DS = new Float32Array(N), ER = new Float32Array(N);
  const NV = new Float32Array(N), INN = new Float32Array(N), NZE = new Float32Array(N), HEAP = new Float32Array(N), GG = new Float32Array(N);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = gx(i), z = gz(j), k = j * NX + i, r = R0f(x, z);
    R0[k] = r; S0[k] = S0f(x, z, r); DS[k] = Df(x, z, r); ER[k] = errF(x, z) * (DS[k] < r - 0.05 ? 1 : 0);
    NV[k] = naiveF(x, z, r); INN[k] = inner(x, z); GG[k] = Gf(x, z);
    NZE[k] = rand(i * 7.3 + j * 131.7, 3) - 0.5;
    HEAP[k] = 0.18 * Math.sin(3.1 * x + 1.3 * z) * Math.sin(2.7 * z - 0.4 * x) + 0.12 * NZE[k];
  }

  // ---------------------------------------------------------------- height-field block (top grid + 4 skirts)
  function heightBlock(material, { cast = true, receive = true } = {}) {
    const edges = [];
    for (let i = 0; i < NX; i++) edges.push([i, NZ - 1]);      // front
    const front = edges.length;
    for (let j = 0; j < NZ; j++) edges.push([NX - 1, j]);      // right
    const right = edges.length;
    for (let i = 0; i < NX; i++) edges.push([i, 0]);           // back
    const back = edges.length;
    for (let j = 0; j < NZ; j++) edges.push([0, j]);           // left
    const nE = edges.length, nV = N + nE * 2;
    const pos = new Float32Array(nV * 3), col = new Float32Array(nV * 3);
    const idx = [];
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const seg = (s0, s1) => { for (let e = s0; e < s1 - 1; e++) { const t0 = N + e * 2, t1 = t0 + 2; idx.push(t0 + 1, t1 + 1, t0, t0, t1 + 1, t1); } };
    seg(0, front); seg(front, right); seg(right, back); seg(back, nE);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; pos[k * 3] = gx(i); pos[k * 3 + 2] = gz(j); }
    edges.forEach(([i, j], e) => { for (let s = 0; s < 2; s++) { const v = N + e * 2 + s; pos[v * 3] = gx(i); pos[v * 3 + 2] = gz(j); } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 30);
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.frustumCulled = false;
    // top: Float32Array heights, colTop(k, out), bottom: number | Float32Array, skirt(k, y, out)
    mesh.update = (top, colTop, bottom, skirt) => {
      const c3 = [0, 0, 0];
      for (let k = 0; k < N; k++) { pos[k * 3 + 1] = top[k]; colTop(k, c3); col[k * 3] = c3[0]; col[k * 3 + 1] = c3[1]; col[k * 3 + 2] = c3[2]; }
      edges.forEach(([i, j], e) => {
        const k = j * NX + i, v = N + e * 2, yb = typeof bottom === 'number' ? bottom : bottom[k];
        pos[v * 3 + 1] = Math.min(yb, top[k]); pos[(v + 1) * 3 + 1] = top[k];
        skirt(k, top[k], c3); col[v * 3] = c3[0] * 0.8; col[v * 3 + 1] = c3[1] * 0.8; col[v * 3 + 2] = c3[2] * 0.8;
        col[(v + 1) * 3] = c3[0]; col[(v + 1) * 3 + 1] = c3[1]; col[(v + 1) * 3 + 2] = c3[2];
      });
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    };
    return mesh;
  }

  const rock = heightBlock(rockMat), soil = heightBlock(soilMat), muck = heightBlock(muckMat);
  scene.add(rock, soil, muck);
  const wireMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, wireframe: true, transparent: true, opacity: 0, depthWrite: false });
  const rockWire = new THREE.Mesh(rock.geometry, wireMat); rockWire.frustumCulled = false; rockWire.position.y = 0.01; scene.add(rockWire);

  // guessed rock surface (transparent sheet)
  const guessGeo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, 40, 24); guessGeo.rotateX(-Math.PI / 2);
  { const p = guessGeo.attributes.position; for (let v = 0; v < p.count; v++) p.setY(v, Gf(p.getX(v), p.getZ(v))); guessGeo.computeVertexNormals(); }
  const guessMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const guessLineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0, depthWrite: false });
  const guess = new THREE.Mesh(guessGeo, guessMat), guessW = new THREE.Mesh(guessGeo, guessLineMat);
  scene.add(guess, guessW);

  // design rock line: transparent yellow surface + grid lines (static)
  const dGeo = new THREE.BufferGeometry(); {
    const v = [];
    const DY = (x, z) => Df(x, z, R0f(x, z)) + 0.04;
    for (let x = -7; x <= X1 + 1e-6; x += 0.5) for (let z = -4.5; z < Z1 - 1e-6; z += 0.1) { const z2 = Math.min(Z1, z + 0.1); v.push(x, DY(x, z), z, x, DY(x, z2), z2); }
    for (let z = -4.5; z <= Z1 + 1e-6; z += 0.5) for (let x = -7; x < X1 - 1e-6; x += 0.1) { const x2 = Math.min(X1, x + 0.1); v.push(x, DY(x, z), z, x2, DY(x2, z), z); }
    dGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  }
  const dLineMat = new THREE.LineBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0, depthWrite: false });
  const designLines = new THREE.LineSegments(dGeo, dLineMat); designLines.frustumCulled = false; scene.add(designLines);

  // design line traced on the two cut faces (thick tube)
  const tubeOn = (pts, r, material) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), pts.length * 3, r, 6, false), material);
  const dFaceMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0 });
  const frontPts = [], rightPts = [];
  for (let x = X0; x <= X1 + 1e-6; x += 0.1) frontPts.push(new THREE.Vector3(x, Df(x, Z1, R0f(x, Z1)) + 0.02, FRONT + 0.02));
  for (let z = Z1; z >= Z0 - 1e-6; z -= 0.1) rightPts.push(new THREE.Vector3(X1 + 0.06, Df(X1, z, R0f(X1, z)) + 0.02, z));
  const dFront = tubeOn(frontPts, 0.06, dFaceMat), dRight = tubeOn(rightPts, 0.06, dFaceMat);
  scene.add(dFront, dRight);

  // guess line on the front face: dashes
  const guessDash = kit.particles(80, { geometry: new THREE.BoxGeometry(0.16, 0.07, 0.07), material: whiteMat }); scene.add(guessDash);

  // naive blast: cracks on the front face
  const crackMat = new THREE.MeshBasicMaterial({ color: 0xff3b2b });
  const crackDefs = [
    [[-0.5, -2.0], [-1.1, -2.6], [-0.8, -3.2], [-1.4, -3.9]],
    [[1.6, -1.9], [2.2, -2.5], [2.0, -3.1], [2.7, -3.6]],
    [[-3.6, -1.5], [-4.6, -1.9], [-5.6, -1.7], [-6.7, -2.3], [-7.6, -2.1]],
    [[3.6, -1.4], [4.4, -1.9], [5.6, -2.0], [6.2, -2.7]],
  ];
  const cracks = crackDefs.map(c => { const m = tubeOn(c.map(([x, y]) => new THREE.Vector3(x, y, FRONT + 0.03)), 0.05, crackMat); scene.add(m); return m; });

  // trees on the untouched rim
  const trees = [];
  for (let i = 0; i < 26; i++) {
    let x, z;
    if (i < 12) { x = -9.7 + rand(i, 1) * 1.0; z = -5.8 + rand(i, 2) * 11.4; } else { x = -9.5 + rand(i, 3) * 19; z = -5.85 + rand(i, 4) * 0.6; }
    const h = 0.8 + rand(i, 5) * 0.7;
    const tr = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32 + rand(i, 6) * 0.15, h, 6), treeMat); cone.position.y = h / 2 + 0.15; cone.castShadow = true;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 5), dark); trunk.position.y = 0.15;
    tr.add(cone, trunk); tr.position.set(x, S0f(x, z, R0f(x, z)), z); scene.add(tr); trees.push(tr);
  }

  // ---------------------------------------------------------------- machines
  const box = (w, h, d, m, p) => kit.box(w, h, d, m, p);
  function tracksGroup(len = 1.3, w = 0.9) {
    const g = new THREE.Group();
    g.add(box(len, 0.3, 0.26, dark, [0, 0.15, w / 2 - 0.13]), box(len, 0.3, 0.26, dark, [0, 0.15, -w / 2 + 0.13]), box(len * 0.7, 0.12, w * 0.6, dark, [0, 0.2, 0]));
    return g;
  }
  function makeExcavator() {
    const g = new THREE.Group(); g.add(tracksGroup());
    const house = new THREE.Group(); house.position.y = 0.34; g.add(house);
    house.add(box(1.0, 0.4, 0.85, machine, [-0.15, 0.2, 0]), box(0.4, 0.46, 0.36, glass, [0.2, 0.62, 0.22]), box(0.34, 0.3, 0.92, machine, [-0.62, 0.3, 0]));
    const boom = new THREE.Group(); boom.position.set(0.3, 0.42, -0.12); house.add(boom);
    boom.add(box(1.45, 0.16, 0.16, machine, [0.72, 0, 0]));
    const stick = new THREE.Group(); stick.position.set(1.45, 0, 0); boom.add(stick);
    stick.add(box(1.05, 0.1, 0.1, machine, [0.52, 0, 0]));
    const bucket = new THREE.Group(); bucket.position.set(1.05, 0, 0); stick.add(bucket);
    bucket.add(box(0.34, 0.28, 0.42, dark, [0.1, -0.12, 0]));
    const load = box(0.26, 0.14, 0.34, muckSolid, [0.1, 0.06, 0]); bucket.add(load);
    g.pose = (sw, b, s, k, full = 0) => { house.rotation.y = sw; boom.rotation.z = b; stick.rotation.z = s; bucket.rotation.z = k; load.visible = full > 0.5; };
    g.pose(0, 0.5, -1.6, -0.6);
    return g;
  }
  function makeTruck() {
    const g = new THREE.Group();
    g.add(box(0.55, 0.5, 0.7, machine, [0.95, 0.55, 0]), box(0.3, 0.26, 0.6, glass, [1.0, 0.86, 0]));
    g.add(box(1.6, 0.12, 0.8, dark, [0.15, 0.32, 0]));
    const bed = new THREE.Group(); bed.position.set(-0.15, 0.4, 0); g.add(bed);
    // part sizes keep every pair of parallel faces >= 3 cm apart (the renderer's z-fighting check)
    bed.add(box(1.3, 0.08, 0.9, machine, [0, 0, 0]), box(1.56, 0.45, 0.06, machine, [0, 0.24, 0.54]), box(1.56, 0.45, 0.06, machine, [0, 0.24, -0.54]),
      box(0.06, 0.41, 0.96, machine, [-0.68, 0.26, 0]), box(0.08, 0.6, 0.96, machine, [0.69, 0.3, 0]));
    const load = box(1.2, 0.5, 0.74, muckSolid, [0, 0.04, 0]); bed.add(load);
    const wg = new THREE.CylinderGeometry(0.22, 0.22, 0.18, 12); wg.rotateX(Math.PI / 2);
    for (const x of [0.95, -0.15, -0.65]) for (const z of [0.42, -0.42]) { const w = new THREE.Mesh(wg, dark); w.position.set(x, 0.22, z); w.castShadow = true; g.add(w); }
    g.setLoad = (f) => { load.visible = f > 0.02; load.scale.y = Math.max(0.01, f); load.position.y = 0.04 + 0.25 * f; };
    g.setLoad(0);
    return g;
  }
  function makeRig() {
    const g = new THREE.Group(); g.add(tracksGroup(1.2, 0.8));
    g.add(box(0.9, 0.45, 0.75, machine2, [-0.1, 0.55, 0]), box(0.38, 0.4, 0.4, glass, [-0.35, 0.98, 0.15]));
    const boomR = box(0.64, 0.1, 0.1, machine2, [0.55, 0.62, 0]); g.add(boomR);
    const mast = new THREE.Group(); mast.position.set(0.85, 0.2, 0); g.add(mast);
    mast.add(box(0.13, 2.5, 0.16, machine, [0, 1.25, 0]));
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), steel); mast.add(rod);
    const ant = new THREE.Group(); ant.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 5), dark));
    const disc = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), yellowMat); disc.position.y = 0.22; ant.add(disc);
    ant.position.set(-0.4, 1.38, -0.2); g.add(ant);
    g.drill = (d) => { rod.position.set(0.12, 1.2 - d * 0.9, 0); };
    g.antenna = () => { const v = new THREE.Vector3(); disc.getWorldPosition(v); return [v.x, v.y, v.z]; };
    g.drill(0);
    return g;
  }
  function makeDrone() {
    const g = new THREE.Group();
    g.add(box(0.34, 0.1, 0.34, dark, [0, 0, 0]));
    const rotors = [];
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      g.add(box(0.36, 0.04, 0.04, dark, [x * 0.16, 0.02, z * 0.16]).rotateY(x * z > 0 ? -Math.PI / 4 : Math.PI / 4));
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 12), M({ color: 0xcccccc, transparent: true, opacity: 0.6 }));
      r.position.set(x * 0.26, 0.07, z * 0.26); g.add(r); rotors.push(r);
    }
    g.add(box(0.12, 0.1, 0.12, cyanMat, [0, -0.09, 0]));
    g.scale.setScalar(1.5);
    return g;
  }
  function makePerson() {
    const g = new THREE.Group();
    g.add(box(0.1, 0.36, 0.1, dark, [0, 0.18, 0]));
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 4, 8), vestMat); body.position.y = 0.52; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), M({ color: 0xe8c39e })); head.position.y = 0.78; g.add(head);
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), whiteMat); hat.position.y = 0.8; g.add(hat);
    g.scale.setScalar(1.2);
    return g;
  }

  const exc = makeExcavator(); scene.add(exc);
  const trucks = [makeTruck(), makeTruck()]; trucks.forEach(tk => scene.add(tk));
  const rig = makeRig(); scene.add(rig);
  const drone = makeDrone(); scene.add(drone);
  const geo = makePerson(); scene.add(geo);
  const sat = new THREE.Group(); sat.add(box(0.5, 0.5, 0.5, steel, [0, 0, 0]), box(1.6, 0.04, 0.4, M({ color: 0x2a4f8a, metalness: 0.4 }), [0, 0, 0]));
  sat.position.set(-6, 13, -9); scene.add(sat);

  // scanner fan (triangle) + scan line
  const fanGeo = new THREE.BufferGeometry(); fanGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const fanMat = new THREE.MeshBasicMaterial({ color: 0x6fe3ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const fan = new THREE.Mesh(fanGeo, fanMat); fan.frustumCulled = false; scene.add(fan);

  // ---------------------------------------------------------------- particle systems
  const PC = 2600;
  const cloud = kit.particles(PC, { geometry: new THREE.BoxGeometry(0.06, 0.06, 0.06), material: cyanMat }); scene.add(cloud);
  const pcXZ = Array.from({ length: PC }, (_, i) => [X0 + 0.15 + rand(i, 61) * (X1 - X0 - 0.3), Z0 + 0.15 + rand(i, 62) * (Z1 - Z0 - 0.3)]);

  const boreholes = BH.map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), steel); scene.add(m); return m; });
  const bhHits = BH.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), yellowMat); scene.add(m); return m; });

  // holes
  const holes = [];
  for (let zi = 0; zi < 9; zi++) {
    const z = 5.4 - zi * 1.0, row = [];
    for (let xi = 0; xi < 15; xi++) { const x = -5.2 + xi * 1.0; row.push({ x, z, c: 0 }); }
    if (zi % 2) row.reverse();
    holes.push(...row);
  }
  const nProd = holes.length;
  for (let z = 5.6; z > PZ + 0.1; z -= 0.4) holes.push({ x: PX + 0.12, z, c: 1 });
  for (let x = PX + 0.4; x < X1 - 0.2; x += 0.4) holes.push({ x, z: PZ + 0.12, c: 1 });
  const nHoles = holes.length;
  const hk = (x, z) => { const i = clamp(Math.round((x - X0) / DX), 0, NX - 1), j = clamp(Math.round((z - Z0) / DZ), 0, NZ - 1); return j * NX + i; };
  holes.forEach((h, n) => { h.k = hk(h.x, h.z); h.n = n; });
  const discGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.04, 10);
  const prodDisc = kit.particles(nProd, { geometry: discGeo, material: yellowMat }); scene.add(prodDisc);
  const contDisc = kit.particles(nHoles - nProd, { geometry: new THREE.CylinderGeometry(0.09, 0.09, 0.04, 8), material: whiteMat }); scene.add(contDisc);
  const stubs = kit.particles(nHoles, { geometry: new THREE.CylinderGeometry(0.07, 0.09, 0.16, 8), material: dark }); scene.add(stubs);
  const fireFx = kit.particles(nHoles, { geometry: new THREE.IcosahedronGeometry(0.3, 1), material: new THREE.MeshBasicMaterial({ color: 0xffb03a, transparent: true, opacity: 0.85 }) }); scene.add(fireFx);

  // blast mats (own instanced mesh so they can tilt both ways)
  const MATS = [];
  for (let zi = 0; zi < 7; zi++) for (let xi = 0; xi < 11; xi++) MATS.push({ x: -5.3 + xi * 1.45, z: 5.2 - zi * 1.25 });
  const mats = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.09, 1.2), rubberMat, MATS.length); mats.castShadow = true; mats.frustumCulled = false; scene.add(mats);
  const dummy = new THREE.Object3D();

  const flyMat = M({ color: 0x8a8580, flatShading: true });
  const flyrock = kit.particles(220, { geometry: new THREE.DodecahedronGeometry(0.2, 0), material: flyMat, cast: true }); scene.add(flyrock);
  const dustMat = new THREE.MeshStandardMaterial({ color: 0xcdc6ba, roughness: 1, transparent: true, opacity: 0.5, depthWrite: false });
  const dust = kit.particles(500, { radius: 0.4, material: dustMat }); scene.add(dust);
  const rubble = kit.particles(700, { geometry: new THREE.DodecahedronGeometry(0.16, 0), material: muckSolid, cast: true }); scene.add(rubble);
  const blocks = kit.particles(6, { geometry: new THREE.DodecahedronGeometry(0.34, 0), material: flyMat, cast: true }); scene.add(blocks);
  const satLink = kit.particles(40, { radius: 0.06, material: yellowMat }); scene.add(satLink);
  const spray = kit.particles(160, { radius: 0.05, material: shotMat }); scene.add(spray);

  // ridge: cracks, weak zones, bolts, shotcrete (all on the ridge slope behind the pit)
  const R0n = (x, z) => { const e = 0.05; const hx = (R0f(x + e, z) - R0f(x - e, z)) / (2 * e), hz = (R0f(x, z + e) - R0f(x, z - e)) / (2 * e); return new THREE.Vector3(-hx, 1, -hz).normalize(); };
  const onRidge = (obj, x, z, lift = 0.02) => { const n = R0n(x, z); obj.position.set(x, R0f(x, z) + lift, z); obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); return n; };
  const ZONES = [{ x: -3.2, z: -4.7 }, { x: 0.6, z: -4.4 }, { x: 4.4, z: -4.8 }];
  const crackLines = [];
  for (let i = 0; i < 9; i++) {
    const zx = ZONES[i % 3], x = zx.x + (rand(i, 71) - 0.5) * 1.4, z = zx.z + (rand(i, 72) - 0.5) * 0.7;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9 + rand(i, 73) * 0.6, 0.03, 0.05), new THREE.MeshBasicMaterial({ color: 0x1d1f22 }));
    onRidge(m, x, z, 0.03); m.rotateY((rand(i, 74) - 0.5) * 1.2); scene.add(m); crackLines.push(m);
  }
  const rings = ZONES.map(zn => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 28), yellowMat); onRidge(m, zn.x, zn.z, 0.05); m.rotateX(Math.PI / 2); scene.add(m); return m; });
  const shots = ZONES.map(zn => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.85, 14), shotMat); onRidge(m, zn.x, zn.z, 0.07); m.rotateX(-Math.PI / 2); m.receiveShadow = true; scene.add(m); return m; });
  const bolts = [];
  ZONES.forEach((zn, zi) => {
    for (let b = 0; b < 4; b++) {
      const a = b * Math.PI / 2 + 0.4, x = zn.x + Math.cos(a) * 0.4, z = zn.z + Math.sin(a) * 0.3;
      const g = new THREE.Group();
      const plate = box(0.2, 0.03, 0.2, steel, [0, 0, 0]); const nut = box(0.07, 0.08, 0.07, steel, [0, 0.05, 0]);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), steel); bar.position.y = 0.7;
      g.add(plate, nut, bar); onRidge(g, x, z, 0.08); scene.add(g); bolts.push({ g, bar, zi, b });
    }
  });

  // the future sorting plant (solid + ghost)
  function plant(material, roofMat, edgeMat) {
    const g = new THREE.Group();
    const parts = [
      [9.0, 2.6, 5.4, -0.5, 1.6, material], [9.2, 0.25, 5.6, -0.5, 1.6, roofMat, 2.6],
      [3.2, 4.25, 3.0, -3.0, -1.2, material, -0.05], [3.4, 0.25, 3.2, -3.0, -1.2, roofMat, 4.2],
      [2.5, 3.5, 2.3, 5.15, 3.2, material, -0.1],
    ];
    for (const [w, h, d, x, z, m, y0 = 0] of parts) {
      const b = box(w, h, d, m, [x, y0 + h / 2, z]); g.add(b);
      if (edgeMat) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), edgeMat); l.position.copy(b.position); g.add(l); }
    }
    const conv = box(7, 0.35, 0.5, roofMat, [2.2, 4.6, -2.2]); conv.rotation.z = -0.35; g.add(conv);
    if (edgeMat) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(conv.geometry), edgeMat); l.position.copy(conv.position); l.rotation.copy(conv.rotation); g.add(l); }
    g.position.set(1.5, FLOOR, 1.0);
    return g;
  }
  const slab = box(13, 0.2, 8, concrete, [1.5, FLOOR + 0.1, 1.2]); scene.add(slab);
  const plantG = plant(plantWall, plantRoof); scene.add(plantG);
  const ghost = plant(ghostMat, ghostMat, ghostEdge); ghost.position.y = 3.2; scene.add(ghost);
  ghost.traverse(o => { o.castShadow = false; o.receiveShadow = false; });

  // ---------------------------------------------------------------- 2D close-ups
  const F = 'font-weight="800"';
  const detailWaste = (p) => kit.svg(`
    <rect width="1000" height="700" fill="#f7f5ef"/>
    <g ${kit.fade(p * 3)}>
      <text x="250" y="90" text-anchor="middle" font-size="44" ${F} fill="#2b2b2b">TOO LITTLE</text>
      <path d="M40 420 H180 Q250 300 320 420 H460 V600 H40 Z" fill="#8d8f90"/>
      <path d="M180 420 Q250 300 320 420 Z" fill="#e0453a"/>
      <path d="M40 420 H460" stroke="#ffd23f" stroke-width="10" stroke-dasharray="26 14"/>
      <text x="250" y="270" text-anchor="middle" font-size="30" ${F} fill="#e0453a">rock sticks up</text>
    </g>
    <g ${kit.fade(p * 3 - 1.2)}>
      <text x="750" y="90" text-anchor="middle" font-size="44" ${F} fill="#2b2b2b">TOO MUCH</text>
      <path d="M540 420 H680 Q750 540 820 420 H960 V600 H540 Z" fill="#8d8f90"/>
      <path d="M680 420 Q750 540 820 420 Z" fill="#c8a165"/>
      ${[0, 1, 2, 3].map(i => `<line x1="${700 + i * 30}" y1="430" x2="${690 + i * 30}" y2="${470 + (i % 2) * 20}" stroke="#8a6a3c" stroke-width="5"/>`).join('')}
      <path d="M540 420 H960" stroke="#ffd23f" stroke-width="10" stroke-dasharray="26 14"/>
      <text x="750" y="300" text-anchor="middle" font-size="30" ${F} fill="#8a6a3c">pay to fill it back</text>
    </g>
    <g ${kit.fade(p * 3 - 2)}><rect x="300" y="625" width="400" height="56" rx="28" fill="#111"/>
      <text x="500" y="663" text-anchor="middle" font-size="28" ${F} fill="#ffd23f">- - -  planned surface</text></g>`);

  const detailVolume = (p) => {
    let real = 'M40 300';
    for (let x = 40; x <= 960; x += 20) real += ` L${x} ${300 - 60 * Math.sin(x / 90) - 35 * Math.sin(x / 37 + 1) - (x < 200 ? (200 - x) * 0.9 : 0)}`;
    const design = 'M40 140 L170 140 L200 470 L960 470';
    return kit.svg(`
      <rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="${real} L960 620 L40 620 Z" fill="#8d8f90"/>
      <path d="${real} L960 470 L200 470 L170 140 Z" fill="#e0453a" opacity="${(0.85 * clamp(p * 3 - 0.8)).toFixed(3)}"/>
      <path d="${design}" fill="none" stroke="#ffd23f" stroke-width="10" stroke-dasharray="26 14" ${kit.draw(p * 2.2, 1500)}/>
      <path d="${real}" fill="none" stroke="#3fa9e0" stroke-width="7"/>
      <g ${kit.fade(p * 3 - 1.4)}>
        <rect x="400" y="300" width="430" height="70" rx="35" fill="#111"/>
        <text x="615" y="347" text-anchor="middle" font-size="36" font-weight="900" fill="#fff">ROCK TO REMOVE</text>
      </g>
      <g ${kit.fade(p * 3 - 0.4)} font-size="28" ${F}>
        <text x="560" y="150" fill="#2a7fb0">scanned real surface</text>
        <text x="420" y="530" fill="#9a7a00">design rock line (model)</text>
      </g>`);
  };

  const detailBolt = (p) => {
    const L = clamp(p * 2.2);
    return kit.svg(`
      <rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="0" y="0" width="560" height="700" fill="#8d8f90"/>
      <path d="M0 160 L560 230 M0 330 L560 380 M0 470 L560 540" stroke="#3a3c3e" stroke-width="7"/>
      <rect x="${560 - 500 * L}" y="335" width="${500 * L}" height="26" fill="#55606b"/>
      <rect x="552" y="300" width="22" height="96" fill="#55606b" ${kit.fade(L * 3 - 2.6)}/>
      <rect x="574" y="330" width="26" height="36" fill="#3d454d" ${kit.fade(L * 3 - 2.6)}/>
      <rect x="560" y="0" width="${(46 * clamp(p * 3 - 1.6)).toFixed(1)}" height="700" fill="#cfcac0"/>
      <g font-size="32" ${F}>
        <text x="630" y="330" fill="#2b2b2b" ${kit.fade(p * 3 - 1)}>ROCK BOLT</text>
        <text x="630" y="372" font-size="24" fill="#6d685c" ${kit.fade(p * 3 - 1)}>pins the layers together</text>
        <text x="630" y="150" fill="#2b2b2b" ${kit.fade(p * 3 - 1.8)}>SHOTCRETE</text>
        <text x="630" y="190" font-size="24" fill="#6d685c" ${kit.fade(p * 3 - 1.8)}>sprayed concrete skin</text>
        <text x="40" y="640" fill="#fff" ${kit.fade(p * 4)}>cracks</text>
      </g>`);
  };

  const detailPlan = (p) => {
    const dots = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const i = r * 6 + c, on = clamp(p * 6 - i * 0.18);
      dots.push(`<circle cx="${300 + c * 110}" cy="${190 + r * 110}" r="${26 * on}" fill="#ffd23f" stroke="#7a6100" stroke-width="4"/>`);
    }
    for (let k = 0; k < 15; k++) { const on = clamp(p * 4 - 1.2 - k * 0.06); dots.push(`<circle cx="190" cy="${120 + k * 32}" r="${11 * on}" fill="#fff" stroke="#2b2b2b" stroke-width="3"/>`); }
    return kit.svg(`
      <rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="40" y="90" width="130" height="500" fill="#8d8f90"/>
      <path d="M170 90 V590" stroke="#ffd23f" stroke-width="8" stroke-dasharray="22 12"/>
      ${dots.join('')}
      <g font-size="28" ${F}>
        <text x="300" y="650" fill="#2b2b2b" ${kit.fade(p * 3 - 0.6)}>production holes: big charge</text>
        <text x="40" y="60" fill="#2b2b2b" ${kit.fade(p * 3 - 1.6)}>contour holes: close together, light charge</text>
      </g>`);
  };

  const detailSwell = (p) => {
    const a = clamp(p * 2.5), b = clamp(p * 2.5 - 1.1);
    let pile = '';
    for (let i = 0; i < 34; i++) {
      const u = rand(i, 81), v = rand(i, 82), x = 600 + u * 340, top = 560 - Math.sin(u * Math.PI) * 300;
      const y = lerp(560, top, v);
      pile += `<circle cx="${x.toFixed(0)}" cy="${(lerp(560, y, b)).toFixed(0)}" r="${(20 + rand(i, 83) * 16) * b}" fill="#7c7770" stroke="#5a5650" stroke-width="3"/>`;
    }
    return kit.svg(`
      <rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="110" y="${560 - 240 * a}" width="240" height="${240 * a}" fill="#8d8f90" stroke="#5a5c5e" stroke-width="5"/>
      <path d="M570 560 H970" stroke="#bbb4a3" stroke-width="4"/><path d="M80 560 H380" stroke="#bbb4a3" stroke-width="4"/>
      ${pile}
      <text x="460" y="420" text-anchor="middle" font-size="80" font-weight="900" fill="#2b2b2b" ${kit.fade(b * 2)}>→</text>
      <g font-size="34" font-weight="900">
        <text x="230" y="620" text-anchor="middle" fill="#2b2b2b" ${kit.fade(a)}>1 m³ solid</text>
        <text x="780" y="620" text-anchor="middle" fill="#e0453a" ${kit.fade(b * 2 - 0.6)}>≈ 1.5 m³ broken</text>
      </g>`);
  };

  // naive blast charge (chapter 4)
  const chargeG = new THREE.Group();
  for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.8, 10), M({ color: 0xc8302a, emissive: 0x400a06 })); c.position.set(Math.cos(i) * 0.25 * (i ? 1 : 0), 0.4, Math.sin(i) * 0.25 * (i ? 1 : 0)); chargeG.add(c); }
  scene.add(chargeG);

  // ---------------------------------------------------------------- frame state
  const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
  const RK = new Float32Array(N), SO = new Float32Array(N), MU = new Float32Array(N), TOP = new Float32Array(N), DEV = new Float32Array(N);
  const hexRGB = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const C = { rock: hexRGB('#8b8d8f'), rockDark: hexRGB('#5e6064'), fresh: hexRGB('#a3a29c'), model: hexRGB('#c5d3e3'), red: hexRGB('#e0453a'),
    green: hexRGB('#3fb85a'), grass: hexRGB('#6f9a4a'), dirt: hexRGB('#7a5a3c'), dirtDark: hexRGB('#5c4229'), muck: hexRGB('#7c7770'), muckDark: hexRGB('#5d5a55'),
    soilModel: hexRGB('#2f4d6e') };
  const mix3 = (o, a, b, k) => { o[0] = a[0] + (b[0] - a[0]) * k; o[1] = a[1] + (b[1] - a[1]) * k; o[2] = a[2] + (b[2] - a[2]) * k; return o; };
  const sample = (arr, x, z) => {
    const fi = clamp((x - X0) / DX, 0, NX - 1.001), fj = clamp((z - Z0) / DZ, 0, NZ - 1.001), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, k = j * NX + i;
    return lerp(lerp(arr[k], arr[k + 1], u), lerp(arr[k + NX], arr[k + NX + 1], u), v);
  };
  const place = (obj, x, z, heading = 0, lift = 0) => { obj.position.set(x, sample(TOP, x, z) + lift, z); obj.rotation.set(0, heading, 0); };
  const digCycle = (t, period, swingTo) => {
    const c = fract(t / period);
    const dig = ramp(c, 0, 0.3), lift = ramp(c, 0.3, 0.45), sw = ramp(c, 0.45, 0.62) - ramp(c, 0.82, 1), dump = ramp(c, 0.62, 0.72) - ramp(c, 0.75, 0.82);
    return { swing: swingTo * sw, boom: lerp(lerp(0.55, -0.05, dig), 0.75, lift), stick: lerp(lerp(-1.2, -2.1, dig), -1.5, lift), bucket: lerp(lerp(-0.3, -1.5, dig), -1.6, lift) + 1.6 * dump, full: c > 0.3 && c < 0.72 ? 1 : 0 };
  };

  function update(t) {
    // ---------- chapter 1: soil strip
    const ghostP = win(t, S('site') + 0.4, S('guess') + 0.3, 0.8, 0.6);
    const bhP = ramp(t, S('guess') + 0.1, S('guess') + 1.6);
    const bhVis = 1 - ramp(t, S('strip') + 1.0, S('strip') + 1.6);
    const guessLine = win(t, S('guess') + 1.2, S('waste') + 0.2, 0.5, 0.5);
    const guessSheet = win(t, S('reveal') + 0.2, S('waste') + 0.3, 0.6, 0.6);
    const xs = lerp(-9.8, 11.5, ramp(t, S('strip'), E('reveal') - 0.4, 'linear'));
    const xray = win(t, 0, S('site') + 1.5, 0.01, 1.0);

    // ---------- chapter 2: scan + model
    const scanU = ramp(t, S('scan') + 0.2, E('dots') - 0.2, 'linear');
    const scanOn = win(t, S('scan'), E('dots') + 0.2, 0.3, 0.4);
    const cloudVis = win(t, S('scan') + 0.2, S('line') + 0.6, 0.2, 0.8);
    const model = win(t, S('model') - 0.2, S('cracks') + 0.2, 1.0, 0.9);
    const lineP = win(t, S('line') + 0.2, S('cracks') + 0.2, 1.0, 0.9);
    const heat = win(t, S('volume') + 0.1, S('cracks') + 0.2, 0.7, 0.9);

    // ---------- chapter 3: check + reinforce
    const ridgeFx = win(t, S('cracks'), S('naive') + 0.4, 0.6, 0.6);
    const fallP = t < S('scale') ? ramp(t, S('fall') + 0.3, S('fall') + 1.6, 'in') : 1 - ramp(t, S('scale'), S('scale') + 0.5);
    const scaleP = ramp(t, S('scale') + 0.7, E('scale') - 0.2);
    const ringP = ramp(t, S('inspect') + 0.8, S('inspect') + 2.2);
    const boltP = ramp(t, S('bolt') + 0.3, S('bolt') + D('bolt') * 0.6);
    const shotP = ramp(t, S('bolt') + D('bolt') * 0.55, E('bolt') + 0.4);
    const geoOn = win(t, S('inspect'), S('naive'), 0.3, 0.3);

    // ---------- chapter 4: drill + blast
    const naiveB = t < S('plan') ? ramp(t, S('boom') + 0.15, S('boom') + 0.5, 'out') : 1 - ramp(t, S('plan'), S('plan') + 0.7);
    const charge = t < S('boom') + 0.2 ? ramp(t, S('naive') + 0.6, S('naive') + 1.2, 'outBack') : 0;
    const boomA = t - (S('boom') + 0.15);
    const planP = ramp(t, S('plan') + 0.6, E('plan'), 'linear');
    const prodU = ramp(t, S('rig') + 0.4, E('rig') + 0.1, 'linear');
    const contU = ramp(t, S('contour') + 0.1, E('contour') - 0.2, 'linear');
    const matP = ramp(t, S('mats') + 0.1, E('mats'), 'linear');
    const r0 = S('ripple') + 0.3, r1 = S('ripple') + 2.7;
    const blastZ = lerp(6.6, -4.2, ramp(t, r0, r1, 'linear'));
    const satOn = win(t, S('rig') + 0.6, E('contour'), 0.5, 0.5);
    const detOn = win(t, S('plan'), E('ripple') + 0.3, 0.3, 0.3);

    // ---------- chapter 5: load + haul
    const matsOff = ramp(t, S('pile') - 0.2, S('pile') + 1.0);
    const l0 = S('load') + 0.2, l1 = E('haul') + 0.6;
    const xL = lerp(10.6, -6.6, ramp(t, l0, l1, 'linear'));

    // ---------- chapter 6: check
    const rescanU = ramp(t, S('rescan') + 0.1, E('rescan') + 0.3, 'linear');
    const rescanOn = win(t, S('rescan'), S('compare') + 0.6, 0.3, 0.4);
    const devP = win(t, S('compare') + 0.2, S('outro1') + 0.5, 0.6, 1.2);
    const fixP = ramp(t, S('fix') + 1.0, S('fix') + 2.6);
    const finalLine = win(t, S('final'), S('outro1') + 0.8, 0.6, 0.8);
    const build = ramp(t, S('outro2') - 0.6, S('outro2') + 3.2, 'out');
    const outro = ramp(t, S('outro1'), S('outro1') + 4);

    // ---------- heights
    const fallen = t >= r0 - 0.01;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = gx(i), z = gz(j), r = R0[k], d = DS[k];
      const removable = Math.max(0, r - d);
      const blasted = fallen ? ss((z - blastZ) / 0.6 + 0.5) : 0;
      let rk = lerp(r, NV[k], naiveB);
      rk = lerp(rk, d + ER[k] * (1 - fixP), blasted * (removable > 0.01 ? 1 : 0));
      RK[k] = rk;
      // muck: swollen blasted rock, removed by the loading front
      const loaded = ss((x - xL) / 0.8 + 0.5);
      const thick = removable > 0.01 ? blasted * (1 - loaded) * (Math.min(removable, 2.2) * 1.25 + 0.15 + HEAP[k] * Math.min(1, removable)) : 0;
      MU[k] = thick > 0.02 ? rk + thick : rk - 0.03;
      // soil
      const dug = INN[k] * ss((xs - x) / 1.2);
      const sTop = lerp(S0[k], r - 0.03, dug);
      SO[k] = sTop > r + 0.02 ? sTop : rk - 0.03;
      TOP[k] = Math.max(RK[k], MU[k], SO[k]);
      DEV[k] = RK[k] - d;
    }

    // ---------- colours
    const cut = (k) => DS[k] < R0[k] - 0.05;
    rock.update(RK, (k, o) => {
      const n = NZE[k] * 0.12;
      mix3(o, C.rock, C.fresh, fallen && cut(k) ? ss((gz(Math.floor(k / NX)) - blastZ) / 0.6 + 0.5) : 0);
      o[0] *= 1 + n; o[1] *= 1 + n; o[2] *= 1 + n;
      if (model > 0) mix3(o, o, C.model, model * 0.85);
      if (heat > 0) mix3(o, o, C.red, heat * clamp((R0[k] - DS[k]) / 1.2) * 0.9);
      if (devP > 0 && cut(k)) { const red = clamp((DEV[k] - 0.1) / 0.15); mix3(o, o, red > 0 ? C.red : C.green, devP * (0.75 + 0.25 * red)); if (red > 0) mix3(o, o, C.red, devP * red); }
    }, BASE, (k, y, o) => { const b = clamp((y + 4.5) / 6); mix3(o, C.rockDark, C.rock, b * 0.6); if (model > 0) mix3(o, o, C.model, model * 0.5); if (heat > 0) mix3(o, o, C.red, heat * clamp((R0[k] - DS[k]) / 1.2) * 0.6); });
    soil.update(SO, (k, o) => { mix3(o, C.grass, C.dirt, clamp((S0[k] - SO[k]) / 0.25)); if (model > 0) mix3(o, o, C.soilModel, model); }, RK,
      (k, y, o) => { mix3(o, C.dirtDark, C.dirt, 0.5); if (model > 0) mix3(o, o, C.soilModel, model); });
    muck.update(MU, (k, o) => { mix3(o, C.muck, C.muckDark, 0.5 + NZE[k]); }, RK, (k, y, o) => mix3(o, C.muckDark, C.muck, 0.4));
    wireMat.opacity = 0.14 * model;
    rockWire.visible = model > 0.01;

    // guess surface + boreholes
    guessMat.opacity = 0.28 * guessSheet; guessLineMat.opacity = 0.35 * guessSheet; guess.visible = guessW.visible = guessSheet > 0.01;
    guessDash.begin();
    if (guessLine > 0) for (let n = 0; n < 80; n++) { const x = X0 + 0.15 + n * 0.25; if (x > X1) break; guessDash.push(x, interpBH(x), FRONT + 0.06, guessLine); }
    guessDash.end();
    BH.forEach((b, i) => {
      const top = S0f(b.x, b.z, b.y), p = clamp(bhP * 1.6 - i * 0.2) * bhVis, y = lerp(top + 0.4, b.y, p);
      boreholes[i].visible = p > 0.01; boreholes[i].scale.y = Math.max(0.01, top + 0.5 - y); boreholes[i].position.set(b.x, (top + 0.5 + y) / 2, b.z);
      bhHits[i].visible = p > 0.98; bhHits[i].position.set(b.x, b.y, b.z + 0.3); bhHits[i].scale.setScalar(ramp(p, 0.98, 1) * bhVis);
    });

    // design rock line
    const dOp = Math.max(lineP, finalLine * 0.9, xray * 0.9, win(t, S('naive') + 0.4, S('rig') + 0.5, 0.5, 0.6) * 0.8);
    dLineMat.opacity = 0.9 * dOp; designLines.visible = dOp > 0.01;
    dLineMat.depthTest = xray < 0.5;
    dFaceMat.opacity = Math.max(dOp, heat); dFront.visible = dRight.visible = dFaceMat.opacity > 0.01;

    // cracks from the naive blast
    cracks.forEach((m, i) => { const p = clamp(naiveB * 1.4 - i * 0.12); m.visible = p > 0.01; m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * p / 3) * 3); });

    // trees + ghost plant
    trees.forEach(tr => { tr.visible = model < 0.5; });
    ghostMat.opacity = 0.18 * ghostP; ghostEdge.opacity = 0.9 * ghostP; ghost.visible = ghostP > 0.01; ghost.position.y = lerp(4.5, 3.6, ghostP);

    // ---------- excavator
    exc.visible = model < 0.5;
    if (t < S('scan')) {
      const ex = clamp(xs - 1.6, -8.5, 8.8), c = digCycle(t, 1.6, 1.4);
      place(exc, ex, 1.6, 0); exc.pose(c.swing, c.boom, c.stick, c.bucket, c.full);
      exc.visible = t > S('strip') - 1.5 && t < S('scan') - 0.3;
      if (t < S('strip')) place(exc, -9.0, 1.6, 0);
    } else if (t < S('naive')) {
      place(exc, 1.6, -1.6, Math.PI / 2);
      if (t > S('inspect')) { const mv = ramp(t, S('inspect'), S('inspect') + 1.5); place(exc, lerp(1.6, 7.5, mv), lerp(-1.6, 0.5, mv), Math.PI / 2); }
      const pry = win(t, S('scale') + 0.3, E('scale'), 0.4, 0.5);
      exc.pose(0, lerp(0.4, 0.75, pry), lerp(-1.8, -0.9, pry), lerp(-0.6, -1.0, pry));
    } else if (t < S('pile')) {
      place(exc, 8.6, -3.0, Math.PI); exc.pose(0, 0.6, -1.9, -0.6);
      exc.visible = t > S('mats');
    } else {
      const ex = clamp(xL + 1.7, -4.6, 9.2), c = digCycle(t - l0, 1.3, -1.57);
      const active = t > l0 && t < l1;
      place(exc, ex, 1.0, Math.PI);
      exc.pose(active ? c.swing : 0, active ? c.boom : 0.6, active ? c.stick : -1.9, active ? c.bucket : -0.6, active ? c.full : 0);
      if (t > S('compare')) { place(exc, 8.6, -3.0, Math.PI); exc.pose(0, 0.6, -1.9, -0.6); }
    }

    // ---------- trucks (load + haul)
    trucks.forEach(tk => { tk.visible = false; });
    if (t > l0 - 2 && t < l1 + 2.5) {
      const cyc = 2.6, kNow = Math.floor((t - l0) / cyc);
      for (const k of [kNow - 1, kNow, kNow + 1]) {
        if (k < -1) continue;
        const t0 = l0 + k * cyc, a = t - t0; // arrive [−0.8,0], load [0, cyc], leave [cyc, cyc+1.2]
        if (a < -0.9 || a > cyc + 1.4) continue;
        const ex = clamp(xL + 1.7, -4.6, 9.2), slotX = ex - 0.3, slotZ = k % 2 ? 4.4 : 2.9;  // two lanes: the next truck never meets the one leaving
        let x = slotX, f = 0;
        if (a < 0) x = lerp(slotX + 7, slotX, kit.ease.out(ramp(a, -0.9, 0)));
        else if (a < cyc) f = clamp(a / cyc * 1.15);
        else { f = 1; x = lerp(slotX, slotX + 9, kit.ease.in(ramp(a, cyc, cyc + 1.4))); }
        if (t0 > l1 + 0.2) continue;
        const tk = trucks[((k % 2) + 2) % 2];
        tk.visible = x < X1 - 0.8;
        place(tk, Math.min(x, X1 - 0.8), slotZ, Math.PI, 0); tk.position.y = FLOOR; tk.setLoad(f);
      }
    }

    // ---------- drill rig
    rig.visible = t > S('plan') - 0.4 && model < 0.5;
    let rigX = -8.4, rigZ = 3.0, drill = 0, rigH = Math.PI / 2;
    let drilledUpTo = -1;
    if (t >= S('rig') && t < S('mats') + 1.0) {
      let kf;
      if (t < S('contour')) kf = prodU * (nProd - 1); else kf = nProd + contU * (nHoles - nProd - 1);
      const k0 = Math.floor(kf), k1 = Math.min(nHoles - 1, k0 + 1), u = kf - k0;
      const ha = holes[k0], hb = holes[k1];
      rigX = lerp(ha.x, hb.x, ss(u * 1.3)); rigZ = lerp(ha.z, hb.z, ss(u * 1.3)) + 0.85;
      drill = u > 0.75 ? Math.sin((u - 0.75) / 0.25 * Math.PI) : 0;  // drill down while parked over the hole
      drilledUpTo = kf;
      if (t >= E('contour')) { const lv = ramp(t, E('contour'), S('mats') + 1.0); rigX = lerp(rigX, -8.4, lv); rigZ = lerp(rigZ, 3.0, lv); drilledUpTo = nHoles; }
    } else if (t >= S('mats') + 1.0) drilledUpTo = nHoles;
    if (t >= S('compare') + 0.5) {
      const go = ramp(t, S('compare') + 0.5, S('fix') + 0.8);
      rigX = lerp(-8.4, 3.2, go); rigZ = lerp(3.0, 2.5, go);
      drill = win(t, S('fix') + 0.5, S('fix') + 1.1, 0.2, 0.2);
      rig.visible = t < S('outro1') + 0.6;
    } else if (t > S('pile')) rig.visible = t < S('compare') + 0.5 && t > S('mats');
    place(rig, rigX, rigZ, rigH); rig.drill(drill);

    // satellite link
    sat.visible = satOn > 0.01; sat.rotation.y = t * 0.2;
    satLink.begin();
    if (satOn > 0.01 && rig.visible) {
      rig.updateMatrixWorld(true);
      const a = rig.antenna(), s = sat.position;
      for (let i = 0; i < 40; i++) { const u = fract(i / 40 + t * 0.6); satLink.push(lerp(s.x, a[0], u), lerp(s.y, a[1], u), lerp(s.z, a[2], u), satOn * 0.9); }
    }
    satLink.end();

    // ---------- holes
    prodDisc.begin(); contDisc.begin(); stubs.begin(); fireFx.begin();
    const pulse = 1 + 0.35 * Math.max(0, Math.sin(t * 8)) * win(t, S('contour'), E('contour'), 0.2, 0.2);
    if (detOn > 0 || (t > S('plan') && t < r1 + 0.6)) holes.forEach((h, n) => {
      const appear = clamp(planP * 1.25 - (h.c ? 0.25 : 0));
      const bz = h.z, fired = fallen && blastZ < bz;
      const y = sample(RK, h.x, h.z) + 0.03;
      if (!fired && t < r0 + 0.1 + (6.6 - bz) / 10.8 * 2.4) {
        if (n <= drilledUpTo) stubs.push(h.x, y + 0.05, h.z, 1);
        else if (h.c) contDisc.push(h.x, y, h.z, appear * pulse); else prodDisc.push(h.x, y, h.z, appear);
      }
      const tf = r0 + (6.6 - bz) / 10.8 * 2.4, fa = t - tf;
      if (fa > 0 && fa < 0.35) fireFx.push(h.x, y + 0.4 + fa * 2, h.z, (h.c ? 0.7 : 1.3) * Math.sin(fa / 0.35 * Math.PI));
    });
    prodDisc.end(); contDisc.end(); stubs.end(); fireFx.end();

    // ---------- blast mats
    let mn = 0;
    if (t > S('mats') && matsOff < 1) MATS.forEach((m, i) => {
      const order = i / MATS.length, drop = ramp(matP, order * 0.8, order * 0.8 + 0.2, 'out');
      if (drop <= 0) return;
      const tf = r0 + (6.6 - m.z) / 10.8 * 2.4, heave = Math.max(0, Math.sin(clamp((t - tf) / 0.7) * Math.PI)) * 0.7;
      const base = sample(TOP, m.x, m.z);
      const e = 0.5, hx = (sample(TOP, m.x + e, m.z) - sample(TOP, m.x - e, m.z)) / (2 * e), hz = (sample(TOP, m.x, m.z + e) - sample(TOP, m.x, m.z - e)) / (2 * e);
      dummy.position.set(m.x, base + 0.08 + (1 - drop) * 4 + heave + matsOff * 3, m.z);
      dummy.rotation.set(Math.atan(hz) * 0.9 + heave * 0.3, 0, -Math.atan(hx) * 0.9);
      dummy.scale.setScalar(Math.max(0.001, 1 - matsOff));
      dummy.updateMatrix(); mats.setMatrixAt(mn++, dummy.matrix);
    });
    mats.count = mn; mats.instanceMatrix.needsUpdate = true;

    // ---------- flyrock (naive blast) + dust
    flyrock.begin();
    if (boomA > 0 && boomA < 3.5 && t < S('plan')) for (let i = 0; i < 220; i++) {
      const ang = rand(i, 91) * Math.PI * 2, el = 0.5 + rand(i, 92) * 0.9, v = 5 + rand(i, 93) * 7, a = boomA;
      const x = -0.5 + Math.cos(ang) * Math.cos(el) * v * a, z = 1.8 + Math.sin(ang) * Math.cos(el) * v * a, y = 0.5 + Math.sin(el) * v * a - 4.9 * a * a;
      if (y < -3) continue;
      flyrock.push(x, y, z, 0.6 + rand(i, 94) * 1.3, a * 5, a * 3);
    }
    flyrock.end();
    dust.begin();
    const dustBig = boomA > 0 && t < S('plan') + 0.6 ? 1 : 0;
    for (let i = 0; i < 500; i++) {
      let x, y, z, s = 0;
      if (dustBig) {
        const a = boomA, ang = rand(i, 101) * Math.PI * 2, r = (1 + rand(i, 102) * 5) * (1 - Math.exp(-a * 1.5));
        x = -0.5 + Math.cos(ang) * r; z = 1.8 + Math.sin(ang) * r; y = 0.6 + rand(i, 103) * 3 * (1 - Math.exp(-a)) + a * 0.4;
        s = (1.4 + rand(i, 104) * 1.6) * (1 - ramp(t, S('plan'), S('plan') + 0.6)) * ramp(a, 0, 0.2);
      } else if (t > r0 && t < S('pile') + 1.2 && i < 360) {
        const h = holes[(i * 7) % nProd], tf = r0 + (6.6 - h.z) / 10.8 * 2.4, a = t - tf;
        if (a > 0) {
          x = h.x + (rand(i, 105) - 0.5) * 1.6 + a * 0.3; z = h.z + (rand(i, 106) - 0.5) * 1.4; y = sample(TOP, h.x, h.z) + 0.3 + a * (0.4 + rand(i, 107) * 0.5);
          s = (0.6 + rand(i, 108)) * Math.min(1, a * 4) * (1 - ramp(t, S('pile') - 0.4, S('pile') + 1.2)) * (1 + a * 0.3);
        }
      } else if (t > S('fix') + 1.0 && t < S('fix') + 3.5 && i < 120) {
        const a = t - (S('fix') + 1.0), bx = i % 2 ? 3.2 : -2.6, bz = i % 2 ? 1.6 : -3.0;
        x = bx + (rand(i, 109) - 0.5) * 1.2; z = bz + (rand(i, 110) - 0.5) * 1.2; y = FLOOR + 0.2 + a * (0.5 + rand(i, 111) * 0.5);
        s = (0.5 + rand(i, 112) * 0.6) * Math.min(1, a * 5) * (1 - ramp(a, 1, 2.5));
      }
      if (s > 0.01) dust.push(x, y, z, s);
    }
    dust.end();

    // rubble texture on the muck pile
    rubble.begin();
    for (let i = 0; i < 700; i++) {
      const x = PX + 0.3 + rand(i, 121) * (X1 - PX - 0.5), z = PZ + 0.3 + rand(i, 122) * (Z1 - PZ - 0.5);
      const th = sample(MU, x, z) - sample(RK, x, z);
      if (th > 0.12) rubble.push(x, sample(MU, x, z) + 0.02, z, Math.min(1, th) * (0.8 + rand(i, 123) * 0.9), rand(i, 124) * 6, rand(i, 125) * 6);
    }
    rubble.end();

    // ---------- loose blocks on the ridge
    blocks.begin();
    if (ridgeFx > 0) for (let i = 0; i < 6; i++) {
      const bx = -4 + i * 1.6 + rand(i, 131) * 0.5, bz = -4.15 - rand(i, 132) * 0.4;
      let x = bx, z = bz, y = R0f(bx, bz) + 0.25, rx = 0, s = ridgeFx;
      if (i === 3) { // the one that falls onto the excavator
        const p = fallP; z = lerp(bz, -1.75, p); x = lerp(bx, 1.6, p); y = lerp(y, sample(TOP, 1.6, -1.6) + 1.35, p) + Math.sin(p * Math.PI) * 0.9; rx = p * 7;
      }
      if (scaleP > 0) { const q = clamp(scaleP * 1.5 - i * 0.08); z = lerp(z, -2.6 + rand(i, 133) * 0.6, q); x = x + q * 0.3; y = lerp(y, sample(RK, x, -2.6) + 0.25, q) + Math.sin(q * Math.PI) * 0.5; rx += q * 6; s *= 1 - ramp(q, 0.7, 1); }
      blocks.push(x, y, z, s, rx, rx * 0.6);
    }
    blocks.end();
    crackLines.forEach(m => { m.visible = ridgeFx > 0.05 && t < S('bolt') + 1.5; m.scale.set(ridgeFx, 1, 1); });
    rings.forEach((m, i) => { const p = clamp(ringP * 1.8 - i * 0.35) * (1 - ramp(t, S('naive'), S('naive') + 0.5)); m.visible = p > 0.01; m.scale.setScalar(p); });
    shots.forEach((m, i) => { const p = clamp(shotP * 1.6 - i * 0.25); m.visible = p > 0.01; m.scale.setScalar(p); });
    bolts.forEach(b => { const p = clamp(boltP * 1.7 - b.zi * 0.3 - b.b * 0.06); b.g.visible = p > 0.01; b.bar.position.y = lerp(1.0, -0.55, p); b.bar.visible = p < 0.999; });
    spray.begin();
    if (shotP > 0 && shotP < 1) for (let i = 0; i < 160; i++) {
      const zn = ZONES[Math.min(2, Math.floor(shotP * 1.6))], a = fract(t * 2.2 + rand(i, 141));
      const nx = zn.x + 0.2, nz = -2.2, ny = sample(TOP, nx, nz) + 1.2;
      const tx = zn.x + (rand(i, 142) - 0.5) * 1.4, tz = zn.z + (rand(i, 143) - 0.5) * 1.0, ty = R0f(tx, tz) + 0.1;
      spray.push(lerp(nx, tx, a), lerp(ny, ty, a) + Math.sin(a * Math.PI) * 0.4, lerp(nz, tz, a), 1);
    }
    spray.end();
    geo.visible = geoOn > 0.01;
    { const w = ramp(t, S('inspect'), S('inspect') + 1.6); place(geo, lerp(-3.6, -1.6, w), lerp(-1.8, -3.0, w), -Math.PI / 2 + 0.3); geo.position.y += Math.abs(Math.sin(t * 9)) * 0.04 * (w < 1 ? 1 : 0); }

    // naive "one giant charge": a bundle of red sticks in the middle of the site
    chargeG.visible = charge > 0.01; chargeG.scale.setScalar(charge * 2); chargeG.position.set(-0.5, sample(TOP, -0.5, 1.8), 1.8);

    // ---------- drone + point cloud
    const droneOn = Math.max(scanOn, rescanOn);
    drone.visible = droneOn > 0.01;
    const u = t < S('rescan') ? scanU : rescanU;
    const dX = lerp(-11, 11, u), dY = 6.2 + Math.sin(t * 1.3) * 0.15;
    drone.position.set(dX, dY, 0); drone.rotation.set(0, 0, -0.12);
    drone.children.forEach((c, i) => { if (c.geometry && c.geometry.type === 'CylinderGeometry') c.rotation.y = t * 50 + i; });
    const fp = fan.geometry.attributes.position.array;
    fp.set([dX, dY - 0.2, 0, dX, sample(TOP, dX, Z0 + 0.2), Z0 - 0.2, dX, sample(TOP, dX, Z1 - 0.2), Z1 + 0.2]);
    fan.geometry.attributes.position.needsUpdate = true;
    fanMat.opacity = 0.28 * droneOn * (u > 0 && u < 1 ? 1 : 0);
    cloud.begin();
    const cl = Math.max(cloudVis, win(t, S('rescan') + 0.1, S('compare') + 0.6, 0.2, 0.5));
    if (cl > 0) for (let i = 0; i < PC; i++) {
      const [x, z] = pcXZ[i];
      if (x > dX && (droneOn > 0.5 && u < 1)) continue;
      cloud.push(x, sample(TOP, x, z) + 0.04, z, cl * (0.8 + rand(i, 63) * 0.5));
    }
    cloud.end();

    // ---------- sorting plant
    slab.visible = build > 0.001; slab.scale.y = Math.max(0.01, ramp(build, 0, 0.2));
    plantG.visible = build > 0.15; plantG.scale.set(1, Math.max(0.001, ramp(build, 0.15, 1, 'out')), 1); plantG.position.y = FLOOR + 0.2;

    // ---------- lights / sky
    const day = ['#8fc3ea', '#eaf2f5'], bp = ['#0e2036', '#284b72'];
    let sky = [mix(day[0], bp[0], model), mix(day[1], bp[1], model)];
    sky = [mix(sky[0], '#f0a066', outro * 0.75), mix(sky[1], '#fde6c8', outro * 0.75)];
    lights.dir.intensity = lerp(2.6, 1.2, model); lights.hemi.intensity = lerp(1.15, 1.4, model);
    lights.dir.color.set(mix('#fff3e0', '#ffc38a', outro));

    // ---------- camera
    const cam = kit.camKeys(t, [
      { t: 0, pos: [17, 12, 23], target: [0, 0.5, 0], fov: 38 },
      { t: S('site') + 1.2, pos: [12, 9, 18], target: [0, 1.0, 0], move: 3.5 },
      { t: S('needs') + 1.2, pos: [-3.5, 2.6, 16], target: [-2.5, 0.6, 4], move: 2.0 },
      { t: S('guess') + 1.2, pos: [1.5, 3.0, 19], target: [0, 1.0, 4], move: 1.6 },
      { t: S('strip') + 1.2, pos: [11, 8.5, 16], target: [0, 0.8, 0], move: 1.8 },
      { t: S('reveal') + 0.8, pos: [7, 5, 15], target: [1, 1.2, 1] },
      { t: S('waste') + 1.0, pos: [12, 10, 17], target: [0, 0.5, 0] },
      { t: S('scan') + 1.0, pos: [-11, 9, 14], target: [0, 1, 0], move: 2.0 },
      { t: S('model') + 1.0, pos: [14, 12, 14], target: [1, 0, 0], move: 2.0 },
      { t: S('line') + 1.2, pos: [11, 6.5, 15], target: [1, -0.3, 1] },
      { t: S('volume') + 0.4, pos: [3, 2.5, 18], target: [1, -0.4, 4], move: 1.5 },
      { t: S('cracks') + 0.9, pos: [6, 7.5, 4], target: [0, 3.4, -4], move: 1.6 },
      { t: S('fall') + 0.8, pos: [6.5, 6.5, 2.5], target: [1.6, 2.6, -2.8] },
      { t: S('scale') + 0.8, pos: [4, 7.5, 3], target: [0, 3.4, -4] },
      { t: S('inspect') + 0.8, pos: [-1.5, 7, 1.5], target: [-1.5, 3.6, -4.2] },
      { t: S('bolt') + 0.8, pos: [1.5, 7, 0], target: [0.5, 3.8, -4.6] },
      { t: S('naive') + 0.6, pos: [11, 8, 15], target: [-0.5, 0, 1.5], move: 1.6 },
      { t: S('boom') + 0.8, pos: [16, 11, 22], target: [0, 0, 0], move: 0.8 },
      { t: S('plan') + 1.2, pos: [7, 14, 11], target: [1.5, -0.5, 1], move: 1.8 },
      { t: S('rig') + 1.2, pos: [9, 6, 12], target: [1.5, 0.2, 1.5] },
      { t: S('contour') + 0.8, pos: [1, 6, 8], target: [-3, 0.4, -1.5] },
      { t: S('mats') + 0.8, pos: [12, 9, 15], target: [1, 0, 1] },
      { t: S('ripple') + 0.5, pos: [15, 9, 20], target: [1, 0, 1], move: 0.9 },
      { t: S('pile') + 1.0, pos: [10, 5.5, 15], target: [2, 0, 1] },
      { t: S('load') + 0.8, pos: [14, 4.5, 11], target: [5, -0.3, 1.5] },
      { t: S('haul') + 1.5, pos: [9, 6, 14], target: [0, -0.5, 1], move: 3 },
      { t: S('rescan') + 0.6, pos: [-9, 9, 15], target: [0, 0, 0], move: 1.6 },
      { t: S('compare') + 1.0, pos: [10, 11, 15], target: [0.5, -0.8, 0] },
      { t: S('fix') + 0.8, pos: [8, 5, 10], target: [1.5, -0.8, 0] },
      { t: S('final') + 0.3, pos: [12, 9, 16], target: [0.5, -0.5, 0] },
      { t: S('outro1') + 2.5, pos: [17, 6.5, 15], target: [1, 0.5, 0], move: 3 },
      { t: S('outro2') + 5, pos: [-9, 8, 18], target: [1.5, 0.8, 0], move: 6 },
    ]);
    { const k = 1.3; cam.pos = [0, 1, 2].map(a => cam.target[a] + (cam.pos[a] - cam.target[a]) * k + (a === 1 ? 1.0 : 0)); }
    const shake = 0.9 * win(t, S('boom') + 0.15, S('boom') + 1.4, 0.05, 0.9) + 0.45 * win(t, r0, r1 + 0.3, 0.1, 0.4)
      + 0.35 * win(t, S('fall') + 1.45, S('fall') + 2.0, 0.05, 0.4) + 0.15 * win(t, S('fix') + 1.0, S('fix') + 1.6, 0.05, 0.3);
    const flash = 0.75 * win(t, S('boom') + 0.15, S('boom') + 0.5, 0.02, 0.3) + 0.12 * win(t, r0, r0 + 0.25, 0.02, 0.2);

    // ---------- close-ups
    let detail = null;
    const d1 = win(t, S('waste') + 0.1, E('waste') + 0.4, 0.35, 0.35);
    const d2 = win(t, S('volume') - 0.05, S('cracks') + 0.3, 0.35, 0.35);
    const d3 = win(t, S('bolt') + 0.1, E('bolt') + 0.15, 0.35, 0.3);
    const d4 = win(t, S('contour') + 0.1, E('contour') + 0.3, 0.35, 0.3);
    const d5 = win(t, S('pile') + 0.1, E('pile') + 0.4, 0.35, 0.35);
    if (d1 > 0) detail = { svg: detailWaste(ramp(t, S('waste') + 0.1, E('waste'), 'linear')), p: d1, anchor: [0, 1, 2], tag: 'GETTING IT WRONG' };
    if (d2 > 0) detail = { svg: detailVolume(ramp(t, S('volume') - 0.05, S('cracks'), 'linear')), p: d2, anchor: [1, -0.5, FRONT], tag: 'CROSS-SECTION' };
    if (d3 > 0) detail = { svg: detailBolt(ramp(t, S('bolt') + 0.1, E('bolt') - 0.2, 'linear')), p: d3, anchor: [0.6, R0f(0.6, -4.4), -4.4], tag: 'ROCK BOLT' };
    if (d4 > 0) detail = { svg: detailPlan(ramp(t, S('contour') + 0.1, E('contour'), 'linear')), p: d4, anchor: [PX + 0.2, sample(RK, PX + 0.2, 0), 0], tag: 'DRILL PLAN' };
    if (d5 > 0) detail = { svg: detailSwell(ramp(t, S('pile') + 0.1, E('pile'), 'linear')), p: d5, anchor: [3, sample(TOP, 3, 2), 2], tag: 'SWELL' };

    const lab = (text, pos, a, b) => ({ text, pos, p: win(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('SOIL', [-8.2, 2.3, FRONT], S('needs') + 0.3, S('strip') + 0.8),
      lab('BEDROCK', [-8.2, -1.8, FRONT], S('needs') + 0.8, S('strip') + 0.8),
      lab('BOREHOLE', [BH[1].x, S0f(BH[1].x, 5.7, BH[1].y) + 0.7, 5.7], S('guess') + 0.4, E('guess')),
      lab('OUR GUESS', [-6, Gf(-6, 2) + 0.2, 2], S('reveal') + 0.4, E('reveal') + 0.6),
      lab('DRONE', [dX, dY + 0.6, 0], S('scan') + 0.6, S('dots') + 0.6),
      lab('LOOSE BLOCK', [-4 + 3 * 1.6 + 0.2, R0f(1, -4.3) + 0.9, -4.3], S('cracks') + 0.4, S('fall') + 0.6),
      lab('WEAK ZONE', [ZONES[1].x, R0f(ZONES[1].x, ZONES[1].z) + 1.0, ZONES[1].z], S('inspect') + 1.5, E('inspect') + 0.4),
      lab('DRILL RIG', [rigX, sample(TOP, rigX, rigZ) + 3.2, rigZ], S('rig') + 0.4, E('rig')),
      lab('CONTOUR HOLES', [PX + 0.2, sample(TOP, PX + 0.2, -1) + 0.7, -1], S('contour') + 2.8, E('contour') + 0.2),
      lab('BLAST MATS', [2, sample(TOP, 2, 2) + 1.0, 2], S('mats') + 1.2, E('mats') + 0.2),
      lab('DUMP TRUCK', [xL + 1.4, FLOOR + 1.8, 3], S('load') + 1.2, E('load') + 0.3),
      lab('ROCK STICKS UP', [3.2, FLOOR + 1.6, 1.6], S('compare') + 2.2, S('fix') + 1.2),
    ];

    return { camera: kit.drift(cam, t, 0.22), sky, shake, flash, detail, labels };
  }

  return { update };
}
