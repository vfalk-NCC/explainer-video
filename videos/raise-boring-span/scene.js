// Raise boring, alternative: bridge the overbreak instead of filling it.
// Same block and the same broken-out crater as raise-boring-collar. A wide collar bears on sound rock beyond the crater,
// cast on a stay-in-place steel deck carried by steel beams, tied down with grouted rock anchors. The crater walls are
// scaled, bolted and sprayed. Front halves of round parts below the floor are clipped away (z > 0 and y < 0).
export default function build({ THREE, kit, scene, renderer, T, orient }) {
  const { ramp, clamp, lerp, rand, mat } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- dimensions (same block as part 2)
  const X0 = -12, X1 = 12, BOT = -19, ZB = -8, ZF = -4, ZG = 5.5;
  const TT = -12.5, TB = -16, R = 1.6;
  const W = 3.8, LEDGE = -4.6, NS = 16, SH = -LEDGE / NS;
  const RC = 5.0, HC = 0.8;                                            // spanning collar outer radius, height
  const RN = 3.75;                                                     // naive ring: just reaches the rim
  const RD = 3.9;                                                      // deck outer radius
  const RA = 4.45;                                                     // anchor circle

  renderer.localClippingEnabled = true;
  const clips = [new THREE.Plane(V(0, 0, -1), 0), new THREE.Plane(V(0, 1, 0), 0)];
  const clipped = (m) => { m.clippingPlanes = clips; m.clipIntersection = true; m.side = THREE.DoubleSide; return m; };

  kit.lights({ sun: [-14, 30, 34], intensity: 2.5, extent: 16, shadowSize: 2048 });
  const tl = new THREE.PointLight(0xfff0d8, 30, 16, 1.6); tl.position.set(-3, -13.4, -1.0); scene.add(tl);
  const rockM = kit.surface(0x7d8088, 'rock', { scale: 0.25, bump: 2.0, roughness: 0.95 });
  const brokeM = kit.surface(0x74767c, 'rock', { scale: 0.35, bump: 2.4, roughness: 1, flatShading: true });
  const wallM = kit.surface(0x6f737b, 'rock', { scale: 0.32, bump: 1.4, roughness: 0.9 });
  const collarM = mat.concreteLight;
  const steelBeam = clipped(mat.paint(0x3b4650, { roughness: 0.45 }));
  const deckM = clipped(mat.paint(0x8e9aa4, { roughness: 0.4, metalness: 0.3 }));
  const plyM = clipped(mat.paint(0xc8a46a, { roughness: 0.8 }));
  const wetM = clipped(mat.paint(0x9a968d, { roughness: 0.95 }));
  const rebarM = mat.paint(0x7a2e22, { roughness: 0.6 });
  const boltM = mat.paint(0x5d6873, { roughness: 0.4 });
  const edgeM = new THREE.LineBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 0.45 });
  const glassFloor = new THREE.MeshStandardMaterial({ color: 0xbfd4d8, transparent: true, opacity: 0.16, depthWrite: false });

  // ---------------------------------------------------------------- rock + crater (identical to part 2)
  const prof = (m, z0, z1) => { const p = kit.profile(m, z0, z1); scene.add(p); kit.solid(p, 'ground'); return p; };
  prof(rockM, ZB, ZF).set([[X0, BOT], [X1, BOT], [X1, 0], [X0, 0]]);
  prof(rockM, ZF, 0).set([[X0, BOT], [X1, BOT], [X1, TB], [X0, TB]]);
  prof(rockM, ZF, 0).set([[X0, TT], [-R, TT], [-R, LEDGE], [-W, LEDGE], [-W, 0], [X0, 0]]);
  prof(rockM, ZF, 0).set([[R, TT], [X1, TT], [X1, 0], [W, 0], [W, LEDGE], [R, LEDGE]]);
  const ext = (sh, m, y0, h, solidName) => {
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 32 });
    const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.castShadow = o.receiveShadow = true;
    o.position.y = y0; o.scale.z = h; scene.add(o); if (solidName) kit.solid(o, solidName); return o;
  };
  const NA = 30;
  const arc = (rf) => Array.from({ length: NA }, (_, j) => { const a = Math.PI - j / (NA - 1) * Math.PI; const r = rf(j); return [r * Math.cos(a), r * Math.sin(a)]; });
  { const sh = new THREE.Shape(); sh.moveTo(R, 0); sh.lineTo(R, -ZF); sh.lineTo(-R, -ZF); sh.lineTo(-R, 0);
    arc(() => R).slice(1, -1).forEach(([x, y]) => sh.lineTo(x, y)); ext(sh, wallM, TT, LEDGE - TT, 'ground'); }
  const rb = (y) => 2.3 + 1.05 * Math.pow(clamp((y - LEDGE) / -LEDGE), 0.8);
  const CR = [];
  for (let i = 0; i < NS; i++) {
    const y0 = LEDGE + i * SH, rr = Array.from({ length: NA }, (_, j) => rb(y0 + SH / 2) + (rand(i * 37 + j, 3) - 0.5) * 0.2 + 0.06 * Math.sin(j * 0.7 + i));
    CR.push(rr);
    const sh = new THREE.Shape(); sh.moveTo(W, 0); sh.lineTo(W, -ZF); sh.lineTo(-W, -ZF); sh.lineTo(-W, 0);
    arc(j => rr[j]).forEach(([x, y]) => sh.lineTo(x, y));
    ext(sh, brokeM, y0, SH, 'ground');
  }
  const XR = new THREE.Group(); scene.add(XR);
  const line = (pts, m = edgeM) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p => V(...p))), m); XR.add(l); return l; };
  line([[X0, 0, 0], [X0, 0, ZG], [X1, 0, ZG], [X1, 0, 0]]); line([[X0, BOT, 0], [X0, BOT, ZG], [X1, BOT, ZG], [X1, BOT, 0]]);
  line([[X0, 0, ZG], [X0, BOT, ZG]]); line([[X1, 0, ZG], [X1, BOT, ZG]]);
  line([[X0, TT, 0], [X0, TT, 2.5], [X1, TT, 2.5], [X1, TT, 0]]); line([[X0, TB, 0], [X0, TB, 2.5], [X1, TB, 2.5], [X1, TB, 0]]);
  const circ = (y, r, m) => line(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; }), m);
  circ(TT, R); circ(LEDGE, R); line([[R, LEDGE, 0], [R, TT, 0]]); line([[-R, LEDGE, 0], [-R, TT, 0]]);
  const gF = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ZG).rotateX(-Math.PI / 2), glassFloor); gF.position.set(0, -0.03, ZG / 2); XR.add(gF);

  // ---------------------------------------------------------------- collars
  const fullAnn = (ri, ro) => { const sh = new THREE.Shape(); sh.absarc(0, 0, ro, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  const annMesh = (ri, ro, h, m) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(fullAnn(ri, ro), { depth: h, bevelEnabled: false, curveSegments: 64 }).rotateX(-Math.PI / 2), m); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const naive = annMesh(R + 0.02, RN, HC, collarM);                    // pivot handled by a parent group
  const naiveG = new THREE.Group(); scene.add(naiveG); naiveG.position.set(-RN, 0, 0); naiveG.add(naive); naive.position.set(RN, 0, 0);
  const collar = annMesh(R + 0.02, RC, 1, collarM);
  const collarG = new THREE.Group(); scene.add(collarG); collarG.position.set(-RC, 0, 0); collarG.add(collar); collar.position.set(RC, 0, 0);
  const desEdge = new THREE.LineBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 1 });
  const DES = new THREE.Group(); scene.add(DES);
  for (const y of [0.01, HC]) for (const r of [R, RC]) DES.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 81 }, (_, i) => { const a = i / 80 * Math.PI * 2; return V(r * Math.cos(a), y, r * Math.sin(a)); })), desEdge));
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; for (const r of [R, RC]) DES.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(r * Math.cos(a), 0.01, r * Math.sin(a)), V(r * Math.cos(a), HC, r * Math.sin(a))]), desEdge)); }
  const desFill = new THREE.Mesh(new THREE.ExtrudeGeometry(fullAnn(R, RC), { depth: HC - 0.02, bevelEnabled: false, curveSegments: 64 }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, transparent: true, opacity: 0.3, depthWrite: false }));
  desFill.position.y = 0.01; desFill.renderOrder = 3; DES.add(desFill);

  // ---------------------------------------------------------------- deck: beams + steel deck (stay in place) / plywood (fail)
  const DECK = new THREE.Group(); scene.add(DECK);
  for (const z of [-2.2, 2.2]) { const b = kit.box(8.6, 0.28, 0.24, steelBeam, [0, -0.28, z]); DECK.add(b); for (const s of [-1, 1]) DECK.add(kit.box(8.66, 0.05, 0.42, steelBeam, [0, -0.28 + s * 0.2, z])); }
  const deck = annMesh(R + 0.04, RD, 0.05, deckM); deck.position.y = -0.065; DECK.add(deck);
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; const rib = kit.box(RD - R - 0.15, 0.03, 0.05, deckM, [0, 0, 0]); rib.position.set(Math.cos(a) * (R + RD) / 2, -0.02 + 0.0, Math.sin(a) * (R + RD) / 2); rib.rotation.y = -a; rib.position.y = -0.0; rib.scale.set(1, 1, 1); rib.position.y = -0.082; DECK.add(rib); }
  const PLY = new THREE.Group(); scene.add(PLY);
  const ply = annMesh(R + 0.04, RN - 0.1, 0.05, plyM); ply.position.y = -0.065; PLY.add(ply);
  const wet = annMesh(R + 0.08, RN - 0.15, 0.5, wetM); wet.position.y = -0.01; PLY.add(wet);

  // ---------------------------------------------------------------- rock support: bolts + shotcrete
  const BOLTS = [];
  for (let i = 1; i < NS - 1; i += 2) for (let j = 2; j < NA - 2; j += 4) { const a = Math.PI + (1 - j / (NA - 1)) * Math.PI; const r = CR[i][NA - 1 - j]; BOLTS.push({ y: LEDGE + (i + 0.5) * SH, a, r, k: BOLTS.length }); }
  const bolts = kit.particles(BOLTS.length, { geometry: new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6).rotateZ(Math.PI / 2).translate(0.25 - 0.14, 0, 0), material: boltM }); scene.add(bolts);
  const plates = kit.particles(BOLTS.length, { geometry: new THREE.BoxGeometry(0.03, 0.18, 0.18).translate(-0.12, 0, 0), material: boltM }); scene.add(plates);
  const baseCol = new THREE.Color(0x74767c), shotCol = new THREE.Color(0xb3ada1);
  const spray = kit.particles(300, { geometry: new THREE.SphereGeometry(0.04, 5, 4), material: mat.paint(0xb3ada1) }); scene.add(spray);
  const NOZ = [0.4, 1.4, -0.4];
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-9, 6, -6), V(-5, 5, -3), V(-1, 3, -1), V(0.4, 1.5, -0.4)]), 40, 0.08, 8), mat.paint(0x2c3036)); scene.add(hose);
  const loose = kit.particles(10, { geometry: new THREE.DodecahedronGeometry(0.28, 0), material: brokeM, cast: true }); scene.add(loose);
  const chunks = kit.particles(16, { geometry: new THREE.DodecahedronGeometry(0.22, 0), material: brokeM, cast: true }); scene.add(chunks);
  const drops = kit.particles(260, { geometry: new THREE.SphereGeometry(0.07, 6, 4), material: mat.paint(0x9a968d) }); scene.add(drops);

  // ---------------------------------------------------------------- anchors (x-ray), rebar
  const xrayM = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.95, depthTest: false });
  const ANCH = Array.from({ length: 16 }, (_, k) => k / 16 * Math.PI * 2 + 0.1);
  const anchors = kit.particles(ANCH.length, { geometry: new THREE.CylinderGeometry(0.06, 0.06, 1, 6), material: xrayM }); anchors.renderOrder = 10; scene.add(anchors);
  const grout = kit.particles(ANCH.length, { geometry: new THREE.CylinderGeometry(0.14, 0.14, 1, 8), material: new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.25, depthTest: false }) }); grout.renderOrder = 9; scene.add(grout);
  const REBAR = new THREE.Group(); scene.add(REBAR);
  for (const r of [2.0, 2.7, 3.4, 4.1, 4.75]) for (const y of [0.15, 0.62]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 6, 72).rotateX(Math.PI / 2), rebarM); t.position.y = y; REBAR.add(t); }
  for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; const b = kit.box(RC - R - 0.3, 0.05, 0.05, rebarM, [Math.cos(a) * (R + RC) / 2, 0.66, Math.sin(a) * (R + RC) / 2]); b.rotation.y = -a; REBAR.add(b); }
  const arrows = Array.from({ length: 4 }, () => { const a = kit.arrow(0xe0453a, 0.12); scene.add(a); return a; });
  const load = new THREE.Group(); scene.add(load);                     // headframe leg stub on the collar
  for (const x of [-3.9, 3.9]) load.add(kit.box(0.4, 2.6, 0.4, mat.paint(0xf2b630), [x, HC + 1.3, -1.2]));
  load.add(kit.box(8.2, 0.4, 0.4, mat.paint(0xf2b630), [0, HC + 2.8, -1.2]));

  // ---------------------------------------------------------------- point cloud
  const PTS = [];
  for (let i = 0; PTS.length < 1700 && i < 7000; i++) {
    const x = lerp(X0 + 0.3, X1 - 0.3, rand(i, 41)), z = lerp(ZB + 0.3, -0.1, rand(i, 42)), r = Math.hypot(x, z);
    if (r < 3.45) continue;
    PTS.push({ p: [x, 0.05, z], kind: r < 4.05 ? 'rim' : 'floor' });
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) for (let k = 0; k < 3; k++) {
    const a = Math.PI + j / (NA - 1) * Math.PI, r = CR[i][j] - 0.05, y = LEDGE + (i + (k + 0.5) / 3) * SH;
    PTS.push({ p: [r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.05)], kind: 'crater' });
  }
  const ptGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);
  const mk = (c) => { const m = kit.particles(PTS.length + 900, { geometry: ptGeo, material: new THREE.MeshBasicMaterial({ color: c }) }); scene.add(m); return m; };
  const ptBase = mk(0x34485e), ptRed = mk(0xe0453a), ptGreen = mk(0x3ccf7a);
  const TOPPTS = Array.from({ length: 900 }, (_, i) => { const a = rand(i, 9) * Math.PI * 2, r = lerp(R + 0.05, RC - 0.05, Math.sqrt(rand(i, 10))); return [r * Math.cos(a), HC + 0.04, r * Math.sin(a)]; });

  // ---------------------------------------------------------------- 2D close-ups
  const detailSpan = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <path d="M0 260 H170 C200 380, 250 520, 330 640 H0 Z M1000 260 H830 C800 380, 750 520, 670 640 H1000 Z" fill="#7d8088"/><rect x="0" y="640" width="1000" height="60" fill="#7d8088"/>
    <path d="M120 260 H230 L200 330 Z M880 260 H770 L800 330 Z" fill="#e0453a" opacity=".6"/>
    <rect x="${500 - 420 * clamp(p * 1.5)}" y="170" width="${840 * clamp(p * 1.5)}" height="90" fill="#e6e1d5" stroke="#35e0c0" stroke-width="5"/>
    <rect x="420" y="160" width="160" height="110" fill="#f7f5ef"/>
    <g ${kit.fade(p * 3 - 0.8)}><path d="M110 300 V250 M890 300 V250" stroke="#2e9d5c" stroke-width="10"/><text x="40" y="350" font-size="26" font-weight="900" fill="#2e9d5c">SOUND ROCK</text><text x="760" y="350" font-size="26" font-weight="900" fill="#2e9d5c">SOUND ROCK</text></g>
    <g ${kit.fade(p * 3 - 1.4)}><text x="500" y="420" text-anchor="middle" font-size="30" font-weight="900" fill="#2b2b2b">SPANS THE HOLLOW</text><text x="500" y="458" text-anchor="middle" font-size="22" font-weight="700" fill="#6d685c">cracked rim carries nothing</text></g>`);
  const detailDeck = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <path d="M0 300 H170 C200 420, 250 560, 330 700 H0 Z M1000 300 H830 C800 420, 750 560, 670 700 H1000 Z" fill="#7d8088"/>
    ${[0, 1].map(s => `<rect x="${s ? 560 : 60}" y="300" width="380" height="44" fill="#3b4650" ${kit.fade(p * 3)}/>`).join('')}
    <rect x="60" y="${290}" width="380" height="10" fill="#8e9aa4" ${kit.fade(p * 3 - 0.8)}/><rect x="560" y="290" width="380" height="10" fill="#8e9aa4" ${kit.fade(p * 3 - 0.8)}/>
    <rect x="60" y="${290 - 90 * clamp(p * 3 - 1.6)}" width="380" height="${90 * clamp(p * 3 - 1.6)}" fill="#e6e1d5"/><rect x="560" y="${290 - 90 * clamp(p * 3 - 1.6)}" width="380" height="${90 * clamp(p * 3 - 1.6)}" fill="#e6e1d5"/>
    <g ${kit.fade(p * 3)}><text x="60" y="400" font-size="26" font-weight="900" fill="#2b2b2b">STEEL BEAM</text><text x="60" y="432" font-size="20" font-weight="700" fill="#6d685c">ends on sound rock</text></g>
    <g ${kit.fade(p * 3 - 0.8)}><text x="560" y="400" font-size="26" font-weight="900" fill="#2b2b2b">STEEL DECK</text><text x="560" y="432" font-size="20" font-weight="700" fill="#6d685c">stays in for good</text></g>`);
  const detailAnchor = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <rect x="0" y="240" width="1000" height="460" fill="#7d8088"/>
    <rect x="80" y="130" width="840" height="110" fill="#e6e1d5"/>
    ${[260, 740].map(x => `<rect x="${x - 22}" y="200" width="44" height="${430 * clamp(p * 2)}" fill="#c9c4b6"/><rect x="${x - 8}" y="110" width="16" height="${40 + 480 * clamp(p * 2 - 0.3)}" fill="#ffd23f"/><rect x="${x - 40}" y="118" width="80" height="16" fill="#5d6873" ${kit.fade(p * 3 - 1.4)}/>`).join('')}
    <g ${kit.fade(p * 3 - 0.5)}><text x="300" y="400" font-size="28" font-weight="900" fill="#ffffff">DRILLED + GROUTED</text></g>
    <g ${kit.fade(p * 3 - 1.4)}><text x="500" y="90" text-anchor="middle" font-size="28" font-weight="900" fill="#2b2b2b">LOCKED TO THE COLLAR</text></g>
    <text x="40" y="670" font-size="24" font-weight="900" fill="#ffffff">SOUND ROCK</text>`);

  // ---------------------------------------------------------------- per frame
  const flashAt = (t, a) => kit.window(t, a - 0.22, a + 0.22, 0.2, 0.22);
  const tYears = S('drop') - 0.1, tBack = S('bolt') + 0.2;            // flash: years later / back to before

  function update(t) {
    let shake = 0;
    const flash = Math.max(flashAt(t, tYears), flashAt(t, tBack)) * 0.95;
    // ch1: naive ring on the rim tips in
    const naiveK = t < S('wide') ? ramp(t, S('rim') + 0.5, S('rim') + 1.8) : 1 - ramp(t, S('wide'), S('wide') + 0.5);
    const tipK = t < S('wide') ? ramp(t, S('tip') + 1.2, E('tip'), 'in') : 1 - ramp(t, S('wide'), S('wide') + 0.5);
    shake += 0.4 * kit.window(t, S('tip') + 2.2, E('tip') + 0.2, 0.1, 0.4) * (t < S('wide') ? 1 : 0);
    // ch2
    const years = t >= tYears && t < tBack;
    const boltK = ramp(t, S('bolt') + 0.8, S('bolt') + 3.0, 'linear');
    const shotK = ramp(t, S('bolt') + 2.6, E('bolt') + 0.6);
    // ch3
    const plyK = t < S('deck') ? ramp(t, S('ply') + 2.2, S('ply') + 3.4) : 1 - ramp(t, S('deck'), S('deck') + 0.5);
    const wetK = t < S('deck') ? ramp(t, S('ply') + 3.6, E('ply')) : 0;
    const sagK = t < S('deck') ? ramp(t, S('sag') + 0.6, E('sag'), 'in') : 0;
    shake += 0.4 * kit.window(t, S('sag') + 2.0, E('sag') + 0.3, 0.1, 0.5) * (t < S('deck') ? 1 : 0);
    const deckK = ramp(t, S('deck') + 0.8, S('deck') + 3.0);
    // ch4
    const slabFail = t < S('anchor') ? ramp(t, S('load') - 0.2, S('load') + 1.0) : 1 - ramp(t, S('anchor'), S('anchor') + 0.6);
    const slideK = t < S('anchor') ? ramp(t, S('slide') + 0.5, E('slide'), 'out') : 1 - ramp(t, S('anchor'), S('anchor') + 0.6);
    shake += 0.35 * kit.window(t, S('slide') + 0.9, E('slide') + 0.2, 0.1, 0.4) * (t < S('anchor') ? 1 : 0);
    const loadOn = kit.window(t, S('load') + 0.3, S('anchor') + 0.4, 0.5, 0.4);
    const anchK = ramp(t, S('anchor') + 0.8, E('anchor'), 'linear');
    const rebarK = ramp(t, S('pour') - 0.2, S('pour') + 1.2);
    const pourK = ramp(t, S('pour') + 1.4, E('pour'));

    // design ghost
    DES.visible = t > S('wide') + 0.8 && pourK < 0.9 && slabFail < 0.5 && !years;
    // naive ring (tips about its left outer edge, slides into the crater)
    naive.visible = naiveK > 0.01;
    naiveG.rotation.z = -0.35 * tipK; naiveG.position.set(-RN + 0.9 * tipK, -1.4 * tipK * tipK, 0);
    naive.scale.y = Math.max(0.01, naiveK);
    // the spanning collar: solid "years later" (ch2 fail), poured without anchors (ch4 fail), finally poured
    const collarH = years ? 1 : Math.max(slabFail, pourK);
    collar.visible = collarH > 0.01; collar.scale.y = HC * collarH;
    collarG.rotation.z = 0.06 * slideK; collarG.position.set(-RC + 0.35 * slideK, 0, 0);
    load.visible = loadOn > 0.02 || (t > E('pour') && t < E('term4') + 0.5);
    load.position.set(0.35 * slideK, 0.25 * slideK, 0); load.rotation.z = 0.06 * slideK;

    // deck / plywood
    DECK.visible = deckK > 0.01 || years;
    DECK.position.y = years ? 0 : -3 * (1 - deckK);
    PLY.visible = plyK > 0.01;
    PLY.position.y = -0.4 * sagK - 4.5 * Math.pow(clamp((sagK - 0.5) * 2), 2); PLY.rotation.x = 0.12 * sagK;
    wet.visible = wetK > 0.01; wet.scale.y = Math.max(0.01, wetK);

    // rock support
    const supportOn = t >= tBack;
    const boltVis = t >= tBack ? boltK : 0;
    bolts.begin(); plates.begin();
    if (supportOn) BOLTS.forEach((b, i) => { if (i / BOLTS.length < boltVis) { const x = b.r * Math.cos(b.a), z = b.r * Math.sin(b.a); bolts.push(x, b.y, z, 1, 0, -b.a); plates.push(x, b.y, z, 1, 0, -b.a); } });
    bolts.end(); plates.end();
    // bolts.push rotation: particles take (rx, ry); geometry points along +x, rotated to point outward (radial)
    const sk = years ? 0 : (t >= tBack ? shotK : 0);
    brokeM.color.copy(baseCol).lerp(shotCol, sk);
    spray.begin();
    if (t > S('bolt') + 2.4 && t < E('bolt') + 0.6) for (let i = 0; i < 300; i++) {
      const u = kit.fract(t * 1.8 + rand(i, 1)), a = Math.PI + rand(i, 2) * Math.PI, y = lerp(-0.5, LEDGE + 0.3, kit.fract(t * 0.25 + rand(i, 3) * 0.2));
      const r = lerp(0.4, rb(y) - 0.1, u);
      spray.push(lerp(NOZ[0], r * Math.cos(a), u), lerp(NOZ[1], y, u), Math.min(lerp(NOZ[2], r * Math.sin(a), u), -0.05), 1);
    }
    spray.end();
    hose.visible = (t > S('bolt') + 2.0 && t < E('bolt') + 0.8) || (t > S('ply') + 3.4 && t < E('ply') + 0.4) || (t > S('pour') + 1.2 && t < E('pour'));

    // loose block (years later) and crumbling rim (ch1)
    loose.begin();
    if (years) for (let i = 0; i < 3; i++) {
      const tt = t - (S('drop') + 0.8 + i * 0.7); const a = Math.PI + 0.6 + i * 0.7, r0 = rb(-1.5 - i) - 0.2;
      if (tt < 0) { loose.push(r0 * Math.cos(a), -1.5 - i, r0 * Math.sin(a), 1, i, i); continue; }
      const k = clamp(tt / 0.9), y = -1.5 - i - 9 * tt * tt, r = lerp(r0, 0.6, k);
      if (y > TB + 0.4) loose.push(r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.3), 1, tt * 4, i);
    }
    loose.end();
    shake += 0.25 * kit.window(t, S('drop') + 1.4, E('drop'), 0.1, 0.4) * (years ? 1 : 0);
    chunks.begin();
    if (tipK > 0.01) for (let i = 0; i < 16; i++) {
      const a = Math.PI + rand(i, 4) * Math.PI, k = clamp(tipK * 1.6 - rand(i, 5) * 0.6), r = lerp(3.5 + rand(i, 6) * 0.4, 2.6, k), y = -0.15 - 5 * k * k;
      if (k > 0) chunks.push(r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.2), 0.8 + rand(i, 7) * 0.5, k * 5, i);
    }
    chunks.end();
    // wet concrete falling through the shaft when the plywood fails
    drops.begin();
    if (sagK > 0.5 && t < S('deck')) for (let i = 0; i < 260; i++) {
      const u = kit.fract(t * 0.8 + rand(i, 8)), a = Math.PI + rand(i, 9) * Math.PI, r = (R - 0.3) * Math.sqrt(rand(i, 10)), y = lerp(LEDGE, TT - 1, u * u);
      drops.push(r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.05), 1);
    }
    if (t > S('ply') + 3.4 && t < E('ply') + 0.4) for (let i = 0; i < 60; i++) { const u = kit.fract(t * 1.3 + rand(i, 11)); drops.push(NOZ[0] + 1.6, lerp(NOZ[1], 0.3, u * u), NOZ[2], 1); }
    if (t > S('pour') + 1.2 && t < E('pour')) for (let i = 0; i < 60; i++) { const u = kit.fract(t * 1.3 + rand(i, 12)); drops.push(NOZ[0] + 2.4, lerp(NOZ[1] + 0.6, HC * pourK + 0.05, u * u), NOZ[2] - 1.4, 1); }
    drops.end();

    // anchors + rebar
    const anchVis = t > S('anchor') + 0.6;
    // scale anchors to their drilled length (instanced: rebuild matrices)
    { let n = 0; if (anchVis) ANCH.forEach((a, k) => { const kk = clamp(anchK * ANCH.length - k); if (kk <= 0) return; const x = RA * Math.cos(a), z = RA * Math.sin(a), y1 = HC - 0.1, L = 4.2 * kk;
        anchors.setMatrixAt(n, new THREE.Matrix4().compose(V(x, y1 - L / 2, z), new THREE.Quaternion(), V(1, L, 1)));
        grout.setMatrixAt(n, new THREE.Matrix4().compose(V(x, y1 - 0.8 - Math.max(0, L - 0.8) / 2, z), new THREE.Quaternion(), V(1, Math.max(0.01, L - 0.8), 1))); n++; });
      anchors.count = grout.count = n; anchors.instanceMatrix.needsUpdate = grout.instanceMatrix.needsUpdate = true; }
    REBAR.visible = rebarK > 0.01 && pourK < 0.7; REBAR.position.y = (1 - rebarK) * 2.5;

    // arrows: load on the collar
    arrows[0].set([-3.9, HC + 3.2, -1.2], [0, 1, 0], 1.6, kit.window(t, S('load') + 0.4, S('anchor') + 0.2, 0.4, 0.4));
    arrows[1].set([3.9, HC + 3.2, -1.2], [1, 0, 0], 1.6, kit.window(t, S('load') + 0.8, S('anchor') + 0.2, 0.4, 0.4));
    arrows[2].set([0, 0, 0], [0, 1, 0], 0, 0); arrows[3].set([0, 0, 0], [0, 1, 0], 0, 0);

    // point cloud: red crater + rim at the start, green finish
    const s1 = t > 0.6 && t < S('wide') + 3.0, r1 = lerp(0, 16, ramp(t, 0.6, 3.0, 'linear'));
    const goodRim = t > S('wide') + 0.2;
    const end = t > S('outro1') + 0.1, r2 = lerp(0, 16, ramp(t, S('outro1') + 0.1, E('outro1'), 'linear'));
    ptBase.begin(); ptRed.begin(); ptGreen.begin();
    if (s1) for (const q of PTS) { if (Math.hypot(q.p[0] + 4, q.p[2] + 5) > r1) continue;
      if (q.kind === 'floor') (goodRim && Math.hypot(q.p[0], q.p[2]) < 5.4 ? ptGreen : ptBase).push(...q.p, 1); else if (!(naiveK > 0.5 && q.kind === 'rim')) ptRed.push(...q.p, 1); }
    if (end) { for (const q of PTS) if (q.kind === 'floor' && Math.hypot(q.p[0], q.p[2]) > RC + 0.1 && Math.hypot(q.p[0] + 4, q.p[2] + 5) < r2) ptGreen.push(...q.p, 1);
      TOPPTS.forEach(p => { if (Math.hypot(p[0] + 4, p[2] + 5) < r2) ptGreen.push(...p, 1); }); }
    ptBase.end(); ptRed.end(); ptGreen.end();

    // ---------------------------------------------------------------- camera
    const START = { pos: [18, 6, 36], target: [0, -6.5, -1], fov: 38 };
    const TOP = { pos: [9, 5, 15], target: [0, -1.4, -1.5], fov: 38 };
    const CUT = { pos: [4, 0.6, 13.5], target: [0, -2.2, -1.5], fov: 40 };
    const SHAFT = { pos: [7, -2, 19], target: [0, -6, -1.5], fov: 38 };
    const cam = kit.camKeys(t, [
      { t: 0, ...START },
      { t: S('hook') + 3.4, ...TOP, move: 3.0 },
      { t: S('tip') + 0.8, ...CUT, move: 1.4 },
      { t: S('wide') + 1.0, pos: [11, 7, 17], target: [0, -0.8, -2], move: 1.6 },
      { t: S('bare') + 0.6, ...CUT, move: 1.6 },
      { t: S('drop') + 1.0, ...SHAFT, move: 1.2 },
      { t: S('bolt') + 0.6, pos: [3, -1.2, 11], target: [0, -2.4, -1.5], move: 1.4 },
      { t: S('ply') + 1.0, pos: [6, 3, 13], target: [0, -0.8, -1.5], move: 1.6 },
      { t: S('sag') + 1.4, ...SHAFT, move: 1.4 },
      { t: S('deck') + 1.0, pos: [6, 3, 13], target: [0, -0.8, -1.5], move: 1.4 },
      { t: S('load') + 0.6, pos: [12, 6, 19], target: [0, 0.4, -1.5], move: 1.6 },
      { t: S('anchor') + 1.0, pos: [10, 3, 16], target: [0, -1.6, -1.5], move: 1.6 },
      { t: S('pour') + 1.0, ...TOP, move: 1.6 },
      { t: S('outro2') + 1.4, pos: [12, 4, 20], target: [0, -2.4, -1.5], move: 2.0 },
      { t: E('outro2') + 1.6, ...START, move: 2.4 },
    ]);
    if (P) { cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.3); cam.pos[1] += 0.8; }

    let detail = null;
    const d1 = kit.window(t, S('wide') + 1.6, S('term1') + 0.1, 0.4, 0.35);
    const d2 = kit.window(t, S('deck') + 2.0, S('term3') + 0.1, 0.4, 0.35);
    const d3 = kit.window(t, S('anchor') + 1.4, E('anchor') + 0.3, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailSpan(ramp(t, S('wide') + 1.6, E('wide'), 'linear')), p: d1, anchor: [-4.4, 0.4, 0], tag: 'CROSS-SECTION' };
    if (d2 > 0) detail = { svg: detailDeck(ramp(t, S('deck') + 2.0, E('deck'), 'linear')), p: d2, anchor: [-3.2, -0.3, 0], tag: 'CROSS-SECTION' };
    if (d3 > 0) detail = { svg: detailAnchor(ramp(t, S('anchor') + 1.4, E('anchor'), 'linear')), p: d3, anchor: [-RA, -1.5, 0], tag: 'CROSS-SECTION' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('OVERBREAK', [-2.9, -2.0, 0], S('hook') + 2.4, S('rim')),
      lab('CRACKED RIM', [-3.6, 0.5, -0.5], S('rim') + 1.2, S('tip') + 1.6),
      lab('SOUND ROCK', [-4.9, 0.4, -1], S('wide') + 1.2, S('term1')),
      lab('YEARS LATER', [-7, 3, -1], tYears + 0.3, tBack - 0.3),
      lab('BOLTS + SHOTCRETE', [-2.7, -1.6, 0.2], S('bolt') + 1.4, E('bolt')),
      lab('PLYWOOD', [2.6, 0.5, 0.2], S('ply') + 2.6, S('sag') + 0.6),
      lab('STEEL BEAMS', [4.2, -0.5, -2.2], S('deck') + 1.4, S('deck') + 3.4),
      lab('STEEL DECK', [2.4, 0.4, -1], S('deck') + 2.4, E('deck')),
      lab('LOADS', [0, HC + 3.6, -1.2], S('load') + 0.6, S('slide') + 1.0),
      lab('ROCK ANCHORS', [-RA, -2.4, 0], S('anchor') + 1.6, E('anchor')),
      lab('REBAR', [2.6, 1.2, -1], S('pour') + 0.2, S('pour') + 1.6),
      lab('OPEN HOLLOW', [-2.6, -2.6, 0.2], S('outro2') + 0.6, E('outro2')),
      lab('SPANNING COLLAR', [3.4, 1.4, -1], S('outro2') + 0.6, E('outro2')),
    ];
    return { camera: kit.drift(cam, t, 0.25), sky: ['#9cc9ec', '#e9f1f4'], shake, detail, labels, flash };
  }
  return { update };
}
