// NCC change orders (ÄTA), English version - a digital construction site diorama with one change case travelling through ten steps.
// Coordinates: x = right, y = up, z = toward the camera. The front face (z = Z1) is cut open so the rock shows.
export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract, mat } = kit;
  const S = T.start, E = T.end, D = T.dur;
  const win = kit.window;

  // ---------------------------------------------------------------- palette
  const C = { blue: '#2f80ed', orange: '#f2994a', red: '#e0453a', green: '#27ae60', navy: '#12325c', ink: '#1d2430', grey: '#8a94a3' };
  const col = (h) => new THREE.Color(h);
  const mixHex = (a, b, k) => '#' + col(a).lerp(col(b), clamp(k)).getHexString();

  // ---------------------------------------------------------------- dimensions
  const XL = -12, XR = 12, Z0 = -7, ZP = -2.5, Z1 = 5, FRONT = Z1 + 0.03;
  const PA = 0.8, PB = 8.5;            // pit extent in x (the excavator stands just beyond PB)
  const DESIGN_ROCK = -3.9, PIT_BOTTOM = -3.2;
  const H = [4.6, 6.4, 0.5];           // where the case card floats
  const CL = [20, 0, -1];              // client office plinth centre

  const lights = kit.lights({ sun: [10, 18, 14], extent: 24 });

  // ---------------------------------------------------------------- materials
  const M = kit.M;
  const soilMat = kit.surface(0x8c6d4f, 'soil', { scale: 0.5 });
  const gravelMat = kit.surface(0xa89c86, 'gravel', { scale: 0.45, bump: 1.6 });
  const rockMat = kit.surface(0x6c727a, 'rock', { scale: 0.25, bump: 2.2, flatShading: true });
  const concrete = mat.concrete, concreteL = mat.concreteLight;
  const navyMat = M({ color: 0x12325c, roughness: 0.6 });
  const whiteMat = M({ color: 0xf4f5f7, roughness: 0.6 });
  const yellowMat = M({ color: 0xf2b928, roughness: 0.55 });
  const darkMat = M({ color: 0x2a2f36, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x8fb8de, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.75 });

  // ---------------------------------------------------------------- ground
  const back = kit.box(XR - XL, 6, ZP - Z0, gravelMat, [(XL + XR) / 2, -3, (Z0 + ZP) / 2]);
  scene.add(back);
  const soil = kit.profile(soilMat, ZP, Z1);
  const rock = kit.profile(rockMat, ZP, Z1 + 0.01);
  scene.add(soil, rock);
  [back, soil, rock].forEach(o => kit.solid(o, 'ground'));

  // design rock level (from the contract documents) drawn on the cut face
  const designLine = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const seg = kit.box(0.32, 0.07, 0.03, M({ color: 0x2f80ed, emissive: 0x2f80ed, emissiveIntensity: 0.6 }), [PA - 0.6 + i * 0.5, DESIGN_ROCK, FRONT + 0.03]);
    seg.castShadow = false; designLine.add(seg);
  }
  scene.add(designLine);

  // BIM model of the planned building above the pit (wireframe ghost)
  const bimMat = new THREE.LineBasicMaterial({ color: 0x4ea3ff, transparent: true, opacity: 0.85 });
  const bim = new THREE.Group();
  const addEdges = (w, h, d, pos, m = bimMat) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), m); e.position.set(...pos); bim.add(e); return e; };
  addEdges(PB - PA - 1, 6.6, Z1 - ZP - 1.4, [(PA + PB) / 2, 0.1, (ZP + Z1) / 2]);
  for (const y of [-2.4, 0.4, 1.9]) addEdges(PB - PA - 1, 0.02, Z1 - ZP - 1.4, [(PA + PB) / 2, y, (ZP + Z1) / 2]);
  for (const x of [PA + 1, (PA + PB) / 2, PB - 1]) for (const z of [ZP + 1.2, Z1 - 1.2]) addEdges(0.02, 6.6, 0.02, [x, 0.1, z]);
  const bimFill = new THREE.Mesh(new THREE.BoxGeometry(PB - PA - 1, 6.6, Z1 - ZP - 1.4),
    new THREE.MeshStandardMaterial({ color: 0x4ea3ff, transparent: true, opacity: 0.07, depthWrite: false }));
  bimFill.position.set((PA + PB) / 2, 0.1, (ZP + Z1) / 2); bim.add(bimFill);
  scene.add(bim);

  // deviation zone (marked in the model)
  const zoneMat = new THREE.MeshStandardMaterial({ color: 0xf2994a, emissive: 0xf2994a, emissiveIntensity: 0.5, transparent: true, opacity: 0.3, depthWrite: false });
  const zoneEdgeMat = new THREE.LineBasicMaterial({ color: 0xf2994a, transparent: true, opacity: 1 });
  const zone = new THREE.Group();
  const zoneBox = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.9, Z1 - ZP + 0.2), zoneMat);
  const zoneEdge = new THREE.LineSegments(new THREE.EdgesGeometry(zoneBox.geometry), zoneEdgeMat);
  zone.add(zoneBox, zoneEdge); zone.position.set(6.0, -2.55, (ZP + Z1) / 2 + 0.05);
  scene.add(zone);

  // existing structure on the left (stomme)
  const struct = new THREE.Group();
  struct.add(kit.box(7.5, 0.35, 6, concrete, [-6.5, 0.17, -1.2]));
  for (const x of [-9.6, -6.5, -3.4]) for (const z of [-3.6, 1.2]) struct.add(kit.box(0.35, 3, 0.35, concreteL, [x, 1.85, z]));
  struct.add(kit.box(7.5, 0.3, 6, concrete, [-6.5, 3.5, -1.2]));
  for (const x of [-9.6, -6.5]) for (const z of [-3.6, 1.2]) struct.add(kit.box(0.35, 2.2, 0.35, concreteL, [x, 4.75, z]));
  scene.add(struct); kit.solid(struct, 'structure');

  // site cabins
  for (const [y, x] of [[0, -10.2], [0, -7.6], [1.32, -10.2]]) {
    const cb = kit.models.cabin(); cb.position.set(x, y, -5.7); scene.add(cb); kit.solid(cb, `cabin ${x},${y}`);
  }
  // trees around the site
  [[-11.2, -2.0], [-11.4, 2.6], [11.3, -6.3], [8.6, -6.4], [-0.6, -6.5]].forEach(([x, z], i) => {
    const tr = kit.models.tree({ seed: i * 5 + 2, height: 1.5 + 0.5 * kit.rand(i, 71) }); tr.position.set(x, 0, z); scene.add(tr);
  });

  // tower crane
  const crane = kit.models.crane({ height: 11, jibLength: 10 });
  const jib = crane.jib;
  crane.position.set(-3.2, 0, -5.6);
  scene.add(crane); kit.solid(crane, 'crane');

  // survey instrument (inmätning)
  const tripod = new THREE.Group();
  for (let i = 0; i < 3; i++) { const l = kit.box(0.05, 1.1, 0.05, darkMat, [Math.cos(i * 2.1) * 0.2, 0.55, Math.sin(i * 2.1) * 0.2]); l.rotation.set(Math.sin(i * 2.1) * 0.3, 0, -Math.cos(i * 2.1) * 0.3); tripod.add(l); }
  tripod.add(kit.box(0.28, 0.3, 0.22, yellowMat, [0, 1.25, 0]));
  tripod.position.set(-0.6, 0, 3.6); scene.add(tripod); kit.solid(tripod, 'tripod');

  // excavator
  const exc = kit.models.excavator();
  const { house, boom, stick, bucket } = exc;
  exc.scale.setScalar(1.35); kit.solid(exc, 'excavator'); exc.digsInto('ground');
  const truck = kit.models.truck(); truck.position.set(9.0, 0, -4.3); scene.add(truck); kit.solid(truck, 'truck');
  exc.position.set(10.2, 0, 1.2);
  scene.add(exc);

  // traffic cones around the pit (production paused)
  const cones = Array.from({ length: 10 }, (_, i) => { const c = kit.models.cone(); scene.add(c); return kit.solid(c, 'cone' + i); });
  // around the pit: back edge and left edge (the excavator stands on the right edge)
  const conePos = Array.from({ length: 10 }, (_, i) => i < 7 ? [PA - 0.4 + i * ((PB - PA - 0.6) / 6), ZP - 0.4] : [PA - 0.5, ZP + 0.6 + (i - 7) * 1.8]);

  // material falling from the bucket into the truck + dust
  const chunks = kit.particles(24, { geometry: new THREE.DodecahedronGeometry(0.16, 0), material: rockMat, cast: true }); scene.add(chunks);
  const soilChunks = kit.particles(24, { geometry: new THREE.DodecahedronGeometry(0.15, 0), material: soilMat, cast: true }); scene.add(soilChunks);
  const dustMat = new THREE.MeshStandardMaterial({ color: 0xd8cbb4, transparent: true, opacity: 0.5, depthWrite: false });
  const dust = kit.particles(120, { radius: 0.12, material: dustMat }); scene.add(dust);

  // people
  let nPerson = 0;
  const person = (vest) => { const g = kit.models.person({ vest }); scene.add(g); kit.solid(g, 'person' + nPerson++); return g; };
  const P = {
    prod: { g: person(0xff7a1a), pos: [-1.2, 0, 2.4], name: 'PRODUCTION' },
    pl: { g: person(0x12325c), pos: [-5.6, 0, -4.4], name: 'PROJECT MANAGEMENT' },
    proj: { g: person(0x2f80ed), pos: [1.6, 0, -4.6], name: 'DESIGN' },
    ue: { g: person(0x7a8a99), pos: [5.6, 0, -6.1], name: 'SUBCONTRACTOR' },
    client: { g: person(0x4b5563), pos: [CL[0] - 1.4, 0.4, CL[2] + 2.2], name: 'CLIENT' },
  };

  // client office on its own plinth
  scene.add(kit.box(7, 0.8, 7, gravelMat, [CL[0], -0.0, CL[2]]));
  scene.add(kit.box(3.4, 4.2, 3.0, glassMat, [CL[0] + 0.6, 2.5, CL[2] - 0.6]));
  scene.add(kit.box(3.6, 0.25, 3.2, navyMat, [CL[0] + 0.6, 4.7, CL[2] - 0.6]));
  for (const y of [1.6, 3.0]) scene.add(kit.box(3.45, 0.1, 3.05, whiteMat, [CL[0] + 0.6, y, CL[2] - 0.6]));

  // documents (photo, film, drawing, BIM, survey, diary, meeting notes)
  const DOCS = [
    { name: 'PHOTO', c: 0x5aa0d8, from: [6.0, -1.6, 4.5] },
    { name: 'VIDEO', c: 0x8e6bd8, from: [6.2, -1.2, 4.2] },
    { name: 'DRAWING', c: 0x2f80ed, from: [-10.2, 1.4, -5.0] },
    { name: 'BIM MODEL', c: 0x4ea3ff, from: [6.0, 2.5, 1.0] },
    { name: 'SURVEY', c: 0xf2b928, from: [-0.6, 1.3, 3.6] },
    { name: 'SITE DIARY', c: 0x27ae60, from: [-7.6, 0.8, -5.0] },
    { name: 'MEETING NOTES', c: 0xf2994a, from: [-10.2, 2.2, -5.0] },
  ].map((d, i) => {
    const g = new THREE.Group();
    g.add(kit.box(1.1, 0.8, 0.05, whiteMat, [0, 0, 0]));
    g.add(kit.box(0.92, 0.42, 0.11, M({ color: d.c, emissive: d.c, emissiveIntensity: 0.25 }), [0, 0.08, 0]));
    g.add(kit.box(0.6, 0.06, 0.11, M({ color: 0xb8bec8 }), [-0.15, -0.24, 0]));
    scene.add(g);
    const a = (i / 7) * Math.PI * 2 + Math.PI / 2;
    return { ...d, g, ring: [H[0] + Math.cos(a) * 3.3, H[1] + Math.sin(a) * 1.9, H[2] + 0.2] };
  });

  // the case card (ÄTA-ärendet)
  const card = new THREE.Group();
  const frameMat = M({ color: 0x2f80ed, emissive: 0x2f80ed, emissiveIntensity: 0.55 });
  card.add(kit.box(2.7, 1.75, 0.04, frameMat, [0, 0, -0.12]));
  card.add(kit.box(2.45, 1.5, 0.1, whiteMat, [0, 0, 0]));
  const cardHead = kit.box(2.39, 0.3, 0.16, frameMat, [0, 0.57, 0]); card.add(cardHead);
  for (let i = 0; i < 4; i++) card.add(kit.box(1.7 - (i % 2) * 0.5, 0.08, 0.16, M({ color: 0xc5ccd6 }), [-0.25 + (i % 2) * -0.25, 0.22 - i * 0.22, 0]));
  const thumbs = [];
  for (let i = 0; i < 3; i++) { const th = kit.box(0.32, 0.24, 0.16, M({ color: DOCS[i * 2].c }), [0.75, 0.2 - i * 0.3, 0]); card.add(th); thumbs.push(th); }
  card.position.set(...H);
  scene.add(card);

  // envelope (UR to the client, decision back)
  const env = new THREE.Group();
  const envMat = M({ color: 0xe0453a, emissive: 0xe0453a, emissiveIntensity: 0.4 });
  env.add(kit.box(1.0, 0.66, 0.06, whiteMat), kit.box(1.06, 0.72, 0.02, envMat, [0, 0, -0.05]));
  const flap = kit.box(0.72, 0.06, 0.04, envMat, [0, 0.12, 0.05]); flap.rotation.z = 0; env.add(flap);
  scene.add(env);

  // connection lines + pulses (org around the model, decision chain)
  const lineMat = new THREE.LineBasicMaterial({ color: 0xf2994a, transparent: true, opacity: 0.9 });
  const mkLine = (a, b) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]), lineMat.clone()); scene.add(l); return l; };
  const headOf = (k) => [P[k].pos[0], P[k].pos[1] + 1.75, P[k].pos[2]];
  const orgKeys = ['prod', 'pl', 'proj', 'ue'];
  const orgLines = Object.fromEntries(orgKeys.map(k => [k, mkLine(headOf(k), [H[0], H[1] - 0.9, H[2]])]));
  const chainOrder = ['pl', 'proj', 'prod', 'ue'];
  const chainLines = chainOrder.slice(1).map((k, i) => mkLine(headOf(chainOrder[i]), headOf(k)));
  const pulseMat = new THREE.MeshStandardMaterial({ color: 0x3ddc84, emissive: 0x27ae60, emissiveIntensity: 1.2 });
  const pulses = kit.particles(40, { radius: 0.14, material: pulseMat }); scene.add(pulses);

  // ---------------------------------------------------------------- terrain functions
  const smooth = (e0, e1, x) => { const k = clamp((x - e0) / (e1 - e0)); return k * k * (3 - 2 * k); };
  const pitShape = (x) => smooth(PA, PA + 1.1, x) * (1 - smooth(PB - 1.1, PB, x));
  const xs = []; for (let x = XL; x <= XR + 1e-6; x += 0.2) xs.push(+x.toFixed(2));

  // ---------------------------------------------------------------- status of the case
  // [time, colour, text]
  const STATUS = [
    [S('react') + 0.4, C.blue, 'NEW CHANGE'],
    [S('freeze'), C.blue, 'DOCUMENTING'],
    [S('org'), C.orange, 'UNDER ANALYSIS'],
    [S('send') + 1.6, C.red, 'NO DECISION YET'],
    [S('approve') + 1.0, C.green, 'APPROVED'],
    [S('restart'), C.green, 'IN PROGRESS'],
    [S('follow'), C.green, 'FOLLOW-UP'],
    [S('closed'), C.green, 'CHANGE CLOSED'],
  ];
  function status(t) {
    let i = -1;
    for (let k = 0; k < STATUS.length; k++) if (t >= STATUS[k][0]) i = k;
    if (i < 0) return { c: C.blue, text: '', vis: 0 };
    const prev = i > 0 ? STATUS[i - 1][1] : STATUS[0][1];
    return { c: mixHex(prev, STATUS[i][1], ramp(t, STATUS[i][0], STATUS[i][0] + 0.6)), text: STATUS[i][2], vis: ramp(t, STATUS[0][0], STATUS[0][0] + 0.6) };
  }

  // ---------------------------------------------------------------- 2D close-ups
  const FS = 1.3;
  const txt = (x, y, s, w, fill, str, anchor = 'start', extra = '') => `<text x="${x}" y="${y}" font-size="${(s * FS).toFixed(1)}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}" ${extra}>${str}</text>`;
  const bg = `<rect x="-300" y="-60" width="1600" height="820" fill="#f7f8fa"/>`;
  const svgD = (body) => kit.svg(body, '0 -50 1000 750');
  const appear = (p, i, n, spread = 0.8) => clamp((p * (n + 1) * (1 / spread)) - i * (1 / spread) * 0.9);

  const detailShift = (p) => {
    const sh = ramp(p, 0.25, 0.7) * 120;
    const rows = [['Excavation', 90, 210, '#9aa5b4', 0], ['Rock excavation', 300, 120, C.orange, 1], ['Foundation', 300, 230, '#9aa5b4', 2], ['Frame', 530, 300, '#9aa5b4', 2]];
    const body = rows.map(([n, x, w, c, kind], i) => {
      const y = 150 + i * 80;
      const xx = kind === 2 ? x + sh : x;
      const vis = kind === 1 ? ramp(p, 0.15, 0.4) : 1;
      return `${txt(40, y + 32, 28, 800, C.ink, n)}
        ${kind === 2 ? `<rect x="${200 + x}" y="${y + 8}" width="${w * 0.6}" height="34" rx="8" fill="none" stroke="#c5ccd6" stroke-width="3" stroke-dasharray="8 8" opacity="${ramp(p, .25, .4)}"/>` : ''}
        <rect x="${200 + xx * 0.6}" y="${y + 8}" width="${w * 0.6 * vis}" height="34" rx="8" fill="${c}"/>`;
    }).join('');
    const cost = ramp(p, 0.45, 0.95);
    return svgD(`${bg}${txt(40, 80, 34, 900, C.ink, 'SCHEDULE')}${txt(670, 80, 30, 900, C.ink, 'COST')}
      <line x1="640" y1="40" x2="640" y2="660" stroke="#dde2e8" stroke-width="3"/>
      ${body}
      ${txt(200 + 300 * 0.6 + sh * 0.6, 520, 30, 900, C.orange, `+${Math.round(6 * ramp(p, .25, .7))} days`, 'start', kit.fade(ramp(p, .3, .5)))}
      <rect x="760" y="${560 - 150 - 260 * cost}" width="120" height="${150 + 260 * cost}" rx="10" fill="#9aa5b4"/>
      <rect x="760" y="${560 - 150 - 260 * cost}" width="120" height="${260 * cost}" rx="10" fill="${C.orange}"/>
      <line x1="700" y1="560" x2="940" y2="560" stroke="#9aa5b4" stroke-width="4"/>
      ${txt(820, 620, 30, 900, C.orange, `+${Math.round(480 * cost)} kSEK`, 'middle', kit.fade(ramp(p, .5, .6)))}
      ${txt(500, 690, 20, 600, '#8a94a3', 'EXAMPLE', 'middle')}`);
  };

  const UR_ROWS = ['Background', 'What has changed?', 'Proposed action', 'Cost', 'Time impact', 'Attachments and evidence'];
  const detailUR = (p, sent) => {
    const rows = UR_ROWS.map((r, i) => {
      const a = clamp(p * 7.5 - i * 1.15);
      const y = 130 + i * 86;
      return `<g ${kit.fade(a)} transform="translate(${(1 - a) * 40} 0)">
        <rect x="80" y="${y}" width="840" height="68" rx="14" fill="#fff" stroke="#dde2e8" stroke-width="3"/>
        <circle cx="122" cy="${y + 34}" r="20" fill="${C.blue}"/>${txt(122, y + 43, 24, 900, '#fff', i + 1, 'middle')}
        ${txt(162, y + 44, 30, 800, C.ink, r)}
        <rect x="660" y="${y + 26}" width="${240 * a}" height="14" rx="7" fill="#e6eaef"/>
        ${i < 5 ? `<path d="M500 ${y + 70} v12" stroke="${C.blue}" stroke-width="4"/>` : ''}</g>`;
    }).join('');
    return svgD(`${bg}<rect x="40" y="30" width="920" height="80" rx="16" fill="${C.navy}"/>
      ${txt(70, 83, 30, 900, '#fff', 'NOTICE OF CHANGE · N-017')}
      <g ${kit.fade(sent)}><rect x="790" y="44" width="150" height="52" rx="26" fill="${C.red}"/>${txt(865, 79, 18, 900, '#fff', 'SENT', 'middle')}</g>
      ${rows}`);
  };

  const CALC = [['Labour', 210], ['Materials', 95], ['Machines', 120], ['Subcontractors', 40], ['Other effects', 15]];
  const detailCalc = (p, q) => {
    const rows = CALC.map(([n, v], i) => {
      const a = clamp(p * 6.5 - i * 1.0), y = 110 + i * 78;
      return `<g ${kit.fade(a)}>${txt(50, y + 40, 26, 800, C.ink, (i ? '+ ' : '') + n)}${txt(580, y + 40, 26, 900, C.ink, v + ' kSEK', 'end')}
        <line x1="50" y1="${y + 62}" x2="560" y2="${y + 62}" stroke="#e6eaef" stroke-width="2"/></g>`;
    }).join('');
    const sum = clamp(p * 6.5 - 5.2);
    const bar = (y, x, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="7" fill="${c}"/>`;
    return svgD(`${bg}${txt(50, 70, 34, 900, C.ink, 'ESTIMATE')}${rows}
      <g ${kit.fade(sum)}><rect x="40" y="510" width="540" height="90" rx="16" fill="${C.orange}"/>
        ${txt(70, 568, 26, 900, '#fff', '= Total cost')}${txt(555, 570, 32, 900, '#fff', '480 kSEK', 'end')}</g>
      <g ${kit.fade(q)}><line x1="630" y1="40" x2="630" y2="660" stroke="#dde2e8" stroke-width="3"/>
        ${txt(660, 70, 34, 900, C.ink, 'SCHEDULE')}
        ${bar(140, 660, 120, '#9aa5b4')}${bar(190, 780 + 40 * q, 150, '#9aa5b4')}${bar(190, 780, 40 * q, C.orange)}${bar(240, 860 + 40 * q, 90, '#9aa5b4')}
        ${txt(800, 330, 26, 900, C.orange, '+6 days', 'middle')}
        ${txt(800, 380, 16, 700, '#6b7684', 'analysed in parallel', 'middle')}</g>
      ${txt(500, 690, 20, 600, '#8a94a3', 'EXAMPLE', 'middle')}`);
  };

  const detailChoice = (p, trap, appr) => {
    const opts = [['APPROVED', C.green], ['MORE INFO', C.orange], ['WAIT', C.blue]];
    const cards = opts.map(([n, c], i) => {
      const a = clamp(p * 5 - i * 0.8), x = 60 + i * 300;
      const win_ = i === 0 ? appr : 0, dim = i === 0 ? 1 : 1 - 0.7 * appr;
      const s = 1 + 0.08 * win_;
      return `<g ${kit.fade(a * dim)} transform="translate(${x + 130} 330) scale(${s}) translate(${-130} -330)">
        <rect x="0" y="180" width="260" height="300" rx="22" fill="#fff" stroke="${c}" stroke-width="${6 + 6 * win_}"/>
        <rect x="0" y="180" width="260" height="70" rx="22" fill="${c}"/><rect x="0" y="220" width="260" height="30" fill="${c}"/>
        ${txt(130, 228, 22, 900, '#fff', n, 'middle')}
        ${i === 0 ? `<path d="M80 360 l40 40 l70 -90" fill="none" stroke="${c}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" ${kit.draw(win_, 260)}/>` : ''}
        ${i === 1 ? `<path d="M130 300 v80 M90 340 h80" stroke="${c}" stroke-width="16" stroke-linecap="round"/>` : ''}
        ${i === 2 ? `<circle cx="130" cy="350" r="55" fill="none" stroke="${c}" stroke-width="12"/><path d="M130 350 v-35 M130 350 h28" stroke="${c}" stroke-width="10" stroke-linecap="round"/>` : ''}
      </g>`;
    }).join('');
    return svgD(`${bg}${txt(500, 100, 36, 900, C.ink, 'CLIENT\'S DECISION', 'middle')}${cards}
      <g ${kit.fade(trap)}><rect x="80" y="520" width="840" height="110" rx="20" fill="${C.red}"/>
        ${txt(500, 590, 40, 900, '#fff', 'STOP – NO DECISION', 'middle')}</g>
      <g ${kit.fade(appr)}><rect x="160" y="530" width="680" height="90" rx="20" fill="${C.green}"/>
        ${txt(500, 588, 34, 900, '#fff', 'WRITTEN APPROVAL', 'middle')}</g>`);
  };

  const sheet = (x, rev, stamp, sc, a) => `<g ${kit.fade(a)}>
    <rect x="${x}" y="120" width="380" height="470" rx="10" fill="#fff" stroke="#c5ccd6" stroke-width="4"/>
    <path d="M${x + 40} 470 h300 v-200 h-120 v-80 h-180 z" fill="none" stroke="#2f80ed" stroke-width="6"/>
    <path d="M${x + 40} 400 h300" stroke="#9aa5b4" stroke-width="3" stroke-dasharray="12 10"/>
    <rect x="${x + 200}" y="520" width="160" height="50" fill="#f0f2f5" stroke="#c5ccd6" stroke-width="2"/>
    ${txt(x + 280, 555, 26, 900, C.ink, rev, 'middle')}
    <g transform="rotate(-14 ${x + 190} 330)" ${kit.fade(sc)}><rect x="${x + 40}" y="290" width="300" height="80" rx="10" fill="none" stroke="${stamp[1]}" stroke-width="8"/>
      ${txt(x + 190, 348, 32, 900, stamp[1], stamp[0], 'middle')}</g></g>`;
  const detailRev = (p) => svgD(`${bg}${sheet(60, 'Rev A', ['SUPERSEDED', C.red], ramp(p, 0.15, 0.35), 1 - 0.45 * ramp(p, 0.3, 0.5))}
    <path d="M470 355 h50 m-18 -18 l18 18 l-18 18" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linecap="round" ${kit.fade(ramp(p, .35, .5))}/>
    ${sheet(560, 'Rev B', ['VALID', C.green], ramp(p, 0.55, 0.75), ramp(p, 0.35, 0.5))}
    ${txt(500, 75, 34, 900, C.ink, 'CURRENT CONSTRUCTION DRAWING', 'middle')}`);

  const TRACK = ['Site diary', 'Photos', 'Labour hours', 'Machine hours', 'Materials', 'Subcontractor costs', 'Actual progress'];
  const detailTrack = (p) => svgD(`${bg}${txt(60, 80, 34, 900, C.ink, 'DURING THE WORK')}
    ${TRACK.map((n, i) => {
      const a = clamp(p * 8.5 - i * 1.1), y = 120 + i * 78;
      return `<g ${kit.fade(clamp(a * 3))}><rect x="60" y="${y}" width="880" height="64" rx="14" fill="#fff" stroke="#dde2e8" stroke-width="3"/>
        <circle cx="104" cy="${y + 32}" r="20" fill="${a > 0.6 ? C.green : '#e6eaef'}"/>
        <path d="M94 ${y + 32} l8 8 l14 -16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" ${kit.fade(ramp(a, .6, .9))}/>
        ${txt(144, y + 43, 30, 800, C.ink, n)}
        <rect x="560" y="${y + 24}" width="${340 * a}" height="16" rx="8" fill="${C.green}" opacity=".35"/></g>`;
    }).join('')}`);

  const detailFollow = (p, q) => {
    const panel = (x, y, title, body, i) => `<g ${kit.fade(clamp(p * 5 - i * 0.9))}><rect x="${x}" y="${y}" width="440" height="285" rx="18" fill="#fff" stroke="#dde2e8" stroke-width="3"/>
      ${txt(x + 24, y + 46, 22, 900, C.ink, title)}${body}</g>`;
    const g1 = [[0, 120], [130, 150], [290, 110]].map(([x, w], i) => `<rect x="${60 + x}" y="${150 + i * 50}" width="${w}" height="26" rx="6" fill="#c5ccd6"/>
      <rect x="${60 + x + (i ? 40 * q : 0)}" y="${150 + i * 50 + 6}" width="${w}" height="14" rx="6" fill="${C.green}" opacity="${q}"/>`).join('');
    const b2 = `<rect x="580" y="${300 - 140}" width="80" height="140" rx="8" fill="#c5ccd6"/><rect x="700" y="${300 - 140 - 50 * q}" width="80" height="${140 + 50 * q}" rx="8" fill="${C.green}"/>
      ${txt(620, 330, 16, 700, '#6b7684', 'Original', 'middle')}${txt(740, 330, 16, 700, '#6b7684', 'New plan', 'middle')}`;
    const l3 = `<path d="M60 600 C160 560 260 540 460 500" fill="none" stroke="#c5ccd6" stroke-width="8"/>
      <path d="M60 600 C160 560 260 520 460 ${500 - 50 * q}" fill="none" stroke="${C.green}" stroke-width="8" ${kit.draw(q, 500)}/>`;
    const r4 = ['CO-017', 'N-017', 'Approved', '480 kSEK'].map((c, i) => `<rect x="${540 + i * 100}" y="520" width="96" height="44" rx="8" fill="${i === 2 ? C.green : '#eef1f4'}"/>${txt(588 + i * 100, 550, 13, 800, i === 2 ? '#fff' : C.ink, c, 'middle')}`).join('');
    return svgD(`${bg}
      ${panel(30, 40, 'PRODUCTION SCHEDULE', g1, 0)}${panel(530, 40, 'PRODUCTION BUDGET', b2, 1)}
      ${panel(30, 375, 'FORECAST', l3, 2)}${panel(530, 375, 'CHANGE REGISTER', `${txt(560, 480, 17, 700, '#6b7684', 'No. · Notice · Status · Amount')}<g ${kit.fade(q)}>${r4}</g>`, 3)}`);
  };

  const CHAIN = ['CHANGE', 'DOCUMENTATION', 'ANALYSIS', 'NOTICE', 'CO', 'DECISION', 'EXECUTION', 'FOLLOW-UP', 'SETTLED'];
  const detailChain = (p) => {
    const pos = CHAIN.map((_, i) => { const r = Math.floor(i / 3), c = r === 1 ? 2 - (i % 3) : i % 3; return [170 + c * 330, 230 + r * 170]; });
    const nodes = CHAIN.map((n, i) => {
      const on = clamp((p - 0.04 - i * 0.1) * 10), [x, y] = pos[i];
      const last = i === 8;
      return `<g transform="translate(${x} ${y})"><rect x="-145" y="-50" width="290" height="100" rx="18" fill="${on > 0.5 ? (last ? C.green : '#fff') : '#eef1f4'}" stroke="${on > 0.5 ? C.green : '#c5ccd6'}" stroke-width="${on > 0.5 ? 6 : 3}"/>
        ${txt(0, 11, 21, 900, on > 0.5 ? (last ? '#fff' : C.ink) : '#9aa5b4', n, 'middle')}</g>`;
    }).join('');
    const arrows = pos.slice(1).map(([x, y], i) => {
      const [x0, y0] = pos[i], on = clamp((p - 0.04 - (i + 1) * 0.1) * 10) > 0.5;
      const c = on ? C.green : '#c5ccd6';
      if (y0 === y) { const dir = x > x0 ? 1 : -1; return `<path d="M${x0 + dir * 148} ${y} H${x - dir * 148}" stroke="${c}" stroke-width="7"/>`; }
      return `<path d="M${x0} ${y0 + 52} V${y - 52}" fill="none" stroke="${c}" stroke-width="7"/>`;
    }).join('');
    return svgD(`${bg}${txt(500, 110, 32, 900, C.ink, 'THE WHOLE INFORMATION CHAIN', 'middle')}${arrows}${nodes}`);
  };

  const PILLARS = ['CONTRACT', 'ENGINEERING', 'TIME', 'FINANCE', 'PRODUCTION'];
  const detailPillars = (p) => svgD(`${bg}${txt(500, 140, 32, 900, C.ink, 'IT\'S NOT JUST MONEY', 'middle')}
    ${PILLARS.map((n, i) => { const a = clamp(p * 6 - i * 0.9), x = 14 + i * 196;
      return `<g ${kit.fade(a)} transform="translate(0 ${(1 - a) * 30})"><rect x="${x}" y="260" width="180" height="200" rx="18" fill="${i === 3 ? C.navy : '#fff'}" stroke="${C.navy}" stroke-width="5"/>
      ${txt(x + 90, 372, n.length > 8 ? 17 : 21, 900, i === 3 ? '#fff' : C.navy, n, 'middle')}
      ${i < 4 ? txt(x + 188, 375, 22, 900, C.ink, '+', 'middle') : ''}</g>`; }).join('')}
    ${txt(500, 580, 24, 800, '#6b7684', 'One connected process', 'middle', kit.fade(ramp(p, .7, .85)))}`);

  const MOTTO = ['Spot it early.', 'Notify right away.', 'Describe the impact.', 'Get a decision.', 'Document the outcome.'];
  const detailMotto = (ps) => svgD(`<rect x="-300" y="-60" width="1600" height="820" fill="${C.navy}"/>
    ${MOTTO.map((n, i) => { const a = ps[i];
      return `<g ${kit.fade(a)} transform="translate(${(1 - a) * -30} 0)"><circle cx="150" cy="${150 + i * 105}" r="30" fill="${C.green}"/>
        <path d="M135 ${150 + i * 105} l11 11 l20 -22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
        ${txt(210, 168 + i * 105, 40, 900, '#fff', n)}</g>`; }).join('')}`);

  // ---------------------------------------------------------------- excavation (mass balance)
  // Soil over the rock is removed in N1 layers (intro), the rock in N2 slices down to formation level (restart, time-lapse).
  // Every slice goes into the bucket while it drags, rides in the bucket and lands in the truck at the dump.
  const BUMP = (x) => 2.25 * Math.exp(-(((x - 6.0) / 1.3) ** 2));
  const rockBase = (x) => DESIGN_ROCK + 0.12 * Math.sin(x * 1.3) + 0.08 * Math.sin(x * 3.1);
  const SOIL_X = [4.4, 7.7], ROCK_X = [4.6, 7.4];
  const soilMask = (x) => smooth(SOIL_X[0] - 0.4, SOIL_X[0] + 0.2, x) * (1 - smooth(SOIL_X[1] - 0.2, SOIL_X[1] + 0.3, x));
  const P1 = 4.4, P2 = 2.6;
  const soilStart = 0.6, N1 = Math.max(1, Math.floor((S('react') - 0.4 - soilStart) / P1));
  const rockStart = S('restart') + 1.0, N2 = Math.max(2, Math.floor((E('track') + 0.3 - rockStart) / P2));
  const soilLevel = (k) => lerp(-0.7, PIT_BOTTOM, k / N1);              // soil top over the rock after k layers
  const rockLevel = (k) => lerp(2.35, PIT_BOTTOM - DESIGN_ROCK, k / N2); // bump height allowed after k slices (ends at formation level)
  const DUMP = [9.0 - 0.6, 2.95, -4.3];                                  // above the truck body
  const HOME = [0, 2.7, 1.25, 1.3];                                     // polar pose: slew, reach, height, bucket pitch
  // polar pose around the excavator -> world point (slew 0 = facing -x)
  const polar = (psi, r, y) => [exc.position.x - Math.cos(psi) * r, y, exc.position.z + Math.sin(psi) * r];
  const dumpPolar = (() => { const dx = DUMP[0] - 10.2, dz = DUMP[2] - 1.2; return [Math.atan2(dz, -dx), Math.hypot(dx, dz)]; })();
  const dragPhase = (u) => clamp((u - 0.22) / 0.26);
  const dumpPhase = (u) => clamp((u - 0.74) / 0.1);
  /** One work cycle: pose of the bucket tip for cycle u, digging from x0 to x1 along the cut line y(x). */
  function cyclePose(u, x0, x1, cutY, approachY) {
    const r0 = 10.2 - x0, r1 = 10.2 - x1;
    if (u < 0.22) return keysPose(u, [[0, HOME], [0.12, [0, r0 + 0.3, approachY, -0.6]], [0.22, [0, r0, cutY(x0), -0.75]]]);
    if (u < 0.48) { const a = dragPhase(u), x = lerp(x0, x1, a); return [0, 10.2 - x, cutY(x), lerp(-0.75, 0.45, a)]; }
    return keysPose(u, [[0.48, [0, r1, cutY(x1), 0.45]], [0.56, [0, r1 + 0.2, cutY(x1) + 0.9, 1.3]], [0.72, [dumpPolar[0], dumpPolar[1], DUMP[1], 1.3]],
      [0.8, [dumpPolar[0], dumpPolar[1], DUMP[1], -1.2]], [0.86, [dumpPolar[0], dumpPolar[1], DUMP[1] + 0.2, -0.4]], [1, HOME]]);
  }
  const keysPose = (u, ks) => kit.keys(u, ks);
  function excavation(t, trapStart) {
    const c1 = kit.cycles(t, soilStart, P1, N1), c2 = kit.cycles(t, rockStart, P2, N2);
    const st = { soilDone: 0, soilCut: null, rockDone: 0, rockCut: null, pose: HOME, load: 0, loadMat: soilMat, soilInTruck: 0, rockInTruck: 0, dumping: null, dragging: false };
    // soil layers
    if (c1.i >= 0) {
      const i = c1.i, u = c1.u, drag = c1.done ? 1 : dragPhase(u);
      st.soilDone = i + (drag >= 1 ? 1 : 0);
      st.soilCut = c1.done || drag >= 1 ? null : { from: lerp(SOIL_X[0], SOIL_X[1], 0), to: lerp(SOIL_X[0], SOIL_X[1], drag), level: soilLevel(i + 1) };
      st.soilInTruck = (i + (c1.done ? 1 : dumpPhase(u))) / N1;
      if (!c1.done) {
        const cut = (x) => Math.max(soilLevel(i + 1), rockBase(x) + BUMP(x) + 0.12);
        st.pose = cyclePose(u, SOIL_X[0], SOIL_X[1], cut, soilLevel(i) + 0.6);
        st.load = u < 0.48 ? drag : (u < 0.74 ? 1 : 1 - dumpPhase(u)); st.loadMat = soilMat;
        st.dumping = u > 0.74 && u < 0.86 ? soilChunks : null; st.dragging = u > 0.22 && u < 0.48;
      }
    }
    // rock slices
    if (c2.i >= 0) {
      const i = c2.i, u = c2.u, drag = c2.done ? 1 : dragPhase(u);
      st.rockDone = i + (drag >= 1 ? 1 : 0);
      st.rockCut = c2.done || drag >= 1 ? null : { from: ROCK_X[0], to: lerp(ROCK_X[0], ROCK_X[1], drag), level: rockLevel(i + 1) };
      st.rockInTruck = (i + (c2.done ? 1 : dumpPhase(u))) / N2;
      if (!c2.done) {
        const cut = (x) => Math.min(rockBase(x) + Math.min(BUMP(x), rockLevel(i)) + 0.05, rockBase(x) + rockLevel(i + 1)) ;
        st.pose = cyclePose(u, ROCK_X[0], ROCK_X[1], cut, rockBase(6) + rockLevel(i) + 0.6);
        st.load = u < 0.48 ? drag : (u < 0.74 ? 1 : 1 - dumpPhase(u)); st.loadMat = rockMat;
        st.dumping = u > 0.74 && u < 0.86 ? chunks : null; st.dragging = u > 0.22 && u < 0.48;
      }
    }
    // the decision is missing, but someone starts anyway: approach only, no cut (rewinds)
    if (trapStart > 0 && c2.i < 0) st.pose = cyclePose(0.13 * trapStart, ROCK_X[0], ROCK_X[1], () => rockBase(6) + BUMP(6) + 0.3, rockBase(6) + BUMP(6) + 0.6);
    return st;
  }

  // ---------------------------------------------------------------- per-frame
  const tmpA = new THREE.Vector3();
  const TERMS = T.beats.filter(b => b.term);
  function update(t) {
    // ---------- production state
        const freeze = ramp(t, S('freeze'), S('freeze') + 1.0) * (1 - ramp(t, S('restart'), S('restart') + 1.2));
    const trapStart = t < S('rule') ? ramp(t, S('trap6') + 0.3, S('trap6') + 1.3) : 1 - ramp(t, S('rule'), S('rule') + 0.8);
    const trap1 = t < S('react') ? ramp(t, S('trap1') + 0.2, S('trap1') + 0.8) : 1 - ramp(t, S('react'), S('react') + 0.5);
    const ex = excavation(t, trapStart);
    const run = ex.dragging ? 1 : 0;
    const blast = ex.rockDone / N2 + (ex.rockCut ? (ex.rockCut.to - ex.rockCut.from) / (ROCK_X[1] - ROCK_X[0]) / N2 : 0);

    // ---------- ground: the pit as dug, soil left over the rock, rock cut in slices
    const rockTop = (x) => {
      let lvl = rockLevel(ex.rockDone);
      if (ex.rockCut && x >= ex.rockCut.from && x <= ex.rockCut.to) lvl = ex.rockCut.level;
      return rockBase(x) + Math.min(BUMP(x), lvl);
    };
    const soilLeft = (x) => {
      let lvl = soilLevel(ex.soilDone);
      if (ex.soilCut && x >= ex.soilCut.from && x <= ex.soilCut.to) lvl = ex.soilCut.level;
      return lvl;
    };
    const soilTop = xs.map(x => { const floor = PIT_BOTTOM * pitShape(x), rt = rockTop(x); return [x, Math.max(floor, rt, lerp(floor, soilLeft(x), soilMask(x)))]; });
    soil.set([...soilTop, ...xs.slice().reverse().map(x => [x, rockTop(x)])]);
    rock.set([...xs.map(x => [x, rockTop(x)]), [XR, -6], [XL, -6]]);

    // ---------- deviation zone + BIM ghost
    const st = status(t);
    const zoneVis = ramp(t, S('rock') + 0.6, S('rock') + 1.4) * (1 - ramp(t, S('restart'), S('restart') + 1.0));
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    const zoneCol = trap1 > 0.01 ? mixHex(C.orange, C.red, trap1) : (trapStart > 0.01 ? mixHex(st.c, C.red, trapStart) : (t > S('react') ? st.c : C.orange));
    zone.visible = zoneVis > 0.01;
    zoneMat.color.set(zoneCol); zoneMat.emissive.set(zoneCol); zoneEdgeMat.color.set(zoneCol);
    zoneMat.opacity = zoneVis * (0.18 + 0.2 * pulse);
    zoneEdgeMat.opacity = zoneVis;
    zone.scale.y = 1 - blast * 0.6; zone.position.y = -2.55 - blast * 0.85; // follows the remaining rock
    const bimVis = 0.35 + 0.65 * Math.max(win(t, S('intro') + 0.4, E('dig'), 1, 1), win(t, S('collect') + 1.5, E('hub'), 0.6, 0.6), ramp(t, S('follow'), S('follow') + 1));
    bimMat.opacity = 0.85 * bimVis; bimFill.material.opacity = 0.08 * bimVis;
    bimMat.color.set(mixHex('#4ea3ff', C.red, trap1 * (0.5 + 0.5 * pulse)));
    designLine.visible = t > S('rock') - 0.3;
    designLine.children.forEach((s, i) => { s.scale.x = clamp((t - S('rock') + 0.3) * 4 - i * 0.12); });

    // ---------- crane, excavator
    jib.rotation.y = 0.6 * Math.sin(t * 0.18) * (1 - freeze) + 0.2;
    crane.setHook(4 * (1 + 0.25 * Math.sin(t * 0.4) * (1 - freeze)));
    const [psi, rr, yy, pitch] = ex.pose;
    exc.aim(polar(psi, rr, yy), pitch);
    exc.setLoad(ex.load, ex.loadMat);
    truck.setLoad([[soilMat, 0.42 * ex.soilInTruck], [rockMat, 0.42 * ex.rockInTruck]]);

    // ---------- cones (production paused)
    cones.forEach((c, i) => {
      const a = ramp(freeze, i * 0.04, i * 0.04 + 0.4, 'outBack');
      const [x, z] = conePos[i];
      c.visible = a > 0.01; c.position.set(x, (1 - a) * 1.5, z); c.scale.setScalar(Math.max(0.001, a) * 1.1);
    });

    // ---------- dust while digging, spoil pile during the rock excavation
    dust.begin();
    tmpA.set(0, 0, 0); bucket.getWorldPosition(tmpA);
    if (run > 0.05) {
      for (let i = 0; i < 40; i++) {
        const age = fract(t * 0.7 + rand(i, 1));
        dust.push(tmpA.x + (rand(i, 2) - 0.5) * 1.5 * age, Math.max(rockTop(tmpA.x) + 0.1, tmpA.y - 0.2 + age * 1.2), tmpA.z + (rand(i, 3) - 0.5) * 1.5 * age, (1 - age) * (0.8 + rand(i, 4)));
      }
    }
    dust.end();
    // the bucket's load falls into the truck body (gravity), only while dumping
    const floorY = 0.77 + 0.08 + 0.42 * (ex.soilInTruck + ex.rockInTruck) * 0.87;
    [chunks, soilChunks].forEach(pm => {
      pm.begin();
      if (ex.dumping === pm) for (let i = 0; i < 24; i++) {
        const a = fract(t * 2.2 + rand(i, 31)), drop = tmpA.y - 0.3 - 4.9 * (a * 0.55) ** 2;
        if (drop < floorY) continue;
        pm.push(tmpA.x + (rand(i, 32) - 0.5) * 0.7, drop, tmpA.z + (rand(i, 33) - 0.5) * 0.7, 0.8 + rand(i, 34) * 0.6, a * 4, i);
      }
      pm.end();
    });

    // ---------- people
    const showP = {
      prod: 1,
      pl: ramp(t, S('org') + 0.2, S('org') + 0.9, 'outBack'),
      proj: ramp(t, S('experts') + 0.1, S('experts') + 0.8, 'outBack'),
      ue: ramp(t, S('experts') + 0.6, S('experts') + 1.3, 'outBack'),
      client: 1,
    };
    for (const k in P) {
      const { g, pos } = P[k];
      g.position.set(...pos); g.scale.setScalar(Math.max(0.001, showP[k]));
      g.visible = showP[k] > 0.01;
      g.rotation.y = k === 'client' ? -0.8 : 0;
    }
    // the person who discovers it walks to the pit edge and waves
    const walk = ramp(t, S('rock') + 0.5, S('react') + 0.8), dist = walk * Math.hypot(1.5, 1.0);
    P.prod.g.position.set(lerp(-1.2, 0.3, walk), 0, lerp(2.4, 3.4, walk));
    P.prod.g.rotation.y = walk > 0 && walk < 1 ? Math.atan2(1.5, 1.0) : 0;
    P.prod.g.walk(dist / 0.32, walk > 0 && walk < 1 ? 1 : 0);
    P.prod.g.wave(win(t, S('react'), E('react'), 0.3, 0.4) * (0.75 + 0.25 * Math.sin(t * 12)));

    // ---------- documents
    DOCS.forEach((d, i) => {
      const t0 = S('collect') - 0.3 + i * (D('collect') / 8);
      const fly = ramp(t, t0, t0 + 1.1);
      const merge = ramp(t, S('hub') + 0.2 + i * 0.08, S('hub') + 1.3 + i * 0.08);
      const vis = fly > 0 && merge < 1;
      d.g.visible = vis;
      if (!vis) return;
      const p0 = d.from, p1 = d.ring;
      const arc = Math.sin(fly * Math.PI) * 1.5;
      let x = lerp(p0[0], p1[0], fly), y = lerp(p0[1], p1[1], fly) + arc, z = lerp(p0[2], p1[2], fly);
      x = lerp(x, H[0] + 0.75, merge); y = lerp(y, H[1] + 0.2 - (i % 3) * 0.3, merge); z = lerp(z, H[2] + 0.1, merge);
      d.g.position.set(x, y + 0.06 * Math.sin(t * 2 + i), z);
      d.g.rotation.set(0, (1 - fly) * 2.5, (1 - fly) * 0.6);
      d.g.scale.setScalar(lerp(lerp(0.3, 1, fly), 0.3, merge));
    });

    // ---------- case card
    const cardIn = ramp(t, S('react') + 0.3, S('react') + 1.1, 'outBack');
    card.visible = cardIn > 0.01;
    card.scale.setScalar(Math.max(0.001, cardIn) * (1 + 0.06 * win(t, S('approve') + 0.9, S('approve') + 1.8, 0.2, 0.5) + 0.1 * win(t, S('closed'), E('closed') + 1, 0.3, 0.6)));
    card.position.set(H[0], H[1] + 0.08 * Math.sin(t * 1.3), H[2]);
    card.rotation.y = 0.12 * Math.sin(t * 0.5);
    frameMat.color.set(st.c); frameMat.emissive.set(st.c);
    thumbs.forEach((th, i) => { th.visible = t > S('hub') + 0.6 + i * 0.15; });

    // ---------- envelope: UR out to the client, decision back
    const out = ramp(t, S('send') + 0.4, S('send') + 2.6);
    const back_ = ramp(t, S('approve') + 0.2, S('approve') + 2.0);
    const envVis = (out > 0 && out < 1) || (back_ > 0 && back_ < 1);
    env.visible = envVis;
    if (envVis) {
      const a = out < 1 && back_ <= 0 ? out : 1 - back_;
      const from = [H[0] + 1.2, H[1], H[2] + 0.5], to = [CL[0], 3.4, CL[2] + 1.0];
      env.position.set(lerp(from[0], to[0], a), lerp(from[1], to[1], a) + Math.sin(a * Math.PI) * 3, lerp(from[2], to[2], a));
      env.rotation.set(0, 0, Math.sin(a * Math.PI) * 0.3 * (back_ > 0 ? -1 : 1));
      const ec = back_ > 0 ? C.green : C.red;
      envMat.color.set(ec); envMat.emissive.set(ec);
      env.scale.setScalar(1.3);
    }

    // ---------- org lines (analysis) and decision chain
    const orgVis = win(t, S('org') + 0.6, S('term3') + 0.6, 0.5, 0.6);
    orgKeys.forEach((k) => {
      const l = orgLines[k];
      const v = orgVis * (k === 'proj' || k === 'ue' ? ramp(t, S('experts') + 0.6, S('experts') + 1.4) : 1);
      l.visible = v > 0.01; l.material.opacity = v * (0.6 + 0.4 * pulse);
    });
    const chainVis = win(t, S('chain7') - 0.2, S('term7') + 1.0, 0.4, 0.6);
    const chainP = ramp(t, S('chain7') + 0.8, E('chain7'), 'linear');
    chainLines.forEach((l, i) => {
      l.visible = chainVis > 0.01;
      l.material.color.set(chainP * 3 > i + 0.5 ? C.green : '#c5ccd6');
      l.material.opacity = chainVis;
    });
    pulses.begin();
    if (chainVis > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = clamp(chainP * 3 - i);
        if (a <= 0 || a >= 1) continue;
        const p0 = headOf(chainOrder[i]), p1 = headOf(chainOrder[i + 1]);
        for (let k = 0; k < 6; k++) {
          const b = clamp(a - k * 0.03);
          pulses.push(lerp(p0[0], p1[0], b), lerp(p0[1], p1[1], b) + Math.sin(b * Math.PI) * 0.6, lerp(p0[2], p1[2], b), 1 - k * 0.14);
        }
      }
    }
    // during the decision: a pulse from the card down to project management
    const toPL = ramp(t, S('chain7') - 0.2, S('chain7') + 0.8);
    if (toPL > 0 && toPL < 1) {
      const p1 = headOf('pl');
      for (let k = 0; k < 6; k++) { const b = clamp(toPL - k * 0.03); pulses.push(lerp(H[0], p1[0], b), lerp(H[1] - 0.9, p1[1], b), lerp(H[2], p1[2], b), 1 - k * 0.14); }
    }
    pulses.end();

    // ---------- lighting / sky
    const end = ramp(t, S('notmoney') - 1, S('notmoney') + 3);
    const redAlarm = trapStart;
    lights.dir.intensity = lerp(2.6, 1.7, freeze);
    lights.hemi.intensity = lerp(1.15, 0.9, freeze);
    lights.dir.color.set(mixHex(mixHex('#fff3e0', '#dfe7f2', freeze), '#ffc38a', end));
    let sky = [mixHex('#8fc3ea', '#7d8fa3', freeze), mixHex('#eaf2f5', '#c9d2dc', freeze)];
    sky = [mixHex(sky[0], '#b5473c', redAlarm * 0.5), mixHex(sky[1], '#f3c6c0', redAlarm * 0.5)];
    sky = [mixHex(sky[0], '#3c6fa8', end), mixHex(sky[1], '#fde6c8', end * 0.85)];

    // ---------- camera (authored for 16:9; detail panels sit on the right, so the target shifts right while one is up)
    const cam = kit.camKeys(t, [
      { t: 0, pos: [-16, 13, 24], target: [1, 0, -1] },
      { t: S('dig') + 1.5, pos: [16, 7, 17], target: [5, -0.8, 0.5], move: 4.5 },
      { t: S('rock') + 1.2, pos: [7.5, -0.4, 14], target: [6.0, -2.4, 3], move: 2.0 },
      { t: S('trap1') + 1.0, pos: [15, 4.5, 14], target: [6, -1, 1], move: 1.8 },
      { t: S('react') + 0.8, pos: [0.5, 5.5, 17], target: [3, 3.0, 0.5], move: 1.6 },
      { t: S('freeze') + 0.6, pos: [3.5, 6, 20], target: [3, 1.5, -0.5], move: 1.6 },
      { t: S('collect') + 2.5, pos: [2, 8, 21], target: [3.5, 3.5, 0], move: 2.5 },
      { t: S('hub') + 1.4, pos: [4.6, 7.2, 10.5], target: [4.6, 5.9, 0.5], move: 1.8 },
      { t: S('term2') + 1.5, pos: [5, 7, 13], target: [4.6, 5.6, 0.5] },
      { t: S('org') + 0.8, pos: [-2, 12, 21], target: [1.5, 1.5, -2.5], move: 1.8 },
      { t: S('four') + 0.6, pos: [4.6, 7.0, 13.5], target: [4.6, 5.6, 0.5], move: 1.5 },
      { t: S('shift') + 0.5, pos: [3.5, 7.2, 15], target: [8.0, 5.0, 0.5], move: 1.2 },
      { t: S('experts') + 0.4, pos: [1, 11, 22], target: [3.5, 1.8, -2.5], move: 1.4 },
      { t: S('term3') + 0.5, pos: [4.6, 7, 13], target: [4.6, 5.4, 0.5], move: 1.4 },
      { t: S('ur') + 0.6, pos: [2.5, 7.4, 13.5], target: [7.6, 5.4, 0.5], move: 1.2 },
      { t: S('send') + 0.8, pos: [11, 10, 27], target: [11.5, 3.2, -1], move: 1.6 },
      { t: S('calc') + 0.6, pos: [3, 7.5, 15], target: [8.0, 5.0, 0.5], move: 1.6 },
      { t: S('client') + 0.8, pos: [24, 7, 13], target: [22.5, 2.6, -1], move: 2.0 },
      { t: S('trap6') + 0.6, pos: [15, 5, 15], target: [9, -0.6, 1], move: 1.4 },
      { t: S('approve') + 0.4, pos: [12, 10, 28], target: [12, 3.4, -1], move: 1.6 },
      { t: S('term6') + 0.2, pos: [8, 9, 18], target: [5.5, 5.4, 0.5], move: 1.4 },
      { t: S('chain7') + 0.6, pos: [3, 8, 20], target: [3, 2.0, -3.5], move: 1.6 },
      { t: S('rev') + 0.4, pos: [-1, 8, 20], target: [6, 2.2, -2], move: 1.2 },
      { t: S('term7') + 0.4, pos: [3, 8, 19], target: [3, 2.2, -2.5], move: 1.2 },
      { t: S('restart') + 1.0, pos: [16, 5, 16], target: [6, -1.2, 0.5], move: 1.8 },
      { t: S('track') + 0.6, pos: [12, 6, 19], target: [10.5, -0.2, 0], move: 1.2 },
      { t: S('term8') + 0.4, pos: [14, 5, 16], target: [6, -1, 0.5], move: 1.2 },
      { t: S('follow') + 0.6, pos: [0, 9, 24], target: [7, 2.4, -0.5], move: 1.6 },
      { t: S('chain') + 0.8, pos: [-6, 14, 30], target: [8, 2, -1], move: 2.0 },
      { t: S('closed') + 0.2, pos: [4.6, 7.5, 13.5], target: [4.6, 5.8, 0.5], move: 1.2 },
      { t: S('notmoney') + 0.8, pos: [-4, 10, 26], target: [7, 2.5, -1], move: 2.0 },
      { t: S('motto') + 6, pos: [-12, 12, 26], target: [6, 2, -1], move: 7 },
    ]);
    const shake = 0.5 * win(t, S('trap6') + 0.8, S('trap6') + 2.0, 0.1, 0.5) + 0.25 * win(t, S('restart') + 1.5, E('track'), 0.5, 0.5);

    // ---------- 2D close-ups
    let detail = null;
    const dWin = (a, b) => win(t, a, b, 0.4, 0.35);
    const lin = (a, b) => ramp(t, a, b, 'linear');
    const set = (v, d) => { if (v > 0) detail = { ...d, p: v }; };
    set(dWin(S('shift') + 0.2, E('shift') + 0.4), { svg: detailShift(lin(S('shift') + 0.2, E('shift'))), anchor: [H[0] - 1.2, H[1] - 0.4, H[2]], tag: 'IMPACT' });
    set(dWin(S('ur') + 0.2, S('send') + 1.0), { svg: detailUR(lin(S('ur') + 0.2, E('urparts') - 0.3), ramp(t, S('send'), S('send') + 0.5)), anchor: [H[0] - 1.2, H[1], H[2]], tag: 'NOTICE' });
    set(dWin(S('calc') + 0.4, E('time') + 0.3), { svg: detailCalc(lin(S('calc') + 0.4, E('rows')), ramp(t, S('time'), S('time') + 1.2)), anchor: [H[0] - 1.2, H[1] - 0.4, H[2]], tag: 'CO' });
    set(dWin(S('client') + 0.4, E('approve') + 0.3), { svg: detailChoice(lin(S('client') + 0.3, E('client')), win(t, S('trap6') + 0.5, S('approve') + 0.6, 0.3, 0.3), ramp(t, S('approve') + 0.6, S('approve') + 1.6)), anchor: [CL[0] + 0.6, 2.5, CL[2] + 0.9], tag: 'DECISION' });
    set(dWin(S('rev') + 0.1, E('rev') + 0.4), { svg: detailRev(lin(S('rev') + 0.1, E('rev'))), anchor: headOf('proj'), tag: 'DOCUMENTS' });
    set(dWin(S('track') + 0.2, E('track') + 0.4), { svg: detailTrack(lin(S('track') + 0.2, E('track') - 0.2)), anchor: [6, -1.5, FRONT], tag: 'DOCUMENTATION' });
    set(dWin(S('follow') + 0.2, E('diff') + 0.4), { svg: detailFollow(lin(S('follow') + 0.2, E('follow')), ramp(t, S('diff'), S('diff') + 1.5)), anchor: [H[0] - 1.2, H[1], H[2]], tag: 'FOLLOW-UP' });
    set(dWin(S('chain') + 0.1, E('chain') + 0.5), { svg: detailChain(lin(S('chain') + 0.1, E('chain') - 0.2)), anchor: [H[0] - 1.2, H[1], H[2]], tag: 'TRACEABILITY' });
    set(dWin(S('notmoney') + 0.2, E('notmoney') + 0.4), { svg: detailPillars(lin(S('notmoney') + 1.2, E('notmoney'))), tag: 'THE BIG PICTURE' });
    {
      // the five lines of the motto land with the words
      const fr = [0, 0.2, 0.38, 0.62, 0.76];
      set(win(t, S('motto'), T.duration + 1, 0.4, 0.1), { svg: detailMotto(fr.map(f => ramp(t, T.at('motto', f), T.at('motto', f) + 0.4))), tag: '' });
    }

    // ---------- labels
    const termOn = Math.max(0, ...TERMS.map(b => win(t, b.start - 0.3, Math.max(b.end + 0.9, b.end + 1.6), 0.25, 0.3)));
    const lab = (text, pos, a, b, color) => ({ text, pos, p: win(t, a, b, 0.3, 0.3), color });
    const labels = [
      lab('DRAWINGS: ROCK LEVEL', [PA + 0.5, DESIGN_ROCK - 0.45, FRONT], S('rock') + 0.2, S('react') + 0.3, C.blue),
      lab('ACTUAL ROCK', [6.0, -1.2, FRONT], S('rock') + 0.6, S('react') + 0.3, C.red),
      lab('NOT DOCUMENTED', [6.0, 1.2, 1], S('trap1') + 0.4, S('react') + 0.2, C.red),
      lab('DEVIATION', [6.0, -0.8, 1], S('react') + 0.4, E('react') + 0.4, C.orange),
      ...DOCS.map((d, i) => lab(d.name, [d.ring[0], d.ring[1] + 0.75, d.ring[2]], S('collect') + i * (D('collect') / 8) + 0.6, S('hub') + 0.4, 'rgba(10,14,20,.78)')),
      ...['SCOPE', 'QUALITY', 'TIME', 'COST'].map((n, i) => {
        const a = T.at('four', 0.4 + i * 0.14);
        return lab(n, [H[0] + (i % 2 ? 3.0 : -3.0), H[1] + (i < 2 ? 0.6 : -0.7), H[2]], a, S('shift') + 0.4, C.orange);
      }),
      ...['pl', 'proj', 'prod', 'ue'].map(k => lab(P[k].name, [P[k].pos[0], k === 'proj' ? 2.9 : 2.3, P[k].pos[2]],
        k === 'pl' ? S('org') + 0.6 : (k === 'prod' ? S('org') + 0.6 : S('experts') + 0.6), S('term3') + 0.2, 'rgba(10,14,20,.78)')),
      ...['pl', 'proj', 'prod', 'ue'].map((k, i) => lab(P[k].name, [P[k].pos[0], k === 'proj' ? 2.9 : 2.3, P[k].pos[2]],
        S('chain7') + 0.6 + i * D('chain7') * 0.18, S('rev') + 0.2, C.green)),
      lab('CLIENT', [CL[0] + 0.6, 5.4, CL[2] - 0.6], S('send') + 1.2, S('trap6'), C.navy),
      lab('STOP – NO DECISION', [8, 1.8, 1.6], S('trap6') + 0.6, S('rule') + 0.4, C.red),
      lab('TIME-LAPSE · DAYS OF ROCK WORK', [10.2, 5.4, 1.2], rockStart, rockStart + N2 * P2, 'rgba(10,14,20,.78)'),
      { text: st.text ? `CO-017 · ${st.text}` : '', pos: [H[0], H[1] + 1.3, H[2]], p: st.vis * cardIn * (detail ? 0 : 1) * (1 - termOn) * (1 - win(t, S('four'), S('shift') + 0.4, 0.3, 0.3)), color: st.c },
    ];

    const flash = 0.35 * win(t, S('trap6') + 0.8, S('trap6') + 1.1, 0.05, 0.25) + 0.25 * win(t, S('approve') + 1.0, S('approve') + 1.3, 0.05, 0.25);
    return { camera: kit.drift(cam, t, 0.2), sky, shake, detail, labels, flash };
  }

  return { update };
}
