// Scaffold on rough rock - a cut-away rock cut: a lumpy rock face at the back, a sloping, cracked rock floor in front.
// Coordinates: x along the face (rock floor high at -x, low at +x), y up, z out of the face toward the viewer.
// The floor's front (z = Z1) is cut open, so the slope and the crack show in section.
// A system scaffold (6 frames x 2 rows, decks at 3 / 5 / 7 m) is built step by step; every "naive" attempt is a
// separate group driven by a rewound time `te`, so its failure plays backwards before the fix.
export default function build({ THREE, kit, scene, T, orient }) {
  const { ramp, clamp, lerp, rand } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';

  // ---------------------------------------------------------------- dimensions
  const X0 = -7, X1 = 7, Z0 = -4, Z1 = 4, BASE = -3, TOP = 9;
  const FX = [-5, -3, -1, 1, 3, 5], ZI = -0.3, ZO = 0.7, ROWS = [ZI, ZO];
  const DECKS = [3, 5, 7], STD_TOP = 8.0, CRACK = 1;
  kit.lights({ sun: [7, 15, 12], extent: 14 });

  // ---------------------------------------------------------------- terrain
  const crackK = (x) => Math.exp(-(((x - CRACK) / 0.32) ** 2));
  const gy = (x, z) => 0.6 - 0.17 * x + 0.12 * Math.sin(1.3 * x + 0.7 * z) + 0.08 * Math.sin(2.9 * z - x) - 1.5 * crackK(x);
  const face = (x, y) => -1.05 - 0.42 * (0.55 * Math.sin(0.9 * x + 0.4 * y) + 0.3 * Math.sin(1.7 * y - 0.5 * x + 1) + 0.25 * Math.sin(2.6 * x + 1.9 * y));
  const rockM = kit.mat.bedrock, floorM = kit.surface(0x7d7f84, 'rock', { scale: 0.3, bump: 2.0, roughness: 0.95 });

  // floor: height-field top + skirts down to BASE
  {
    const NX = 141, NZ = 81, pos = [], idx = [];
    const vx = (i) => X0 + (X1 - X0) * i / (NX - 1), vz = (j) => Z0 + (Z1 - Z0) * j / (NZ - 1);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) pos.push(vx(i), gy(vx(i), vz(j)), vz(j));
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); }
    const skirt = (list) => { const s = pos.length / 3; list.forEach(([x, z]) => pos.push(x, gy(x, z), z, x, BASE, z));
      for (let k = 0; k < list.length - 1; k++) { const a = s + k * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } };
    skirt(Array.from({ length: NX }, (_, i) => [vx(i), Z1]));                       // front (cut face)
    skirt(Array.from({ length: NZ }, (_, j) => [X1, vz(NZ - 1 - j)]));               // right
    skirt(Array.from({ length: NZ }, (_, j) => [X0, vz(j)]));                        // left
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, floorM); m.receiveShadow = true; m.castShadow = true; scene.add(m);
    floorM.side = THREE.DoubleSide;
  }
  // rock face: displaced plane + caps at the two ends and on top
  {
    const g = new THREE.PlaneGeometry(X1 - X0, TOP - BASE, 112, 96); g.translate(0, (TOP + BASE) / 2, 0);
    const p = g.attributes.position; for (let v = 0; v < p.count; v++) p.setZ(v, face(p.getX(v), p.getY(v)));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, rockM); m.castShadow = m.receiveShadow = true; scene.add(m);
    const back = kit.box(X1 - X0, TOP - BASE, -1.6 - Z0, rockM, [0, (TOP + BASE) / 2, (Z0 - 1.6) / 2]); scene.add(back);
    for (const x of [X0, X1]) { // end caps: the face curve at x, back to z = -1.6
      const pts = []; for (let y = BASE; y <= TOP + 1e-6; y += 0.25) pts.push([-face(x, y), y]); pts.push([1.6, TOP], [1.6, BASE]);
      const cap = kit.profile(rockM, x - 0.015, x + 0.015); cap.set(pts); cap.rotation.y = Math.PI / 2; cap.position.set(0, 0, 0); scene.add(cap);
      // profile local x = -z_world, local z = world x
    }
    const capTop = kit.profile(rockM, TOP - 0.02, TOP + 0.04); const tp = []; for (let x = X0; x <= X1 + 1e-6; x += 0.25) tp.push([x, -face(x, TOP)]); tp.push([X1, -Z0], [X0, -Z0]);
    capTop.set(tp); capTop.rotation.x = -Math.PI / 2; scene.add(capTop);
    // a few trees on top of the cut
    for (let i = 0; i < 6; i++) { const tr = kit.models.tree({ seed: i * 5 + 2, height: 1.3 + rand(i, 3) * 0.8 }); tr.position.set(-6 + i * 2.4 + rand(i, 4), TOP + 0.04, -2.6 - rand(i, 5) * 1.2); scene.add(tr); }
  }

  // ---------------------------------------------------------------- scaffold kit
  const galv = kit.mat.paint(0xaeb6bd, { metalness: 0.5, roughness: 0.4 });
  const orange = kit.mat.paint(0xe8772e), wood = kit.surface(0xb5865a, 'grass', { scale: 1.6, bump: 0.6 });
  const deckM = kit.mat.paint(0x8f979e, { roughness: 0.6 }), dark = kit.mat.paint(0x2c3036);
  const up = new THREE.Vector3(0, 1, 0);
  const tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  const tube = (a, b, r = 0.035, m = galv) => { const o = new THREE.Mesh(tubeGeo, m); const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.scale.set(r, A.distanceTo(B), r); o.quaternion.setFromUnitVectors(up, B.sub(A).normalize()); o.castShadow = true; return o; };
  const rosetteGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.025, 8);

  const scaf = new THREE.Group(); scene.add(scaf);       // everything of the final scaffold; sways about its base line
  const parts = [];
  const add = (o, t, drop = 0.6, parent = scaf) => { parent.add(o); parts.push({ o, t, base: o.position.clone(), drop }); return o; };
  const timesFor = (a, b, n) => Array.from({ length: n }, (_, i) => lerp(a, b, n > 1 ? i / (n - 1) : 0));

  // standard bottoms on the 0.5 m node grid: each leg starts at its own level, decks stay level
  const sbOf = (x, z) => { const g = gy(x, z) + 0.15; return 3 - 0.5 * Math.floor((3 - g) / 0.5); };
  const hang = (x) => x === CRACK;                         // standards over the crack hang from the lattice beams
  const SB = (x, z) => (hang(x) ? 2.5 : sbOf(x, z));

  // ---- ch1 + ch2: sole boards and base jacks
  const jackT = {}; // when each foot is placed
  const legs = [];
  FX.forEach((x, i) => ROWS.forEach((z) => { if (!hang(x)) legs.push([x, z, i]); }));
  const leftLegs = legs.filter(([x]) => x < 0), rightLegs = legs.filter(([x]) => x > 0);
  const t1 = timesFor(S('jack') + 0.4, E('pad') - 1.2, leftLegs.length), t2 = timesFor(S('system') + 0.1, S('system') + 1.4, rightLegs.length);
  leftLegs.forEach((l, k) => (jackT[l[0] + ',' + l[1]] = t1[k])); rightLegs.forEach((l, k) => (jackT[l[0] + ',' + l[1]] = t2[k]));
  const nuts = [];
  legs.forEach(([x, z]) => {
    const t = jackT[x + ',' + z], g = gy(x, z), sb = SB(x, z);
    add(kit.box(0.28, 0.05, 0.5, wood, [x, g + 0.03, z]), t, 0.5);
    add(kit.box(0.18, 0.02, 0.18, dark, [x, g + 0.075, z]), t + 0.1, 0.5);
    add(tube([x, g + 0.07, z], [x, sb + 0.15, z], 0.018, dark), t + 0.15, 0.5);
    const nut = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 6), orange), t + 0.2, 0.5); nut.position.set(x, sb - 0.02, z); nut.castShadow = true;
    parts.at(-1).base = nut.position.clone(); nuts.push(nut);
  });
  // ---- standards with rosettes every 0.5 m
  const stdT = {};
  const stdLegs = FX.flatMap(x => ROWS.map(z => [x, z]));
  const sysLegs = stdLegs.filter(([x]) => !hang(x)), ts = timesFor(S('system') + 1.4, E('system') - 0.2, sysLegs.length);
  sysLegs.forEach(([x, z], k) => (stdT[x + ',' + z] = ts[k]));
  stdLegs.filter(([x]) => hang(x)).forEach(([x, z], k) => (stdT[x + ',' + z] = S('carry') + 0.2 + k * 0.5));
  const rosettes = [];
  stdLegs.forEach(([x, z]) => {
    const sb = SB(x, z), t = stdT[x + ',' + z];
    add(tube([x, sb, z], [x, STD_TOP, z], 0.03), t, 1.5);
    for (let y = sb + 0.5; y < STD_TOP - 0.1; y += 0.5) { const r = new THREE.Mesh(rosetteGeo, galv); r.position.set(x, y, z); rosettes.push(r); add(r, t, 1.5); }
  });
  // ---- lattice beams over the crack (both rows), from the standard at -1 to the one at 3
  const beamGrp = [];
  ROWS.forEach((z, k) => {
    const g = new THREE.Group(); const yb = 2.0, yt = 2.45, xa = -1, xb = 3;
    g.add(tube([xa, yb, z], [xb, yb, z], 0.03, orange), tube([xa, yt, z], [xb, yt, z], 0.03, orange));
    for (let i = 0; i < 8; i++) { const x0 = xa + i * 0.5, x1 = x0 + 0.5; g.add(tube([x0, i % 2 ? yt : yb, z], [x1, i % 2 ? yb : yt, z], 0.018, orange)); }
    for (let i = 0; i <= 8; i++) g.add(tube([xa + i * 0.5, yb, z], [xa + i * 0.5, yt, z], 0.016, orange));
    add(g, S('beam') + 0.5 + k * 0.9, 1.2); beamGrp.push(g);
  });
  // ---- ledgers, transoms, decks per bay and level
  const BAY = [0, 1, 2, 3, 4], bayX = (b) => [FX[b], FX[b + 1]];
  const bayT = (b, li) => b === 2 || b === 3 ? S('carry') + 1.0 + (b - 2) * 0.6 + li * 0.25 : S('step') + 0.1 + ([0, 1, 4].indexOf(b) * 3 + li) * 0.42;
  const decks = [];
  BAY.forEach((b) => DECKS.forEach((y, li) => {
    const [xa, xb] = bayX(b), t = bayT(b, li);
    ROWS.forEach((z) => add(tube([xa, y, z], [xb, y, z]), t, 1.0));
    add(tube([xa, y, ZI], [xa, y, ZO]), t, 1.0); add(tube([xb, y, ZI], [xb, y, ZO]), t, 1.0);
    decks.push(add(kit.box(xb - xa - 0.08, 0.05, ZO - ZI - 0.06, deckM, [(xa + xb) / 2, y + 0.06, (ZI + ZO) / 2]), t + 0.12, 1.0));
  }));
  // ---- ladder (outside bay 0)
  const ladder = new THREE.Group(); { const g0 = gy(-4, 1.0);
    ladder.add(tube([-4.25, g0, 1.0], [-4.25, 7.9, 1.0], 0.025, kit.mat.paint(0xd9a23a)), tube([-3.75, g0, 1.0], [-3.75, 7.9, 1.0], 0.025, kit.mat.paint(0xd9a23a)));
    for (let y = g0 + 0.3; y < 7.8; y += 0.3) ladder.add(tube([-4.25, y, 1.0], [-3.75, y, 1.0], 0.018, kit.mat.paint(0xd9a23a))); }
  add(ladder, E('step') - 0.2, 1.0);
  // ---- inside brackets + infill boards (ch4), sized to the face in each bay
  const gapInfo = [];
  BAY.forEach((b) => DECKS.forEach((y, li) => {
    const [xa, xb] = bayX(b); let fz = -9; for (let x = xa; x <= xb; x += 0.1) for (const dy of [0, 0.15, 0.3]) fz = Math.max(fz, face(x, y + dy));
    const inner = fz + 0.08, w = ZI - 0.04 - inner; gapInfo.push({ b, y, xa, xb, fz, w });
    if (w < 0.08) return;
    const t = S('brackets') + 0.2 + (b * 3 + li) * 0.22;
    for (const x of [xa, xb]) { add(tube([x, y, ZI], [x, y, inner + 0.02], 0.03, galv), t, 0.8); add(tube([x, y - 0.45, ZI], [x, y - 0.02, inner + 0.08], 0.022, galv), t, 0.8); }
    add(kit.box(xb - xa - 0.08, 0.05, w, wood, [(xa + xb) / 2, y + 0.06, inner + w / 2]), t + 0.12, 0.8);
  }));
  // ---- guardrails + toe boards on the open side (ch4)
  BAY.forEach((b) => DECKS.forEach((y, li) => {
    const [xa, xb] = bayX(b), t = S('rails') + 0.1 + (b * 3 + li) * 0.17;
    add(tube([xa, y + 0.5, ZO], [xb, y + 0.5, ZO]), t, 0.8); add(tube([xa, y + 1.0, ZO], [xb, y + 1.0, ZO]), t, 0.8);
    add(kit.box(xb - xa - 0.08, 0.15, 0.025, orange, [(xa + xb) / 2, y + 0.165, ZO - 0.05]), t, 0.8);
  }));
  // ---- diagonals in the outer row (ch5)
  BAY.forEach((b) => [[3, 5], [5, 7]].forEach(([ya, yb], k) => {
    const [xa, xb] = bayX(b), flip = (b + k) % 2;
    add(tube([flip ? xb : xa, ya, ZO + 0.06], [flip ? xa : xb, yb, ZO + 0.06], 0.026, orange), S('brace') + 0.1 + (b * 2 + k) * 0.2, 0.8);
  }));
  // ---- ties into the rock (ch5): inner standards at the deck levels
  const ties = [];
  FX.forEach((x, i) => [4, 6].forEach((y, k) => {
    const fz = face(x, y), t = S('anchor') + 0.2 + (i * 2 + k) * 0.32;
    const g = new THREE.Group();
    g.add(tube([x, y, ZI], [x, y, fz - 0.05], 0.03, orange));
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12), dark); eye.position.set(x, y, fz + 0.02); g.add(eye);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), dark); plate.rotation.x = Math.PI / 2; plate.position.set(x, y, fz + 0.0); g.add(plate);
    add(g, t, 0.0); ties.push({ g, t, x, y, fz });
  }));
  // ---- netting (ch5) and the green tag (ch6)
  const netM = new THREE.MeshBasicMaterial({ color: 0x3f8f5a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.2, 20, 10), netM); net.position.set(0, 5.45, ZO + 0.14); scaf.add(net);
  const netBase = net.geometry.attributes.position.array.slice();
  const tag = kit.box(0.3, 0.4, 0.03, kit.mat.paint(0x2fa84f, { emissive: 0x0c3a18 }), [-3.6, gy(-3.6, 1.0) + 1.4, 1.06]); scaf.add(tag);

  // ---------------------------------------------------------------- naive attempts (each its own group)
  const mkFrame = (xs, bottom, deckY) => { // simple frame: standards from per-leg bottoms, one ledger level + deck
    const g = new THREE.Group();
    xs.forEach((x) => ROWS.forEach((z) => g.add(tube([x, bottom(x, z), z], [x, deckY + 1.0, z], 0.03))));
    for (let b = 0; b < xs.length - 1; b++) { ROWS.forEach((z) => g.add(tube([xs[b], deckY, z], [xs[b + 1], deckY, z])));
      g.add(kit.box(xs[b + 1] - xs[b] - 0.08, 0.05, ZO - ZI - 0.06, deckM, [(xs[b] + xs[b + 1]) / 2, deckY + 0.06, (ZI + ZO) / 2])); }
    xs.forEach((x) => g.add(tube([x, deckY, ZI], [x, deckY, ZO])));
    scene.add(g); return g;
  };
  // ch1: tubes straight on the sloping rock
  const naive1 = mkFrame([-5, -3], (x, z) => gy(x, z), 3);
  const load1 = new THREE.Group(); load1.add(kit.box(0.9, 0.5, 0.7, kit.mat.paint(0xc9a35e), [0, 0.25, 0])); load1.userData.skip = true; naive1.add(load1); load1.position.set(-4.2, 3.085, 0.2);
  // ch2: legs on stacked loose stones
  const naive2 = mkFrame([3, 5], () => 1.0, 3);
  const stoneM = kit.mat.rock, stones = [];
  [3, 5].forEach((x) => ROWS.forEach((z) => { const g = gy(x, z); const n = Math.max(2, Math.ceil((1.0 - g) / 0.32));
    for (let k = 0; k < n; k++) { const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), stoneM); s.castShadow = true; scene.add(s); stones.push({ s, x, z, y: g + 0.16 + k * (1.0 - g - 0.16) / n, k }); } }));
  // ch3: a board across the crack, a leg on it
  const plankL = kit.box(0.66, 0.05, 0.4, wood), plankR = kit.box(0.66, 0.05, 0.4, wood); scene.add(plankL, plankR);
  const naive3 = new THREE.Group(); naive3.add(tube([CRACK, 0, ZO], [CRACK, 3.5, ZO], 0.03), kit.box(0.18, 0.04, 0.18, dark, [CRACK, 0.0, ZO])); scene.add(naive3);
  // ch4: a dropped hammer
  const hammer = new THREE.Group(); hammer.add(kit.box(0.08, 0.32, 0.05, kit.mat.paint(0x8a5a2e), [0, 0, 0]), kit.box(0.2, 0.07, 0.1, dark, [0, 0.17, 0])); scene.add(hammer);
  const gapM = new THREE.MeshBasicMaterial({ color: 0xe0453a, transparent: true, opacity: 0, depthWrite: false });
  const gaps = gapInfo.filter(g => g.w > 0.08).map(g => { const m = new THREE.Mesh(new THREE.BoxGeometry(g.xb - g.xa - 0.1, 0.04, g.w), gapM); m.position.set((g.xa + g.xb) / 2, g.y + 0.09, g.fz + 0.08 + g.w / 2); scene.add(m); return m; });
  // people
  const crew = kit.models.person(); scene.add(crew);
  const loader = kit.models.person({ vest: 0xff7a1a }); loader.userData.skip = true; naive1.add(loader); loader.rotation.y = 0.5;
  const inspector = kit.models.person({ vest: 0xffd23f }); scene.add(inspector);
  const climber = kit.models.person(); scene.add(climber);
    const windArrows = Array.from({ length: 5 }, () => { const a = kit.arrow(0x8fb8d8, 0.07); scene.add(a); return a; });
  const red = Array.from({ length: 3 }, () => { const a = kit.arrow(0xe0453a, 0.08); scene.add(a); return a; });

  // ---------------------------------------------------------------- 2D close-ups
  const detailJack = (p) => { const e = 60 * Math.sin(p * 6) * (1 - clamp(p * 1.4 - 0.6));
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M0 620 L1000 560 V700 H0 Z" fill="#7d7f84"/>
      <rect x="380" y="560" width="240" height="34" fill="#c8955f" transform="rotate(-3.4 500 577)"/>
      <rect x="425" y="530" width="150" height="16" fill="#2c3036"/>
      <rect x="490" y="${250 + e}" width="20" height="${290 - e}" fill="#55606b"/>
      <rect x="470" y="${330 + e}" width="60" height="26" fill="#e8772e"/>
      <rect x="474" y="${80 + e}" width="52" height="250" fill="#aeb6bd"/>
      <path d="M560 ${300 + e} v-70 m0 0 l-14 22 m14 -22 l14 22 M560 ${380 + e} v70 m0 0 l-14 -22 m14 22 l14 -22" stroke="#2b2b2b" stroke-width="6" fill="none" ${kit.fade(p * 3 - 0.3)}/>
      <g ${kit.fade(p * 3 - 1.4)}><rect x="640" y="130" width="300" height="56" rx="10" fill="#e9d45a" stroke="#8a6d00" stroke-width="4"/><circle cx="790" cy="158" r="16" fill="#9ad26a"/><path d="M770 140 v36 M810 140 v36" stroke="#8a6d00" stroke-width="3"/></g>
      <g ${kit.fade(p * 3)}><text x="60" y="150" font-size="32" font-weight="900" fill="#2b2b2b">STANDARD</text><text x="60" y="360" font-size="32" font-weight="900" fill="#e8772e">SCREW NUT</text>
      <text x="60" y="410" font-size="24" font-weight="700" fill="#6d685c">wind up or down</text></g>
      <g ${kit.fade(p * 3 - 0.8)}><text x="660" y="470" font-size="30" font-weight="900" fill="#2b2b2b">BASE PLATE</text><text x="660" y="660" font-size="28" font-weight="900" fill="#ffffff">SOLE BOARD ON ROCK</text></g>
      <text x="790" y="230" text-anchor="middle" font-size="26" font-weight="900" fill="#2f7d4f" ${kit.fade(p * 3 - 1.6)}>LEVEL</text>`); };
  const detailNode = (p) => { const k = clamp(p * 1.6 - 0.3);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="470" y="40" width="60" height="620" fill="#aeb6bd"/>
      ${[110, 230, 350, 470, 590].map(y => `<rect x="430" y="${y}" width="140" height="18" rx="6" fill="#8f979e"/>`).join('')}
      <rect x="${570 + 260 * (1 - k)}" y="340" width="330" height="36" fill="#aeb6bd"/>
      <path d="M${570 + 260 * (1 - k)} 330 h40 v56 h-40 z" fill="#55606b"/>
      <path d="M${590 + 260 * (1 - k)} 300 v${k > 0.95 ? 120 : 30}" stroke="#e8772e" stroke-width="12"/>
      <path d="M380 119 v120 M360 119 h40 M360 239 h40" stroke="#2b2b2b" stroke-width="5"/>
      <text x="340" y="190" text-anchor="end" font-size="32" font-weight="900" fill="#2b2b2b">0.5 m</text>
      <text x="80" y="420" font-size="32" font-weight="900" fill="#2b2b2b" ${kit.fade(p * 3 - 0.3)}>ROSETTE</text>
      <text x="80" y="460" font-size="24" font-weight="700" fill="#6d685c" ${kit.fade(p * 3 - 0.3)}>a node every half metre</text>
      <text x="720" y="300" font-size="30" font-weight="900" fill="#2b2b2b" ${kit.fade(p * 3 - 1.2)}>LEDGER</text>
      <text x="720" y="440" font-size="26" font-weight="900" fill="#e8772e" ${kit.fade(p * 3 - 1.8)}>WEDGE LOCKS IT</text>`); };
  const detailBeam = (p) => { const k = clamp(p * 1.5);
    const tri = Array.from({ length: 8 }, (_, i) => `M${180 + i * 80} ${i % 2 ? 300 : 380} L${260 + i * 80} ${i % 2 ? 380 : 300}`).join(' ');
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M0 520 L420 500 L470 690 L530 690 L580 505 L1000 480 V700 H0 Z" fill="#7d7f84"/>
      <rect x="160" y="80" width="22" height="440" fill="#aeb6bd"/><rect x="818" y="80" width="22" height="420" fill="#aeb6bd"/>
      <g ${kit.fade(k * 2)}><path d="M180 300 H820 M180 380 H820 ${tri}" stroke="#e8772e" stroke-width="12" fill="none"/></g>
      <rect x="489" y="${80 - 220 * (1 - clamp(p * 2.2 - 1))}" width="22" height="220" fill="#aeb6bd" ${kit.fade(p * 3 - 1.3)}/>
      <text x="500" y="460" text-anchor="middle" font-size="32" font-weight="900" fill="#e8772e" ${kit.fade(p * 3 - 0.4)}>LATTICE BEAM</text>
      <text x="500" y="640" text-anchor="middle" font-size="28" font-weight="900" fill="#ffffff">CRACK</text>
      <text x="500" y="50" text-anchor="middle" font-size="24" font-weight="800" fill="#6d685c" ${kit.fade(p * 3 - 1.6)}>the leg above hangs from the beam</text>`); };
  const detailTie = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M0 0 H330 Q380 200 320 350 Q290 520 360 700 H0 Z" fill="#777c83"/>
      <rect x="${330 - 260}" y="335" width="260" height="30" fill="#55606b" ${kit.fade(p * 4)}/>
      <rect x="${330 - 260}" y="328" width="${260 * clamp(p * 3 - 0.5)}" height="44" fill="#b9b4aa" opacity=".8"/>
      <circle cx="372" cy="350" r="30" fill="none" stroke="#2c3036" stroke-width="12" ${kit.fade(p * 3 - 0.8)}/>
      <rect x="400" y="336" width="${480 * clamp(p * 3 - 1.2)}" height="28" fill="#e8772e"/>
      <rect x="870" y="60" width="44" height="600" fill="#aeb6bd"/>
      <rect x="850" y="326" width="84" height="48" fill="#55606b" ${kit.fade(p * 3 - 1.8)}/>
      <g ${kit.fade(p * 3 - 0.2)}><text x="40" y="440" font-size="30" font-weight="900" fill="#ffffff">ANCHOR</text><text x="40" y="478" font-size="22" font-weight="700" fill="#e9e6df">drilled into solid rock</text></g>
      <text x="560" y="310" font-size="30" font-weight="900" fill="#e8772e" ${kit.fade(p * 3 - 1.2)}>TIE TUBE</text>
      <text x="760" y="430" font-size="26" font-weight="900" fill="#2b2b2b" ${kit.fade(p * 3 - 1.8)}>COUPLER</text>`);
  const detailTag = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="300" y="70" width="400" height="560" rx="24" fill="#2fa84f"/><circle cx="500" cy="120" r="18" fill="#f7f5ef"/>
      <text x="500" y="230" text-anchor="middle" font-size="58" font-weight="900" fill="#ffffff">SAFE</text>
      <text x="500" y="290" text-anchor="middle" font-size="40" font-weight="900" fill="#ffffff">TO USE</text>
      <g font-size="24" font-weight="800" fill="#e8f7ec" ${kit.fade(p * 3 - 0.6)}><text x="340" y="380">Inspected by: ________</text><text x="340" y="430">Date: ________</text><text x="340" y="480">Max load: ________</text></g>
      <text x="500" y="590" text-anchor="middle" font-size="22" font-weight="800" fill="#d7f0dd">EXAMPLE</text>`);

  // ---------------------------------------------------------------- helpers
  const rew = (t, a0, r0, r1) => (t < r0 ? t : t < r1 ? lerp(r0, a0, kit.ease.inOut((t - r0) / (r1 - r0))) : a0);
  const R1 = [E('skid') - 0.4, S('jack') + 0.4], R2 = [E('stones') - 0.3, S('system') + 0.1], R3 = [E('plank') - 0.3, S('beam') + 0.3];
  const R4 = [E('drop') - 0.3, S('brackets') + 0.2], R5 = [E('sway') - 0.2, S('brace') + 0.3];
  const pivotRot = (g, piv, rx, rz, dx = 0, dy = 0) => { // rotate a group about a world pivot
    g.position.set(0, 0, 0); g.rotation.set(rx, 0, rz); g.updateMatrix();
    const v = new THREE.Vector3(...piv).applyEuler(new THREE.Euler(rx, 0, rz));
    g.position.set(piv[0] - v.x + dx, piv[1] - v.y + dy, piv[2] - v.z); };
  const buildIn = (g, t, a, b) => { // slide the children of a naive group in one by one
    g.children.forEach((c, i) => { if (c.userData.skip) return; if (!c.userData.base) c.userData.base = c.position.clone(); const ti = lerp(a, b, i / Math.max(1, g.children.length - 1));
      c.visible = t >= ti; c.position.copy(c.userData.base); c.position.y += 0.8 * (1 - ramp(t, ti, ti + 0.3, 'out')); }); };

  // ================================================================= per frame
  function update(t) {
    let shake = 0, flash = 0;

    // ---------------- final scaffold build-up
    for (const p of parts) { p.o.visible = t >= p.t; if (!p.o.visible) continue; p.o.position.copy(p.base); p.o.position.y += p.drop * (1 - ramp(t, p.t, p.t + 0.35, 'out')); }
    // screw nuts wind to level (ch1)
    nuts.forEach((n, i) => { n.rotation.y = 6 * ramp(t, S('pad'), E('pad')) + i; });
    // ties: drilled one by one (scale the tie tube in)
    ties.forEach(({ g, t: tt }) => { g.scale.set(1, 1, 1); g.visible = t >= tt; });
    // sway (ch5): lean out and sideways about the base line, then braced + tied
    const t5 = rew(t, S('wind'), R5[0], R5[1]);
    const sway = t >= S('wind') && t < R5[1] ? ramp(t5, S('wind') + 1.6, S('sway') + 1.2, 'inOut') * (1 + 0.15 * Math.sin(t5 * 7)) : 0;
    shake += 0.35 * kit.window(t, S('sway') + 0.2, S('sway') + 1.6, 0.1, 0.5);
    pivotRot(scaf, [0, 0.4, ZO], 0.05 * sway, -0.035 * sway);
    // netting billows
    const netOn = ramp(t, S('wind') + 0.1, S('wind') + 0.9) * (1 - ramp(t, S('inspect') - 0.5, S('inspect') + 0.2));
    netM.opacity = 0.42 * netOn; net.visible = netOn > 0.01;
    if (net.visible) { const a = net.geometry.attributes.position; for (let v = 0; v < a.count; v++) { const x = netBase[v * 3], y = netBase[v * 3 + 1];
      a.setZ(v, (0.12 + 0.08 * Math.sin(t * 3 + x * 0.8)) * (1 - Math.abs(x) / 5) * (1 - (y / 2.6) ** 2) * (t < R5[1] ? 1 : 0.3)); } a.needsUpdate = true; }
    windArrows.forEach((w, i) => { const u = (t * 0.9 + i * 0.37) % 1, k = kit.window(t, S('wind') + 0.3, E('sway') - 0.1, 0.4, 0.4);
      w.set([-7.5 + 3.5 * u, 3.5 + i * 1.0, 1.4 + 0.3 * Math.sin(i)], [1, 0, 0.25], 1.6, k); });
    tag.visible = t > S('tag') + 0.3;

    // ---------------- naive 1: legs straight on sloping rock, skid and topple
    const te1 = rew(t, S('naive'), R1[0], R1[1]);
    naive1.visible = t < R1[1] && te1 > S('naive') + 0.3;
    if (naive1.visible) {
      buildIn(naive1, te1, S('naive') + 0.4, E('naive') - 0.6);
      const k = ramp(te1, S('skid') + 1.6, S('skid') + 3.2, 'in'), slide = ramp(te1, S('skid') + 0.8, S('skid') + 2.0, 'in');
      pivotRot(naive1, [-3, gy(-3, ZO), ZO], 0.25 * k, -0.85 * k, 0.55 * slide, -0.12 * slide);
      load1.visible = te1 > S('skid') + 0.2; load1.position.y = 3.085 + 1.2 * (1 - ramp(te1, S('skid') + 0.2, S('skid') + 0.6, 'in'));
    }
    shake += 0.55 * kit.window(t, S('skid') + 3.0, S('skid') + 3.9, 0.05, 0.6);
    red[0].set([-4.6, 3.9, 0.2], [0, -1, 0], 0.7, kit.window(te1, S('skid') + 0.5, S('skid') + 1.8, 0.3, 0.3) * (t < R1[1] ? 1 : 0));

    // ---------------- naive 2: legs on loose stones
    const te2 = rew(t, S('stones'), R2[0], R2[1]);
    const n2on = t > S('stones') && t < R2[1] && te2 > S('stones') + 0.1;
    naive2.visible = n2on;
    const roll = ramp(te2, S('stones') + 1.6, S('stones') + 2.6, 'in');
    if (n2on) { buildIn(naive2, te2, S('stones') + 0.3, S('stones') + 1.2); pivotRot(naive2, [3, 1.0, ZI], -0.12 * roll, -0.25 * roll, 0, -0.55 * roll); }
    stones.forEach(({ s, x, z, y, k }, i) => { s.visible = n2on; if (!n2on) return;
      const d = roll * (0.6 + 0.5 * rand(i, 2)), ang = rand(i, 3) * 2 - 0.3;
      const nx = x + Math.cos(ang) * d * 1.6, nz = z + Math.sin(ang) * d * 1.2 + d;
      s.position.set(nx, lerp(y, gy(nx, nz) + 0.15, roll), nz); s.rotation.set(d * 4, d * 3, 0); void k; });
    shake += 0.4 * kit.window(t, S('stones') + 2.4, S('stones') + 3.2, 0.05, 0.5);

    // ---------------- naive 3: a board across the crack
    const te3 = rew(t, S('plank'), R3[0], R3[1]);
    const n3 = t > S('plank') && t < R3[1] && te3 > S('plank') + 0.1;
    plankL.visible = plankR.visible = naive3.visible = n3;
    if (n3) {
      const brk = ramp(te3, S('plank') + 1.8, S('plank') + 2.5, 'in'), pin = ramp(te3, S('plank') + 0.2, S('plank') + 0.6, 'out');
      const yL = gy(CRACK - 0.6, ZO), yR = gy(CRACK + 0.6, ZO), yP = Math.max(yL, yR) + 0.03;
      plankL.position.set(CRACK - 0.34 + 0.25 * brk, yP - 0.7 * brk, ZO); plankL.rotation.set(0, 0, -1.0 * brk);
      plankR.position.set(CRACK + 0.34 - 0.25 * brk, yP - 0.7 * brk, ZO); plankR.rotation.set(0, 0, 1.0 * brk);
      naive3.position.set(0, yP + 0.05 + 1.5 * (1 - pin) - 1.4 * brk, 0); naive3.rotation.set(0, 0, 0.2 * brk);
    }
    shake += 0.4 * kit.window(t, S('plank') + 2.2, S('plank') + 3.0, 0.05, 0.5);

    // ---------------- ch4: gaps, dropped hammer
    const te4 = rew(t, S('drop'), R4[0], R4[1]);
    gapM.opacity = 0.55 * kit.window(t, S('bulge') + 1.0, S('brackets') + 0.6, 0.4, 0.4);
    const hk = ramp(te4, S('drop') + 0.6, S('drop') + 1.6, 'in');
    hammer.visible = t > S('drop') && t < R4[1];
    const gH = gapInfo.find(g => g.b === 1 && g.y === 7) ?? gapInfo[0];
    const hx = (gH.xa + gH.xb) / 2, hz = gH.fz + 0.1 + gH.w * 0.4;
    hammer.position.set(hx, lerp(7.25, gy(hx, hz) + 0.1, hk), hz); hammer.rotation.set(0, 0, hk * 7);

    // ---------------- people
    // crew: walks along the front while building (time-lapse), height follows the rock
    const crewX = t < S('system') ? lerp(-5.6, -0.6, ramp(t, S('jack'), E('pad'))) : t < S('crack') ? lerp(-0.6, 5.0, ramp(t, S('system'), E('step'))) : t < S('bulge') ? lerp(5.0, 1.0, ramp(t, S('beam') - 1, E('carry'))) : lerp(1.0, 5.4, ramp(t, S('anchor'), E('anchor')));
    const crewZ = 1.55;
    crew.visible = t > S('jack') - 0.3 && t < S('inspect') + 0.2;
    crew.position.set(crewX, gy(crewX, crewZ), crewZ); crew.rotation.y = Math.PI; crew.walk(crewX / 0.32, 0.6);
    // load on the naive deck: a worker steps up
    loader.visible = naive1.visible && te1 > S('skid');
    if (loader.visible) loader.position.set(-3.6, 3.085 + 1.0 * (1 - ramp(te1, S('skid'), S('skid') + 0.5, 'in')), 0.3);
    // inspector (ch6)
    const ix = lerp(5.5, -3.3, ramp(t, S('inspect') - 0.3, E('inspect') + 0.6, 'linear'));
    inspector.visible = t > S('inspect') - 0.4;
    inspector.position.set(ix, gy(ix, 1.75), 1.75); inspector.rotation.y = -Math.PI / 2; inspector.walk(ix / 0.32, t < E('inspect') + 0.6 ? 1 : 0);
    inspector.wave(kit.window(t, S('tag') + 0.1, S('tag') + 1.4, 0.3, 0.3));
    // climber: up the ladder after the tag, then a second worker already on top deck in the outro
    const cy = ramp(t, S('tag') + 1.6, E('outro1'), 'linear');
    climber.visible = t > S('tag') + 1.4;
    climber.position.set(-4.0, lerp(gy(-4, 1.25), 6.9, cy), 1.27); climber.rotation.y = Math.PI; climber.walk(cy * 40, cy > 0 && cy < 1 ? 0.5 : 0);

    // ---------------------------------------------------------------- camera
    const WIDE = { pos: [5, 5.2, 17], target: [0, 3.6, -0.5], fov: 40 };
    const LOW = { pos: [-1.5, 2.2, 9], target: [-4, 1.6, 0], fov: 40 };
    const RIGHT = { pos: [7.5, 2.8, 10], target: [3.2, 1.6, 0], fov: 40 };
    const CRK = { pos: [3.5, 2.5, 9.5], target: [1.0, 1.0, 0.5], fov: 40 };
    const TOPV = { pos: [3.5, 10.5, 6.5], target: [0, 6.6, -0.6], fov: 42 };
    const SIDE = { pos: [13, 5.5, 12], target: [0, 4, 0], fov: 40 };
    const cam = kit.camKeys(t, [
      { t: 0, pos: [6, 7, 20], target: [0, 4, -1], fov: 40 },
      { t: S('naive') + 1.2, ...LOW, move: 2.0 },
      { t: S('skid') + 1.0, pos: [-2, 3.4, 11], target: [-3.6, 2.0, 0], move: 1.4 },
      { t: S('jack') + 0.8, pos: [-2.5, 1.9, 6.5], target: [-4.2, 1.2, 0.2], move: 1.6 },
      { t: S('term1') + 0.2, ...WIDE, move: 1.4 },
      { t: S('uneven') + 0.9, ...WIDE, move: 0.8 },
      { t: S('stones') + 0.6, ...RIGHT, move: 1.4 },
      { t: S('system') + 1.2, pos: [4, 4, 13], target: [0, 3.0, 0], move: 1.6 },
      { t: S('step') + 1.0, ...WIDE, move: 1.6 },
      { t: S('crack') + 0.8, ...CRK, move: 1.6 },
      { t: S('beam') + 1.0, pos: [3.5, 3.0, 10.5], target: [1.0, 2.0, 0.2], move: 1.4 },
      { t: S('term3') + 0.5, ...WIDE, move: 1.4 },
      { t: S('bulge') + 1.0, ...TOPV, move: 1.8 },
      { t: S('rails') + 0.6, pos: [6, 8.5, 9], target: [0, 5.8, 0], move: 1.6 },
      { t: S('wind') + 0.8, ...SIDE, move: 1.6 },
      { t: S('anchor') + 0.4, pos: [4, 6.2, 10], target: [-0.5, 4.6, -0.4], move: 1.6 },
      { t: S('term5') + 0.3, ...WIDE, move: 1.2 },
      { t: S('inspect') + 1.2, pos: [1, 3.6, 12], target: [-2.4, 1.9, 1.0], move: 1.6 },
      { t: S('outro1') + 0.6, pos: [5, 8.5, 12.5], target: [0, 5.6, 0], move: 2.2 },
      { t: E('outro2') + 0.8, pos: [7, 8, 22], target: [0, 4, -1], move: 3.0 },
    ]);
    if (P) { cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.15); cam.pos[1] += 0.6; const up = 1.3 * kit.window(t, S('inspect'), E('tag') + 0.4, 1.2, 1.0); cam.pos[1] += up; cam.target[1] += up; }

    // ---------------------------------------------------------------- close-ups + labels
    let detail = null;
    const dw = (a, b) => kit.window(t, a, b, 0.4, 0.35);
    const d1 = dw(S('pad') + 0.6, S('term1') + 0.05), d2 = dw(S('system') + 1.5, S('step') + 1.8), d3 = dw(S('carry') + 0.1, S('term3') + 0.05);
    const d4 = dw(S('anchor') + 0.8, S('term5') + 0.05), d5 = dw(S('tag') + 0.6, E('tag') + 0.3);
    if (d1 > 0) detail = { svg: detailJack(ramp(t, S('pad') + 0.6, E('pad'), 'linear')), p: d1, anchor: [-5, gy(-5, ZO) + 0.15, ZO], tag: 'BASE JACK' };
    if (d2 > 0) detail = { svg: detailNode(ramp(t, S('system') + 1.5, S('step') + 1.2, 'linear')), p: d2, anchor: [-3, 3, ZO], tag: 'SYSTEM NODE' };
    if (d3 > 0) detail = { svg: detailBeam(ramp(t, S('carry') + 0.1, E('carry'), 'linear')), p: d3, anchor: [1, 2.2, ZO], tag: 'SIDE VIEW' };
    if (d4 > 0) detail = { svg: detailTie(ramp(t, S('anchor') + 0.8, E('anchor'), 'linear')), p: d4, anchor: [-1, 4, face(-1, 4)], tag: 'TIE' };
    if (d5 > 0) detail = { svg: detailTag(ramp(t, S('tag') + 0.6, E('tag'), 'linear')), p: d5, anchor: [-3.6, gy(-3.6, 1.0) + 1.4, 1.06], tag: 'SCAFFOLD TAG' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('ROCK FACE', [-2, 7.5, -1], S('hook') + 0.4, E('hook') + 0.3),
      lab('SLOPING ROCK', [3.5, gy(3.5, 2.5) + 0.4, 2.5], S('naive') + 0.3, E('naive')),
      lab('SKIDS', [-2.4, gy(-2.4, ZO) + 0.5, ZO + 0.4], S('skid') + 2.0, E('skid') - 0.4),
      lab('TIME-LAPSE', [-6, 8.6, 0], S('jack') + 0.4, E('pad')),
      lab('HIGH', [-5, gy(-5, 2) + 0.6, 2], S('uneven') + 0.4, E('uneven')),
      lab('LOW', [5, gy(5, 2) + 0.6, 2], S('uneven') + 1.0, E('uneven')),
      lab('LOOSE STONES', [4, 0.9, 1.6], S('stones') + 0.8, S('stones') + 2.0),
      lab('TIME-LAPSE', [-6, 8.6, 0], S('system'), E('step')),
      lab('CRACK', [CRACK, gy(CRACK, 3) + 0.5, 3.0], S('crack') + 0.8, E('crack') + 0.2),
      lab('LATTICE BEAM', [1, 2.75, ZO + 0.2], S('beam') + 1.2, E('beam') + 0.3),
      lab('GAP', [-2, 7.4, -0.6], S('bulge') + 1.4, E('drop')),
      lab('GUARDRAIL', [-2, 8.15, ZO + 0.1], S('rails') + 0.8, E('rails') + 0.2),
      lab('WIND', [-5.6, 6.3, 1.6], S('wind') + 0.8, E('wind')),
      lab('BRACE', [-4, 6.0, ZO + 0.2], S('brace') + 0.5, E('brace') + 0.2),
      lab('TIME-LAPSE', [-6, 8.6, 0], S('brackets'), E('rails')),
    ];
    return { camera: kit.drift(cam, t, 0.2), sky: ['#9cc9ec', '#e9f1f4'], shake, detail, labels, flash };
  }
  return { update };
}
