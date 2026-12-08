// Raise boring: drill pad -> pilot hole -> reaming upward -> shaft collar -> as-built scan.
// One cut-away rock block: upper level on top (y = 0), a shaft down the middle (x = 0, z = 0), a tunnel at the bottom
// running along x. The rock is cut open on the plane z = 0; the front half is drawn as an x-ray outline (cyan edges,
// glass floors), like a design model laid over a scan.
// Several states are separated by short white flashes (flashback to "before drilling", the rig leaving).
export default function build({ THREE, kit, scene, T, orient }) {
  const { ramp, clamp, lerp, rand, fract, mat } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- dimensions
  const X0 = -12, X1 = 12, BOT = -19, ZB = -8, ZF = -2.6, ZG = 5.5;   // block, back of the front layer, x-ray depth
  const TT = -12.5, TB = -16;                                          // tunnel roof / floor
  const R = 1.6, RP = 2.2, CD = -2, CTOP = 0.3;                        // shaft radius, collar pocket radius, collar bottom / top
  const PR = 0.17, GZ = -0.22;                                         // pilot groove half-width, groove depth (z)
  const DIP = [[4.6, 0], [5.0, -1.1], [7.0, -1.1], [7.4, 0]];          // overbreak hollow in the upper floor
  const RL = 1.25;                                                     // rod length
  const PADH = 0.6;                                                    // pad beam height
  const BLK = { x0: 4.9, x1: 7.1, z0: -3.6, z1: -1.6, h: 1.0 };        // design foundation block over the hollow
  const BLK2 = { x0: -7.6, x1: -5.4, z0: -3.6, z1: -1.6, h: 1.0 };     // design foundation block on sound rock

  // ---------------------------------------------------------------- lights + materials
  kit.lights({ sun: [-14, 30, 34], intensity: 2.5, extent: 22, shadowSize: 2048 });
  const tunLight = new THREE.PointLight(0xfff0d8, 30, 16, 1.6); tunLight.position.set(-3, -13.4, -1.0); scene.add(tunLight);
  const tunLight2 = new THREE.PointLight(0xfff0d8, 22, 14, 1.6); tunLight2.position.set(6, -13.4, -1.0); scene.add(tunLight2);
  const rockM = kit.surface(0x7d8088, 'rock', { scale: 0.25, bump: 2.0, roughness: 0.95 });
  const wallM = kit.surface(0x6f737b, 'rock', { scale: 0.32, bump: 1.4, roughness: 0.9 });   // bored shaft wall: smoother, darker
  const concM = mat.concrete, concL = mat.concreteLight;
  const yel = mat.paint(0xf2b630), dark = mat.paint(0x2c3036, { roughness: 0.6 }), steel = mat.steel;
  const cyan = 0x35e0c0;
  const edgeM = new THREE.LineBasicMaterial({ color: cyan, transparent: true, opacity: 0.5 });
  const glassFloor = new THREE.MeshStandardMaterial({ color: 0xbfd4d8, transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.6 });
  const debrisM = kit.surface(0x6c6a66, 'rock', { scale: 0.4, bump: 1.6, flatShading: true });

  // ---------------------------------------------------------------- rock pieces (profiles in x-y, extruded along z)
  const prof = (m, z0, z1) => { const p = kit.profile(m, z0, z1); scene.add(p); kit.solid(p, 'ground'); return p; };
  const back = prof(rockM, ZB, ZF);
  back.set([[X0, BOT], [X1, BOT], [X1, 0], ...DIP.slice().reverse(), [X0, 0]]);
  const low = prof(rockM, ZF, 0); low.set([[X0, BOT], [X1, BOT], [X1, TB], [X0, TB]]);
  const left = prof(rockM, ZF, 0), right = prof(rockM, ZF, 0);
  // unbored middle column, above and below the open interval; front layer carries the pilot-hole groove
  const mids = Array.from({ length: 8 }, (_, i) => prof(rockM, i < 6 ? GZ : ZF, i < 6 ? 0 : GZ));
  const rect = (p, x0, x1, y0, y1) => { p.visible = y1 - y0 > 0.01; if (p.visible) p.set([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); };

  // half-cylinder shaft wall: rectangle x[-r, r], z[ZF, 0] minus the half disc, extruded along y (unit height, scaled)
  function wallPiece(r, m) {
    const sh = new THREE.Shape(); sh.moveTo(r, 0); sh.lineTo(r, -ZF); sh.lineTo(-r, -ZF); sh.lineTo(-r, 0);
    for (let i = 1; i < 40; i++) { const a = Math.PI - i / 40 * Math.PI; sh.lineTo(r * Math.cos(a), r * Math.sin(a)); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 40 });
    const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh); kit.solid(mesh, 'ground');
    mesh.span = (y0, y1) => { mesh.visible = y1 - y0 > 0.01; mesh.position.y = y0; mesh.scale.z = Math.max(y1 - y0, 0.001); };
    return mesh;
  }
  const wall = wallPiece(R, wallM), pocketWall = wallPiece(RP, rockM);

  // cutter tracks on the bored wall: horizontal half rings (back half)
  const kerfs = kit.particles(60, { geometry: new THREE.TorusGeometry(R - 0.04, 0.025, 4, 28, Math.PI).rotateX(-Math.PI / 2), material: mat.paint(0x50545b, { roughness: 0.9 }) });
  scene.add(kerfs);

  // ---------------------------------------------------------------- x-ray front half
  const XR = new THREE.Group(); scene.add(XR);
  const line = (pts) => { const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => V(...p))); const l = new THREE.Line(g, edgeM); XR.add(l); return l; };
  line([[X0, 0, 0], [X0, 0, ZG], [X1, 0, ZG], [X1, 0, 0]]);
  line([[X0, BOT, 0], [X0, BOT, ZG], [X1, BOT, ZG], [X1, BOT, 0]]);
  line([[X0, 0, ZG], [X0, BOT, ZG]]); line([[X1, 0, ZG], [X1, BOT, ZG]]);
  line([[X0, TT, 0], [X0, TT, -ZF], [X1, TT, -ZF], [X1, TT, 0]]);
  line([[X0, TB, 0], [X0, TB, -ZF], [X1, TB, -ZF], [X1, TB, 0]]);
  const circ = (y, r) => line(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; }));
  const shaftLines = [circ(0, R), circ(TT, R), line([[R, 0, 0], [R, TT, 0]]), line([[-R, 0, 0], [-R, TT, 0]]), line([[0, 0, R], [0, TT, R]])];
  const gFloor = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ZG).rotateX(-Math.PI / 2), glassFloor); gFloor.position.set(0, -0.03, ZG / 2); XR.add(gFloor);
  const gTun = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, -ZF).rotateX(-Math.PI / 2), glassFloor); gTun.position.set(0, TB - 0.03, -ZF / 2); XR.add(gTun);

  // ---------------------------------------------------------------- collar
  const collarGeo = (front) => {
    const sh = new THREE.Shape(), ri = R + 0.06, ro = RP - 0.04, a0 = front ? 0 : Math.PI, a1 = a0 + Math.PI;
    sh.absarc(0, 0, ro, a0, a1, false); sh.lineTo(ri * Math.cos(a1), ri * Math.sin(a1)); sh.absarc(0, 0, ri, a1, a0, true); sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 40 });
  };
  // back half from the pocket bottom to the lip; front half only the lip above the floor
  const collarB = new THREE.Mesh(collarGeo(false), concL); collarB.rotation.x = -Math.PI / 2; collarB.castShadow = collarB.receiveShadow = true; scene.add(collarB);
  const collarF = new THREE.Mesh(collarGeo(true), concL); collarF.rotation.x = -Math.PI / 2; collarF.castShadow = collarF.receiveShadow = true; scene.add(collarF);
  const collarGhost = circ(CD, RP);

  // ---------------------------------------------------------------- drill pad (two beams + cast-in bolts)
  const PAD = new THREE.Group(); scene.add(PAD);
  const beams = [-1, 1].map(s => { const b = kit.box(7.2, PADH, 1.2, concM, [0, PADH / 2, s * 2.4]); PAD.add(b); kit.solid(b, 'pad'); return b; });
  const BOLTS = []; for (const sx of [-1.3, 1.3]) for (const sz of [-2.65, -2.15, 2.15, 2.65]) BOLTS.push([sx, sz]);
  const boltG = new THREE.Group(); scene.add(boltG);
  BOLTS.forEach(([x, z]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 8), steel); c.position.set(x, 0.6, z); boltG.add(c); });
  const nuts = new THREE.Group(); scene.add(nuts);
  BOLTS.forEach(([x, z]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 6), steel); c.position.set(x, PADH + 0.33, z); nuts.add(c); });
  const lumps = kit.particles(4, { geometry: new THREE.DodecahedronGeometry(0.32, 0), material: debrisM, cast: true }); scene.add(lumps);

  // ---------------------------------------------------------------- raise borer (local: base on y = 0, axis at x = z = 0)
  const RIG = new THREE.Group(); scene.add(RIG);
  const tilt = new THREE.Group(); RIG.add(tilt);                  // tilts about the left foot
  const rigBody = new THREE.Group(); tilt.add(rigBody);
  const bx = (w, h, d, m, p) => { const b = kit.box(w, h, d, m, p); rigBody.add(b); return b; };
  const cyl = (r, h, m, p, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.position.set(...p); c.castShadow = c.receiveShadow = true; rigBody.add(c); return c; };
  for (const z of [-2.4, 2.4]) bx(3.6, 0.28, 0.42, yel, [0, 0.14, z]);           // base rails
  for (const x of [-1.0, 1.0]) bx(0.5, 0.3, 4.4, yel, [x, 0.2, 0]);            // cross members
  for (const x of [-1.0, 1.0]) { cyl(0.27, 1.5, yel, [x, 1.07, 0]); cyl(0.31, 0.12, dark, [x, 1.85, 0]); }   // main cylinders
  const pistons = [-1.0, 1.0].map(x => cyl(0.13, 1, steel, [x, 0, 0], 12));
  for (const x of [-1.55, 1.55]) for (const z of [-0.5, 0.5]) bx(0.14, 4.2, 0.14, yel, [x, 2.3, z]);   // guide posts
  bx(3.3, 0.24, 1.2, yel, [0, 4.5, 0]);                                           // headframe
  // deck wrench (holds the string while a rod is added or removed)
  bx(0.7, 0.18, 0.7, dark, [0, 0.42, 0]).position.set(0, 0.42, -0.6);
  const head = new THREE.Group(); rigBody.add(head);
  head.add(kit.box(2.84, 0.5, 0.86, yel, [0, 0, 0]), kit.box(1.0, 0.42, 0.7, dark, [0, 0.46, 0]));
  for (const x of [-0.55, 0.55]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 14), steel); m.position.set(x, 0.92, 0); head.add(m); }
  const spin = new THREE.Group(); spin.position.y = -0.34; head.add(spin);
  spin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.18, 16), steel), kit.box(0.14, 0.2, 0.12, mat.accent, [0.3, 0, 0]));
  // hoses + power pack + cabin + rod rack (beside the rig, on the floor)
  const pack = kit.box(2.4, 1.3, 1.4, mat.paint(0x2f5d8a), [-6.5, 0.65, -5.6]); scene.add(pack);
  const cab = kit.models.cabin({ w: 2.2, h: 1.2, d: 1.3 }); cab.position.set(-9.6, 0, -5.4); scene.add(cab);
  const RACK = { x: -4.2, z: -3.4 };
  const rackFrame = new THREE.Group(); scene.add(rackFrame);
  for (const x of [RACK.x - 0.45, RACK.x + 0.45]) rackFrame.add(kit.box(0.12, 0.75, 1.3, steel, [x, 0.375, RACK.z]));
  const rackRods = kit.particles(16, { geometry: new THREE.CylinderGeometry(0.1, 0.1, RL, 10).rotateZ(Math.PI / 2), material: steel, cast: true }); scene.add(rackRods);
  const flyRod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, RL, 10), steel); flyRod.castShadow = true; scene.add(flyRod);
  const handArm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 8), yel); scene.add(handArm);
  const handPost = kit.box(0.3, 2.0, 0.3, yel, [-2.4, 1.0, -1.6]); scene.add(handPost);
  const between = (m, a, b) => { const A = V(...a), B = V(...b), L = A.distanceTo(B); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, Math.max(L, 1e-3), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); };

  // ---------------------------------------------------------------- drill string, bit, stabilisers, reamer
  const SEG = 36;
  const stringM = new THREE.MeshStandardMaterial({ color: 0x8b949c, roughness: 0.35, metalness: 0.7, emissive: 0x000000 });
  kit.reflect(stringM, 0.7);
  const string = kit.particles(SEG, { geometry: new THREE.CylinderGeometry(0.1, 0.1, 1, 10), material: stringM, cast: true }); scene.add(string);
  const joints = kit.particles(20, { geometry: new THREE.CylinderGeometry(0.13, 0.13, 0.16, 10), material: steel }); scene.add(joints);
  const bit = new THREE.Group(); scene.add(bit);
  bit.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 12), dark));
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 8), steel); const a = i / 3 * Math.PI * 2; c.position.set(Math.cos(a) * 0.07, -0.2, Math.sin(a) * 0.07); c.rotation.x = Math.PI; bit.add(c); }
  const stabs = new THREE.Group(); scene.add(stabs);
  for (const y of [0.55, 1.4]) { const s = new THREE.Group(); s.position.y = y; stabs.add(s);
    s.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 10), steel));
    for (let i = 0; i < 4; i++) { const f = kit.box(0.05, 0.42, 0.05, mat.accent, [0, 0, 0]); const a = i / 4 * Math.PI * 2 + 0.4; f.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15); s.add(f); } }
  const reamer = new THREE.Group(); scene.add(reamer);                     // base at y = 0, cutter tips at 1.1, stem top at 2.2
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 0.5, 28), mat.paint(0x3c4249, { roughness: 0.5 })); body.position.y = 0.25; reamer.add(body);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.06, 1.2, 0.35, 32), mat.paint(0x59616a, { roughness: 0.45 })); plate.position.y = 0.67; reamer.add(plate);
    const cut = mat.paint(0x9aa3ab, { roughness: 0.3, metalness: 0.5 });
    const ring = (n, r, y) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.26, 12), cut); c.position.set(Math.cos(a) * r, y, Math.sin(a) * r); c.rotation.set(0, -a, 0.35); reamer.add(c); } };
    ring(8, 1.25, 0.97); ring(5, 0.75, 0.97); ring(2, 0.3, 0.97);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.25, 14), steel); stem.position.y = 1.575; reamer.add(stem);
    reamer.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }
  // naive full-size top-down cutter (chapter 3 "what if")
  const downer = new THREE.Group(); scene.add(downer);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.06, R - 0.06, 0.6, 32), mat.paint(0x59616a)); b.position.y = 0.3; downer.add(b);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.7 : 1.25; const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 10), mat.paint(0x9aa3ab)); c.position.set(Math.cos(a) * r, -0.12, Math.sin(a) * r); c.rotation.x = Math.PI; downer.add(c); } }
  const muckCol = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.08, R - 0.08, 1, 32), mat.gravel); scene.add(muckCol);
  const target = new THREE.Group(); scene.add(target);
  for (const r of [0, Math.PI / 2]) { const b = kit.box(1.0, 0.06, 0.12, mat.accent, [0, 0, 0]); b.rotation.y = r; target.add(b); }
  target.position.set(0, TT - 0.1, -0.5);

  // ---------------------------------------------------------------- tunnel: cuttings, pile, loader, crew
  const fallers = kit.particles(260, { geometry: new THREE.DodecahedronGeometry(0.11, 0), material: debrisM }); scene.add(fallers);
  const chunks = kit.particles(14, { geometry: new THREE.DodecahedronGeometry(0.3, 0), material: debrisM, cast: true }); scene.add(chunks);
  const pileM = mat.gravel;
  const pile = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 28, 1, true, Math.PI / 2, Math.PI), pileM); pile.castShadow = pile.receiveShadow = true; scene.add(pile);
  const pileCap = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V(-1, -0.5, 0), V(1, -0.5, 0), V(0, 0.5, 0)]), pileM); scene.add(pileCap);
  pileCap.geometry.computeVertexNormals();
  const loader = kit.models.loader(); loader.rotation.y = Math.PI; scene.add(loader);
  kit.solid(loader, 'loader', ['pile']);
  const crew = kit.models.person(); crew.rotation.y = Math.PI / 2; scene.add(crew);
  const carried = new THREE.Group(); scene.add(carried); carried.add(bit.clone());

  // ---------------------------------------------------------------- design model, scanner, point cloud
  const desM = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, transparent: true, opacity: 0.35, depthWrite: false, roughness: 0.8 });
  const desEdge = new THREE.LineBasicMaterial({ color: cyan, transparent: true, opacity: 1 });
  const design = (b) => {
    const g = new THREE.Group(); scene.add(g);
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const ghost = new THREE.Mesh(geo, desM); ghost.renderOrder = 3;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), desEdge);
    const solidB = new THREE.Mesh(geo, concM); solidB.castShadow = solidB.receiveShadow = true;
    g.add(ghost, edges, solidB);
    const bolts = new THREE.Group(); g.add(bolts);
    for (const dx of [-0.25, 0.25]) for (const dz of [-0.25, 0.25]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), mat.paint(cyan, { emissive: cyan, emissiveIntensity: 0.5 })); c.position.set(dx, 0, dz); bolts.add(c); }
    g.set = (y0, y1, sol, vis) => {
      g.visible = vis > 0.01;
      for (const o of [ghost, edges, solidB]) { o.position.set((b.x0 + b.x1) / 2, y0, (b.z0 + b.z1) / 2); o.scale.set(b.x1 - b.x0, y1 - y0, b.z1 - b.z0); }
      ghost.visible = edges.visible = sol < 0.99; solidB.visible = sol > 0.01;
      bolts.position.set((b.x0 + b.x1) / 2, y1 + 0.12, (b.z0 + b.z1) / 2);
    };
    return g;
  };
  const des1 = design(BLK), des2 = design(BLK2);
  const voidM = new THREE.MeshBasicMaterial({ color: 0xe0453a, transparent: true, opacity: 0.35, depthWrite: false });
  const voidBox = new THREE.Mesh(new THREE.BoxGeometry(BLK.x1 - BLK.x0 - 0.1, 1.06, BLK.z1 - BLK.z0 - 0.1), voidM); voidBox.position.set((BLK.x0 + BLK.x1) / 2, -0.56, (BLK.z0 + BLK.z1) / 2); scene.add(voidBox);
  const cracks = kit.particles(6, { geometry: new THREE.BoxGeometry(0.04, 0.5, 0.04), material: new THREE.MeshBasicMaterial({ color: 0x2b2b2b }) }); scene.add(cracks);
  // scanner on a tripod + probe lowered down the shaft
  const scanner = new THREE.Group(); scanner.position.set(-2.6, 0, -4.6); scene.add(scanner);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), dark); l.position.set(Math.cos(a) * 0.28, 0.7, Math.sin(a) * 0.28); l.rotation.set(Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38); scanner.add(l); }
  const scanHead = new THREE.Group(); scanHead.position.y = 1.5; scanner.add(scanHead);
  scanHead.add(kit.box(0.26, 0.36, 0.2, mat.paint(0xe8e9eb), [0, 0.18, 0]), kit.box(0.08, 0.14, 0.26, mat.paint(0x1f2328), [0, 0.22, 0]));
  const gantry = new THREE.Group(); scene.add(gantry);
  for (const x of [-RP - 0.4, RP + 0.4]) gantry.add(kit.box(0.12, 2.4, 0.12, yel, [x, CTOP + 1.2, -0.6]));
  gantry.add(kit.box(2 * RP + 1.0, 0.16, 0.22, yel, [0, CTOP + 2.48, -0.6]));
  const probe = new THREE.Group(); scene.add(probe);
  probe.add(kit.box(0.22, 0.5, 0.22, mat.paint(0xe8e9eb), [0, 0, 0]), kit.box(0.28, 0.1, 0.28, mat.paint(0x1f2328), [0, -0.12, 0]));
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), dark); scene.add(cable);
  const laserM = new THREE.MeshBasicMaterial({ color: 0x5cff8a, transparent: true, opacity: 0.85 });
  const laserRing = new THREE.Mesh(new THREE.TorusGeometry(R - 0.03, 0.03, 6, 40, Math.PI).rotateX(-Math.PI / 2), laserM); scene.add(laserRing);
  const laserFloor = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5cff8a, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })); scene.add(laserFloor);
  // point cloud: upper floor + shaft wall (back half)
  const dipY = (x) => { if (x <= DIP[0][0] || x >= DIP[3][0]) return 0; if (x < DIP[1][0]) return lerp(0, -1.1, (x - DIP[0][0]) / (DIP[1][0] - DIP[0][0])); if (x > DIP[2][0]) return lerp(-1.1, 0, (x - DIP[2][0]) / (DIP[3][0] - DIP[2][0])); return -1.1; };
  const PTS = [];
  for (let i = 0; PTS.length < 2400 && i < 9000; i++) {
    const x = lerp(X0 + 0.3, X1 - 0.3, rand(i, 41)), z = lerp(ZB + 0.3, -0.1, rand(i, 42));
    if (Math.hypot(x, z) < RP + 0.1) continue;
    if (Math.abs(x) < 3.7 && Math.abs(z) > 1.7 && Math.abs(z) < 3.1) continue;  // pad beams
    if (x > -7.7 && x < -5.1 && z > -6.4 && z < -4.8) continue;                  // power pack
    if (x < -8.4 && z < -4.6) continue;                                         // cabin
    const y = dipY(x) + 0.05;
    const bad = x > BLK.x0 - 0.2 && x < BLK.x1 + 0.2 && z > BLK.z0 - 0.3 && z < BLK.z1 + 0.3 && y < -0.2;
    PTS.push({ p: [x, y, z], kind: 0, bad, d: Math.hypot(x - scanner.position.x, z - scanner.position.z) });
  }
  for (let i = 0; i < 1500; i++) {
    const a = Math.PI + rand(i, 43) * Math.PI, y = lerp(TT + 0.1, CD - 0.05, rand(i, 44)), r = R - 0.05;
    PTS.push({ p: [r * Math.cos(a), y, r * Math.sin(a)], kind: 1, bad: false, y });
  }
  const ptGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);
  const ptBase = kit.particles(PTS.length, { geometry: ptGeo, material: new THREE.MeshBasicMaterial({ color: 0x34485e }) }); scene.add(ptBase);
  const ptGood = kit.particles(PTS.length, { geometry: ptGeo, material: new THREE.MeshBasicMaterial({ color: 0x3ccf7a }) }); scene.add(ptGood);
  const ptBad = kit.particles(PTS.length, { geometry: ptGeo, material: new THREE.MeshBasicMaterial({ color: 0xe0453a }) }); scene.add(ptBad);

  const RIMC = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) RIMC.push([s * (R + 0.25 + i * 0.35), -0.35 - rand(i, s + 5) * 0.6, s * (0.5 + rand(i, s + 7) * 0.6), 0.6 + rand(i, s + 9) * 0.6]);
  const rimCracks = kit.particles(RIMC.length, { geometry: new THREE.BoxGeometry(0.05, 1, 0.02), material: new THREE.MeshBasicMaterial({ color: 0x2b2b2b }) }); scene.add(rimCracks);
  const arrows = Array.from({ length: 4 }, () => { const a = kit.arrow(0xe0453a, 0.13); scene.add(a); return a; });

  // ---------------------------------------------------------------- 2D close-ups
  const detailPad = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <rect x="0" y="470" width="1000" height="230" fill="#7d8088"/>
    <rect x="200" y="330" width="600" height="140" fill="#cdc8bc" stroke="#8d887c" stroke-width="4"/>
    ${[330, 670].map(x => `<rect x="${x - 7}" y="250" width="14" height="${360 * kit.clamp(p * 2)}" fill="#5d6873"/>
      <path d="M${x - 40} ${560 * 1} h80 v18 h-80z" fill="#5d6873" ${kit.fade(p * 2)}/>
      <rect x="${x - 26}" y="238" width="52" height="26" rx="4" fill="#2c3036" ${kit.fade(p * 3 - 1.2)}/>`).join('')}
    <rect x="230" y="264" width="540" height="40" fill="#f2b630" ${kit.fade(p * 3 - 0.9)}/>
    <path d="M500 250 V60" stroke="#e0453a" stroke-width="16" stroke-linecap="round" ${kit.fade(p * 3 - 1.5)}/><path d="M500 30 l-30 44 h60z" fill="#e0453a" ${kit.fade(p * 3 - 1.5)}/>
    <g ${kit.fade(p * 3 - 1.5)}><text x="540" y="110" font-size="34" font-weight="900" fill="#e0453a">PULL</text><text x="540" y="148" font-size="24" font-weight="700" fill="#6d685c">hundreds of tonnes</text></g>
    <g ${kit.fade(p * 3 - 0.4)}><text x="40" y="420" font-size="30" font-weight="900" fill="#2b2b2b">CONCRETE</text><text x="830" y="420" font-size="30" font-weight="900" fill="#2b2b2b">ANCHOR</text><text x="830" y="455" font-size="30" font-weight="900" fill="#2b2b2b">BOLTS</text></g>
    <text x="40" y="660" font-size="26" font-weight="800" fill="#ffffff">ROCK</text>`);
  const detailPilot = (p) => {
    const off = 230 * (1 - clamp(p * 1.6));
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <rect x="0" y="0" width="1000" height="700" fill="#8a8d94" opacity=".25"/>
    <path d="M300 40 V660" stroke="#3ccf7a" stroke-width="6" stroke-dasharray="20 14"/>
    <path d="M300 40 C300 300, ${300 + off * 0.4} 450, ${300 + off} 660" stroke="#e0453a" stroke-width="10" fill="none" ${kit.fade(1 - p * 1.2)}/>
    <path d="M300 40 V${40 + 600 * clamp(p * 1.4 - 0.3)}" stroke="#5d6873" stroke-width="14"/>
    ${[0.25, 0.42].map(k => `<rect x="${300 - 22}" y="${40 + 600 * clamp(p * 1.4 - 0.3) - 600 * k * 0.3 - 40}" width="44" height="60" rx="6" fill="#ffd23f" ${kit.fade(p * 3 - 1)}/>`).join('')}
    <g ${kit.fade(p * 3 - 0.6)}><text x="420" y="160" font-size="34" font-weight="900" fill="#2b2b2b">PLANNED LINE</text><text x="420" y="200" font-size="24" font-weight="700" fill="#6d685c">from the design model</text></g>
    <g ${kit.fade(p * 3 - 1.2)}><text x="420" y="330" font-size="34" font-weight="900" fill="#b8860b">STABILISERS</text><text x="420" y="370" font-size="24" font-weight="700" fill="#6d685c">stiffen the string behind the bit</text></g>
    <g ${kit.fade(p * 3 - 1.8)}><text x="420" y="500" font-size="34" font-weight="900" fill="#2b2b2b">SURVEY</text><text x="420" y="540" font-size="24" font-weight="700" fill="#6d685c">measure the path, steer back on line</text></g>`);
  };
  const detailReam = (p) => {
    const chips = Array.from({ length: 26 }, (_, i) => { const u = fract(p * 3 + rand(i, 5)); return `<rect x="${260 + rand(i, 6) * 480}" y="${430 + u * 240}" width="${8 + rand(i, 7) * 10}" height="${8 + rand(i, 8) * 10}" fill="#6c6a66" transform="rotate(${rand(i, 9) * 90} ${260 + rand(i, 6) * 480} ${430 + u * 240})"/>`; }).join('');
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <rect x="0" y="0" width="1000" height="${330 - 30 * p}" fill="#7d8088"/>
    <rect x="0" y="0" width="200" height="700" fill="#7d8088"/><rect x="800" y="0" width="200" height="700" fill="#7d8088"/>
    <rect x="485" y="0" width="30" height="${330 - 30 * p}" fill="#5d6873"/>
    <path d="M220 ${400 - 30 * p} H780 L740 ${470 - 30 * p} H260 Z" fill="#59616a"/>
    ${[260, 360, 460, 540, 640, 740].map(x => `<circle cx="${x}" cy="${370 - 30 * p}" r="30" fill="#9aa3ab" stroke="#3c4249" stroke-width="5"/>`).join('')}
    <path d="M500 ${300 - 30 * p} V170" stroke="#e0453a" stroke-width="12" stroke-linecap="round"/><path d="M500 140 l-24 36 h48z" fill="#e0453a"/>
    ${chips}
    <g><text x="540" y="200" font-size="30" font-weight="900" fill="#ffffff">PULL + SPIN</text></g>
    <g ${kit.fade(p * 4)}><text x="40" y="560" font-size="28" font-weight="900" fill="#2b2b2b">ROLLER</text><text x="40" y="594" font-size="28" font-weight="900" fill="#2b2b2b">CUTTERS</text></g>
    <g ${kit.fade(p * 4 - 1)}><text x="820" y="560" font-size="28" font-weight="900" fill="#2b2b2b">CHIPS</text><text x="820" y="594" font-size="28" font-weight="900" fill="#2b2b2b">FALL</text></g>`);
  };
  const detailScan = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <path d="M60 330 H330 L380 470 H620 L670 330 H940 V660 H60 Z" fill="#7d8088"/>
    <rect x="370" y="${330 - 140}" width="260" height="140" fill="#dfe3e6" stroke="#35e0c0" stroke-width="6"/>
    <rect x="${390}" y="330" width="220" height="${140 * clamp(p * 2 - 0.8)}" fill="#3ccf7a" opacity=".85"/>
    <rect x="390" y="334" width="220" height="132" fill="#e0453a" opacity="${(0.55 * (1 - clamp(p * 2 - 0.8))).toFixed(3)}"/>
    ${Array.from({ length: 40 }, (_, i) => { const x = 70 + i * 22; const y = x < 330 || x > 670 ? 326 : (x < 380 ? 330 + (x - 330) * 2.8 : (x > 620 ? 330 + (670 - x) * 2.8 : 466)); const bad = x > 360 && x < 640; return `<circle cx="${x}" cy="${y}" r="7" fill="${bad ? '#e0453a' : '#3ccf7a'}" ${kit.fade(p * 4 - i * 0.04)}/>`; }).join('')}
    <g ${kit.fade(p * 3)}><text x="60" y="120" font-size="32" font-weight="900" fill="#2b2b2b">MODEL</text><text x="60" y="160" font-size="24" font-weight="700" fill="#6d685c">assumes a flat floor</text></g>
    <g ${kit.fade(p * 3 - 0.8)}><text x="680" y="120" font-size="32" font-weight="900" fill="#e0453a">SCAN</text><text x="680" y="160" font-size="24" font-weight="700" fill="#6d685c">rock is 1 m lower here</text></g>
    <g ${kit.fade(p * 3 - 1.8)}><text x="660" y="440" font-size="28" font-weight="900" fill="#2e9d5c">REDESIGNED</text><text x="660" y="474" font-size="22" font-weight="700" fill="#6d685c">down to sound rock</text></g>`);

  // ---------------------------------------------------------------- time plan
  const tPad1 = S('pad') + 0.9, tPad2 = E('pad') - 0.6;                       // flash: pad poured (no rig) / rig bolted on pad
  const tCol1 = S('collar') + 0.35, tCol2 = S('clean') + 0.3;                 // flash: before drilling / back to reaming
  const tLeave = S('model') + 0.6;                                           // flash: rig gone
  const flashAt = (t, a) => kit.window(t, a - 0.22, a + 0.22, 0.2, 0.22);

  // pilot progress in rods (0..12); deviated run during the fail
  const PILOT_N = 12.3;
  const pilotP = (t) => {
    if (t < S('steer')) {
      const a = ramp(t, S('thin') + 2.0, E('thin'), 'linear') + ramp(t, S('rods'), E('rods') - 0.2, 'linear') * 2;
      return a + ramp(t, S('wander') + 0.2, E('miss') - 0.3, 'linear') * (PILOT_N - 3);
    }
    const back = 1 - ramp(t, S('steer'), S('steer') + 1.0);
    return 3 + (PILOT_N - 3) * Math.max(back, ramp(t, S('steer') + 2.4, E('steer'), 'linear'));
  };
  const devK = (t) => (t < S('steer') ? ramp(t, S('wander') + 0.6, E('wander'), 'linear') : 1 - ramp(t, S('steer'), S('steer') + 1.0));
  const pilotDepthAt = (p) => 2.5 - p * RL;                         // bit tip world y for p rods (rig on pad)
  // reaming: reamer cutter-top height h
  const reamH = (t) => {
    if (t < tCol1) {
      if (t < S('ream') + 1.3) return lerp(TB + 1.1, TT, ramp(t, S('ream') - 0.2, S('ream') + 1.3));
      return lerp(TT, -3.2, ramp(t, S('ream') + 1.3, E('term3') + 0.3, 'linear')) + 1.4 * ramp(t, S('weak'), E('weak'), 'linear') + 1.9 * ramp(t, S('crumble') + 0.2, S('crumble') + 1.8, 'in');
    }
    return lerp(-3.2, CTOP - 0.15, ramp(t, tCol2 + 0.3, E('clean') - 0.3, 'linear'));
  };

  function update(t) {
    let shake = 0;
    // ---------------- states
    const stRig = t < tPad1 ? 'naive' : t < tPad2 ? 'pour' : 'pad';
    const flash = Math.max(flashAt(t, tPad1), flashAt(t, tPad2), flashAt(t, tCol1), flashAt(t, tCol2), flashAt(t, tLeave)) * 0.95;
    const preDrill = t >= tCol1 && t < tCol2;
    const rigGone = t >= tLeave;
    const collarOn = t >= tCol1;
    const collarFill = preDrill ? ramp(t, tCol1 + 1.4, tCol2 - 0.9) : (collarOn ? 1 : 0);
    const padOn = stRig !== 'naive' && !preDrill;
    const padRise = stRig === 'pour' ? ramp(t, tPad1 + 0.6, tPad2 - 0.6) : 1;

    // ---------------- ch1: rig tilt
    const tiltK = t < tPad1 ? ramp(t, S('tilt') + 0.3, E('tilt') - 0.4, 'out') * (1 - ramp(t, S('pad'), S('pad') + 0.6)) : 0;
    shake += 0.35 * kit.window(t, S('tilt') + 0.9, E('tilt'), 0.1, 0.5) * (t < S('pad') ? 1 : 0);

    // ---------------- ch4: crumble at breakthrough (no collar)
    const crumble = t < S('collar') ? ramp(t, S('crumble') + 1.5, E('crumble') - 0.2, 'in') : 1 - ramp(t, S('collar'), tCol1);
    shake += 0.45 * kit.window(t, S('crumble') + 1.6, E('crumble'), 0.1, 0.5) * (t < S('collar') ? 1 : 0);
    const sag = crumble * 0.05;

    // ---------------- rig placement
    const rigY = padOn ? PADH : 0.25;
    RIG.visible = !rigGone && !preDrill && stRig !== 'pour';
    RIG.position.set(0, rigY - sag * 2, 0);
    tilt.position.set(-1.8, 0, 0); rigBody.position.set(1.8, 0, 0);
    tilt.rotation.set(sag, 0, -0.12 * tiltK);
    PAD.visible = padOn || rigGone; boltG.visible = PAD.visible; nuts.visible = PAD.visible && stRig === 'pad';
    PAD.rotation.x = sag * 0.6;
    beams.forEach(b => { b.scale.y = Math.max(0.01, padRise); b.position.y = PADH * padRise / 2; });
    PAD.position.y = -sag;
    boltG.position.y = -sag;
    lumps.begin(); if (stRig === 'naive') [[-1.8, -2.4], [1.8, -2.4], [-1.8, 2.4], [1.8, 2.4]].forEach(([x, z], i) => lumps.push(x, 0.05 + (i % 2 ? 0.0 : 0.1), z, 0.8 + 0.2 * (i % 2), i, i)); lumps.end();

    const cw0 = S('swap') + 0.1, cw1 = cw0 + 1.5, cw2 = cw1 + 0.8, cw3 = E('swap') + 0.8;
    // ---------------- drill string state
    let bottom = null, bottomX = 0, dev = 0, showBit = false, showReamer = false, strokeU = 0, strokeMode = 'drill';
    let reamerY = TB, h = TT, pilotTip = 0.6, pilotOn = true, drillingNow = false, downD = 0;
    const pp = pilotP(t);
    if (t < S('wide')) {
      dev = devK(t);
      pilotTip = Math.max(pilotDepthAt(pp), TT - 0.4);
      bottom = pilotTip; showBit = true; strokeU = fract(pp); drillingNow = pp > 0.01 && pp < PILOT_N - 0.01;
      if (t < S('thin') + 2.0) { bottom = rigY + 1.2; showBit = true; drillingNow = false; }
    } else if (t < S('swap')) {
      // naive top-down full-size cutter: pushed down, buried in its own broken rock, then rewound
      downD = t < E('choke') ? lerp(0, 3.4, ramp(t, S('wide') + 1.2, E('wide') + 1.4)) : 3.4;
      downD *= 1 - ramp(t, E('choke') - 0.1, S('swap'));
      bottom = -downD + 0.6; pilotTip = TT - 0.4; showBit = false; strokeU = 0.3;
    } else if (t < S('ream') - 0.2) {
      // swap: bit taken off below, string lowered onto the reamer stem
      pilotTip = TT - 0.4;
      bottom = lerp(TT - 0.1, -13.7, ramp(t, S('swap'), S('swap') + 1.4)) - 0.1 * ramp(t, S('swap') + 3.7, S('ream') - 0.2);
      showBit = t < cw2 - 0.1; showReamer = t > S('swap') + 1.0; reamerY = TB; strokeU = 0.3;
    } else if (!rigGone) {
      pilotTip = TT - 0.4;
      h = reamH(t); reamerY = Math.max(TB, h - 1.1); bottom = reamerY + 2.2; showReamer = true; strokeMode = 'pull';
      strokeU = fract((h - TT) / RL); drillingNow = !preDrill;
    }
    if (preDrill) { pilotOn = false; h = TT; }
    // bored interval (open between lo and hi)
    let lo = TT, hi = TT;
    if (t >= S('ream') - 0.2 && !preDrill) { lo = TT; hi = Math.max(TT, Math.min(h, 0)); }
    if (rigGone) { lo = TT; hi = 0; }
    if (downD > 0) { lo = -downD; hi = 0; }
    const topY = collarOn ? CD : 0;
    const hiC = Math.min(hi, topY);
    // pilot groove: from top down to the straight pilot depth
    let yp = pilotOn ? (dev > 0.02 ? Math.max(pilotDepthAt(3), pilotTip) : pilotTip) : topY;
    if (t > S('wide')) yp = TT - 0.5;
    if (preDrill) yp = topY;

    // ---------------- rock pieces
    const cr = crumble;
    const rim = (s) => {                                    // left (s = -1) / right (s = 1) rock beside the shaft, top edge
      const pts = [];
      if (collarOn) pts.push([s * R, CD], [s * RP, CD], [s * RP, 0]);
      else if (cr > 0.01) pts.push([s * R, -1.6 * cr], [s * (R + 1.0 * cr), 0]);
      else pts.push([s * R, 0]);
      return pts;
    };
    left.set([[X0, TT], [-R, TT], ...rim(-1), [X0, 0]]);
    right.set([[R, TT], [X1, TT], [X1, 0], ...DIP.slice().reverse(), ...rim(1).reverse()]);
    const span = [[hiC, topY], [TT, lo]];                    // unbored above / below the open interval
    span.forEach(([y0, y1], k) => {
      const f = mids.slice(k * 3, k * 3 + 3);
      const g0 = clamp(yp, y0, y1);                          // groove bottom inside this span
      rect(f[0], -R, -PR, y0, y1); rect(f[1], PR, R, y0, y1); rect(f[2], -PR, PR, y0, g0);
      rect(mids[6 + k], -R, R, y0, y1);
    });
    wall.span(lo, Math.min(hi, topY));
    pocketWall.span(CD, 0); pocketWall.visible = collarOn;
    collarB.visible = collarFill > 0.01; collarF.visible = collarFill > 0.99;
    collarB.position.y = CD + 0.03; collarB.scale.z = Math.max(0.01, (CTOP - CD - 0.03) * collarFill);
    collarF.position.y = 0.03; collarF.scale.z = CTOP - 0.03;
    collarGhost.visible = collarOn;
    kerfs.begin();
    for (let y = lo + 0.25; y < Math.min(hi, topY) - 0.1; y += 0.32) kerfs.push(0, y, 0, 1);
    kerfs.end();
    kerfs.visible = t >= S('ream') && !preDrill;

    // ---------------- head stroke
    const stroke = strokeMode === 'drill'
      ? (strokeU < 0.75 ? lerp(3.4, 2.15, strokeU / 0.75) : lerp(2.15, 3.4, (strokeU - 0.75) / 0.25))
      : (strokeU < 0.75 ? lerp(2.15, 3.4, strokeU / 0.75) : lerp(3.4, 2.15, (strokeU - 0.75) / 0.25));
    const reload = strokeU >= 0.75 && drillingNow;
    let headLocal = drillingNow ? stroke : (t < S('thin') + 2 ? 3.4 : 2.6);
    if (t >= S('swap') && t < S('ream') - 0.2) headLocal = 3.4 - 1.1 * ramp(t, S('swap'), S('swap') + 1.4) - 0.1 * ramp(t, S('swap') + 3.7, S('ream') - 0.2);
    if (t >= S('wide') && t < S('swap')) headLocal = lerp(2.9, 1.9, clamp(downD / 3.4));
    head.position.y = headLocal;
    pistons.forEach(p => { p.position.y = (1.9 + headLocal - 0.25) / 2; p.scale.y = Math.max(0.05, headLocal - 0.25 - 1.9); });
    spin.rotation.y = drillingNow || downD > 0 ? t * 9 : 0;
    const deckTop = rigY + 2.15 - 0.4 + 0.02;
    const strTop = reload ? deckTop : rigY + headLocal - 0.4;

    // rod handler: a rod flies between the rack and the axis during reload (added when drilling, removed when pulling)
    const flyK = reload ? (strokeMode === 'drill' ? (strokeU - 0.75) / 0.25 : 1 - (strokeU - 0.75) / 0.25) : -1;
    const rodsInRack = clamp(Math.round(14 - (bottom === null ? 0 : (strTop - bottom) / RL)), 0, 15);
    flyRod.visible = handArm.visible = flyK >= 0 && RIG.visible;
    handPost.visible = RIG.visible;
    if (flyRod.visible) {
      const k = kit.ease.inOut(clamp(flyK)), a = V(RACK.x, 0.9, RACK.z), b = V(0, deckTop + RL / 2 + 0.05, 0);
      const c = a.clone().lerp(b, k); c.y += Math.sin(k * Math.PI) * 1.2;
      flyRod.position.copy(c); flyRod.rotation.set(0, 0, (1 - k) * Math.PI / 2);
      between(handArm, [-2.4, 2.0, -1.6], c.toArray());
    }
    rackRods.begin(); for (let i = 0; i < rodsInRack; i++) rackRods.push(RACK.x, 0.82 + Math.floor(i / 5) * 0.21, RACK.z - 0.42 + (i % 5) * 0.21, 1); rackRods.end();
    rackFrame.visible = !rigGone; rackRods.visible = !rigGone;

    // ---------------- drill string (polyline; bends during the deviation fail)
    const devX = (y) => { const d = clamp((pilotDepthAt(3) - y) / (pilotDepthAt(3) - (TT - 0.4))); return dev * 3.4 * d * d; };
    const pathX = (y) => (y < pilotDepthAt(3) ? devX(y) : 0);
    string.begin(); joints.begin();
    const strOn = bottom !== null && RIG.visible;
    if (strOn) {
      const top = strTop, bot = bottom;
      for (let i = 0; i < SEG; i++) {
        const y0 = lerp(top, bot, i / SEG), y1 = lerp(top, bot, (i + 1) / SEG);
        const x0 = pathX(y0), x1 = pathX(y1), L = Math.hypot(x1 - x0, y1 - y0);
        const ang = Math.atan2(x1 - x0, -(y1 - y0));
        string.push((x0 + x1) / 2, (y0 + y1) / 2, dev > 0.02 ? 0.12 : 0, 1, 0, 0);
        const m = new THREE.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, dev > 0.02 ? 0.12 : 0), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), ang), V(1, Math.max(L, 1e-3), 1));
        string.setMatrixAt(i, m);
      }
      for (let y = bot + RL; y < top - 0.1; y += RL) joints.push(pathX(y), y, dev > 0.02 ? 0.12 : 0, 1);
    }
    string.end(); string.count = strOn ? SEG : 0; joints.end();
    stringM.emissive.setHex(0xe0453a); stringM.emissiveIntensity = 0.7 * dev;
    bit.visible = strOn && showBit; bit.position.set(pathX(bottom ?? 0), (bottom ?? 0) + 0.15, dev > 0.02 ? 0.12 : 0);
    const stabOn = t > S('steer') + 1.6 && t < S('wide');
    stabs.visible = strOn && stabOn && showBit; stabs.position.set(0, (bottom ?? 0), 0);
    target.visible = t > S('wander') && t < S('wide') + 0.5;

    // ---------------- naive top-down cutter + muck
    downer.visible = downD > 0.01 && t < S('swap');
    downer.position.set(0, -downD, 0);
    const muck = t < S('swap') ? ramp(t, S('choke') + 0.3, E('choke') - 0.4) * (1 - ramp(t, E('choke') - 0.1, S('swap'))) : 0;
    muckCol.visible = downer.visible && muck > 0.02;
    muckCol.scale.y = Math.max(0.01, Math.min(downD - 0.65, 3.0 * muck)); muckCol.position.set(0, -downD + 0.6 + muckCol.scale.y / 2, 0);
    shake += 0.3 * kit.window(t, S('choke') + 2.2, E('choke'), 0.1, 0.3);
    if (downD > 0 && muck > 0.6) downer.position.x = Math.sin(t * 40) * 0.02;

    // ---------------- reamer
    reamer.visible = showReamer && !preDrill;
    reamer.position.set(0, reamerY, 0); reamer.rotation.y = drillingNow ? -t * 1.6 : 0;
    if (t >= S('swap') && t < S('ream') - 0.2) reamer.position.x = lerp(7.5, 0, ramp(t, S('swap') + 1.0, S('swap') + 3.6));

    // ---------------- cuttings, pile, loader, crew
    const cutting = t >= S('ream') + 1.3 && !preDrill && !rigGone && h < CTOP - 0.2 && (t < tCol1 ? true : t < E('clean') - 0.3);
    fallers.begin();
    if (cutting) for (let i = 0; i < 260; i++) {
      const u = fract(t * 0.9 + rand(i, 3)), y0 = reamerY - 0.05, pileTop = TB + 0.3;
      const y = y0 - (y0 - pileTop) * u * u;
      const a = Math.PI + rand(i, 4) * Math.PI, r = Math.sqrt(rand(i, 5)) * (R - 0.25);
      fallers.push(r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.05), 0.7 + rand(i, 6) * 0.8, i, i * 2);
    }
    fallers.end();
    const bored = clamp((Math.min(h, 0) - TT) / (0 - TT));
    const LC = kit.cycles(t, S('fall') - 0.4, 3.2, 3);
    const scoops = t < S('fall') - 0.4 ? 0 : LC.i + (LC.u > 0.45 ? 1 : 0);
    const pileH = rigGone ? 0 : clamp(0.35 + 1.6 * bored * (t >= S('ream') ? 1 : 0) - 0.4 * scoops, 0, 1.7) * (preDrill ? 0 : 1);
    pile.visible = pileCap.visible = pileH > 0.05;
    pile.scale.set(pileH * 1.3, pileH, pileH * 1.3); pile.position.set(-0.2, TB + pileH / 2, 0);
    pileCap.scale.set(pileH * 1.3, pileH, 1); pileCap.position.set(-0.2, TB + pileH / 2, 0);
    // loader: in from the right with the reamer (swap), then mucking cycles (facing -x)
    let lx = 14, load = 0, boomA = -0.15, bucketA = 0.1;
    if (t >= S('swap') && t < S('ream') + 1) {
      const inK = ramp(t, S('swap') + 1.0, S('swap') + 3.6), outK = ramp(t, S('swap') + 3.8, S('ream') + 0.8);
      lx = lerp(7.5, 0, inK) + 1.55 + 3.0 + outK * 7;
      boomA = -0.25;
    } else if (t >= S('fall') - 0.4 && !LC.done) {
      const u = LC.u;
      const [x, b, bk, l] = kit.keys(u, [[0, [11.5, -0.2, 0.15, 0]], [0.3, [4.5, -0.3, 0.05, 0]], [0.42, [3.7, -0.3, 0.05, 0]], [0.5, [3.9, 0.1, 0.55, 1]], [0.6, [4.8, 0.25, 0.6, 1]], [1, [12, 0.25, 0.6, 1]]]);
      lx = x; boomA = b; bucketA = bk; load = l;
    } else if (t >= S('fall') - 0.4) { lx = 14; }
    loader.visible = lx < 12.5 && !preDrill && !rigGone;
    loader.position.set(lx, TB, -1.25); loader.boom.rotation.z = boomA; loader.bucket.rotation.z = bucketA; loader.setLoad(load);
    // crew member: walks in under the bit, takes it off, carries it away
    const cx = t < cw1 ? lerp(-7, -0.55, ramp(t, cw0, cw1, 'linear')) : t < cw2 ? -0.55 : lerp(-0.55, -8, ramp(t, cw2, cw3, 'linear'));
    crew.visible = t > cw0 && t < cw3 && !preDrill;
    crew.position.set(cx, TB, -1.0); crew.rotation.y = t < cw2 ? Math.PI / 2 : -Math.PI / 2;
    crew.walk(t < cw1 || t > cw2 ? Math.abs(cx) / 0.32 : 0, t < cw1 || t > cw2 ? 1 : 0);
    crew.wave(t > cw1 - 0.3 && t < cw2 + 0.2 ? 1 : 0);
    carried.visible = crew.visible && t > cw2 - 0.3;
    carried.position.set(cx + (t < cw2 ? 0.25 : -0.3), TB + 1.0, -0.75);

    rimCracks.begin();
    const crackA = t > S('weak') + 0.4 && t < tCol1 ? 1 : 0;
    if (crackA) RIMC.forEach(([x, y, a, l], i) => { const k = Math.max(0.001, ramp(t, S('weak') + 0.4 + i * 0.15, S('weak') + 1.2 + i * 0.15)); rimCracks.setMatrixAt(i, new THREE.Matrix4().compose(V(x, y, 0.045), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a), V(1, l * k, 1))); });
    rimCracks.end(); rimCracks.count = crackA ? RIMC.length : 0; rimCracks.instanceMatrix.needsUpdate = true;
    // ---------------- crumble chunks
    chunks.begin();
    if (crumble > 0.01 && !collarOn) for (let i = 0; i < 14; i++) {
      const s = i % 2 ? 1 : -1, a = clamp(crumble * 1.6 - rand(i, 7) * 0.6), y = -0.3 - rand(i, 8) * 1.2 - 9 * a * a;
      if (a <= 0 || y < TT + 0.4) continue;
      chunks.push(s * (R - 0.2 - rand(i, 9) * 0.5 * a), y, -0.3 - rand(i, 10) * 1.0, 0.8 + rand(i, 11) * 0.6, i * a * 3, i);
    }
    chunks.end();

    // ---------------- ch5 design model, fail, scan, compare
    const desOn = rigGone ? ramp(t, tLeave + 0.3, tLeave + 1.3) : 0;
    const pour = t < S('scan') ? ramp(t, S('air') + 1.6, S('air') + 2.6) : 1 - ramp(t, S('scan'), S('scan') + 0.6);
    const hang = t < S('scan') ? ramp(t, S('air') + 3.2, E('air'), 'out') : 1 - ramp(t, S('scan'), S('scan') + 0.6);
    shake += 0.3 * kit.window(t, S('air') + 3.3, E('air') + 0.2, 0.1, 0.4) * (t < S('scan') ? 1 : 0);
    const redesign = ramp(t, S('compare') + 2.6, E('compare') - 0.2);
    des1.set(-1.1 * redesign, BLK.h, Math.max(pour, ramp(t, S('term5') - 0.2, S('term5') + 0.6)), desOn);
    des1.rotation.set(0, 0, 0); des1.position.set(0, -0.12 * hang, 0);
    des2.set(-0.03, BLK2.h, Math.max(pour, ramp(t, S('term5') - 0.2, S('term5') + 0.6)), desOn);
    voidBox.visible = hang > 0.05; voidM.opacity = 0.4 * hang;
    cracks.begin(); if (hang > 0.3) for (let i = 0; i < 6; i++) cracks.push(BLK.x0 + 0.4 + i * 0.28, 0.5 - 0.12 * hang, BLK.z1 + 0.03, hang, 0, (rand(i, 3) - 0.5) * 0.8); cracks.end();
    const scanOn = t > S('scan') - 0.4 && rigGone && t < S('outro1') + 0.6;
    scanner.visible = gantry.visible = probe.visible = cable.visible = scanOn;
    scanHead.rotation.y = t * 3;
    const probeY = lerp(CTOP + 1.6, TT + 0.5, ramp(t, S('scan') + 0.6, E('scan') + 1.2, 'linear'));
    probe.position.set(0, probeY, -0.6); between(cable, [0, CTOP + 2.35, -0.6], [0, probeY + 0.25, -0.6]);
    laserRing.visible = scanOn && probeY < CD && t < E('scan') + 1.4; laserRing.position.set(0, probeY, 0);
    const rScan = lerp(0, 18, ramp(t, S('scan') + 0.3, E('scan') + 0.8, 'linear'));
    laserFloor.visible = scanOn && rScan > 0.2 && rScan < 17.5; laserFloor.scale.set(rScan, 1, rScan); laserFloor.position.set(scanner.position.x, 0.06, scanner.position.z);
    const cmp = ramp(t, S('compare') + 0.4, S('compare') + 1.6);
    const fixRed = redesign;
    ptBase.begin(); ptGood.begin(); ptBad.begin();
    if (scanOn) for (const q of PTS) {
      const seen = q.kind === 0 ? q.d < rScan : q.y > probeY;
      if (!seen) continue;
      const set = cmp < 0.5 ? ptBase : (q.bad && fixRed < 0.5 ? ptBad : ptGood);
      set.push(q.p[0], q.p[1] + (q.kind === 0 ? 0 : 0), q.p[2], 1);
    }
    ptBase.end(); ptGood.end(); ptBad.end();

    // x-ray lines: brighter in model mode
    edgeM.opacity = 0.35 + 0.4 * desOn;
    shaftLines.forEach(l => { l.visible = !preDrill && (t > S('ream') || t < S('thin')); });

    // ---------------- force arrows
    const pullA = kit.window(t, S('pull') + 0.4, E('tilt') + 0.2, 0.5, 0.4);
    arrows[0].set([0.2, rigY + 4.9, 0], [0, 1, 0], 2.4, pullA * (t < S('pad') ? 1 : 0));
    const crookA = kit.window(t, S('tilt') + 1.0, S('pad') + 0.2, 0.5, 0.3);
    arrows[1].set([0, -0.1, 0.4], [0.12 * tiltK * 2.0, -1, 0], 4.5, crookA);
    const reamA = kit.window(t, S('ream') + 1.4, E('ream'), 0.5, 0.4);
    arrows[2].set([2.4, reamerY + 0.4, 0.4], [0, 1, 0], 2.2, reamA);
    arrows[3].set([0, 0, 0], [0, 1, 0], 0, 0);

    // ---------------------------------------------------------------- camera
    const OV = { pos: [16, 3, 33], target: [0, -7.5, -1], fov: 38 };
    const RIGC = { pos: [8, 5.5, 13], target: [0, 1.6, -0.5], fov: 38 };
    const TUN = { pos: [6, -12.2, 12], target: [0.5, -14.2, -1], fov: 40 };
    const MIDC = { pos: [9, -4, 20], target: [0, -6, -1], fov: 38 };
    const TOPC = { pos: [6.5, 4.5, 10], target: [0, -0.8, -1], fov: 40 };
    const DES = { pos: [10, 7, 15], target: [2.5, -0.8, -2.5], fov: 40 };
    const UP = { pos: [3.4, -15.3, 1.4], target: [0, -6.5, -0.9], fov: 50 };
    const cam = kit.camKeys(t, [
      { t: 0, pos: [18, 6, 36], target: [0, -6.5, -1], fov: 38 },
      { t: S('rig') + 1.0, ...RIGC, move: 2.4 },
      { t: S('pull') + 0.8, pos: [9, 5, 15], target: [0, 2.0, -0.5], move: 1.6 },
      { t: S('pad') + 0.8, pos: [7, 6, 12.5], target: [0, 1.0, -0.8], move: 1.4 },
      { t: S('term1') + 0.6, ...RIGC, move: 1.2 },
      { t: S('thin') + 1.6, ...OV, move: 2.2 },
      { t: S('rods') + 0.6, pos: [7, 4.5, 12], target: [-1.2, 1.6, -1.5], move: 1.4 },
      { t: S('wander') + 0.8, pos: [12, -3, 30], target: [0.8, -7, -1], move: 1.8 },
      { t: S('steer') + 1.6, ...OV, move: 1.4 },
      { t: S('term2') + 0.5, pos: [6, -10.5, 13], target: [0, -13, -1], move: 1.8 },
      { t: S('wide') + 1.0, pos: [9, 2.5, 15], target: [0, -1.6, -1], move: 1.6 },
      { t: S('swap') + 1.0, ...TUN, move: 1.8 },
      { t: S('ream') + 1.6, ...MIDC, move: 1.6 },
      { t: S('fall') + 0.6, pos: [8, -11.5, 14], target: [1.5, -13.8, -1], move: 1.6 },
      { t: S('term3') + 0.4, ...OV, move: 1.6 },
      { t: S('weak') + 1.0, ...TOPC, move: 1.6 },
      { t: S('collar') + 1.2, pos: [6, 5.5, 9], target: [0, -1.0, -1], move: 1.0 },
      { t: S('clean') + 0.6, ...TOPC, move: 1.0 },
      { t: S('model') + 1.4, ...DES, move: 1.6 },
      { t: S('air') + 1.6, pos: [7.5, 0.6, 9.5], target: [6, -0.5, -2.2], move: 1.6 },
      { t: S('scan') + 0.8, pos: [12, 4, 22], target: [0, -4.5, -1.5], move: 1.6 },
      { t: S('compare') + 1.8, pos: [10, 6, 14], target: [3.5, -0.5, -2.5], move: 1.6 },
      { t: S('outro1') + 1.0, ...UP, move: 2.0 },
      { t: E('outro2') + 1.0, pos: [18, 6, 36], target: [0, -6.5, -1], move: 3.0 },
    ]);

    if (P) { const k = t > S('outro1') + 0.5 && t < E('outro2') ? 1.05 : 1.3; cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * k); cam.pos[1] += 0.8; }
    // ---------------------------------------------------------------- close-ups + labels
    let detail = null;
    const d1 = kit.window(t, S('pad') + 3.0, S('term1') + 0.1, 0.4, 0.35);
    const d2 = kit.window(t, S('steer') + 1.2, S('term2') + 0.1, 0.4, 0.35);
    const d3 = kit.window(t, S('ream') + 1.6, E('ream') + 0.2, 0.4, 0.35);
    const d4 = kit.window(t, S('compare') + 0.8, S('term5') + 0.1, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailPad(ramp(t, S('pad') + 3.0, E('pad'), 'linear')), p: d1, anchor: [0, 0.4, 2.4], tag: 'CROSS-SECTION' };
    if (d2 > 0) detail = { svg: detailPilot(ramp(t, S('steer') + 1.2, E('steer'), 'linear')), p: d2, anchor: [0, -6, 0], tag: 'PILOT HOLE' };
    if (d3 > 0) detail = { svg: detailReam(ramp(t, S('ream') + 1.6, E('ream'), 'linear')), p: d3, anchor: [0, reamerY + 1, 0], tag: 'REAMER' };
    if (d4 > 0) detail = { svg: detailScan(ramp(t, S('compare') + 0.8, E('compare'), 'linear')), p: d4, anchor: [6, 0, -2.5], tag: 'SCAN vs MODEL' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('UPPER LEVEL', [-8, 0.2, -1], S('hook') + 0.8, E('hook')),
      lab('LOWER TUNNEL', [-7, TT - 0.6, -1], S('hook') + 1.6, E('hook')),
      lab('RAISE BORER', [0, rigY + 5.0, 0], S('rig') + 0.8, E('rig')),
      lab('CROOKED HOLE', [0.6, -2.5, 0.4], S('tilt') + 1.4, S('pad')),
      lab('TIME-LAPSE', [-8, 3, -1], tPad1 + 0.3, tPad2 - 0.3),
      lab('DRILL STRING', [0.3, -3.5, 0.2], S('rods') + 0.6, E('rods')),
      lab('TARGET', [0, TT - 0.6, 0], S('miss'), S('steer') + 0.8),
      lab('TIME-LAPSE', [-8, 3, -1], S('wander') + 0.4, E('steer')),
      lab('BROKEN ROCK', [0, -downD + 1.6, 0], S('choke') + 0.8, E('choke')),
      lab('REAMER', [2.6, TB + 1.0, 0], S('swap') + 3.4, S('ream') + 0.4),
      lab('TIME-LAPSE', [-8, 3, -1], S('ream') + 1.6, E('term3')),
      lab('LOADER', [lx - 2.6, TB + 2.4, -1.2], S('fall') + 0.6, E('fall')),
      lab('CRACKED ROCK', [-2.6, -0.8, 0], S('weak') + 0.8, S('collar')),
      lab('BEFORE DRILLING', [-6, 3, -1], tCol1 + 0.3, tCol2 - 0.3),
      lab('DESIGN MODEL', [6, BLK.h + 0.4, -2.6], S('model') + 1.2, S('air') + 1.4),
      lab('CONCRETE IN THE AIR', [6, -0.6, -1.4], S('air') + 3.3, S('scan')),
      lab('POINT CLOUD', [-6, 0.3, -2], S('scan') + 1.6, E('scan')),
    ];
    return { camera: kit.drift(cam, t, 0.25), sky: ['#9cc9ec', '#e9f1f4'], shake, detail, labels, flash };
  }
  return { update };
}
