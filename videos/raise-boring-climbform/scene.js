// Raise boring: lining the enlarged, overbroken top of a raise-bored shaft with a single-sided, anchor-free,
// self-supporting, self-climbing ring form (method from a reference project the user sent).
// Cut-away block like the other raise boring films: rock cut open on z = 0, front half as x-ray outline.
// Shaft: a cylinder (y -8..0) with overbreak in the rock, a cone (y -10..-8) down to the raise-bored hole (R = 1.6),
// a tunnel below. Round parts below the floor lose their front half by clipping (z > 0 and y < 0).
export default function build({ THREE, kit, scene, renderer, T, orient }) {
  const { ramp, clamp, lerp, rand, mat } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- dimensions
  const X0 = -14, X1 = 14, BOT = -19, ZB = -9, ZF = -5.2, ZG = 6, W = 5.0;
  const TT = -12.5, TB = -16, R = 1.6;
  const YS = -8, YC = -10, NS = 20, SH = -YS / NS, NC = 5, CH = (YS - YC) / NC;
  const RI = 2.9, RN = 3.3;                                            // lining inside radius, nominal rock line
  const LIFT = 2.0, NL = 4;

  renderer.localClippingEnabled = true;
  const clips = [new THREE.Plane(V(0, 0, -1), 0), new THREE.Plane(V(0, 1, 0), 0)];
  const clipped = (m) => { m.clippingPlanes = clips; m.clipIntersection = true; m.side = THREE.DoubleSide; return m; };

  kit.lights({ sun: [-14, 30, 34], intensity: 2.5, extent: 18, shadowSize: 2048 });
  const tl = new THREE.PointLight(0xfff0d8, 30, 16, 1.6); tl.position.set(-3, -13.4, -1.0); scene.add(tl);
  const sl = new THREE.PointLight(0xfff4e0, 26, 12, 1.5); sl.position.set(0.5, -3, 0.8); scene.add(sl);
  const rockM = kit.surface(0x7d8088, 'rock', { scale: 0.25, bump: 2.0, roughness: 0.95 });
  const brokeM = kit.surface(0x74767c, 'rock', { scale: 0.35, bump: 2.4, roughness: 1, flatShading: true });
  const wallM = kit.surface(0x6f737b, 'rock', { scale: 0.32, bump: 1.4, roughness: 0.9 });
  const liningM = kit.surface(0xc9c4b8, 'concrete', { roughness: 0.9, bump: 1.0 });
  const formM = clipped(mat.paint(0xe9ebe8, { roughness: 0.5 }));
  const ribM = clipped(mat.paint(0xbfc5c8, { roughness: 0.5 }));
  const redM = clipped(mat.paint(0xd8362a, { roughness: 0.6 }));
  const orangeM = clipped(mat.paint(0xe8682a, { roughness: 0.5 }));
  const rebarM = clipped(mat.paint(0x7a2e22, { roughness: 0.6 }));
  const scafM = mat.paint(0xb9c0c6, { roughness: 0.35, metalness: 0.5 });
  const edgeM = new THREE.LineBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 0.45 });
  const glassFloor = new THREE.MeshStandardMaterial({ color: 0xbfd4d8, transparent: true, opacity: 0.16, depthWrite: false });

  // ---------------------------------------------------------------- rock
  const prof = (m, z0, z1) => { const p = kit.profile(m, z0, z1); scene.add(p); kit.solid(p, 'ground'); return p; };
  prof(rockM, ZB, ZF).set([[X0, BOT], [X1, BOT], [X1, 0], [X0, 0]]);
  prof(rockM, ZF, 0).set([[X0, BOT], [X1, BOT], [X1, TB], [X0, TB]]);
  prof(rockM, ZF, 0).set([[X0, TT], [-R, TT], [-R, YC], [-W, YC], [-W, 0], [X0, 0]]);
  prof(rockM, ZF, 0).set([[R, TT], [X1, TT], [X1, 0], [W, 0], [W, YC], [R, YC]]);
  const ext = (sh, m, y0, h) => {
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 32 });
    const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.castShadow = o.receiveShadow = true;
    o.position.y = y0; o.scale.z = h; scene.add(o); return o;
  };
  const NA = 36;
  const arc = (rf) => Array.from({ length: NA }, (_, j) => { const a = Math.PI - j / (NA - 1) * Math.PI; const r = rf(j); return [r * Math.cos(a), r * Math.sin(a)]; });
  const rockSlice = (rf, m, y0, h) => { const sh = new THREE.Shape(); sh.moveTo(W, 0); sh.lineTo(W, -ZF); sh.lineTo(-W, -ZF); sh.lineTo(-W, 0); arc(rf).forEach(([x, y]) => sh.lineTo(x, y)); const o = ext(sh, m, y0, h); kit.solid(o, 'ground'); return o; };
  { const sh = new THREE.Shape(); sh.moveTo(R, 0); sh.lineTo(R, -ZF); sh.lineTo(-R, -ZF); sh.lineTo(-R, 0); arc(() => R).slice(1, -1).forEach(([x, y]) => sh.lineTo(x, y)); ext(sh, wallM, TT, YC - TT); }
  // overbreak: a few deep pockets plus small roughness (deterministic)
  const POCK = [[0.25, -1.2, 0.75, 1.6], [0.62, -3.6, 0.55, 1.3], [0.85, -6.0, 0.6, 1.5], [0.4, -5.2, 0.35, 1.0], [0.15, -7.0, 0.45, 0.9]];
  const rockR = (y, j) => { const u = j / (NA - 1); let r = RN + (rand(j * 7 + Math.round(y * 5), 5) - 0.5) * 0.14;
    for (const [pu, py, depth, size] of POCK) { const d = Math.hypot((u - pu) * 6, (y - py) / size); r += depth * Math.max(0, 1 - d * d); } return r; };
  const CR = [];
  for (let i = 0; i < NS; i++) { const y = YS + (i + 0.5) * SH, rr = Array.from({ length: NA }, (_, j) => rockR(y, j)); CR.push(rr); rockSlice(j => rr[j], brokeM, YS + i * SH, SH); }
  for (let i = 0; i < NC; i++) { const y = YC + (i + 0.5) * CH, r0 = lerp(R, RN - 0.05, (y - YC) / (YS - YC)); rockSlice(j => r0 + (rand(j + i * 13, 8) - 0.5) * 0.08, brokeM, YC + i * CH, CH); }

  // x-ray front half
  const XR = new THREE.Group(); scene.add(XR);
  const line = (pts) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p => V(...p))), edgeM); XR.add(l); return l; };
  line([[X0, 0, 0], [X0, 0, ZG], [X1, 0, ZG], [X1, 0, 0]]); line([[X0, BOT, 0], [X0, BOT, ZG], [X1, BOT, ZG], [X1, BOT, 0]]);
  line([[X0, 0, ZG], [X0, BOT, ZG]]); line([[X1, 0, ZG], [X1, BOT, ZG]]);
  line([[X0, TT, 0], [X0, TT, 2.6], [X1, TT, 2.6], [X1, TT, 0]]); line([[X0, TB, 0], [X0, TB, 2.6], [X1, TB, 2.6], [X1, TB, 0]]);
  const circ = (y, r) => line(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; }));
  circ(0, RN); circ(YS, RN); circ(YC, R); circ(TT, R); line([[RN, 0, 0], [RN, YS, 0], [R, YC, 0], [R, TT, 0]]); line([[-RN, 0, 0], [-RN, YS, 0], [-R, YC, 0], [-R, TT, 0]]);
  const gF = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ZG).rotateX(-Math.PI / 2), glassFloor); gF.position.set(0, -0.03, ZG / 2); XR.add(gF);

  // ---------------------------------------------------------------- lining (half slices offset half a slice from the rock slices)
  const FB = [YS + 0.03, ...Array.from({ length: NS }, (_, k) => YS + SH / 2 + k * SH)];
  const lining = FB.map((y0, k) => {
    const rf = (j) => Math.min(CR[Math.max(0, k - 1)][j], CR[Math.min(NS - 1, k)][j]) - 0.05;
    const sh = new THREE.Shape(); const o = arc(rf); sh.moveTo(...o[0]); o.slice(1).forEach(p => sh.lineTo(...p));
    arc(() => RI).reverse().forEach(p => sh.lineTo(...p)); sh.closePath();
    const m = ext(sh, liningM, y0, SH); m.position.z = 0.035; m.y0 = y0; m.h = k === 0 ? SH / 2 - 0.03 : (k === NS ? SH / 2 - 0.03 : SH); return m;
  });
  const setLining = (lv) => { const cap = YS + Math.round((lv - YS) / SH) * SH, level = Math.abs(lv - cap) < 0.03 ? cap + (lv < cap ? -0.03 : 0.03) : lv;
    lining.forEach(s => { const h = clamp(level - s.y0, 0, s.h); s.visible = h > 0.004; s.position.y = s.y0; s.scale.z = Math.max(h, 0.001); }); };
  // rebar cage ahead of the pour
  const rebar = kit.particles(NL * 6, { geometry: new THREE.TorusGeometry(RI + 0.18, 0.025, 6, 64).rotateX(Math.PI / 2), material: rebarM }); scene.add(rebar);
  const rebarV = kit.particles(NL * 32, { geometry: new THREE.CylinderGeometry(0.02, 0.02, LIFT, 5), material: rebarM }); scene.add(rebarV);

  // ---------------------------------------------------------------- the ring form (one lift high), ribs, walers, brackets, platforms
  const fullAnn = (ri, ro) => { const sh = new THREE.Shape(); sh.absarc(0, 0, ro, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  const annGeo = (ri, ro, h) => new THREE.ExtrudeGeometry(fullAnn(ri, ro), { depth: h, bevelEnabled: false, curveSegments: 72 }).rotateX(-Math.PI / 2);
  const FORM = new THREE.Group(); scene.add(FORM);                    // local y = 0 at the form bottom
  const skin = new THREE.Mesh(annGeo(RI - 0.09, RI - 0.02, LIFT), formM); skin.castShadow = true; FORM.add(skin);
  for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, r = RI - 0.12; const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, LIFT - 0.1, 0.05), ribM); b.position.set(r * Math.cos(a), LIFT / 2, r * Math.sin(a)); b.rotation.y = -a; FORM.add(b); }
  for (const y of [0.45, 1.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(RI - 0.2, 0.05, 6, 72).rotateX(Math.PI / 2), orangeM); w.position.y = y; FORM.add(w); }
  const PLAT = new THREE.Group(); FORM.add(PLAT); PLAT.position.y = LIFT + 0.05;
  PLAT.add(new THREE.Mesh(annGeo(RI - 1.35, RI - 0.24, 0.07), redM));
  const rail = new THREE.Mesh(new THREE.TorusGeometry(RI - 1.32, 0.035, 6, 64).rotateX(Math.PI / 2), orangeM); rail.position.y = 1.0; PLAT.add(rail);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, r = RI - 0.75;
    const br = new THREE.Group(); br.position.set(r * Math.cos(a), 0, r * Math.sin(a)); br.rotation.y = -a; PLAT.add(br);
    br.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.1), orangeM).translateY(-0.12), new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), orangeM).translateX(-0.55).translateY(0.5));
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 0.08), orangeM); diag.position.set(0.15, -0.65, 0); diag.rotation.z = 0.75; br.add(diag); }
  // ties into the rock (chapter 1 fail) and flat panels + props (chapter 2 fail)
  const TIES = []; for (let k = 0; k < 9; k++) for (const y of [0.5, 1.5]) TIES.push([Math.PI + (k + 0.5) / 9 * Math.PI, y]);
  const ties = kit.particles(TIES.length, { geometry: new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6).rotateZ(Math.PI / 2), material: new THREE.MeshBasicMaterial({ color: 0xffd23f }) }); scene.add(ties);
  const panels = kit.particles(8, { geometry: new THREE.BoxGeometry(2.2, LIFT, 0.09), material: formM }); scene.add(panels);
  const props = kit.particles(24, { geometry: new THREE.CylinderGeometry(0.06, 0.06, 1, 8), material: clipped(mat.paint(0xe0453a)) }); scene.add(props);
  const tallForm = new THREE.Mesh(annGeo(RI - 0.09, RI - 0.02, 1), formM); scene.add(tallForm);
  // work deck over the cone (central opening keeps the raise-bored hole open) + stair tower
  const deck = new THREE.Mesh(annGeo(1.1, RN - 0.12, 0.08), clipped(mat.paint(0x7d868f, { roughness: 0.5 }))); deck.position.y = YS - 0.1; scene.add(deck);
  const TOWER = new THREE.Group(); scene.add(TOWER); TOWER.position.set(-1.25, YS - 0.02, -1.5);
  for (const [x, z] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) TOWER.add(kit.box(0.06, 1, 0.06, scafM, [x, 0.5, z]));
  const towerLegs = TOWER.children.slice();
  const steps = kit.particles(30, { geometry: new THREE.BoxGeometry(1.1, 0.04, 0.4), material: scafM }); TOWER.add(steps);

  // concrete particles + arrows
  const drops = kit.particles(260, { geometry: new THREE.SphereGeometry(0.07, 6, 4), material: mat.paint(0x9a968d) }); scene.add(drops);
  const arrowsR = Array.from({ length: 6 }, () => { const a = kit.arrow(0xe0453a, 0.1); scene.add(a); return a; });
  const arrowsH = Array.from({ length: 5 }, () => { const a = kit.arrow(0xffd23f, 0.1); scene.add(a); return a; });
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-9, 6, -6), V(-5, 4.5, -4), V(-3.1, 2, -1.6), V(-3.05, 0.6, -1.1)]), 40, 0.08, 8), mat.paint(0x2c3036)); scene.add(hose);

  // ---------------------------------------------------------------- 2D close-ups
  const detailTies = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <path d="M0 0 H200 C240 200, 180 420, 230 700 H0 Z" fill="#74767c"/><path d="M500 0 H700 C740 200, 680 420, 730 700 H500 Z" fill="#74767c" ${kit.fade(p * 3 - 1)}/>
    <rect x="300" y="60" width="26" height="580" fill="#e9ebe8" stroke="#9aa3ab" stroke-width="3"/>
    ${[180, 360, 540].map(y => `<path d="M313 ${y} H${150 + 60 * clamp(p * 2)}" stroke="#ffd23f" stroke-width="10"/>`).join('')}
    <path d="M210 120 l40 60 M190 400 l60 40" stroke="#2b2b2b" stroke-width="5" ${kit.fade(p * 3 - 0.5)}/>
    <g ${kit.fade(p * 3 - 0.3)}><text x="40" y="660" font-size="26" font-weight="900" fill="#ffffff">BROKEN ROCK</text><text x="350" y="120" font-size="24" font-weight="900" fill="#b8860b">TIES PULL OUT</text></g>
    <rect x="800" y="60" width="26" height="580" fill="#e9ebe8" stroke="#9aa3ab" stroke-width="3" ${kit.fade(p * 3 - 1.4)}/><rect x="730" y="60" width="70" height="580" fill="#c9c4b8" ${kit.fade(p * 3 - 1.6)}/>
    <g ${kit.fade(p * 3 - 1.6)}><text x="560" y="40" font-size="26" font-weight="900" fill="#2e9d5c">ONE FORM · NO TIES</text></g>`);
  const detailHoop = (p) => { const r = 230, cx = 500, cy = 360, k = clamp(p * 2 - 0.6);
    const pts = Array.from({ length: 12 }, (_, i) => i / 12 * Math.PI * 2);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <circle cx="${cx}" cy="${cy}" r="${r + 70}" fill="#c9c4b8"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#f7f5ef" stroke="#9aa3ab" stroke-width="16"/>
      ${pts.map(a => `<path d="M${cx + Math.cos(a) * (r + 60)} ${cy + Math.sin(a) * (r + 60)} L${cx + Math.cos(a) * (r + 18)} ${cy + Math.sin(a) * (r + 18)}" stroke="#e0453a" stroke-width="8" ${kit.fade(1.4 - k)}/>`).join('')}
      ${pts.map(a => `<path d="M${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r} A${r} ${r} 0 0 1 ${cx + Math.cos(a + 0.4) * r} ${cy + Math.sin(a + 0.4) * r}" stroke="#ffd23f" stroke-width="12" fill="none" ${kit.fade(k * 1.5)}/>`).join('')}
      <g ${kit.fade(1.4 - k)}><text x="40" y="60" font-size="28" font-weight="900" fill="#e0453a">CONCRETE PUSHES IN</text></g>
      <g ${kit.fade(k * 1.5)}><text x="40" y="660" font-size="28" font-weight="900" fill="#b8860b">RING TAKES IT AS SQUEEZE</text><text x="40" y="100" font-size="24" font-weight="700" fill="#6d685c">no props, no anchors</text></g>`); };
  const detailLifts = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
    <rect x="300" y="60" width="24" height="600" fill="#e9ebe8" stroke="#9aa3ab" stroke-width="3"/><rect x="324" y="60" width="200" height="600" fill="#c9c4b8" opacity=".35"/>
    ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${324 + 25 + i * 32} ${80 + i * 100} H330" stroke="#e0453a" stroke-width="9" ${kit.fade(1.3 - p * 2)}/>`).join('')}
    <g ${kit.fade(p * 2 - 0.6)}>${[0, 1, 2].map(i => `<rect x="560" y="${520 - i * 150}" width="24" height="140" fill="${i === 2 ? '#e9ebe8' : '#c9c4b8'}" stroke="#9aa3ab" stroke-width="3"/><rect x="584" y="${520 - i * 150}" width="120" height="140" fill="#c9c4b8"/>`).join('')}
      <path d="M560 225 l-60 -40 v80 z" fill="#e8682a"/><text x="720" y="250" font-size="26" font-weight="900" fill="#2b2b2b">CLIMBS ON</text><text x="720" y="284" font-size="26" font-weight="900" fill="#2b2b2b">THE LIFT BELOW</text></g>
    <g ${kit.fade(1.3 - p * 2)}><text x="560" y="120" font-size="28" font-weight="900" fill="#e0453a">ONE TALL POUR:</text><text x="560" y="158" font-size="24" font-weight="700" fill="#6d685c">pressure grows with depth</text></g>`);
  const detailRef = (p) => kit.svg(`<rect width="1000" height="700" fill="#eef7f4"/>
    <rect x="70" y="70" width="860" height="560" rx="16" fill="#ffffff" stroke="#d9dde1" stroke-width="3"/>
    <text x="110" y="140" font-size="24" font-weight="800" fill="#6d7680" letter-spacing="2">REFERENCE PROJECT</text>
    <text x="110" y="200" font-size="38" font-weight="900" fill="#1f2328">Cylindrical shaft, lined in one go</text>
    <circle cx="760" cy="410" r="${120 * clamp(p * 2)}" fill="none" stroke="#9aa3ab" stroke-width="16"/><circle cx="760" cy="410" r="${150 * clamp(p * 2)}" fill="none" stroke="#c9c4b8" stroke-width="40"/>
    ${[['13 m', 'diameter'], ['11 m', 'height'], ['Single-sided', 'no anchors'], ['Self-climbing', 'no push-pull props']].map(([a, b], i) => `<g ${kit.fade(p * 5 - i * 0.6)}><text x="110" y="${290 + i * 80}" font-size="34" font-weight="900" fill="#1f2328">${a}</text><text x="110" y="${322 + i * 80}" font-size="22" font-weight="700" fill="#6d7680">${b}</text></g>`).join('')}`);

  // ---------------------------------------------------------------- time plan: the form's lifts
  // lift k: rebar, pour, then climb. Lift 0 is poured in chapter 3, lifts 1..3 run into chapter 4.
  const LT = [[S('lifts') + 0.2, S('lifts') + 3.0, S('lifts') + 3.4, S('lifts') + 5.0], [S('platform') + 0.4, S('platform') + 3.0, S('platform') + 3.4, E('term3') + 0.2],
    [S('overbreak') + 0.6, S('overbreak') + 4.6, S('fills') + 0.0, S('fills') + 1.4], [S('fills') + 1.8, E('fills'), S('both') + 0.4, S('both') + 1.8]];
  // [rebar+pour start, pour end, climb start, climb end]

  function update(t) {
    let shake = 0;
    // ---------- chapter 1: ties
    const tiesIn = t < S('oneside') ? ramp(t, S('ties') + 0.6, S('ties') + 2.2) : 1 - ramp(t, S('oneside') + 0.4, S('oneside') + 1.4);
    const pullK = t < S('oneside') ? ramp(t, S('ties') + 3.6, E('ties') - 0.2, 'in') : 1 - ramp(t, S('oneside'), S('oneside') + 0.4);
    shake += 0.35 * kit.window(t, S('ties') + 4.6, E('ties') + 0.2, 0.1, 0.4) * (t < S('oneside') ? 1 : 0);
    // ---------- chapter 2: flat panels, props, ring
    const flatK = t >= S('flat') - 0.2 && t < S('ring') + 0.8 ? 1 : 0;
    const bow = t < S('props') ? ramp(t, S('flat') + 1.4, E('flat'), 'in') : 0;
    const propK = t < S('ring') ? ramp(t, S('props') + 0.4, E('props') - 0.4) : 1 - ramp(t, S('ring'), S('ring') + 0.6);
    shake += 0.3 * kit.window(t, S('flat') + 2.4, E('flat'), 0.1, 0.4);
    const hoopK = kit.window(t, S('ring') + 1.2, S('term2') + 1.2, 0.5, 0.4);
    // ---------- chapter 3: tall form bursts, then lifts
    const tallK = t >= S('tall') && t < S('lifts') + 0.2;
    const tallPour = t < S('lifts') ? ramp(t, S('tall') + 0.8, S('burst') + 2.4) : 0;
    const burst = t < S('lifts') ? ramp(t, S('burst') + 2.6, E('burst'), 'in') : 0;
    shake += 0.4 * kit.window(t, S('burst') + 2.8, E('burst') + 0.2, 0.1, 0.4);

    // ---------- lifts
    let poured = YS, formBottom = YS, cageTo = -1, pouring = false;
    LT.forEach(([a, b, c, d], k) => {
      const y0 = YS + k * LIFT;
      if (t > a) cageTo = k;
      if (t > a + 0.6) { poured = Math.max(poured, lerp(y0, y0 + LIFT, ramp(t, a + 0.6, b, 'linear'))); pouring = pouring || (t < b && t > a + 0.6); }
      if (t > c && k < NL - 1) formBottom = lerp(y0, y0 + LIFT, ramp(t, c, d));
    });
    const finished = t > LT[3][1] + 0.2;
    if (tallK) poured = lerp(YS, YS + 4 * LIFT * 0.8, tallPour) * (1 - burst * 0) ;
    setLining(t < S('lifts') ? YS : poured);
    if (tallK) setLining(lerp(YS, -1.6, tallPour));
    const formOn = !tallK && !(flatK && t < S('ring') + 0.4);
    FORM.visible = formOn && !(finished && t > S('outro1') + 1.0);
    FORM.position.set(0, formBottom, 0);
    FORM.scale.set(1 - 0.04 * pullK, 1, 1 - 0.1 * pullK);
    PLAT.visible = t > S('lifts') - 0.5 || t < S('flat');
    tallForm.visible = tallK; tallForm.position.y = YS; tallForm.scale.y = 4 * LIFT - 0.05;
    tallForm.scale.x = 1 - 0.0 * burst;
    // rebar cages
    rebar.begin(); rebarV.begin();
    for (let k = 0; k <= cageTo; k++) { const y0 = YS + k * LIFT; for (let i = 0; i < 6; i++) rebar.push(0, y0 + 0.2 + i * 0.32, 0, 1);
      for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; rebarV.push((RI + 0.18) * Math.cos(a), y0 + LIFT / 2, (RI + 0.18) * Math.sin(a), 1); } }
    rebar.end(); rebarV.end();
    // ties
    ties.begin();
    if (tiesIn > 0.01) TIES.forEach(([a, y]) => { const r = RI + 0.45 - 0.55 * pullK; ties.push(r * Math.cos(a), YS + y, r * Math.sin(a), tiesIn, 0, -a); });
    ties.end();
    // flat panels (octagon), props
    panels.begin(); props.begin();
    if (flatK) for (let k = 0; k < 8; k++) { const a = Math.PI + (k + 0.5) / 8 * Math.PI * 2 / 2 * 2 - Math.PI, rr = RI - 0.25 - 0.3 * bow * (1 - propK);
      panels.push(rr * Math.cos(a), YS + LIFT / 2, rr * Math.sin(a), 1, 0, -a + Math.PI / 2); }
    if (propK > 0.01) for (let k = 0; k < 24; k++) { const a = k / 12 * Math.PI, y = YS + 0.4 + (k % 3) * 0.6;
      const m = new THREE.Matrix4().compose(V(0, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, Math.PI / 2)), V(1, 2 * (RI - 0.35) * propK, 1)); props.setMatrixAt(k, m); }
    panels.end(); props.end(); props.count = propK > 0.01 ? 24 : 0; props.instanceMatrix.needsUpdate = true;
    // deck + stair tower (grows with the form)
    deck.visible = t > S('lifts') - 0.6;
    const towerH = clamp(formBottom + LIFT + 0.05 - (YS - 0.02), 0.1, 10);
    TOWER.visible = t > S('platform') + 0.2 && !(finished && t > S('outro1') + 1.0);
    towerLegs.forEach(l => { l.scale.y = towerH; l.position.y = towerH / 2; });
    steps.begin(); for (let i = 0; i < 30; i++) { const y = 0.3 + i * 0.32; if (y < towerH - 0.1) steps.push(0, y, i % 2 ? 0.2 : -0.2, 1, i % 2 ? 0.5 : -0.5, 0); } steps.end();

    // concrete particles: spill (ch1), burst (ch3), pour stream
    drops.begin();
    const spill = Math.max(pullK, burst);
    if (spill > 0.3) for (let i = 0; i < 200; i++) { const u = kit.fract(t * 0.9 + rand(i, 1)), a = Math.PI + rand(i, 2) * Math.PI, r = lerp(RI - 0.1, 1.0 * rand(i, 3), u);
      const y = lerp(YS + (pullK > burst ? 1.0 : 0.6), TT - 0.5, u * u); drops.push(r * Math.cos(a), y, Math.min(r * Math.sin(a), -0.05), 1); }
    hose.visible = pouring || (tallK && tallPour > 0 && tallPour < 1) || (t > S('ties') && t < S('oneside') + 0.2);
    if (pouring || (tallK && tallPour > 0 && tallPour < 1) || (t > S('ties') + 2.6 && t < S('oneside'))) for (let i = 0; i < 60; i++) {
      const u = kit.fract(t * 1.3 + rand(i, 4)), top = tallK ? lerp(YS, -1.6, tallPour) : (t < S('lifts') ? YS + 0.2 : poured);
      drops.push(-3.05 + (rand(i, 5) - 0.5) * 0.1, lerp(0.55, top, u * u), -1.1, 1); }
    drops.end();
    // arrows: pressure on the flat panels / tall form, and hoop squeeze
    arrowsR.forEach((ar, i) => {
      if (tallK) { const y = -1.8 - i * 1.0, len = 0.3 + 0.18 * i; ar.set([-(RI + 0.25 + len), y, 0.25], [1, 0, 0], len, ramp(t, S('burst') + 0.2, S('burst') + 1.2) * (1 - burst)); return; }
      const s = i % 2 ? 1 : -1, y = YS + 0.4 + Math.floor(i / 2) * 0.6; ar.set([s * (RI + 0.9), y, 0.25], [-s, 0, 0], 0.8, kit.window(t, S('flat') + 0.6, S('ring') + 1.6, 0.4, 0.4));
    });
    arrowsH.forEach((ar, i) => { const a = Math.PI + (i + 0.5) / 5 * Math.PI, r = RI - 0.35; ar.set([r * Math.cos(a), YS + LIFT + 0.4, r * Math.sin(a)], [-Math.sin(a), 0, Math.cos(a)], 1.1, hoopK); });

    // ---------------------------------------------------------------- camera
    const CUT = { pos: [4, -2, 17], target: [0, -5, -1.5], fov: 40 };
    const DOWN = { pos: [3.2, 7.5, 6.5], target: [0, -5.5, -1.2], fov: 46 };
    const LOW = { pos: [3.5, -5.5, 12], target: [0, -7, -1.5], fov: 40 };
    const cam = kit.camKeys(t, [
      { t: 0, pos: [16, 6, 34], target: [0, -6, -1], fov: 38 },
      { t: S('hook') + 3.6, ...CUT, move: 3.2 },
      { t: S('ties') + 1.0, ...LOW, move: 1.6 },
      { t: S('oneside') + 1.0, ...DOWN, move: 1.6 },
      { t: S('flat') + 0.8, ...LOW, move: 1.4 },
      { t: S('ring') + 1.0, ...DOWN, move: 1.6 },
      { t: S('tall') + 0.6, ...CUT, move: 1.4 },
      { t: S('lifts') + 0.8, pos: [5, -3, 14], target: [0, -6, -1.5], move: 1.6 },
      { t: S('platform') + 0.6, ...DOWN, move: 1.6 },
      { t: S('overbreak') + 0.8, pos: [2.5, -3.2, 10], target: [0, -4.4, -1.5], move: 1.6 },
      { t: S('both') + 1.0, ...CUT, move: 1.6 },
      { t: S('outro1') + 0.6, pos: [2.6, 8.5, 5.5], target: [0, -6, -1.2], fov: 46, move: 2.0 },
      { t: E('outro2') + 1.6, pos: [16, 6, 34], target: [0, -6, -1], move: 2.6 },
    ]);
    if (P) { cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.25); cam.pos[1] += 0.6; }

    let detail = null;
    const dd = (a, b) => kit.window(t, a, b, 0.4, 0.35);
    const D = [[dd(S('oneside') + 0.4, S('term1') + 0.1), detailTies, S('oneside') + 0.4, E('oneside'), [-(RI + 0.3), YS + 1, 0], 'CROSS-SECTION'],
      [dd(S('ring') + 1.4, S('term2') + 0.1), detailHoop, S('ring') + 1.4, E('ring'), [0, YS + LIFT, -RI], 'PLAN VIEW'],
      [dd(S('lifts') + 2.6, E('lifts') + 0.4), detailLifts, S('lifts') + 2.6, E('lifts'), [-RI, YS + 2.5, 0], 'CROSS-SECTION'],
      [dd(S('both') + 1.6, S('term4') + 0.1), detailRef, S('both') + 1.6, E('both'), [-RI, -2, 0], 'INSPIRATION']];
    for (const [p, fn, a, b, anchor, tag] of D) if (p > 0) detail = { svg: fn(ramp(t, a, b, 'linear')), p, anchor, tag };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('OVERBREAK', [-3.6, -1.6, 0.2], S('hook') + 3.0, E('hook')),
      lab('RAISE-BORED HOLE', [0, -11, 0.2], S('hook') + 4.0, E('hook')),
      lab('TIES INTO ROCK', [-(RI + 0.6), YS + 1.6, 0.3], S('ties') + 1.4, S('ties') + 3.6),
      lab('PROPS', [0, YS + 1.6, 0.3], S('props') + 1.0, E('props')),
      lab('ONE TALL FORM', [-(RI + 0.2), -2, 0.3], S('tall') + 0.6, S('burst')),
      lab('TIME-LAPSE', [-9, 3, -1], S('lifts') + 0.2, E('both')),
      lab('WORKING PLATFORM', [0, formBottom + LIFT + 0.7, -1.5], S('platform') + 0.4, S('platform') + 3.0),
      lab('STAIR TOWER', [-1.25, formBottom + 0.6, -1.5], S('platform') + 2.4, E('platform')),
      lab('THICK', [-3.75, -3.6, 0.3], S('fills') + 0.6, E('fills')),
      lab('THIN', [3.2, -2.8, 0.3], S('fills') + 1.2, E('fills')),
      lab('SHAFT LINING', [-3.3, -2.5, 0.3], S('outro2') + 0.2, E('outro2')),
    ];
    return { camera: kit.drift(cam, t, 0.2), sky: ['#9cc9ec', '#e9f1f4'], shake, detail, labels };
  }
  return { update };
}
