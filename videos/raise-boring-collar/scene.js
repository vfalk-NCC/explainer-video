// Raise boring, part 2: casting the collar ring over overbreak.
// Same cut-away block as part 1 (shaft at x = z = 0, upper floor at y = 0, tunnel at the bottom, rock cut open on z = 0,
// front half drawn as an x-ray outline). The top of the shaft has broken out into a rough crater (overbreak) that ends on a
// rock ledge at y = LEDGE. An inner steel form (4 sections) is lowered on chain hoists until its bottom flange lands on that
// ledge, the crater is filled in layers (rough pour) and the concrete ring is cast on top.
// Front halves of round parts below the floor are clipped away (clipIntersection: z > 0 and y < 0 removed).
export default function build({ THREE, kit, scene, renderer, T, orient }) {
  const { ramp, clamp, lerp, rand, mat } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- dimensions
  const X0 = -12, X1 = 12, BOT = -19, ZB = -8, ZF = -4, ZG = 5.5;
  const TT = -12.5, TB = -16, R = 1.6;
  const W = 3.8, LEDGE = -4.6, NS = 16, SH = -LEDGE / NS;              // crater block half-width, ledge, slices
  const RING0 = -0.6, RING1 = 0.3, RRO = 3.0;                          // ring bottom / top, outer radius
  const SEC = 1.23, FTOP = 0.35;                                       // form section height, form top when hung
  const FRO = R - 0.04, FRI = R - 0.15, SKIRT = R + 0.45;
  const BEAMY = 1.9;                                                   // underside of the steel beams

  renderer.localClippingEnabled = true;
  const clips = [new THREE.Plane(V(0, 0, -1), 0), new THREE.Plane(V(0, 1, 0), 0)];
  const clipped = (m) => { m.clippingPlanes = clips; m.clipIntersection = true; m.side = THREE.DoubleSide; return m; };

  // ---------------------------------------------------------------- lights + materials
  kit.lights({ sun: [-14, 30, 34], intensity: 2.5, extent: 16, shadowSize: 2048 });
  const tl = new THREE.PointLight(0xfff0d8, 30, 16, 1.6); tl.position.set(-3, -13.4, -1.0); scene.add(tl);
  const rockM = kit.surface(0x7d8088, 'rock', { scale: 0.25, bump: 2.0, roughness: 0.95 });
  const brokeM = kit.surface(0x74767c, 'rock', { scale: 0.35, bump: 2.4, roughness: 1, flatShading: true });
  const wallM = kit.surface(0x6f737b, 'rock', { scale: 0.32, bump: 1.4, roughness: 0.9 });
  const fillM = kit.surface(0xa9a59c, 'concrete', { roughness: 0.95, bump: 1.6 });
  const ringM = mat.concreteLight;
  const formM = clipped(mat.paint(0x4f6f8f, { roughness: 0.5 }));
  const formDark = clipped(mat.paint(0x2c3036, { roughness: 0.6 }));
  const rebarM = clipped(mat.paint(0x7a2e22, { roughness: 0.6 }));
  const plyM = clipped(mat.paint(0xc8a46a, { roughness: 0.8 }));
  const steelBeam = mat.paint(0x3b4650, { roughness: 0.45 });
  const yel = mat.paint(0xf2b630);
  const edgeM = new THREE.LineBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 0.45 });
  const glassFloor = new THREE.MeshStandardMaterial({ color: 0xbfd4d8, transparent: true, opacity: 0.16, depthWrite: false });

  // ---------------------------------------------------------------- rock
  const prof = (m, z0, z1) => { const p = kit.profile(m, z0, z1); scene.add(p); kit.solid(p, 'ground'); return p; };
  prof(rockM, ZB, ZF).set([[X0, BOT], [X1, BOT], [X1, 0], [X0, 0]]);
  prof(rockM, ZF, 0).set([[X0, BOT], [X1, BOT], [X1, TB], [X0, TB]]);
  prof(rockM, ZF, 0).set([[X0, TT], [-R, TT], [-R, LEDGE], [-W, LEDGE], [-W, 0], [X0, 0]]);
  prof(rockM, ZF, 0).set([[R, TT], [X1, TT], [X1, 0], [W, 0], [W, LEDGE], [R, LEDGE]]);
  // extrude a shape drawn in (x, -z) along +y from y0 with height h
  const ext = (sh, m, y0, h, solidName) => {
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 32 });
    const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.castShadow = o.receiveShadow = true;
    o.position.y = y0; o.scale.z = h; scene.add(o); if (solidName) kit.solid(o, solidName); return o;
  };
  const NA = 30;
  const arc = (rf) => Array.from({ length: NA }, (_, j) => { const a = Math.PI - j / (NA - 1) * Math.PI; const r = rf(j); return [r * Math.cos(a), r * Math.sin(a)]; });
  { // shaft wall below the crater
    const sh = new THREE.Shape(); sh.moveTo(R, 0); sh.lineTo(R, -ZF); sh.lineTo(-R, -ZF); sh.lineTo(-R, 0);
    arc(() => R).slice(1, -1).forEach(([x, y]) => sh.lineTo(x, y));
    ext(sh, wallM, TT, LEDGE - TT, 'ground');
  }
  // crater slices: rock block x[-W, W], z[ZF, 0] minus a rough half disc
  const rb = (y) => 2.3 + 1.05 * Math.pow(clamp((y - LEDGE) / -LEDGE), 0.8);
  const CR = [];                                                       // CR[i][j] crater radius at slice i, angle j
  for (let i = 0; i < NS; i++) {
    const y0 = LEDGE + i * SH, rr = Array.from({ length: NA }, (_, j) => rb(y0 + SH / 2) + (rand(i * 37 + j, 3) - 0.5) * 0.2 + 0.06 * Math.sin(j * 0.7 + i));
    CR.push(rr);
    const sh = new THREE.Shape(); sh.moveTo(W, 0); sh.lineTo(W, -ZF); sh.lineTo(-W, -ZF); sh.lineTo(-W, 0);
    arc(j => rr[j]).forEach(([x, y]) => sh.lineTo(x, y));
    ext(sh, brokeM, y0, SH, 'ground');
  }
  const craterR = (y, j) => { const i = clamp(Math.floor((y - LEDGE) / SH), 0, NS - 1); return CR[i][j]; };

  // tunnel lights + x-ray front half
  const XR = new THREE.Group(); scene.add(XR);
  const line = (pts) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p => V(...p))), edgeM); XR.add(l); return l; };
  line([[X0, 0, 0], [X0, 0, ZG], [X1, 0, ZG], [X1, 0, 0]]); line([[X0, BOT, 0], [X0, BOT, ZG], [X1, BOT, ZG], [X1, BOT, 0]]);
  line([[X0, 0, ZG], [X0, BOT, ZG]]); line([[X1, 0, ZG], [X1, BOT, ZG]]);
  line([[X0, TT, 0], [X0, TT, -ZF / 1.6], [X1, TT, -ZF / 1.6], [X1, TT, 0]]); line([[X0, TB, 0], [X0, TB, -ZF / 1.6], [X1, TB, -ZF / 1.6], [X1, TB, 0]]);
  const circ = (y, r) => line(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; }));
  circ(TT, R); circ(LEDGE, R); line([[R, LEDGE, 0], [R, TT, 0]]); line([[-R, LEDGE, 0], [-R, TT, 0]]);
  const gF = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ZG).rotateX(-Math.PI / 2), glassFloor); gF.position.set(0, -0.03, ZG / 2); XR.add(gF);

  // ---------------------------------------------------------------- design ring (ghost) + "as drawn" ring
  const halfAnn = (ri, ro) => { const sh = new THREE.Shape(); sh.absarc(0, 0, ro, 0, Math.PI, false); sh.lineTo(-ri, 0); sh.absarc(0, 0, ri, Math.PI, 0, true); sh.closePath(); return sh; };
  const fullAnn = (ri, ro) => { const sh = new THREE.Shape(); sh.absarc(0, 0, ro, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  const desEdge = new THREE.LineBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 1 });
  const DES = new THREE.Group(); scene.add(DES);
  for (const y of [RING0, RING1]) for (const r of [R, RRO]) { const pts = Array.from({ length: 65 }, (_, i) => { const a = i / 64 * Math.PI * 2; return V(r * Math.cos(a), y, r * Math.sin(a)); }); DES.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), desEdge)); }
  for (const a of [0, 1, 2, 3, 4, 5, 6, 7].map(k => k / 8 * Math.PI * 2)) for (const r of [R, RRO]) DES.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(r * Math.cos(a), RING0, r * Math.sin(a)), V(r * Math.cos(a), RING1, r * Math.sin(a))]), desEdge));
  const desFill = new THREE.Mesh(new THREE.ExtrudeGeometry(fullAnn(R, RRO), { depth: RING1 - RING0, bevelEnabled: false, curveSegments: 48 }), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, transparent: true, opacity: 0.3, depthWrite: false }));
  desFill.rotation.x = -Math.PI / 2; desFill.position.y = RING0; desFill.renderOrder = 3; DES.add(desFill);
  // the real ring: back half below the floor (capped cut faces), full lip above it
  const ringB = ext(halfAnn(R + 0.02, RRO), ringM, RING0, -RING0 - 0.03);
  ringB.position.z = 0.06;
  const ringL = ext(fullAnn(R + 0.02, RRO), ringM, -0.03, RING1 + 0.03);

  // ---------------------------------------------------------------- fill (rough pour) + plug + backfill
  // fill slices are offset half a slice from the rock slices, so no two caps share a height
  const FB = [LEDGE + 0.03, ...Array.from({ length: NS }, (_, k) => LEDGE + SH / 2 + k * SH)];   // fill slice bottoms
  const fillR = (k) => (j) => Math.min(CR[Math.max(0, k - 1)][j], CR[Math.min(NS - 1, k)][j]) - 0.05;
  const mkFill = (k, hole) => {
    const sh = new THREE.Shape(); const o = arc(fillR(k)); sh.moveTo(...o[0]); o.slice(1).forEach(p => sh.lineTo(...p));
    if (hole) arc(() => R).reverse().forEach(p => sh.lineTo(...p)); sh.closePath();
    const o2 = ext(sh, fillM, FB[k], SH); o2.position.z = 0.035; o2.y0 = FB[k]; o2.h = k === 0 ? SH / 2 - 0.03 : SH; return o2;
  };
  const fillSlices = FB.map((_, k) => mkFill(k, true));
  const plugSlices = FB.map((_, k) => mkFill(k, false));
  const plugShaft = (() => { const sh = new THREE.Shape(); const o = arc(() => R - 0.04); sh.moveTo(...o[0]); o.slice(1).forEach(p => sh.lineTo(...p)); sh.closePath(); const o2 = ext(sh, fillM, LEDGE - 3, 3); o2.position.z = 0.035; return o2; })();
  const setLevel = (slices, lv) => { const cap = LEDGE + Math.round((lv - LEDGE) / SH) * SH, level = Math.abs(lv - cap) < 0.03 ? cap + (lv < cap ? -0.03 : 0.03) : lv; slices.forEach((s) => { const h = clamp(level - s.y0, 0, s.h); s.visible = h > 0.004; s.position.y = s.y0; s.scale.z = Math.max(h, 0.001); }); };
  const backfill = (() => { const sh = new THREE.Shape(); const o = arc(j => CR[NS - 1][j] - 0.05); sh.moveTo(...o[0]); o.slice(1).forEach(p => sh.lineTo(...p)); arc(() => RRO + 0.03).reverse().forEach(p => sh.lineTo(...p)); sh.closePath(); return ext(sh, mat.gravel, RING0 + 0.07, -RING0 - 0.14); })();

  // ---------------------------------------------------------------- beams on trestles + chain hoists
  const RIGG = new THREE.Group(); scene.add(RIGG);
  for (const z of [-1.0, 1.0]) {
    RIGG.add(kit.box(10.6, 0.36, 0.3, steelBeam, [0, BEAMY + 0.18, z]));
    for (const x of [-5.1, 5.1]) RIGG.add(kit.box(0.22, BEAMY - 0.08, 0.22, yel, [x, BEAMY / 2 + 0.04, z]), kit.box(0.9, 0.08, 0.9, steelBeam, [x, 0.04, z]));
  }
  const LUGS = [[-1.18, -1.0], [1.18, -1.0], [-1.18, 1.0], [1.18, 1.0]];
  const hoists = LUGS.map(([x, z]) => { const h = kit.box(0.3, 0.42, 0.26, yel, [x, BEAMY - 0.24, z]); RIGG.add(h); return h; });
  const chains = kit.particles(8, { geometry: new THREE.CylinderGeometry(0.025, 0.025, 1, 6), material: mat.paint(0x1f2328) }); scene.add(chains);
  const between = (m, i, a, b) => { const A = V(...a), B = V(...b), L = A.distanceTo(B); m.setMatrixAt(i, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()), V(1, Math.max(L, 1e-3), 1))); };

  // ---------------------------------------------------------------- inner form: 4 sections (index 0 = bottom, with the flange)
  const secGeo = new THREE.ExtrudeGeometry(fullAnn(FRI, FRO), { depth: SEC - 0.02, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2);
  const flangeGeo = new THREE.ExtrudeGeometry(fullAnn(FRI - 0.14, FRI - 0.02), { depth: 0.07, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2);
  const skirtGeo = new THREE.ExtrudeGeometry(fullAnn(FRO + 0.02, SKIRT), { depth: 0.08, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2);
  const sections = [0, 1, 2, 3].map(k => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Mesh(secGeo, formM); body.position.y = 0.01; body.castShadow = true; g.add(body);
    for (const y of [0.06, SEC - 0.13]) { const f = new THREE.Mesh(flangeGeo, formDark); f.position.y = y; g.add(f); }
    if (k === 0) { const s = new THREE.Mesh(skirtGeo, formDark); s.position.y = 0.0; g.add(s); }
    for (const [x, z] of LUGS) { const l = kit.box(0.12, 0.16, 0.12, formDark, [x * 0.86, SEC + 0.06, z * 0.86]); l.material = formDark; g.add(l); }
    return g;
  });
  const PILE = [0, 0, -6.0];
  const seal = new THREE.Mesh(new THREE.ExtrudeGeometry(fullAnn(FRO + 0.03, SKIRT + 0.06), { depth: 0.12, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2), clipped(mat.paint(0xff8a1a, { roughness: 0.9 })));
  scene.add(seal);
  const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), mat.paint(0x1f2328)); scene.add(hook);
  // braces inside the form
  const braces = new THREE.Group(); scene.add(braces);
  for (const y of [-1.4, -2.7, -3.9]) for (const rot of [0, Math.PI / 2]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2 * FRI - 0.3, 10).rotateZ(Math.PI / 2), clipped(mat.paint(0xe0453a, { roughness: 0.5 }))); b.position.y = y; b.rotation.y = rot; braces.add(b);
  }
  // rebar + dowels + outer form
  const REBAR = new THREE.Group(); scene.add(REBAR);
  for (const r of [2.0, 2.5, 2.85]) for (const y of [-0.42, -0.1, 0.18]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 6, 64).rotateX(Math.PI / 2), rebarM); t.position.y = y; REBAR.add(t); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; for (const r of [2.0, 2.85]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), rebarM); v.position.set(r * Math.cos(a), -0.15, r * Math.sin(a)); REBAR.add(v); } }
  const DOWELS = new THREE.Group(); scene.add(DOWELS);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; for (const r of [2.25, 2.7]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), rebarM); v.position.set(r * Math.cos(a), RING0 + 0.1, r * Math.sin(a)); DOWELS.add(v); } }
  const outerForm = new THREE.Mesh(new THREE.ExtrudeGeometry(fullAnn(RRO + 0.04, RRO + 0.12), { depth: RING1 - RING0 + 0.15, bevelEnabled: false, curveSegments: 64 }).rotateX(-Math.PI / 2), plyM);
  scene.add(outerForm);

  // ---------------------------------------------------------------- concrete pump hose + particles
  const hosePts = [V(-9, 6, -6), V(-6, 5.5, -4), V(-3.2, 3.2, -2.2), V(-2.45, 1.4, -1.6)];
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hosePts), 40, 0.09, 8), mat.paint(0x2c3036, { roughness: 0.7 })); hose.castShadow = true; scene.add(hose);
  const HOSE_END = [-2.45, 1.3, -1.6];
  const drops = kit.particles(320, { geometry: new THREE.SphereGeometry(0.07, 6, 4), material: fillM }); scene.add(drops);
  const arrows = Array.from({ length: 6 }, () => { const a = kit.arrow(0xe0453a, 0.1); scene.add(a); return a; });

  // ---------------------------------------------------------------- point cloud
  const PTS = [];
  for (let i = 0; PTS.length < 1600 && i < 6000; i++) {
    const x = lerp(X0 + 0.3, X1 - 0.3, rand(i, 41)), z = lerp(ZB + 0.3, -0.1, rand(i, 42));
    if (Math.hypot(x, z) < 3.5) continue;
    PTS.push({ p: [x, 0.05, z], bad: false });
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) for (let k = 0; k < 3; k++) {
    const a = Math.PI + j / (NA - 1) * Math.PI, r = CR[i][j] - 0.05, y = LEDGE + (i + (k + 0.5) / 3) * SH;
    PTS.push({ p: [r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.05)], bad: true });
  }
  for (let i = 0; i < 900; i++) { const a = Math.PI + rand(i, 7) * Math.PI, r = R + rand(i, 8) * (2.3 - R); PTS.push({ p: [r * Math.cos(a), LEDGE + 0.04, r * Math.sin(a)], bad: false, ledge: true }); }
  const ptGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);
  const mk = (c) => { const m = kit.particles(PTS.length + 800, { geometry: ptGeo, material: new THREE.MeshBasicMaterial({ color: c }) }); scene.add(m); return m; };
  const ptBase = mk(0x34485e), ptRed = mk(0xe0453a), ptGreen = mk(0x3ccf7a);
  const RINGPTS = Array.from({ length: 800 }, (_, i) => { const a = rand(i, 9) * Math.PI * 2, r = lerp(R + 0.05, RRO - 0.05, rand(i, 10)); return [r * Math.cos(a), RING1 + 0.04, r * Math.sin(a)]; });

  // ---------------------------------------------------------------- 2D close-ups
  const detailScan = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <path d="M0 150 H230 C260 300, 300 380, 330 560 H420 V700 H0 Z" fill="#7d8088"/><path d="M1000 150 H770 C740 300, 700 380, 670 560 H580 V700 H1000 Z" fill="#7d8088"/>
    <path d="M330 150 V700 M670 150 V700" stroke="#35e0c0" stroke-width="6" stroke-dasharray="18 12"/>
    <path d="M230 150 C260 300, 300 380, 330 560 L330 150 Z M770 150 C740 300, 700 380, 670 560 L670 150 Z" fill="#e0453a" opacity="${(0.55 * clamp(p * 2)).toFixed(3)}"/>
    <rect x="130" y="${150 - 70}" width="200" height="70" fill="#dfe3e6" stroke="#35e0c0" stroke-width="5" ${kit.fade(p * 3 - 1)}/><rect x="670" y="${150 - 70}" width="200" height="70" fill="#dfe3e6" stroke="#35e0c0" stroke-width="5" ${kit.fade(p * 3 - 1)}/>
    <g ${kit.fade(p * 3 - 0.3)}><text x="500" y="250" text-anchor="middle" font-size="30" font-weight="900" fill="#2b2b2b">DESIGN LINE</text><text x="500" y="290" text-anchor="middle" font-size="24" font-weight="700" fill="#6d685c">where the rock should be</text></g>
    <g ${kit.fade(p * 3 - 1)}><text x="500" y="420" text-anchor="middle" font-size="30" font-weight="900" fill="#e0453a">MISSING ROCK</text><text x="500" y="460" text-anchor="middle" font-size="24" font-weight="700" fill="#6d685c">the ring would hang in the air</text></g>`);
  const detailLand = (p) => {
    const y = lerp(220, 470, clamp(p * 1.6)), sealA = clamp(p * 3 - 2);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <path d="M0 520 H560 V700 H0 Z" fill="#7d8088"/><path d="M560 0 H1000 V700 H560 Z" fill="#7d8088" opacity=".001"/>
    <path d="M760 0 C720 160, 700 360, 690 520 H560 V700 H1000 V0 Z" fill="#74767c"/>
    <rect x="${470}" y="${y - 400}" width="40" height="400" fill="#4f6f8f"/><rect x="470" y="${y - 12}" width="190" height="24" fill="#2c3036"/>
    <rect x="510" y="${y + 12}" width="160" height="${Math.max(0, 508 - y - 12)}" fill="#ff8a1a" opacity="${sealA.toFixed(3)}"/>
    <path d="M400 0 V${y - 400}" stroke="#2b2b2b" stroke-width="4" stroke-dasharray="${p > 0.62 ? '10 8' : '0'}"/>
    <g ${kit.fade(p * 3 - 0.2)}><text x="40" y="120" font-size="30" font-weight="900" fill="#2b2b2b">INNER FORM</text><text x="40" y="158" font-size="22" font-weight="700" fill="#6d685c">lowered on chains</text></g>
    <g ${kit.fade(p * 3 - 1.2)}><text x="40" y="620" font-size="30" font-weight="900" fill="#ffffff">ROCK LEDGE</text></g>
    <g ${kit.fade(p * 3 - 1.6)}><text x="700" y="620" font-size="28" font-weight="900" fill="#ffffff">FLANGE LANDS</text></g>
    <g ${kit.fade(sealA * 2)}><text x="40" y="400" font-size="30" font-weight="900" fill="#c2620b">SEAL</text><text x="40" y="436" font-size="22" font-weight="700" fill="#6d685c">closes the last gap</text></g>`);
  };
  const detailPress = (p) => {
    const lv = clamp(p * 1.4);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <rect x="300" y="60" width="40" height="600" fill="#4f6f8f"/>
    <rect x="340" y="${660 - 600 * lv}" width="420" height="${600 * lv}" fill="#a9a59c"/>
    ${[0, 1, 2, 3].map(k => `<path d="M340 ${660 - 150 * k} H760" stroke="#6d685c" stroke-width="4" stroke-dasharray="14 10" ${kit.fade(p * 3 - 1 - k * 0.2)}/>`).join('')}
    ${[150, 300, 450, 600].map((d, k) => `<path d="M${330 + 40 + d * 0.5} ${60 + d - 30} H350" stroke="#e0453a" stroke-width="10" ${kit.fade(1.2 - p * 2)}/><path d="M346 ${60 + d - 30} l20 -14 v28z" fill="#e0453a" ${kit.fade(1.2 - p * 2)}/>`).join('')}
    <g ${kit.fade(1.2 - p * 2)}><text x="560" y="120" font-size="30" font-weight="900" fill="#e0453a">ALL AT ONCE</text><text x="560" y="158" font-size="22" font-weight="700" fill="#6d685c">pressure grows with depth</text></g>
    <g ${kit.fade(p * 3 - 1.2)}><text x="790" y="420" font-size="30" font-weight="900" fill="#2b2b2b">LAYERS</text><text x="790" y="456" font-size="22" font-weight="700" fill="#6d685c">each one stiffens</text><text x="790" y="486" font-size="22" font-weight="700" fill="#6d685c">before the next</text></g>
    <text x="40" y="380" font-size="26" font-weight="900" fill="#4f6f8f">FORM</text>`);
  };
  const detailRing = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <path d="M0 0 H120 C170 200, 220 420, 240 640 H0 Z M1000 0 H880 C830 200, 780 420, 760 640 H1000 Z" fill="#7d8088"/><rect x="0" y="640" width="1000" height="60" fill="#7d8088"/>
    <rect x="330" y="0" width="340" height="700" fill="#f7f5ef"/>
    <path d="M120 200 C170 200, 220 420, 240 640 H330 V200 Z M880 200 C830 200, 780 420, 760 640 H670 V200 Z" fill="#a9a59c"/>
    <rect x="90" y="${200 - 110 * clamp(p * 2 - 0.4)}" width="240" height="${110 * clamp(p * 2 - 0.4)}" fill="#e6e1d5"/><rect x="670" y="${200 - 110 * clamp(p * 2 - 0.4)}" width="240" height="${110 * clamp(p * 2 - 0.4)}" fill="#e6e1d5"/>
    ${[160, 240, 760, 840].map(x => `<path d="M${x} 250 V${150}" stroke="#7a2e22" stroke-width="8" ${kit.fade(p * 4)}/>`).join('')}
    <g ${kit.fade(p * 3)}><text x="500" y="140" text-anchor="middle" font-size="28" font-weight="900" fill="#2b2b2b">RING</text><text x="500" y="320" text-anchor="middle" font-size="28" font-weight="900" fill="#2b2b2b">ROUGH POUR</text><text x="500" y="356" text-anchor="middle" font-size="22" font-weight="700" fill="#6d685c">fills the overbreak</text>
    <text x="500" y="500" text-anchor="middle" font-size="28" font-weight="900" fill="#2b2b2b">DOWELS</text><text x="500" y="536" text-anchor="middle" font-size="22" font-weight="700" fill="#6d685c">tie ring and fill together</text></g>
    <text x="500" y="680" text-anchor="middle" font-size="24" font-weight="900" fill="#ffffff">SOUND ROCK</text>`);

  // ---------------------------------------------------------------- time plan
  const tRig = S('form') + 0.25;                         // flash: beams + first section in place
  const tOut = E('strip') - 0.5;                         // flash: beams gone
  const flashAt = (t, a) => kit.window(t, a - 0.22, a + 0.22, 0.2, 0.22);
  // form: sections hung and lowered (number of sections, bottom height)
  const LOWERS = () => [
    [tRig + 0.5, E('form')],                             // 1 section: lowered so its top sits at FTOP
    [S('sections') + 2.0, E('sections') - 0.2],          // 2
    [S('lower') + 1.4, S('lower') + 2.6],                // 3
    [S('lower') + 3.6, E('lower') + 0.4],                // 4: lands on the ledge
  ];
  const ARRIVE = [null, [S('sections') + 0.2, S('sections') + 1.9], [S('lower') + 0.2, S('lower') + 1.3], [S('lower') + 2.6, S('lower') + 3.5]];
  const formState = (t) => {
    if (t < tRig) return { n: 0, bottom: FTOP, arriving: -1, k: 0 };
    let n = 1, bottom = FTOP + SEC - SEC * ramp(t, ...LOWERS()[0]);
    for (let s = 1; s < 4; s++) {
      if (t < ARRIVE[s][0]) break;
      if (t < ARRIVE[s][1]) return { n, bottom, arriving: s, k: (t - ARRIVE[s][0]) / (ARRIVE[s][1] - ARRIVE[s][0]) };
      n = s + 1; bottom = FTOP - s * SEC - SEC * ramp(t, ...LOWERS()[s]);
    }
    return { n, bottom, arriving: -1, k: 0 };
  };

  function update(t) {
    let shake = 0;
    const flash = Math.max(flashAt(t, tRig), flashAt(t, tOut)) * 0.95;
    const rigOn = t >= tRig && t < tOut;
    const done = t >= tOut;

    // ---------- ch1: ring as drawn, concrete runs away
    const asDrawn = t < S('fillall') ? ramp(t, S('asdrawn') + 0.6, S('asdrawn') + 2.0) : 1 - ramp(t, S('fillall'), S('fillall') + 0.5);
    const runs = kit.window(t, S('runs') + 0.2, S('term1') + 0.3, 0.4, 0.5);
    shake += 0.35 * kit.window(t, S('runs') + 0.6, E('runs'), 0.1, 0.4);
    // ---------- ch2: plug
    const plug = t < S('form') ? ramp(t, S('fillall') + 2.0, E('fillall'), 'linear') : 1 - ramp(t, S('form') - 0.2, tRig);
    // ---------- form
    const fs = formState(t);
    // ---------- ch3 leak, ch4 crush + layers
    const leak = kit.window(t, S('leak') + 0.2, S('lower') + 0.3, 0.4, 0.4);
    shake += 0.3 * kit.window(t, S('leak') + 0.8, E('leak'), 0.1, 0.4);
    const sealK = ramp(t, S('seal') + 1.0, S('seal') + 2.4);
    const rushUp = t < S('layers') ? ramp(t, S('crush') - 1.0, S('crush') + 1.6) : 1 - ramp(t, S('layers'), S('layers') + 0.6);
    const crush = t < S('layers') ? ramp(t, S('crush') + 1.0, S('crush') + 2.2, 'in') : 1 - ramp(t, S('layers'), S('layers') + 0.6);
    shake += 0.4 * kit.window(t, S('crush') + 1.4, E('crush') + 0.2, 0.1, 0.4);
    const bracesK = ramp(t, S('layers') + 0.8, S('layers') + 1.8);
    const L4 = [[S('layers') + 2.0, S('layers') + 3.2], [S('layers') + 3.8, E('layers')], [S('rise') + 0.2, S('rise') + 1.6], [S('rise') + 2.2, E('rise') - 0.2]];
    const layers = L4.reduce((a, [p, q]) => a + ramp(t, p, q, 'linear'), 0) / 4;
    const fillTop = t < S('layers') ? lerp(LEDGE, -1.6, rushUp) : lerp(LEDGE, RING0, layers);
    const pouringRough = (t > S('crush') - 1.0 && t < S('crush') + 1.6) || L4.some(([p, q]) => t > p && t < q);
    // ---------- ch5 ring
    const rebarK = ramp(t, S('rebar') + 0.4, S('rebar') + 2.2);
    const outerK = t < S('strip') ? ramp(t, S('pour') + 0.1, S('pour') + 0.9) : 1 - ramp(t, S('strip') + 0.6, S('strip') + 1.6);
    const ringK = ramp(t, S('pour') + 1.0, E('pour'));
    const formLift = ramp(t, S('strip') + 1.4, tOut - 0.2, 'in');

    // ---------- design ring + ring
    DES.visible = t > S('hook') + 1.0 && t < S('rebar') + 0.5 && !(asDrawn > 0.98);
    const rk = t < S('fillall') + 0.6 ? asDrawn : ringK;
    const ringDrop = t < S('fillall') + 0.6 ? 0.25 * ramp(t, S('runs') + 0.8, E('runs')) * (1 - ramp(t, S('fillall'), S('fillall') + 0.5)) : 0;
    ringB.visible = rk > 0.01; ringB.position.y = RING0 - ringDrop; ringB.scale.z = Math.max(0.01, (-RING0 - 0.03) * clamp(rk * 1.6));
    ringL.visible = rk > 0.63; ringL.position.y = -0.03 - ringDrop; ringL.scale.z = Math.max(0.01, (RING1 + 0.03) * clamp((rk - 0.62) / 0.38));

    // ---------- fill + plug
    setLevel(fillSlices, t < S('leak') ? LEDGE : (t < S('allatonce') ? LEDGE : fillTop));
    setLevel(plugSlices, lerp(LEDGE, -1.2, clamp(plug * 1.6 - 0.6)));
    plugShaft.visible = plug > 0.01; plugShaft.scale.z = 3 * clamp(plug * 1.6); plugShaft.position.y = LEDGE - 0.03 - 3 * clamp(plug * 1.6);
    backfill.visible = t > S('strip') + 1.8;

    // ---------- rigging
    RIGG.visible = rigOn;
    const nOn = rigOn ? fs.n : 0;
    sections.forEach((g, k) => {
      g.visible = false;
      g.scale.set(1, 1, 1);
      if (rigOn && k < nOn) { g.visible = true; g.position.set(0, fs.bottom + k * SEC + formLift * 9, 0); }
      else if (rigOn && k === fs.arriving) {
        const kk = kit.ease.inOut(clamp(fs.k)), a = V(PILE[0], PILE[1] + (3 - k) * SEC, PILE[2]), b = V(0, fs.bottom + k * SEC, 0);
        const c = a.clone().lerp(b, kk); c.y += Math.sin(kk * Math.PI) * 1.0 + 0.0; g.visible = true; g.position.copy(c);
      } else if (rigOn && k > 0 && t < S('lower') + 4) { g.visible = true; g.position.set(PILE[0], PILE[1] + (3 - k) * SEC, PILE[2]); }
      if (k < 3 && crush > 0) g.scale.set(1 - 0.16 * crush, 1, 1 - 0.05 * crush);
    });
    // crane hook to an arriving section
    hook.visible = fs.arriving > 0 && rigOn;
    if (hook.visible) { const s = sections[fs.arriving].position; hook.position.set(s.x, s.y + SEC + 4, s.z); hook.scale.y = 8; }
    // chains from hoists to the top section's lugs
    chains.begin();
    if (rigOn && nOn > 0) {
      const top = fs.bottom + nOn * SEC + formLift * 9 + 0.12;
      const slack = sealK * 0.35;
      LUGS.forEach(([x, z], i) => {
        const a = [x, BEAMY - 0.46, z], b = [x * 0.86, top, z * 0.86], m = [(a[0] + b[0]) / 2 + slack * 0.6 * Math.sign(x), (a[1] + b[1]) / 2 - slack * 0.2, (a[2] + b[2]) / 2];
        if (top < a[1] - 0.05) { chains.push(0, 0, 0, 1); chains.push(0, 0, 0, 1); between(chains, i * 2, a, m); between(chains, i * 2 + 1, m, b); }
      });
    }
    chains.end();
    seal.visible = rigOn && sealK > 0.01; seal.position.y = LEDGE + 0.005; seal.scale.y = Math.max(0.01, sealK);
    braces.visible = rigOn && bracesK > 0.01 && ringK < 0.95; braces.scale.set(bracesK, 1, bracesK); braces.position.y = formLift * 9;
    REBAR.visible = rebarK > 0.01 && ringK < 0.6; REBAR.scale.set(1, rebarK, 1); REBAR.position.y = (1 - rebarK) * -0.2;
    DOWELS.visible = t > S('rise') + 2.0 && ringK < 0.4;
    outerForm.visible = outerK > 0.01; outerForm.position.y = RING0 + (1 - outerK) * 3;

    // ---------- concrete particles: runaway (ch1), plug pour (ch2), leak (ch3), rough pour, ring pour
    drops.begin();
    const stream = (n, y1, a) => { for (let i = 0; i < n; i++) { const u = kit.fract(t * 1.3 + rand(i, 1)); drops.push(HOSE_END[0] + (rand(i, 2) - 0.5) * 0.15, lerp(HOSE_END[1], y1, u * u), HOSE_END[2] + (rand(i, 3) - 0.5) * 0.15, a); } };
    const hoseOn = (plug > 0 && plug < 1) || leak > 0.1 || pouringRough || (ringK > 0 && ringK < 1);
    hose.visible = hoseOn || (t > S('fillall') && t < E('pour') && t < tOut);
    if (runs > 0) for (let i = 0; i < 200; i++) {   // from under the ring, down the crater and the shaft
      const u = kit.fract(t * 0.7 + rand(i, 4)), a = Math.PI + rand(i, 5) * Math.PI, r0 = lerp(2.2, 2.9, rand(i, 6));
      const y = lerp(RING0 - 0.1, TT - 0.5, u * u), r = y > LEDGE ? lerp(r0, R - 0.3, clamp((RING0 - y) / (RING0 - LEDGE))) : (R - 0.3) * rand(i, 7);
      drops.push(r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.05), runs);
    }
    if (plug > 0 && plug < 1) stream(60, lerp(LEDGE - 3, -1.2, plug), 1);
    if (leak > 0.1) {
      stream(60, fs.bottom, leak);
      for (let i = 0; i < 160; i++) { const u = kit.fract(t * 0.8 + rand(i, 8)), a = Math.PI + rand(i, 9) * Math.PI;
        const y = lerp(fs.bottom - 0.1, TT - 0.5, u * u), r = y > LEDGE ? lerp(2.0, R - 0.3, clamp((fs.bottom - y) / (fs.bottom - LEDGE))) : (R - 0.3) * rand(i, 10);
        drops.push(r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.05), leak); }
    }
    if (pouringRough) stream(60, fillTop, 1);
    if (ringK > 0.02 && ringK < 0.98) stream(50, RING0 + ringK * (RING1 - RING0), 1);
    drops.end();

    // ---------- arrows: concrete pressure on the form
    arrows.forEach((ar, i) => { const s = i % 2 ? 1 : -1, y = -1.8 - Math.floor(i / 2) * 0.9; ar.set([s * 2.6, y, 0.25], [-s, 0, 0], 0.9, kit.window(t, S('crush') + 0.4, S('layers') + 0.2, 0.4, 0.3)); });

    // ---------- point cloud: red crater at the start, green at the end
    const scanA = t > S('scanred') + 0.2 && t < S('asdrawn') + 0.4;
    const scanR = lerp(0, 16, ramp(t, S('scanred') + 0.2, S('scanred') + 2.4, 'linear'));
    const endA = t > S('outro1') + 0.1;
    const endR = lerp(0, 16, ramp(t, S('outro1') + 0.1, E('outro1'), 'linear'));
    ptBase.begin(); ptRed.begin(); ptGreen.begin();
    if (scanA) for (const q of PTS) { if (q.ledge) continue; const d = Math.hypot(q.p[0] + 4, q.p[2] + 5); if (d > scanR) continue; (q.bad ? (ramp(t, S('scanred') + 2.0, S('scanred') + 3.0) > 0.5 ? ptRed : ptBase) : ptBase).push(...q.p, 1); }
    if (endA) { for (const q of PTS) { if (q.bad || q.ledge) continue; if (Math.hypot(q.p[0] + 4, q.p[2] + 5) < endR) ptGreen.push(...q.p, 1); }
      RINGPTS.forEach(p => { if (Math.hypot(p[0] + 4, p[2] + 5) < endR) ptGreen.push(...p, 1); }); }
    ptBase.end(); ptRed.end(); ptGreen.end();

    // ---------------------------------------------------------------- camera
    const START = { pos: [18, 6, 36], target: [0, -6.5, -1], fov: 38 };
    const TOP = { pos: [8, 4, 14], target: [0, -1.6, -1.5], fov: 38 };
    const CUT = { pos: [3.5, 0.5, 13], target: [0, -2.4, -1.5], fov: 38 };
    const SHAFT = { pos: [7, -2, 19], target: [0, -6, -1.5], fov: 38 };
    const RIGC = { pos: [11, 6, 17], target: [0, -0.6, -2], fov: 38 };
    const cam = kit.camKeys(t, [
      { t: 0, ...START },
      { t: S('scanred') + 2.0, ...TOP, move: 3.0 },
      { t: S('runs') + 0.6, ...SHAFT, move: 1.6 },
      { t: S('fillall') + 0.8, ...CUT, move: 1.6 },
      { t: S('form') + 1.2, ...RIGC, move: 1.4 },
      { t: S('sections') + 2.4, pos: [9, 3, 15], target: [0, -1.2, -1.5], move: 1.6 },
      { t: S('depth') + 0.8, ...CUT, move: 1.6 },
      { t: S('leak') + 0.6, ...SHAFT, move: 1.4 },
      { t: S('lower') + 1.0, pos: [6, 1.5, 15], target: [0, -2.4, -1.5], move: 1.6 },
      { t: S('seal') + 0.6, pos: [3.5, -2.6, 9.5], target: [0, -4.2, -1.5], move: 1.6 },
      { t: S('allatonce') + 0.6, ...CUT, move: 1.6 },
      { t: S('layers') + 1.4, pos: [5, 1, 13], target: [0, -2.2, -1.5], move: 1.6 },
      { t: S('rebar') + 0.8, pos: [7, 5, 10], target: [0, -0.4, -1.5], move: 1.6 },
      { t: S('strip') + 1.0, ...RIGC, move: 1.6 },
      { t: S('term5') + 0.4, ...TOP, move: 1.6 },
      { t: S('outro2') + 1.0, pos: [12, 5, 22], target: [0, -2.5, -1.5], move: 2.0 },
      { t: E('outro2') + 1.5, ...START, move: 2.6 },
    ]);
    if (P) { cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.3); cam.pos[1] += 0.8; }

    // ---------------------------------------------------------------- close-ups + labels
    let detail = null;
    const d1 = kit.window(t, S('scanred') + 3.0, E('asdrawn'), 0.4, 0.35);
    const d2 = kit.window(t, S('lower') + 2.6, S('term3') + 0.1, 0.4, 0.35);
    const d3 = kit.window(t, S('crush') + 0.6, E('layers'), 0.4, 0.35);
    const d4 = kit.window(t, S('rebar') + 0.6, E('rebar') + 0.4, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailScan(ramp(t, S('scanred') + 3.0, E('asdrawn'), 'linear')), p: d1, anchor: [-2.8, -1.2, 0], tag: 'SCAN vs DESIGN' };
    if (d2 > 0) detail = { svg: detailLand(ramp(t, S('lower') + 2.6, E('seal'), 'linear')), p: d2, anchor: [-1.9, LEDGE, 0], tag: 'FORM BOTTOM' };
    if (d3 > 0) detail = { svg: detailPress(ramp(t, S('crush') + 0.6, E('layers'), 'linear')), p: d3, anchor: [-2.2, -2.4, 0], tag: 'CROSS-SECTION' };
    if (d4 > 0) detail = { svg: detailRing(ramp(t, S('rebar') + 0.6, E('rebar'), 'linear')), p: d4, anchor: [2.5, -0.4, 0], tag: 'CROSS-SECTION' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('DESIGN RING', [2.4, RING1 + 0.6, -1.5], S('hook') + 1.2, E('hook')),
      lab('OVERBREAK', [-2.9, -2.0, 0], S('scanred') + 2.6, S('asdrawn')),
      lab('CONCRETE IN THE AIR', [2.4, RING0 - 0.4, 0.2], S('asdrawn') + 1.6, S('runs') + 0.4),
      lab('PLUGGED SHAFT', [0, -5.5, 0], E('fillall') - 1.4, S('form')),
      lab('STEEL BEAMS', [4.2, BEAMY + 0.7, -1], S('form') + 1.0, S('sections')),
      lab('INNER FORM', [-1.2, fs.bottom + 0.8, 0.3], S('sections') + 0.6, E('sections')),
      lab('DRAWING DEPTH', [-2.2, fs.bottom, 0.3], S('depth') + 1.0, S('leak') + 0.4),
      lab('LEAK', [1.6, -3.6, 0.2], S('leak') + 0.8, E('leak')),
      lab('ROCK LEDGE', [2.3, LEDGE - 0.2, 0.2], S('lower') + 1.0, S('seal')),
      lab('SEAL', [2.2, LEDGE + 0.2, 0.2], S('seal') + 1.4, E('seal')),
      lab('BRACES', [0, -1.0, 0.2], S('layers') + 1.2, S('layers') + 3.2),
      lab('TIME-LAPSE', [-7, 3, -1], S('layers') + 2.0, E('rise')),
      lab('ROUGH POUR', [-2.6, -2.6, 0.2], S('rise') + 1.0, S('term4')),
      lab('DOWELS', [2.5, 0.2, 0.2], S('rebar') + 0.2, S('rebar') + 2.0),
      lab('OUTER FORM', [3.2, 0.9, -1.5], S('pour') + 0.6, E('pour')),
      lab('ROUGH POUR', [-2.6, -2.6, 0.2], S('outro2') + 1.4, E('outro2')),
      lab('RING', [2.4, 0.8, -1.5], S('outro2') + 1.4, E('outro2')),
    ];
    return { camera: kit.drift(cam, t, 0.25), sky: ['#9cc9ec', '#e9f1f4'], shake, detail, labels, flash };
  }
  return { update };
}
