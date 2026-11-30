// Dam engineering - a cutaway "diorama" of a river valley.
// Coordinates: x = downstream (river flows +x), y = up, z = across the river. The front face (z = Z1) is cut open.
export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract, mat } = kit;
  const S = T.start, E = T.end, D = T.dur;

  // ---------------------------------------------------------------- dimensions
  const XL = -13, XR = 14, Z0 = -5, Z1 = 5, SZ = 1.6;   // diorama extents, spillway half width
  const CH = 5, UP = -0.6, DT = 0.6, TOE = 4.2;         // crest height, faces, toe of gravity dam
  const FRONT = Z1 + 0.04;                              // cut face plane, for things drawn "on" the cut

  const lights = kit.lights({ sun: [10, 16, 12], extent: 20 });

  // ---------------------------------------------------------------- static set
  const hill = kit.box(XR - XL, 12, 5, mat.rock, [(XL + XR) / 2, 0.5, Z0 - 2.5]);
  const hillTop = kit.box(XR - XL + 0.06, 0.25, 5.06, mat.grass, [(XL + XR) / 2, 6.63, Z0 - 2.5]); // sits on the hill, sides 3 cm proud: no shared faces
  scene.add(hill, hillTop);
  for (let i = 0; i < 9; i++) { // trees along the ridge behind the valley
    const tr = kit.models.tree({ seed: i * 7 + 3, height: 1.3 + rand(i, 61) * 0.9, color: i % 3 ? 0x5f9e4f : 0x4f8a45 });
    tr.position.set(XL + 1.5 + i * (XR - XL - 3) / 8 + (rand(i, 62) - 0.5), 6.75, Z0 - 1.2 - rand(i, 63) * 2.6); scene.add(tr);
  }

  const mud = kit.profile(mat.mud, Z0, Z1);
  const bedrock = kit.profile(mat.bedrock, Z0, Z1);
  scene.add(mud, bedrock);

  const damL = kit.profile(mat.concrete, Z0 - 0.06, -SZ), damC = kit.profile(mat.concrete, -SZ, SZ), damR = kit.profile(mat.concrete, SZ, Z1 + 0.06); // proud of the mud cut faces
  const pierL = kit.profile(mat.concreteLight, -SZ - 0.3, -SZ + 0.03), pierR = kit.profile(mat.concreteLight, SZ - 0.03, SZ + 0.3);
  const bucket = kit.profile(mat.concreteLight, -SZ - 0.03, SZ + 0.03);
  const gate = kit.box(0.22, 1.25, SZ * 2 - 0.08, mat.steel);
  scene.add(damL, damC, damR, pierL, pierR, bucket, gate);

  const trench = kit.profile(mat.mudDark, Z0 - 0.03, Z1 + 0.03, { cast: false }); // proud of the mud faces: no z-fighting
  const cutoff = kit.profile(mat.concreteLight, Z0 - 0.09, Z1 + 0.09);
  scene.add(trench, cutoff);

  const lake = kit.profile(kit.water({ top: 5, bottom: -0.5 }), Z0, Z1 - 0.01, { cast: false, receive: false });
  const river = kit.profile(kit.water({ top: 1.4, bottom: -1.5 }), Z0, Z1 - 0.01, { cast: false, receive: false });
  const sheet = kit.profile(kit.water({ top: 5, bottom: 0, waves: 2.5 }), Z0, Z1 - 0.01, { cast: false, receive: false });
  const chuteWater = kit.profile(kit.water({ top: 5, bottom: 0, waves: 2.5 }), -SZ + 0.02, SZ - 0.02, { cast: false, receive: false });
  scene.add(lake, river, sheet, chuteWater);

  // pressure arrows on the cut face (chapter 1) + weight arrow
  const pArrows = Array.from({ length: 6 }, () => scene.add(kit.arrow(0xe0453a, 0.09)) && scene.children.at(-1));
  const wArrow = kit.arrow(0xffc21a, 0.2); scene.add(wArrow);

  // seepage path on the cut face (chapter 2)
  const seepCurve = new THREE.CatmullRomCurve3([[-11, -0.35], [-6, -0.8], [-2, -1.5], [0.5, -1.65], [3.5, -1.4], [6.5, -0.7], [9, -0.12]]
    .map(([x, y]) => new THREE.Vector3(x, y, FRONT)));
  const seepPts = seepCurve.getSpacedPoints(400);
  const tunnelGeo = new THREE.TubeGeometry(seepCurve, 200, 0.17, 8, false);
  const tunnel = new THREE.Mesh(tunnelGeo, mat.mudDark); scene.add(tunnel);
  const sWall = seepPts.findIndex(p => p.x > UP - 0.05) / 400;
  const seepMat = new THREE.MeshStandardMaterial({ color: 0x5fb8ff, emissive: 0x2a7fd4, emissiveIntensity: 0.9, roughness: 0.3 });
  const seep = kit.particles(260, { radius: 0.1, material: seepMat }); scene.add(seep);

  // water particles
  const flowMat = new THREE.MeshStandardMaterial({ color: 0x8fd0ff, emissive: 0x1d5f99, emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.92 });
  const flow = kit.particles(1400, { radius: 0.11, material: flowMat }); scene.add(flow);
  const sprayMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false });
  const spray = kit.particles(900, { radius: 0.16, material: sprayMat }); scene.add(spray);
  const foam = kit.particles(500, { radius: 0.09, material: mat.foam }); scene.add(foam);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xcfe3f5, transparent: true, opacity: 0.55 });
  const rain = kit.particles(900, { geometry: new THREE.BoxGeometry(0.025, 0.7, 0.025), material: rainMat }); scene.add(rain);
  const debris = kit.particles(40, { geometry: new THREE.DodecahedronGeometry(0.22, 0), material: mat.concrete, cast: true }); scene.add(debris);
  const boulders = kit.particles(8, { geometry: new THREE.DodecahedronGeometry(0.45, 0), material: mat.rock, cast: true }); scene.add(boulders);

  // ---------------------------------------------------------------- helpers
  const rot = (pts, piv, a, dx = 0, dy = 0) => pts.map(([x, y]) => {
    const c = Math.cos(a), s = Math.sin(a), X = x - piv[0], Y = y - piv[1];
    return [piv[0] + X * c - Y * s + dx, piv[1] + X * s + Y * c + dy];
  });
  const damShape = (toe, crest, rise = 1, extra = 0) => [[UP - extra, 0], [toe + extra * 1.2, 0], [DT + extra, crest * rise], [UP - extra, crest * rise]];
  const faceAt = (toe, crest, y) => DT + (toe - DT) * (1 - y / crest); // x of downstream face at height y
  function polyPath(pts) {
    const seg = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
    return {
      L,
      at(s) {
        s = clamp(s, 0, L);
        for (let i = 0; i < seg.length; i++) {
          if (s <= seg[i] || i === seg.length - 1) { const k = seg[i] ? s / seg[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), i]; }
          s -= seg[i];
        }
      },
    };
  }
  const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
  const dipAt = (x, dips) => dips.reduce((s, d) => s + d.d * Math.exp(-(((x - d.cx) / d.w) ** 2)), 0);

  // ---------------------------------------------------------------- 2D close-ups (high-res SVG)
  const detailPressure = (p) => {
    const arrows = [];
    for (let i = 0; i < 7; i++) {
      const y = 170 + i * 68, L = 30 + (y - 140) * 0.62, show = clamp(p * 9 - i * 0.9);
      if (show <= 0) continue;
      const x1 = 500, x0 = x1 - L * kit.ease.out(show);
      arrows.push(`<line x1="${x0}" y1="${y}" x2="${x1 - 22}" y2="${y}" stroke="#e0453a" stroke-width="12" stroke-linecap="round"/>
        <path d="M${x1 - 30} ${y - 18} L${x1} ${y} L${x1 - 30} ${y + 18} Z" fill="#e0453a"/>`);
    }
    return kit.svg(`
      <rect x="60" y="140" width="440" height="480" fill="#9fd0f2"/>
      <path d="M60 140 h440" stroke="#4a90c8" stroke-width="5"/>
      <rect x="500" y="100" width="90" height="520" fill="#c9c4b8" stroke="#8d877a" stroke-width="4"/>
      <rect x="40" y="620" width="600" height="40" fill="#7a5a3c"/>
      ${arrows.join('')}
      <path d="M500 150 L180 620" stroke="#e0453a" stroke-width="4" stroke-dasharray="14 12" fill="none" ${kit.fade(p * 3 - 1.8)}/>
      <g ${kit.fade(p * 4 - 0.6)} font-weight="800">
        <text x="640" y="190" font-size="38" fill="#2b2b2b">LOW pressure</text>
        <text x="640" y="235" font-size="26" fill="#6d685c">near the surface</text>
      </g>
      <g ${kit.fade(p * 4 - 2)} font-weight="800">
        <text x="640" y="560" font-size="44" fill="#e0453a">HIGH pressure</text>
        <text x="640" y="605" font-size="26" fill="#6d685c">at the bottom</text>
      </g>
      <g ${kit.fade(p * 4 - 2.8)}>
        <text x="640" y="370" font-size="34" font-weight="900" fill="#2b2b2b">+1 atmosphere</text>
        <text x="640" y="410" font-size="26" font-weight="600" fill="#6d685c">for every 10 m of depth</text>
      </g>`);
  };

  const detailJet = (p) => kit.svg(`
      <rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M60 80 L520 520 L1000 520 L1000 700 L0 700 L0 80 Z" fill="#c9c4b8"/>
      <path d="M560 520 Q690 ${520 + 140 * p} 820 520 Z" fill="#3e2a1a"/>
      <path d="M0 520 H1000 V700 H0 Z" fill="#7a5a3c" opacity=".9"/>
      <path d="M560 520 Q690 ${520 + 150 * p} 820 520" fill="#3e2a1a"/>
      <path d="M90 60 L560 500" stroke="#3a92d8" stroke-width="44" stroke-linecap="round" ${kit.draw(p * 1.6, 700)}/>
      <path d="M90 60 L560 500" stroke="#bfe3ff" stroke-width="10" stroke-linecap="round" stroke-dasharray="40 50" stroke-dashoffset="${-p * 600}"/>
      ${Array.from({ length: 9 }, (_, i) => `<circle cx="${640 + (i % 3) * 40 + rand(i) * 60}" cy="${480 - p * (80 + rand(i, 2) * 200) * (i % 2 ? 1 : .6)}" r="${8 + rand(i, 3) * 10}" fill="#7a5a3c" ${kit.fade(p * 3 - 1)}/>`).join('')}
      <g ${kit.fade(p * 3 - 0.8)}>
        <rect x="560" y="80" width="380" height="150" rx="24" fill="#111"/>
        <text x="750" y="160" text-anchor="middle" font-size="64" font-weight="900" fill="#ffd23f">≈100 km/h</text>
        <text x="750" y="205" text-anchor="middle" font-size="28" font-weight="800" fill="#fff">60 mph</text>
      </g>`);

  const detailEnergy = (p) => {
    const drops = [];
    for (let i = 0; i < 46; i++) {
      const u = i / 45, x = 90 + u * 820, y = 560 - Math.sin(u * Math.PI) * 400 * (1 - 0.15 * u);
      const r = u < 0.35 ? 18 : 6 + rand(i) * 12, spread = u < 0.35 ? 0 : (u - 0.35) * 90;
      if (u > p * 1.05) continue;
      drops.push(`<circle cx="${x + (rand(i, 1) - .5) * spread}" cy="${y + (rand(i, 2) - .5) * spread}" r="${r}" fill="${u < 0.35 ? '#3a92d8' : '#9fd0f2'}" opacity="${u < .35 ? 1 : .75}"/>`);
    }
    const bars = [1, 0.75, 0.45, 0.22].map((v, i) => `<rect x="${130 + i * 230}" y="${640 - 90 * v}" width="70" height="${90 * v}" rx="8" fill="#e0453a" ${kit.fade(p * 4 - i * 0.7)}/>`).join('');
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>${drops.join('')}
      <path d="M40 640 H960" stroke="#bbb4a3" stroke-width="3"/>${bars}
      <text x="40" y="690" font-size="26" font-weight="800" fill="#6d685c" ${kit.fade(p * 3 - 1)}>ENERGY LEFT IN THE WATER →</text>`);
  };

  // ---------------------------------------------------------------- per-frame
  function update(t) {
    // ---------- chapter 1: straight wall -> tips -> gravity dam
    const rise = ramp(t, S('wall') + 0.15, S('wall') + 1.5, 'out');
    const fill = ramp(t, S('wall') + 1.0, E('wall') + 0.4);
    const tipA = t < S('slope') ? ramp(t, S('tip') + 0.6, S('tip') + 2.1, 'in') : 1 - ramp(t, S('slope'), S('slope') + 0.6);
    const drain = t < S('slope') ? ramp(t, S('tip') + 1.4, S('tip') + 3.2) : 1 - ramp(t, S('slope'), S('slope') + 0.6);
    const morph = ramp(t, S('slope') + 0.8, S('slope') + 3.2);
    const toe = lerp(DT, TOE, morph);

    // ---------- chapter 2: seepage -> cutoff wall
    const seepVis = kit.window(t, S('under') + 0.8, S('storm') + 0.3, 0.6, 0.8);
    const tunnelP = t < S('trench') ? ramp(t, S('seep') + 0.3, S('tunnels') + D('tunnels') * 0.6) : 1 - ramp(t, S('trench'), S('trench') + 0.6);
    const sink = t < S('trench') ? ramp(t, S('tunnels') + D('tunnels') * 0.5, E('tunnels') + 0.3, 'in') : 1 - ramp(t, S('trench'), S('trench') + 0.6);
    const dig = ramp(t, S('trench') + 0.9, S('trench') + 2.6);
    const pour = ramp(t, S('trench') + 2.9, E('trench'));
    const tBlock = S('trench') + 2.9 + (E('trench') - S('trench') - 2.9) * 0.6;

    // ---------- chapter 3: storm -> overtopping -> spillway
    const storm = kit.window(t, S('storm'), S('chute') + 1.4, 1.4, 1.4);
    const riseP = t < S('chute') ? ramp(t, S('rise') + 0.2, E('rise')) : 1 - ramp(t, S('chute'), S('chute') + 0.8);
    const tear = t < S('chute') ? ramp(t, S('tear'), E('tear') + 0.6, 'linear') : 0;
    const notch = ramp(t, S('chute') + 0.9, S('chute') + 2.6);
    const crestC = lerp(CH, 4.0, notch);
    let lift = ramp(t, S('gates') + 1.4, S('gates') + 2.8) * 1.3 + ramp(t, S('flood') + 0.2, S('flood') + 1.6) * 1.2;
    lift -= ramp(t, S('solution') + 0.2, S('solution') + 1.4) * 2.5;
    lift += ramp(t, S('launch') - 0.4, S('launch') + 0.5) * 2.5;
    const flowAmt = clamp(lift / 1.3) * notch;
    const floodK = ramp(t, S('flood'), S('flood') + 1.5) * (1 - ramp(t, S('solution'), S('solution') + 1)) + ramp(t, S('launch') - 0.4, S('launch') + 0.5);

    // ---------- chapter 4: scour
    const crA = ramp(t, S('washer') + 0.6, E('washer'));
    const eat = ramp(t, S('eat') + 0.2, S('eat') + D('eat') * 0.72);
    const slide = t < S('boulders') ? ramp(t, S('eat') + D('eat') * 0.6, E('eat') + 0.5, 'in') : 1 - ramp(t, S('boulders'), S('boulders') + 0.6);
    const reset4 = ramp(t, S('boulders'), S('boulders') + 0.6);
    const fill5 = ramp(t, S('solution'), S('solution') + 1.8);
    let crater = { cx: lerp(8.6, TOE + 0.7, eat), w: lerp(1.5, 2.3, eat), d: crA * lerp(1.5, 3.0, eat) };
    crater = { cx: lerp(crater.cx, 7.6, reset4), w: lerp(crater.w, 1.7, reset4), d: lerp(crater.d, 1.7, reset4) * (1 - fill5) };

    // ---------- chapter 5: flip bucket
    const bk = ramp(t, S('curve') + 0.4, S('curve') + 2.2, 'out');
    const jet = ramp(t, S('launch') - 0.2, S('launch') + 0.6);
    const outro = ramp(t, S('outro1'), S('outro1') + 4);

    // ---------- lake level
    let level = 4.0 * fill * (1 - 0.85 * drain);
    level += 1.35 * riseP;
    level += 0.9 * ramp(t, S('chute') + 1.6, S('gates') + 0.6) - 0.45 * ramp(t, S('gates') + 1.6, E('gates'));
    level += 0.5 * ramp(t, S('flood'), S('flood') + 1.2) - 0.5 * ramp(t, S('solution'), S('solution') + 1.4) + 0.35 * jet;
    level = Math.max(0.01, level);

    // ---------- ground (mud + bedrock) with dips
    const dips = [{ cx: 0.5, w: 2.2, d: 0.9 * sink }, crater];
    const xs = []; for (let x = XL; x <= XR + 1e-6; x += 0.25) xs.push(x);
    const mudTop = xs.map(x => [x, -Math.min(dipAt(x, dips), 1.97)]);
    mud.set([...mudTop, [XR, -2], [XL, -2]]);
    const rockTop = xs.map(x => [x, -2 - Math.max(0, dipAt(x, dips) - 2)]);
    bedrock.set([...rockTop, [XR, -5.5], [XL, -5.5]]);

    // ---------- dam transform (tip, sink, slide)
    const pivotTip = [DT, 0];
    const damXform = (pts) => {
      let p = rot(pts, pivotTip, -tipA * 1.42);
      p = rot(p, [UP, 0], -0.07 * sink, 0.15 * sink, -0.75 * sink);
      p = rot(p, [toe, 0], -0.42 * slide, 1.4 * slide, -2.1 * slide);
      return p;
    };
    damL.set(damXform(damShape(toe, CH, rise)));
    damR.set(damXform(damShape(toe, CH, rise)));
    damC.set(damXform(damShape(toe, crestC, rise)));
    const pv = notch > 0.01;
    pierL.visible = pierR.visible = pv;
    if (pv) { const ps = damXform(damShape(toe, CH + 1.6 * notch, rise, 0.0)); pierL.set(ps); pierR.set(ps); }
    gate.visible = pv;
    const gl = Math.min(Math.max(lift, 0), 1.35);
    gate.position.set(UP + 0.15, crestC + 0.62 + gl, 0);
    gate.scale.y = Math.max(0.01, notch);

    // flip bucket: concave lip at the toe of the spillway
    bucket.visible = bk > 0.01;
    if (bucket.visible) {
      const y0 = 1.3, x0 = faceAt(toe, crestC, y0), lipX = toe + 1.9, lipY = 1.25 * bk;
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16, a = [x0, y0], c = [toe + 0.35, 0.15], b = [lipX, lipY];
        pts.push([(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]]);
      }
      bucket.set(damXform([...pts, [lipX + 0.35, lipY], [lipX + 0.35, -0.4], [x0 - 0.2, -0.4]]));
    }

    // cutoff wall (trench then concrete)
    trench.visible = dig > 0.01 && pour < 0.999;
    if (trench.visible) trench.set([[UP - 0.05, 0.02], [UP + 0.55, 0.02], [UP + 0.55, -3.3 * dig], [UP - 0.05, -3.3 * dig]]);
    cutoff.visible = pour > 0.01;
    if (cutoff.visible) cutoff.set(damXform([[UP, -3.3], [UP + 0.5, -3.3], [UP + 0.5, -3.3 + 3.3 * pour], [UP, -3.3 + 3.3 * pour]]));

    // ---------- water bodies
    lake.visible = level > 0.02;
    lake.set([[XL, 0], [UP - 0.02, 0], [UP - 0.02, level], [XL, level]]);
    const riverH = 0.16 + 1.1 * drain + 0.9 * clamp((level - CH) / 0.3) * riseP + 0.25 * floodK;
    river.set([[toe + 0.05 + (bucket.visible ? 2.2 * bk : 0), 0], [XR, 0], [XR, riverH], [toe + 0.05 + (bucket.visible ? 2.2 * bk : 0), riverH]]
      .map(([x, y]) => [x, y - dipAt(x, dips) * 0.0]));
    const over = clamp((level - CH) / 0.25);
    sheet.visible = over > 0.01;
    sheet.material.opacity = 0.75 * over;
    if (sheet.visible) sheet.set([[UP, CH], [DT, CH], [toe, 0], [toe + 0.6, 0], [toe + 0.6, 0.28], [DT + 0.25, CH + 0.22], [UP, CH + 0.22]]);
    chuteWater.visible = flowAmt > 0.02 && slide < 0.05;
    chuteWater.material.opacity = 0.7 * flowAmt;
    if (chuteWater.visible) {
      const th = 0.12 + 0.12 * floodK;
      chuteWater.set([[UP - 0.5, crestC], [DT, crestC], [toe, 0.0], [toe + 0.3, 0], [toe + 0.3, th], [DT + 0.12, crestC + th], [UP - 0.5, crestC + th]]);
    }

    // ---------- pressure + weight arrows
    const pVis = kit.window(t, S('uneven') + 0.6, S('tip') + 1.2, 0.5, 0.5);
    pArrows.forEach((a, i) => {
      const y = 3.6 - i * 0.68, depth = Math.max(0, level - y);
      const appear = t < S('bottom') ? (i < 2 ? ramp(t, S('top') + i * 0.3, S('top') + 0.6 + i * 0.3) : 0) : ramp(t, S('bottom') + (i - 2) * 0.35, S('bottom') + 0.5 + (i - 2) * 0.35);
      const L = 0.25 + depth * 0.62;
      a.set([UP - 0.05 - L * appear, y, FRONT + 0.2], [1, 0, 0], L, pVis * appear);
    });
    const wVis = kit.window(t, S('pins') + 0.2, S('term1') + 1.2, 0.5, 0.5);
    wArrow.set([1.6, 9.2, 0.5], [0, -1, 0], 3.6, wVis);

    // ---------- seepage particles + tunnels
    tunnel.visible = tunnelP > 0.002;
    tunnel.geometry.setDrawRange(0, Math.floor(tunnelGeo.index.count * tunnelP / 6) * 6);
    seep.begin();
    if (seepVis > 0) {
      for (let i = 0; i < 260; i++) {
        const spd = 0.045 + rand(i, 7) * 0.03, ph = rand(i, 3);
        const cyc = ph + t * spd, s = fract(cyc), born = (Math.floor(cyc) - ph) / spd;
        let ss = s, sc = 1;
        if (pour > 0.95 && born > tBlock - 4) { const cap = sWall - 0.012 - rand(i, 5) * 0.05; if (s > cap) { ss = cap; sc = 1 - clamp((s - cap) / 0.25); } }
        const p = seepPts[Math.min(400, Math.floor(ss * 400))];
        const off = (rand(i, 9) - 0.5) * 0.4;
        const sy = p.y + off - (sink > 0 && p.x > -3 && p.x < 3 ? 0.4 * sink : 0);
        seep.push(p.x, sy, FRONT + 0.06, seepVis * sc * (0.8 + rand(i) * 0.5));
      }
    }
    seep.end();

    // ---------- spillway / chute flow + flip bucket jet
    flow.begin(); spray.begin(); foam.begin();
    const flowN = Math.floor(lerp(600, 1400, floodK) * flowAmt);
    if (flowN > 0 && slide < 0.3) {
      const y1 = 1.3, x1 = faceAt(toe, crestC, y1);
      const lipX = toe + 1.9, lipY = 1.25;
      const base = [[-1.8, crestC + 0.25], [UP, crestC + 0.25], [DT + 0.05, crestC + 0.18], [faceAt(toe, crestC, 0.6) + 0.12, 0.6 + 0.1]];
      const useBucket = bk > 0.95;
      const pathPts = useBucket
        ? [...base.slice(0, 3), [x1 + 0.12, y1 + 0.1], [toe + 0.35, 0.3], [lipX - 0.6, lipY * 0.55 + 0.15], [lipX, lipY + 0.18]]
        : [...base, [toe + 0.6, 0.2], [crater.cx - crater.w * 0.4, 0.1 - crater.d * 0.35], [crater.cx, -crater.d * 0.85 + 0.2]];
      const path = polyPath(pathPts);
      const v = 6 + 3 * floodK;
      for (let i = 0; i < flowN; i++) {
        const z = (rand(i, 1) - 0.5) * (SZ * 2 - 0.3);
        const life = path.L / v + (useBucket ? 2.0 : 0);
        const age = fract(t / life * (0.9 + rand(i, 2) * 0.2) + rand(i, 4)) * life;
        const s = age * v;
        if (s < path.L) {
          const [x, y] = path.at(s);
          flow.push(x, y + (rand(i, 5) - 0.5) * 0.15, z, 0.9 + rand(i, 6) * 0.6);
        } else if (useBucket && jet > 0) {
          // ballistic flight from the lip, with drag + breakup
          const a = age - path.L / v, g = 4.2, th = 0.62, v0 = 5.9, k = 0.25;
          const x = lipX + v0 * Math.cos(th) * (1 - Math.exp(-k * a)) / k;
          const y = lipY + 0.2 + v0 * Math.sin(th) * a - 0.5 * g * a * a;
          if (y < 0.1) continue;
          const spread = Math.max(0, a - 0.45);
          const zz = clamp(z * (1 + spread * 1.4) + (rand(i, 8) - 0.5) * spread * 1.6, Z0 + 0.4, Z1 - 0.6); // stay inside the diorama
          const yy = y + (rand(i, 9) - 0.5) * spread * 1.1;
          if (spread > 0.15 && rand(i, 11) < 0.6) spray.push(x + (rand(i, 10) - .5) * spread, yy, zz, jet * (0.9 + spread * 1.8));
          else flow.push(x, yy, zz, jet * (1.1 - spread * 0.5));
        }
      }
      // impact splash: at the crater (no bucket) or far downstream (with bucket)
      const splashX = useBucket ? 12.3 : crater.cx, splashY = useBucket ? 0.25 : -crater.d * 0.85 + 0.3;
      const splashAmt = useBucket ? jet : flowAmt * (0.5 + floodK);
      for (let i = 0; i < 260 * splashAmt; i++) {
        const life = 0.9, a = fract(t / life + rand(i, 12)) * life, ang = rand(i, 13) * Math.PI;
        const sp = 1.2 + rand(i, 14) * 2.0;
        const x = splashX + Math.cos(ang) * sp * a * (useBucket ? 1.2 : 0.8);
        const y = splashY + Math.sin(ang) * sp * a * 1.4 - 2.5 * a * a;
        const z = clamp((rand(i, 15) - 0.5) * (useBucket ? 4.5 : 3.0), Z0 + 0.4, Z1 - 0.6);
        if (y < splashY - 0.15) continue; // never fall through the ground
        spray.push(x, y, z, (1 - a / life) * (useBucket ? 1.4 : 1.1) * (0.6 + rand(i, 16)));
      }
    }
    // overtopping foam down the whole face
    if (over > 0.01) {
      for (let i = 0; i < 500 * over; i++) {
        const z = Z0 + 0.2 + rand(i, 21) * (Z1 - Z0 - 0.4), u = fract(t * (0.45 + rand(i, 22) * 0.3) + rand(i, 23));
        const y = CH * (1 - u * u), x = faceAt(toe, CH, y) + 0.22;
        foam.push(x, y + 0.1, z, 0.8 + rand(i, 24) * 0.8);
      }
    }
    flow.end(); spray.end(); foam.end();

    // ---------- rain
    rain.begin();
    if (storm > 0.01) {
      for (let i = 0; i < 900 * storm; i++) {
        const x = XL + rand(i, 31) * (XR - XL + 6), z = -8 + rand(i, 32) * 18;
        const y = 16 - fract(t * 1.6 + rand(i, 33)) * 18;
        rain.push(x - (16 - y) * 0.12, y, z, 1, 0, 0);
      }
    }
    rain.end();

    // ---------- debris torn from the dam edges
    debris.begin();
    if (tear > 0) {
      for (let i = 0; i < 40; i++) {
        const t0 = rand(i, 41) * 0.7, a = Math.max(0, tear - t0) * 3.2;
        if (a <= 0) continue;
        const side = i % 2 ? 1 : -1, z = side * (4.2 + rand(i, 42) * 0.7);
        const y0 = 2 + rand(i, 43) * 3, x0 = faceAt(toe, CH, y0) - 0.1;
        const x = x0 + (1.5 + rand(i, 44) * 2.5) * a, y = y0 + 1.5 * a - 3.2 * a * a;
        if (y < -0.2) continue;
        debris.push(x, y, z, 0.6 + rand(i, 45) * 0.9, a * 3, a * 2);
      }
    }
    debris.end();

    // ---------- boulders dumped into the crater, then blasted out
    boulders.begin();
    const bIn = ramp(t, S('boulders') + 0.6, S('boulders') + 1.6, 'outBounce');
    const bOut = ramp(t, S('boulders') + D('boulders') * 0.55, S('boulders') + D('boulders') * 0.85, 'in');
    if (bIn > 0 && fill5 < 1) {
      for (let i = 0; i < 8; i++) {
        const x0 = 7.0 + rand(i, 51) * 1.4, z0 = (rand(i, 52) - 0.5) * 2.8;
        let y = lerp(5, -1.0 + rand(i, 53) * 0.4, bIn);
        let x = x0;
        y += bOut * (4 + rand(i, 54) * 3) - bOut * bOut * 6; x += bOut * (3 + rand(i, 55) * 4);
        boulders.push(x, y, z0 + bOut * (rand(i, 56) - 0.5) * 6, 1 - fill5, bOut * 6, bOut * 4);
      }
    }
    boulders.end();

    // ---------- lighting / sky
    lights.dir.intensity = lerp(2.6, 0.9, storm);
    lights.hemi.intensity = lerp(1.15, 0.7, storm);
    lights.dir.color.set(mixHex('#fff3e0', '#ffc38a', outro));
    let sky = [mixHex('#8fc3ea', '#3e4a55', storm), mixHex('#eaf2f5', '#8e98a0', storm)];
    sky = [mixHex(sky[0], '#f0a066', outro * 0.8), mixHex(sky[1], '#fde6c8', outro * 0.8)];

    // ---------- camera
    const cam = kit.camKeys(t, [
      { t: 0, pos: [12, 6.5, 20], target: [0, 2, 0] },
      { t: S('uneven') + 0.6, pos: [-5, 3.2, 15], target: [-2, 2.0, 4], move: 2.0 },
      { t: S('tip') + 1.0, pos: [9, 6, 21], target: [1.5, 1.8, 0], move: 1.2 },
      { t: S('slope') + 1.6, pos: [7, 5, 18], target: [1.5, 2.4, 2], move: 1.6 },
      { t: S('pins') + 0.6, pos: [12, 8, 18], target: [1.5, 3, 0] },
      { t: S('under') + 1.4, pos: [0.5, 0.2, 17], target: [0, -1.6, 5], move: 2.2 },
      { t: S('tunnels') + 1.5, pos: [2.5, 1.5, 19], target: [0, -1.0, 4] },
      { t: S('trench') + 1.2, pos: [-2.5, -0.3, 14.5], target: [-0.6, -1.7, 5] },
      { t: S('term2') + 0.2, pos: [0.5, 1.0, 18], target: [-0.5, -1.2, 4] },
      { t: S('storm') + 2, pos: [17, 10, 19], target: [0, 2.5, 0], move: 2.2 },
      { t: S('tear') + 0.6, pos: [14, 6.5, 15], target: [2, 2.5, 0] },
      { t: S('chute') + 1.4, pos: [12, 9.5, 10], target: [1.5, 3, 0], move: 1.8 },
      { t: S('gates') + 0.6, pos: [6, 8.5, 9], target: [0, 4, 0] },
      { t: S('term3') + 0.2, pos: [12, 8, 11], target: [2, 2.5, 0] },
      { t: S('rocket') + 0.6, pos: [11, 5.5, 9.5], target: [3, 2, 0] },
      { t: S('washer') + 0.9, pos: [11, 1.2, 17], target: [6, -0.8, 3], move: 1.8 },
      { t: S('eat') + 3, pos: [8.5, 1.5, 18], target: [4, -0.3, 3] },
      { t: S('boulders') + 0.5, pos: [12, 3.5, 16], target: [6, 0, 2] },
      { t: S('curve') + 0.5, pos: [11, 4, 11], target: [4.5, 1.2, 0] },
      { t: S('launch') + 1.0, pos: [7, 6, 25], target: [7.5, 2.5, 0], move: 2.0 },
      { t: S('term5') + 0.2, pos: [6, 5, 26], target: [7.5, 3, 0] },
      { t: S('outro1') + 2, pos: [21, 3.5, 15], target: [6, 3, 0], move: 3 },
      { t: S('outro2') + 6, pos: [-7, 7, 19], target: [5, 3, 0], move: 6 },
    ]);
    const shake = 0.8 * kit.window(t, S('tip') + 1.6, S('tip') + 2.6, 0.1, 0.6) + 0.6 * kit.window(t, E('tunnels') - 1, E('tunnels') + 0.4, 0.1, 0.4)
      + 0.5 * kit.window(t, E('eat') - 1.2, E('eat') + 0.4, 0.1, 0.4) + 0.25 * storm;

    // ---------- 2D close-ups & labels
    let detail = null;
    const d1 = kit.window(t, S('bottom') + 0.2, S('tip') + 0.3, 0.4, 0.35);
    const d2 = kit.window(t, S('rocket') + 0.8, S('washer') + 1.2, 0.4, 0.35);
    const d3 = kit.window(t, S('air') + 0.1, E('air') + 0.3, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailPressure(ramp(t, S('bottom') + 0.2, E('bottom'), 'linear')), p: d1, anchor: [UP, 0.6, FRONT], tag: 'WATER PRESSURE' };
    if (d2 > 0) detail = { svg: detailJet(ramp(t, S('rocket') + 0.8, S('washer') + 0.8, 'linear')), p: d2, anchor: [TOE + 0.6, 0.3, 0], tag: 'AT THE BOTTOM' };
    if (d3 > 0) detail = { svg: detailEnergy(ramp(t, S('air') + 0.1, E('air') - 0.4, 'linear')), p: d3, anchor: [10, 3.2, 0], tag: 'MID-AIR' };

    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('MUD', [-8.5, -1.0, FRONT], S('seep'), S('storm')),
      lab('BEDROCK', [-8.5, -3.6, FRONT], S('trench') + 0.5, S('storm')),
      lab('WEIGHT', [1.6, 10.0, 0.5], S('pins') + 0.4, E('term1') + 0.6),
      lab('GATES', [UP + 0.15, crestC + 2.2 + gl, 0], S('chute') + 3.2, S('term3')),
    ];

    return { camera: kit.drift(cam, t, 0.25), sky, shake, detail, labels };
  }

  return { update };
}
