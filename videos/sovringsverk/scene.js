// Building the screening plant, following the stage plan (v.11 · 16 mar 2027) in date order.
// One diorama: ground block (front cut face at z = ZFRONT shows the rock), a ravine with the temporary bridge on the right,
// the section bins (741) on the left, the screening hall frame (742) in the middle, the fan house (744) behind on the right
// and plinths over an overbreak hollow (fill, 745) in front. A week clock in the corner, plan cards (title, dates, part,
// status) as close-ups. Time jumps between chapters are covered by short white flashes.
export default function build({ THREE, kit, scene, T, orient }) {
  const { ramp, clamp, lerp, rand, mat } = kit;
  const S = T.start, E = T.end;
  const P = orient === 'portrait';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- layout
  const X0 = -20, X1 = 24, ZB = -9, ZM = 0.9, ZFRONT = 5, YB = -6;
  const RAV = [[14.6, 0], [15.6, -3], [17.9, -3], [18.9, 0]];
  const DIPA = { x0: 6.6, x1: 12.4, d: 1.6 };                          // overbreak at the plinths (fill, critical)
  const DIPB = { x0: -15.5, x1: -5.5, d: 0.8 };                        // along the bins (fill along the section bin)
  const BIN = { x0: -15, x1: -6, z0: -5, z1: 0.6, h: 7, t: 0.4, cross: [-12, -9] };
  const COLX = [-3, -0.75, 1.5, 3.75, 6], ROWZ = [-4.5, -2, 0.5], ST = 3.2;   // screening hall grid (lines 10..18), storey
  const FH = { xs: [8.0, 10.2], zs: [-4.5, -2.2], h: 5 };              // fan house
  const PLA = [[7.8, 2.2], [9.6, 2.2], [11.2, 2.2], [7.8, 3.9], [9.6, 3.9], [11.2, 3.9]];   // plinths over the hollow

  kit.lights({ sun: [-18, 34, 30], intensity: 2.5, extent: 26, shadowSize: 2048 });
  const rockM = kit.surface(0x7d8088, 'rock', { scale: 0.25, bump: 2.0, roughness: 0.95 });
  const groundM = kit.surface(0x8c8a84, 'gravel', { scale: 0.45, bump: 1.4 });
  const concM = kit.surface(0xcdc8bc, 'concrete', { roughness: 0.9 });
  const precastM = kit.surface(0xdcd7cb, 'concrete', { roughness: 0.8, bump: 0.8 });
  const fillM = kit.surface(0xa9a59c, 'concrete', { roughness: 0.95, bump: 1.6 });
  const steelM = mat.paint(0x4f6f8f, { roughness: 0.4, metalness: 0.3 });
  const hardoxM = mat.paint(0xd7b42a, { roughness: 0.45, metalness: 0.4 });
  const yel = mat.paint(0xf2b630);
  const structMats = [concM, precastM, fillM, steelM];
  const baseCols = structMats.map(m => m.color.clone());

  // ---------------------------------------------------------------- ground (two profiles so the front can carry the hollows)
  const prof = (m, z0, z1) => { const p = kit.profile(m, z0, z1); scene.add(p); kit.solid(p, 'ground'); return p; };
  const rav = RAV.slice().reverse();
  const dip = (D) => [[D.x1, 0], [D.x1 - 0.4, -D.d], [D.x0 + 0.4, -D.d], [D.x0, 0]];
  prof(groundM, ZB, ZM).set([[X0, YB], [X1, YB], [X1, 0], ...rav, [X0, 0]]);
  prof(rockM, ZM, ZFRONT).set([[X0, YB], [X1, YB], [X1, 0], ...rav, ...dip(DIPA), ...dip(DIPB), [X0, 0]]);
  // fill concrete in the hollows, rising to `level` (0 = full)
  const fillPiece = (D) => { const p = kit.profile(fillM, ZM + 0.03, ZFRONT - 0.03); scene.add(p);
    p.level = (k) => { const y = -D.d + D.d * k - 0.001; p.visible = k > 0.01; if (!p.visible) return;
      const f = (y + D.d) / D.d; p.set([[D.x0 + 0.4 - 0.4 * f, y], [D.x0 + 0.4, -D.d], [D.x1 - 0.4, -D.d], [D.x1 - 0.4 + 0.4 * f, y]]); }; return p; };
  const fillA = fillPiece(DIPA), fillB = fillPiece(DIPB);

  // ---------------------------------------------------------------- temporary bridge + truck
  const BR = new THREE.Group(); scene.add(BR);
  BR.add(kit.box(5.3, 0.24, 2.8, steelM, [16.75, 0.42, 3.0]));
  for (const z of [1.65, 4.35]) { BR.add(kit.box(5.3, 0.1, 0.12, yel, [16.75, 1.3, z])); for (let i = 0; i < 6; i++) BR.add(kit.box(0.08, 0.7, 0.08, yel, [14.4 + i * 0.94, 0.9, z])); }
  for (const x of [14.0, 19.5]) BR.add(kit.box(0.8, 0.3, 3.2, concM, [x, 0.15, 3.0]));
  const truck = kit.models.truck(); truck.rotation.y = Math.PI; scene.add(truck);
  truck.setLoad([[mat.gravel, 0.8]]);

  // ---------------------------------------------------------------- section bins (741)
  const BINS = new THREE.Group(); scene.add(BINS);
  const wb = (w, h, d, p) => { const b = kit.box(w, h, d, concM, p); BINS.add(b); return b; };
  wb(BIN.x1 - BIN.x0, BIN.h, BIN.t, [(BIN.x0 + BIN.x1) / 2, BIN.h / 2, BIN.z0 + BIN.t / 2]);
  const endWall = wb(BIN.t, BIN.h, BIN.z1 - BIN.z0 - BIN.t, [BIN.x0 + BIN.t / 2, BIN.h / 2, (BIN.z0 + BIN.t + BIN.z1) / 2]);
  wb(BIN.t, BIN.h, BIN.z1 - BIN.z0 - BIN.t, [BIN.x1 - BIN.t / 2, BIN.h / 2, (BIN.z0 + BIN.t + BIN.z1) / 2]);
  for (const x of BIN.cross) wb(BIN.t, BIN.h, BIN.z1 - BIN.z0 - BIN.t, [x, BIN.h / 2, (BIN.z0 + BIN.t + BIN.z1) / 2]);
  BINS.remove(endWall); const ENDW = new THREE.Group(); scene.add(ENDW); ENDW.position.set(BIN.x0, 0, 0); endWall.position.x = BIN.t / 2; ENDW.add(endWall);
  const binLines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(BIN.x1 - BIN.x0, BIN.h, BIN.z1 - BIN.z0)), new THREE.LineBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 0.5 }));
  binLines.position.set((BIN.x0 + BIN.x1) / 2, BIN.h / 2, (BIN.z0 + BIN.z1) / 2); scene.add(binLines);
  const BINX = [[BIN.x0 + BIN.t, BIN.cross[0] - BIN.t / 2], [BIN.cross[0] + BIN.t / 2, BIN.cross[1] - BIN.t / 2], [BIN.cross[1] + BIN.t / 2, BIN.x1 - BIN.t]];
  // buttresses on the end wall (triangular ribs)
  const ribs = [-3.8, -1.9, 0].map(z => { const p = kit.profile(concM, z - 0.2, z + 0.2); scene.add(p); return p; });
  // ore in the bins
  const ore = BINX.map(([a, b]) => { const o = kit.box(b - a - 0.06, 1, BIN.z1 - BIN.z0 - BIN.t - 0.1, mat.gravel, [(a + b) / 2, 0, (BIN.z0 + BIN.t + BIN.z1) / 2 - 0.05]); scene.add(o); return o; });
  const cracks = kit.particles(8, { geometry: new THREE.BoxGeometry(0.03, 1, 0.04), material: new THREE.MeshBasicMaterial({ color: 0x2b2b2b }) }); scene.add(cracks);
  // wear: red patches on the back wall, then steel wear plates
  const wearM = new THREE.MeshBasicMaterial({ color: 0xe0453a, transparent: true, opacity: 0.8 });
  const PLATES = []; BINX.forEach(([a, b]) => { for (let y = 0.4; y < BIN.h - 0.6; y += 1.25) for (let x = a + 0.1; x < b - 0.5; x += 1.25) PLATES.push([x + 0.55, y + 0.55]); });
  const plates = kit.particles(PLATES.length, { geometry: new THREE.BoxGeometry(1.15, 1.15, 0.05), material: hardoxM }); scene.add(plates);
  const patches = kit.particles(PLATES.length, { geometry: new THREE.BoxGeometry(0.9, 0.7, 0.03), material: wearM }); scene.add(patches);
  const plateStack = kit.box(1.2, 0.5, 1.2, hardoxM, [-17.6, 0.25, 3.2]); scene.add(plateStack);
  // roof: precast slabs + topping
  const SLABS = Array.from({ length: 8 }, (_, i) => BIN.x0 + 0.56 + i * 1.125);
  const slabs = kit.particles(SLABS.length, { geometry: new THREE.BoxGeometry(1.1, 0.3, BIN.z1 - BIN.z0), material: precastM, cast: true }); scene.add(slabs);
  const topping = kit.box(BIN.x1 - BIN.x0, 0.1, BIN.z1 - BIN.z0, concM, [(BIN.x0 + BIN.x1) / 2, BIN.h + 0.35, (BIN.z0 + BIN.z1) / 2]); scene.add(topping);
  // scaffold inside the middle bin
  const SCAF = new THREE.Group(); scene.add(SCAF);
  for (const x of [BINX[1][0] + 0.4, BINX[1][1] - 0.4]) for (const z of [-4.2, -2.8]) SCAF.add(kit.box(0.06, 6.2, 0.06, yel, [x, 3.1, z]));
  for (let y = 1; y < 6.5; y += 1.2) { SCAF.add(kit.box(BINX[1][1] - BINX[1][0] - 0.95, 0.05, 1.3, mat.paint(0x9c6a3c), [(BINX[1][0] + BINX[1][1]) / 2, y, -3.5])); }
  // tendons (x-ray), frost, tent, heaters
  const tendM = new THREE.MeshBasicMaterial({ color: 0xe0453a, transparent: true, opacity: 0.9, depthTest: false });
  const TEND = new THREE.Group(); TEND.renderOrder = 8; scene.add(TEND);
  for (const y of [1.5, 3.0, 4.5, 6.0]) { const m = new THREE.Mesh(new THREE.BoxGeometry(BIN.x1 - BIN.x0 - 0.2, 0.06, 0.06), tendM); m.position.set((BIN.x0 + BIN.x1) / 2, y, BIN.z0 + BIN.t / 2); m.renderOrder = 8; TEND.add(m); }
  const snow = kit.particles(400, { geometry: new THREE.SphereGeometry(0.04, 4, 3), material: new THREE.MeshBasicMaterial({ color: 0xffffff }) }); scene.add(snow);
  const tentM = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0.35, depthWrite: false, roughness: 0.9, side: THREE.DoubleSide });
  const TENT = new THREE.Group(); scene.add(TENT);
  { const tb = new THREE.Mesh(new THREE.BoxGeometry(12.6, 9.0, 7.6), tentM); tb.position.set((BIN.x0 + BIN.x1) / 2, 4.5, (BIN.z0 + BIN.z1) / 2 - 0.1); tb.renderOrder = 5; TENT.add(tb);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(12.6, 9.0, 7.6)), new THREE.LineBasicMaterial({ color: 0x9aa3ab })); e.position.copy(tb.position); TENT.add(e);
    for (let i = 0; i < 4; i++) { const h = kit.box(0.5, 0.6, 0.5, mat.paint(0xe0453a, { emissive: 0xff6a00, emissiveIntensity: 0.6 }), [BIN.x0 + 1.4 + i * 2.4, 0.3, 1.25]); TENT.add(h); } }
  const heatGlow = new THREE.PointLight(0xffa040, 0, 14, 1.4); heatGlow.position.set(-10.5, 2, -1); scene.add(heatGlow);

  // ---------------------------------------------------------------- screening hall (742) + fan house (744): precast elements
  const ELEM = [];                                                     // {pos, size, part, mat}
  const col = (x, z, y0, part) => ELEM.push({ p: [x, y0 + ST / 2, z], s: [0.5, ST - 0.02, 0.5], part });
  const beam = (x0, x1, z, y, part) => ELEM.push({ p: [(x0 + x1) / 2, y, z], s: [x1 - x0 - 0.56, 0.42, 0.42], part });
  for (const part of ['S0', 'S1', 'S2']) {
    const xi = part === 'S2' ? [3, 4] : [0, 1, 2], y0 = part === 'S1' ? ST : 0, storeys = part === 'S2' ? [0, ST] : [y0];
    for (const yy of storeys) {
      for (const i of xi) for (const z of ROWZ) col(COLX[i], z, yy, part);
      const pairs = part === 'S2' ? [[2, 3], [3, 4]] : [[0, 1], [1, 2]];
      for (const [a, b] of pairs) for (const z of ROWZ) beam(COLX[a], COLX[b], z, yy + ST - 0.21, part);
    }
  }
  for (const x of FH.xs) for (const z of FH.zs) { ELEM.push({ p: [x, 0.25, z], s: [0.9, 0.5, 0.9], part: 'FHP', m: concM }); ELEM.push({ p: [x, 0.5 + FH.h / 2, z], s: [0.45, FH.h - 0.02, 0.45], part: 'FH' }); }
  for (const z of FH.zs) ELEM.push({ p: [(FH.xs[0] + FH.xs[1]) / 2, 0.5 + FH.h - 0.21, z], s: [FH.xs[1] - FH.xs[0] - 0.5, 0.42, 0.42], part: 'FH' });
  for (const x of FH.xs) ELEM.push({ p: [x, 0.5 + FH.h - 0.21 - 0.5, (FH.zs[0] + FH.zs[1]) / 2], s: [0.42, 0.42, FH.zs[1] - FH.zs[0] - 0.5], part: 'FH' });
  const elems = ELEM.map(e => { const m = kit.box(...e.s, e.m ?? precastM, e.p); scene.add(m); m.home = e.p; return m; });
  const ORDER = { S0: [], S1: [], S2: [], FH: [] };
  ELEM.forEach((e, i) => { if (e.part === 'FHP') ORDER.FH.unshift(i); else ORDER[e.part].push(i); });
  // crane girders + walkways (last)
  const GIRD = new THREE.Group(); scene.add(GIRD);
  for (const z of [ROWZ[0], ROWZ[2]]) { GIRD.add(kit.box(COLX[4] - COLX[0] + 0.4, 0.5, 0.36, steelM, [(COLX[0] + COLX[4]) / 2, 2 * ST + 0.25, z]));
    GIRD.add(kit.box(COLX[4] - COLX[0] + 0.4, 0.05, 0.8, mat.paint(0x7d868f), [(COLX[0] + COLX[4]) / 2, 2 * ST + 0.03, z + (z < 0 ? 0.65 : -0.65)])); }
  // anchors (x-ray) + gravel pad for the crane
  const anchorM = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.95, depthTest: false });
  const ANCH = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) ANCH.push([-2.6 + i * 1.1, 1.6 + j * 1.1]);
  const anchors = kit.particles(ANCH.length, { geometry: new THREE.CylinderGeometry(0.05, 0.05, 1, 6), material: anchorM }); anchors.renderOrder = 9; scene.add(anchors);
  const pad = kit.box(7.4, 0.08, 3.4, mat.gravel, [0.1, 0.0, 2.9]); scene.add(pad);
  const lumps = kit.particles(6, { geometry: new THREE.DodecahedronGeometry(0.3, 0), material: rockM, cast: true }); scene.add(lumps);
  const crane = kit.models.mobileCrane(); scene.add(crane);
  const CR0 = [0.1, 0, 3.0];
  // plinths over the hollow + their red voids
  const plinths = PLA.map(([x, z]) => { const m = kit.box(1.0, 0.7, 1.0, concM, [x, 0.35, z]); scene.add(m); return m; });
  const voidM = new THREE.MeshBasicMaterial({ color: 0xe0453a, transparent: true, opacity: 0.35, depthWrite: false });
  const voids = PLA.map(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.96, DIPA.d - 0.05, 0.96), voidM); m.position.set(x, -DIPA.d / 2 - 0.01, z); scene.add(m); return m; });
  const arrows = Array.from({ length: 3 }, () => { const a = kit.arrow(0xe0453a, 0.14); scene.add(a); return a; });

  // ---------------------------------------------------------------- plan cards (close-ups)
  const STATUS = { klar: ['#2e9d5c', 'Klar'], pagar: ['#f2b630', 'Pågår'], kommande: ['#9aa3ab', 'Kommande'], stall: ['#5b9bd5', 'Ställning'] };
  const card = (x, y, title, dates, part, st, crit, p) => {
    const [c, txt] = STATUS[st], w = 430;
    return `<g ${kit.fade(p)}><rect x="${x}" y="${y}" width="${w}" height="150" rx="10" fill="#ffffff" stroke="${crit ? '#e0453a' : '#d9dde1'}" stroke-width="${crit ? 6 : 2}"/>
      <rect x="${x}" y="${y}" width="10" height="150" fill="${c}"/>
      ${crit ? `<rect x="${x + w - 110}" y="${y - 14}" width="100" height="28" rx="6" fill="#e0453a"/><text x="${x + w - 60}" y="${y + 6}" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">KRITISK</text>` : ''}
      <text x="${x + 28}" y="${y + 46}" font-size="28" font-weight="800" fill="#1f2328">${title}</text>
      <text x="${x + 28}" y="${y + 86}" font-size="21" font-weight="600" fill="#6d7680">${dates}</text>
      <text x="${x + 28}" y="${y + 120}" font-size="19" font-weight="700" fill="#6d7680" letter-spacing="1">${part}</text>
      <rect x="${x + w - 140}" y="${y + 98}" width="118" height="34" rx="8" fill="${c}"/><text x="${x + w - 81}" y="${y + 122}" text-anchor="middle" font-size="20" font-weight="800" fill="#1f2328">${txt}</text></g>`;
  };
  const cards = (list, p) => kit.svg(`<rect width="1000" height="700" fill="#eef7f4"/>${list.map((c, i) => card(c[0], c[1], ...c.slice(2), clamp(p * (list.length + 1) - i))).join('')}`);
  const C1 = (p) => cards([[285, 270, 'Tillfällig bro', '26 aug 2026 – 1 jun 2027', '742 SIKTHALL', 'pagar', false]], p);
  const C2 = (p) => cards([[40, 120, 'Kontrafor linje H-I-J41', '11 feb – 6 apr 2027', '742 SIKTHALL', 'pagar', false], [530, 120, 'Kontrafor linje M13-14', 'v.9 2027', '741 SEKTIONSFICKOR', 'klar', false],
    [285, 380, 'Fickor (väggar) +443.600', '11 feb – 9 apr 2027', '743 KROSSHALL', 'pagar', false]], p);
  const C3 = (p) => cards([[40, 40, 'Prefab Strängbetong "tak"', '22 – 25 feb 2027', '741 SEKTIONSFICKOR', 'klar', false], [530, 40, 'Inlyft Hardox', '26 feb – 1 mar 2027', '741 SEKTIONSFICKOR', 'klar', false],
    [40, 270, 'Pågjutning prefab', '2 – 12 mar 2027', '741 SEKTIONSFICKOR', 'klar', false], [530, 270, 'Ställningsmontage Hardox', '3 – 9 mar 2027', '741 SEKTIONSFICKOR', 'stall', false],
    [285, 500, 'Hardox-montage', '9 mar – 1 jun 2027', '741 SEKTIONSFICKOR', 'pagar', false]], p);
  const C4 = (p) => { const temp = lerp(-8, 7, clamp(p * 1.4 - 0.3));
    return kit.svg(`<rect width="1000" height="700" fill="#eef7f4"/>${card(40, 60, 'Uppvärmning Sektionsfickor', '2 – 27 mar 2027', '741 SEKTIONSFICKOR', 'pagar', false, clamp(p * 3))}
      ${card(40, 260, 'Tält för spännarmering', 'v.10 2027', '741 SEKTIONSFICKOR', 'klar', false, clamp(p * 3 - 0.6))}
      <rect x="700" y="80" width="60" height="520" rx="30" fill="#ffffff" stroke="#9aa3ab" stroke-width="4"/>
      <circle cx="730" cy="600" r="48" fill="${temp >= 5 ? '#e0453a' : '#5b9bd5'}"/>
      <rect x="716" y="${600 - 26 - (temp + 10) * 26}" width="28" height="${26 + (temp + 10) * 26}" fill="${temp >= 5 ? '#e0453a' : '#5b9bd5'}"/>
      <path d="M680 ${600 - 26 - 15 * 26} H780" stroke="#2e9d5c" stroke-width="5" stroke-dasharray="10 6"/><text x="800" y="${600 - 26 - 15 * 26 + 10}" font-size="30" font-weight="900" fill="#2e9d5c">+5 °C</text>
      <text x="800" y="${600 - 26 - (temp + 10) * 26 + 10}" font-size="34" font-weight="900" fill="#1f2328">${temp >= 0 ? '+' : '−'}${Math.abs(Math.round(temp))} °C</text>`); };
  const C5 = (p) => cards([[40, 40, 'Beredning mark inkl bergstag', '1 – 29 mar 2027', '761 PRODUKTUTFRAKT', 'pagar', false], [530, 40, '(S1, 10-14): Prefab', '8 – 18 mar 2027', '742 SIKTHALL', 'pagar', false],
    [40, 270, '(S2, 14-18): Prefab', '15 mar – 22 apr 2027', '742 SIKTHALL', 'pagar', false], [530, 270, '(FH1, 15-18): Prefab', '1 mar – 15 apr 2027', '744 FLÄKTHUSET', 'pagar', true],
    [285, 500, '(FH1, 13-15): Prefab', '15 mar – 26 apr 2027', '744 FLÄKTHUSET', 'pagar', false]], p);
  const C6 = (p) => cards([[40, 40, 'Fyll pga bergutfall linje E-F', '13 mar – 10 apr 2027', '744 FLÄKTHUSET', 'pagar', true], [530, 40, 'Fyll till ök plintar', '13 – 19 mar 2027', '745 FÖRTJOCKARHUSET', 'pagar', true],
    [40, 270, 'T-stöd linje 15', '13 – 19 mar 2027', '745 FÖRTJOCKARHUSET', 'pagar', true], [530, 270, 'Fyll längs hela Sektionsfickan', '8 – 14 apr 2027', '741 SEKTIONSFICKOR', 'kommande', true]], p);

  // ---------------------------------------------------------------- time plan
  const flashAt = (t, a) => kit.window(t, a - 0.22, a + 0.22, 0.2, 0.22);
  const F = [S('walls') + 0.45, S('tension') + 0.45, S('crane') + 0.45, S('drawn') + 0.45, S('last') + 0.45];   // chapter time jumps
  const CLOCK = [[0, 'v.35 · 26 aug 2026'], [F[0], 'v.6 · 11 feb 2027'], [S('wear'), 'v.8 · 22 feb 2027'], [S('fit'), 'v.10 · 9 mar 2027'], [F[1], 'v.9 · 2 mar 2027'],
    [S('term4'), 'v.12 · 27 mar 2027'], [F[2], 'v.9 · 1 mar 2027'], [S('lift'), 'v.10 · 8 mar 2027'], [S('lift') + 4, 'v.11 · 15 mar 2027'], [F[3], 'v.10 · 13 mar 2027'],
    [S('fill') + 2.5, 'v.15 · 14 apr 2027'], [F[4], 'v.7 · 18 feb 2028'], [S('outro'), 'v.11 · 16 mar 2027']];

  function update(t) {
    let shake = 0;
    const flash = Math.max(...F.map(a => flashAt(t, a))) * 0.95;
    const chap = t < F[0] ? 1 : t < S('wear') ? 2 : t < F[1] ? 3 : t < F[2] ? 4 : t < F[3] ? 5 : t < F[4] ? 6 : 7;

    // ---------- ch1: truck, ravine, bridge
    const stuck = t < S('bridge') ? ramp(t, S('stuck') - 0.6, S('stuck') + 1.0, 'in') : 1 - ramp(t, S('bridge'), S('bridge') + 0.8);
    shake += 0.35 * kit.window(t, S('stuck') + 0.8, E('stuck'), 0.1, 0.4) * (t < S('bridge') ? 1 : 0);
    const brK = ramp(t, S('bridge') + 0.9, S('bridge') + 2.6);
    BR.visible = brK > 0.01; BR.position.y = 3 * (1 - brK);
    const cross = ramp(t, S('bridge') + 2.8, E('term1') + 0.2, 'linear');
    truck.visible = chap === 1;
    let tx = lerp(22, 19.6, ramp(t, S('ravine') + 1.0, S('ravine') + 3.5)), ty = 0, tr = 0;
    if (stuck > 0) { tx = lerp(19.6, 16.6, stuck); ty = -3.0 * clamp(stuck * 1.4 - 0.25); tr = -0.42 * Math.sin(Math.PI * clamp(stuck * 1.1)) ; }
    if (cross > 0) { tx = lerp(19.6, 11.5, cross); ty = 0.35 * kit.window(cross, 0.18, 0.82, 0.08, 0.08); }
    truck.position.set(tx, ty, 3.0); truck.rotation.set(0, Math.PI, tr);

    // ---------- ch2: bin walls rise, ore, bulge, buttresses
    const wallsK = chap >= 2 ? ramp(t, S('walls') + 0.4, S('walls') + 3.0) : 0;
    BINS.visible = ENDW.visible = wallsK > 0.01; binLines.visible = chap < 7;
    BINS.scale.y = ENDW.scale.y = Math.max(0.01, wallsK);
    const oreK = chap === 2 ? (t < S('butt') ? ramp(t, S('walls') + 3.2, S('bulge') + 1.6) : 1 - ramp(t, S('butt'), S('butt') + 0.8)) : 0;
    const bulge = chap === 2 ? (t < S('butt') ? ramp(t, S('bulge') + 1.8, E('bulge'), 'in') : 1 - ramp(t, S('butt'), S('butt') + 0.6)) : 0;
    shake += 0.4 * kit.window(t, S('bulge') + 2.4, E('bulge') + 0.2, 0.1, 0.4) * (t < S('butt') ? 1 : 0);
    ENDW.rotation.z = 0.08 * bulge; ENDW.position.x = BIN.x0 - 0.1 * bulge;
    const ribK = chap >= 2 ? ramp(t, S('butt') + 0.9, S('butt') + 2.6) : 0;
    ribs.forEach((r, i) => { const k = clamp(ribK * 3 - i); r.visible = k > 0.01; if (r.visible) r.set([[BIN.x0 + 0.002, 0], [BIN.x0 + 0.002, 6 * k], [BIN.x0 - 1.8, 0]]); });
    // ch3: ore pours in again and grinds the back wall (red), then plates
    const wearOre = chap === 3 ? (t < S('roof') ? ramp(t, S('wear') + 0.6, S('wear') + 2.6) : 1 - ramp(t, S('roof'), S('roof') + 0.6)) : 0;
    const wearK = chap === 3 ? (t < S('roof') ? ramp(t, S('wear') + 1.6, E('wear')) : 1 - ramp(t, S('roof'), S('roof') + 0.6)) : 0;
    ore.forEach(o => { const k = Math.max(oreK * 0.75, wearOre * 0.45); o.visible = k > 0.01; o.scale.y = Math.max(0.01, k * BIN.h); o.position.y = k * BIN.h / 2; });
    cracks.begin(); if (bulge > 0.4) for (let i = 0; i < 8; i++) cracks.push(BIN.x0 - 0.04 - 0.1 * bulge, 1.5 + i * 0.6, -3.8 + rand(i, 4) * 4, 0.8 * bulge, 0, 0); cracks.end();
    if (cracks.count) cracks.rotation.set(0, 0, 0);
    // roof + topping (prefab "tak" 22-25 Feb, topping 2-12 Mar), plates lifted in, scaffold, fitting
    const slabK = chap >= 3 ? ramp(t, S('roof') + 0.4, S('roof') + 2.6, 'linear') : 0;
    slabs.begin(); SLABS.forEach((x, i) => { const k = clamp(slabK * SLABS.length - i); if (k > 0) slabs.push(x, BIN.h + 0.15 + 2.5 * (1 - kit.ease.out(k)), (BIN.z0 + BIN.z1) / 2, 1); }); slabs.end();
    topping.visible = chap >= 3 && ramp(t, S('roof') + 2.8, S('roof') + 3.6) > 0.5;
    plateStack.visible = chap >= 3 && t > S('roof') + 3.2;
    const scafK = chap >= 3 ? kit.window(t, S('fit') + 0.2, chap >= 4 ? 1e9 : 1e9, 0.8, 0.5) : 0;
    SCAF.visible = scafK > 0.01 && chap < 5; SCAF.scale.y = Math.max(0.01, scafK);
    const fitK = chap >= 3 ? ramp(t, S('fit') + 1.0, E('fit') + 0.4, 'linear') : 0;
    plates.begin(); patches.begin();
    PLATES.forEach(([x, y], i) => { if (i / PLATES.length < fitK) plates.push(x, y, BIN.z0 + BIN.t + 0.06, 1); else if (wearK > 0.05 && rand(i, 3) < 0.6) patches.push(x, y, BIN.z0 + BIN.t + 0.045, wearK); });
    plates.end(); patches.end();

    // ---------- ch4: tendons, frost, tent
    const tendK = chap === 4 ? kit.window(t, S('tension') + 0.4, S('term4') + 1.0, 0.5, 0.5) : 0;
    TEND.visible = tendK > 0.02;
    const frost = chap === 4 ? (t < S('tent') ? ramp(t, S('frost') + 0.3, E('frost')) : 1 - ramp(t, S('tent') + 1.4, S('tent') + 3.0)) : 0;
    tendM.color.setHex(0xe0453a).lerp(new THREE.Color(0x9fd3ff), frost);
    concM.emissive.setHex(0x6fa8d8); concM.emissiveIntensity = 0.35 * frost * (chap === 4 ? 1 : 0);
    shake += 0.25 * kit.window(t, S('frost') + 2.0, E('frost'), 0.1, 0.4);
    snow.begin(); if (chap === 4 && t < S('tent') + 3) for (let i = 0; i < 400; i++) { const u = kit.fract(t * 0.18 + rand(i, 1)); snow.push(lerp(-19, 2, rand(i, 2)) + Math.sin(t + i) * 0.3, lerp(10, 0, u), lerp(-8, 4.5, rand(i, 3)), 1); } snow.end();
    const tentK = chap >= 4 ? (chap === 4 ? ramp(t, S('tent') + 0.4, S('tent') + 1.8) : 1 - ramp(t, F[2] + 2, F[2] + 3)) : 0;
    TENT.visible = tentK > 0.01; TENT.scale.y = Math.max(0.01, tentK); heatGlow.intensity = 25 * tentK * (chap === 4 ? 1 : 0);

    // ---------- ch5: crane on loose ground, ground prep, lifts
    crane.visible = chap === 5;
    const sink = chap === 5 ? (t < S('prep') ? ramp(t, S('sink') + 0.5, E('sink') - 0.4, 'in') : 1 - ramp(t, S('prep'), S('prep') + 0.6)) : 0;
    shake += 0.35 * kit.window(t, S('sink') + 1.4, E('sink'), 0.1, 0.4);
    const prepK = chap >= 5 ? ramp(t, S('prep') + 0.6, E('prep') - 0.2) : 0;
    const anchK = chap >= 5 ? ramp(t, S('prep') + 1.2, E('prep'), 'linear') : 0;
    pad.visible = prepK > 0.01; pad.scale.y = Math.max(0.01, prepK); pad.position.y = 0.04 * prepK - 0.04 + 0.04;
    lumps.begin(); if (chap === 5 && prepK < 0.5) [[-2.6, 1.4], [2.8, 1.4], [-2.6, 4.6], [2.8, 4.6], [0, 4.4], [1, 1.2]].forEach(([x, z], i) => lumps.push(x, 0.05, z, 0.8 + 0.2 * (i % 2), i, i)); lumps.end();
    anchors.begin(); if (chap >= 5 && chap < 7) ANCH.forEach(([x, z], i) => { if (i / ANCH.length < anchK) anchors.push(x, -1.0, z, 1); }); anchors.end();
    if (anchors.count) for (let i = 0; i < anchors.count; i++) { const [x, z] = ANCH[i]; anchors.setMatrixAt(i, new THREE.Matrix4().compose(V(x, -0.95, z), new THREE.Quaternion(), V(1, 2.0, 1))); }
    anchors.instanceMatrix.needsUpdate = true;
    crane.position.set(CR0[0], 0.08 * prepK - 0.25 * sink, CR0[2]); crane.rotation.set(0.1 * sink, 0, 0);
    crane.setOutriggers(chap >= 5 ? ramp(t, F[2] + 0.4, F[2] + 1.6) : 0);
    // lifts: S0 already standing (done before 1 Mar), then S1, S2, FH1 in order; the crane hook follows the element in the air
    const LIFT = [...ORDER.S1, ...ORDER.S2, ...ORDER.FH];
    const liftP = chap >= 5 ? ramp(t, S('lift') + 0.4, E('term5') + 0.4, 'linear') * LIFT.length : 0;
    const showS0 = chap >= 5;
    let hookTo = null;
    elems.forEach((m, i) => {
      const part = ELEM[i].part;
      if (part === 'S0') { m.visible = showS0; m.position.set(...m.home); return; }
      const k = LIFT.indexOf(i), u = clamp(liftP - k);
      m.visible = chap >= 5 && u > 0;
      if (!m.visible) return;
      const h = m.home, from = [h[0] * 0.3, 0.3, 4.2], up = Math.max(h[1] + 2.0, 6.5);
      let p;
      if (u < 0.5) { const a = kit.ease.inOut(u * 2); p = [lerp(from[0], h[0], a), lerp(from[1], up, Math.min(1, a * 1.6)), lerp(from[2], h[2], a)]; }
      else { const a = kit.ease.out((u - 0.5) * 2); p = [h[0], lerp(up, h[1], a), h[2]]; }
      m.position.set(...p);
      if (u < 1) hookTo = [p[0], p[1] + ELEM[i].s[1] / 2, p[2]];
    });
    // crane aims its boom tip above the element being lifted
    const aim = hookTo ?? [0.5, 7, -1.5];
    const piv = V(CR0[0] - 0.3, 2.65 + crane.position.y, CR0[2] + 0.2);
    const dx = aim[0] - piv.x, dz = aim[2] - piv.z, d = Math.hypot(dx, dz);
    crane.house.rotation.y = Math.atan2(-dz, dx);
    const L = 11, ang = Math.acos(clamp(d / L, 0.05, 0.98));
    crane.setBoom(ang, L);
    crane.setHook(Math.max(0.5, piv.y + L * Math.sin(ang) - aim[1] - 0.3));

    // ---------- ch6: plinths over the hollow, fill
    const drawnK = chap >= 6 ? (t < S('fill') ? ramp(t, S('drawn') + 1.0, S('drawn') + 2.4) : 1 - ramp(t, S('fill'), S('fill') + 0.5)) : 0;
    const airK = chap === 6 ? kit.window(t, S('air') + 0.3, S('fill') + 0.3, 0.5, 0.4) : 0;
    shake += 0.3 * kit.window(t, S('air') + 1.0, E('air'), 0.1, 0.4);
    const fillK = chap >= 6 ? ramp(t, S('fill') + 0.8, S('fill') + 3.0) : 0;
    const fillBK = chap >= 6 ? ramp(t, S('fill') + 2.6, E('fill')) : 0;
    fillA.level(fillK); fillB.level(fillBK);
    const plinthK = chap >= 6 ? Math.max(drawnK, ramp(t, S('fill') + 3.0, S('fill') + 4.0)) : 0;
    plinths.forEach((m, i) => { m.visible = plinthK > 0.01; m.scale.y = Math.max(0.01, plinthK); m.position.y = 0.35 * plinthK - 0.1 * airK * (i % 2); });
    voids.forEach(v => { v.visible = airK > 0.02; }); voidM.opacity = 0.4 * airK;

    // ---------- ch7: girders, plan look
    const girdK = chap === 7 ? ramp(t, S('last') + 0.6, S('last') + 3.0) : 0;
    GIRD.visible = girdK > 0.01; GIRD.position.y = 4 * (1 - girdK);
    const planK = chap === 7 ? ramp(t, S('outro'), S('outro') + 1.2) : 0;
    structMats.forEach((m, i) => { m.color.copy(baseCols[i]).lerp(new THREE.Color(0x3cc36a), planK * 0.85); });
    hardoxM.color.setHex(0xd7b42a).lerp(new THREE.Color(0xf2d23a), planK);
    fillM.color.copy(baseCols[2]).lerp(new THREE.Color(0xe0453a), planK * 0.8);

    // arrows
    arrows[0].set([BIN.x0 + 1.2, 3.5, -1.8], [-1, 0, 0], 1.6, chap === 2 ? kit.window(t, S('bulge') + 0.6, S('butt') + 0.3, 0.4, 0.3) : 0);
    arrows[1].set([BIN.x0 + 1.2, 2.0, -1.8], [-1, 0, 0], 1.6, chap === 2 ? kit.window(t, S('bulge') + 0.9, S('butt') + 0.3, 0.4, 0.3) : 0);
    arrows[2].set([0, 0, 0], [0, 1, 0], 0, 0);

    // ---------------------------------------------------------------- camera
    const OV = { pos: [6, 13, 34], target: [0, 1, -1], fov: 38 };
    const cam = kit.camKeys(t, [
      { t: 0, pos: [10, 16, 40], target: [1, 1, -1], fov: 38 },
      { t: S('ravine') + 1.2, pos: [24, 6, 16], target: [16, -0.5, 2], move: 2.4 },
      { t: S('bridge') + 2.4, pos: [20, 7, 18], target: [14, 0, 1.5], move: 1.6 },
      { t: F[0] + 0.3, pos: [-1, 9, 20], target: [-10.5, 3.2, -2], move: 0.01 },
      { t: S('bulge') + 0.8, pos: [-3, 6, 17], target: [-13, 3, -2], move: 1.4 },
      { t: S('butt') + 1.2, pos: [-20, 7, 14], target: [-14, 2.5, -2], move: 1.6 },
      { t: S('wear') + 0.8, pos: [-8, 5, 13], target: [-10.5, 3.2, -3], move: 1.6 },
      { t: S('roof') + 0.6, pos: [-2, 13, 18], target: [-10.5, 5, -2], move: 1.4 },
      { t: S('fit') + 0.6, pos: [-8, 5, 13], target: [-10.5, 3.2, -3], move: 1.4 },
      { t: F[1] + 0.3, pos: [-2, 10, 22], target: [-10.5, 3.5, -2], move: 0.01 },
      { t: F[2] + 0.3, pos: [12, 8, 18], target: [1.5, 1.5, 0], move: 0.01 },
      { t: S('lift') + 0.6, pos: [14, 12, 24], target: [3, 3, -1.5], move: 1.6 },
      { t: F[3] + 0.3, pos: [17, 3, 15], target: [9.5, -0.8, 2.5], move: 0.01 },
      { t: S('fill') + 2.8, pos: [3, 5, 18], target: [0, -0.4, 2], move: 2.0 },
      { t: F[4] + 0.3, ...OV, move: 0.01 },
      { t: E('outro') + 2, pos: [8, 16, 38], target: [1, 1, -1], move: 4 },
    ]);
    if (P) { cam.pos = cam.pos.map((v, i) => cam.target[i] + (v - cam.target[i]) * 1.25); cam.pos[1] += 1; }

    // ---------------------------------------------------------------- close-ups, labels, clock
    let detail = null;
    const dd = (a, b) => kit.window(t, a, b, 0.4, 0.35);
    const D = [
      [dd(S('bridge') + 2.6, S('term1') + 0.1), C1, S('bridge') + 2.6, E('bridge') + 0.6, [16.7, 1.2, 3], 'STAGE PLAN'],
      [dd(S('butt') + 2.4, S('term2') + 0.1), C2, S('butt') + 2.4, E('butt'), [BIN.x0 - 1, 3, -1], 'STAGE PLAN'],
      [dd(S('fit') + 1.4, S('term3') + 0.1), C3, S('fit') + 1.4, E('fit'), [-10.5, 4, -4], 'STAGE PLAN'],
      [dd(S('tent') + 1.6, S('term4') + 0.1), C4, S('tent') + 1.6, E('tent'), [-10.5, 8.6, -1], 'STAGE PLAN'],
      [dd(S('lift') + 4.0, S('term5') + 0.1), C5, S('lift') + 4.0, E('lift'), [3.75, 6, 0.5], 'STAGE PLAN'],
      [dd(S('fill') + 3.0, S('term6') + 0.1), C6, S('fill') + 3.0, E('fill'), [9.6, 0, 3], 'STAGE PLAN'],
    ];
    for (const [p, fn, a, b, anchor, tag] of D) if (p > 0) detail = { svg: fn(ramp(t, a, b, 'linear')), p, anchor, tag };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('741 SECTION BINS', [-10.5, 0.4, 0.6], S('hook') + 0.6, E('hook') - 0.3),
      lab('742 SCREENING HALL', [1.5, 0.4, 0.6], S('hook') + 1.2, E('hook') - 0.3),
      lab('RAVINE', [16.7, -2.2, 4.5], S('ravine') + 1.6, S('stuck') + 0.4),
      lab('TIME-LAPSE', [-17, 9, -2], S('walls') + 0.3, S('walls') + 3.0),
      lab('BUTTRESSES', [BIN.x0 - 1.0, 3.2, 0.2], S('butt') + 1.6, E('butt')),
      lab('ORE GRINDS CONCRETE', [-10.5, 3.0, -3.5], S('wear') + 1.8, S('roof')),
      lab('PRECAST ROOF SLABS', [-10.5, 8.2, -2], S('roof') + 0.8, S('roof') + 3.2),
      lab('WEAR PLATES', [-10.5, 3.0, -3.5], S('fit') + 0.8, E('fit')),
      lab('TENDONS', [-10.5, 6.6, BIN.z0], S('tension') + 0.6, S('frost') + 0.6),
      lab('FROZEN GROUT', [-10.5, 4.6, BIN.z0], S('frost') + 1.2, S('tent')),
      lab('+5 °C', [-10.5, 9.3, -1], S('tent') + 1.6, E('tent')),
      lab('LOOSE GROUND', [0.1, 0.4, 4.6], S('sink') + 0.4, S('prep')),
      lab('ROCK ANCHORS', [-2.6, -1.4, 4.9], S('prep') + 1.4, E('prep')),
      lab('LINES 10–14', [-0.75, 7.2, 0.5], S('lift') + 0.8, S('lift') + 3.6),
      lab('LINES 14–18', [4.9, 7.2, 0.5], S('lift') + 3.6, E('lift')),
      lab('PLINTHS IN THE AIR', [9.6, -0.6, 4.9], S('air') + 0.6, S('fill')),
      lab('FILL CONCRETE', [9.6, -1.0, 5.0], S('fill') + 1.4, E('fill')),
      lab('CRANE GIRDERS + WALKWAYS', [1.5, 7.6, 0.5], S('last') + 1.6, E('last')),
      lab('DONE', [-10.5, 9.4, -2], S('outro') + 1.2, E('outro') + 1.5),
      lab('UNDER WAY', [-10.5, 3.0, -3.5], S('outro') + 2.4, E('outro') + 1.5),
      lab('CRITICAL', [9.6, -0.6, 4.9], S('outro') + 3.6, E('outro') + 1.5),
    ];
    let clock = CLOCK[0][1]; for (const [a, s] of CLOCK) if (t >= a) clock = s;
    return { camera: kit.drift(cam, t, 0.25), sky: ['#9cc9ec', '#e9f1f4'], shake, detail, labels, flash, clock };
  }
  return { update };
}
