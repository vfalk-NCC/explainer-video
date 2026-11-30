// 06 Mechanical installation: levelling -> shaft alignment -> commissioning.
import { createSite, stageState, HANDOFF, PALETTE, D } from '../nsv-site.js';

export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end, Du = T.dur;
  const site = createSite({ THREE, kit, scene });
  const { FLOOR, SLAB, BELT0, BELT1 } = D;
  const MY = SLAB + 0.46;                    // machine base level (on shims)
  const MX = -0.3;
  const CPL = [MX, MY + 0.62, 2.62];         // coupling (world)
  const PERIOD = site.bLen / 90;             // belt cleat spacing: runs that end on a multiple look identical to rest

  // ---------------------------------------------------------------- props
  const yel = new THREE.MeshStandardMaterial({ color: 0xf2b630, roughness: 0.6 });
  const crane = new THREE.Group(); scene.add(crane);
  crane.add(kit.box(3.2, 1.0, 1.8, site.mats.machDark, [0, 0.5, 0]), kit.box(1.8, 1.0, 1.4, yel, [-0.3, 1.5, 0]));
  const CP = [9.6, FLOOR + 0.22, -1.6]; crane.position.set(...CP);
  const boomM = site.cyl(0.16, yel), line = site.cyl(0.015, site.mats.machDark);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xff4a1a, transparent: true, opacity: 0.5, depthWrite: false });
  const glows = kit.particles(4, { geometry: new THREE.SphereGeometry(0.32, 14, 10), material: glowMat }); scene.add(glows);
  const level = new THREE.Group(); scene.add(level);
  level.add(kit.box(0.6, 0.08, 0.14, new THREE.MeshStandardMaterial({ color: 0xd63b2f }), [0, 0, 0]));
  const bubble = kit.box(0.12, 0.04, 0.09, new THREE.MeshBasicMaterial({ color: 0x3ddc84 }), [0, 0.05, 0]); level.add(bubble);
  const lasA = kit.box(0.16, 0.22, 0.08, new THREE.MeshStandardMaterial({ color: 0x222831 }), [0, 0, 0]);
  const lasB = kit.box(0.16, 0.22, 0.08, new THREE.MeshStandardMaterial({ color: 0x222831 }), [0, 0, 0]);
  scene.add(lasA, lasB);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const beam = site.cyl(0.012, beamMat);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  const sparks = kit.particles(60, { geometry: new THREE.SphereGeometry(0.025, 4, 3), material: sparkMat }); scene.add(sparks);
  const spillP = kit.particles(160, { geometry: new THREE.DodecahedronGeometry(0.12, 0), material: site.mats.ore }); scene.add(spillP);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); beacon.position.set(1.6, 1.35, -0.4); scene.add(beacon);
  const feedP = kit.particles(80, { geometry: new THREE.DodecahedronGeometry(0.12, 0), material: site.mats.ore }); scene.add(feedP);
  const dirArrow = kit.arrow(0x3ddc84, 0.1); scene.add(dirArrow);

  // ---------------------------------------------------------------- close-ups
  const detailLaser = (p) => {
    const off = 120 * (1 - clamp(p * 1.6 - 0.4));
    const ok = off < 6;
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <rect x="60" y="300" width="300" height="100" fill="#2f8f5a"/><rect x="360" y="335" width="120" height="30" fill="#9aa3ab"/>
      <rect x="560" y="${335 + off * 0.6}" width="120" height="30" fill="#9aa3ab" transform="rotate(${off * 0.06} 620 ${350 + off * 0.6})"/>
      <rect x="680" y="${300 + off * 0.6}" width="300" height="100" fill="#2f8f5a" transform="rotate(${off * 0.06} 620 ${350 + off * 0.6})"/>
      <rect x="470" y="${320 + off * 0.3}" width="100" height="60" rx="8" fill="#55606b"/>
      <circle cx="800" cy="170" r="90" fill="#111"/><circle cx="800" cy="170" r="60" fill="none" stroke="#444" stroke-width="3"/><path d="M710 170 h180 M800 80 v180" stroke="#444" stroke-width="3"/>
      <circle cx="${800 + off * 0.5}" cy="${170 + off * 0.45}" r="14" fill="${ok ? '#3ddc84' : '#ff3b30'}"/>
      <text x="800" y="300" text-anchor="middle" font-size="26" font-weight="900" fill="${ok ? '#2b9a5a' : '#e0453a'}">${ok ? 'ALIGNED' : 'OFFSET ' + (off / 120 * 0.4).toFixed(2) + ' mm'}</text>
      <text x="210" y="460" text-anchor="middle" font-size="26" font-weight="900" fill="#2b2b2b">GEARBOX</text><text x="830" y="${460 + off * 0.6}" text-anchor="middle" font-size="26" font-weight="900" fill="#2b2b2b">MOTOR</text>
      <text x="520" y="${300 + off * 0.3}" text-anchor="middle" font-size="22" font-weight="800" fill="#6d685c">COUPLING</text>`);
  };
  const detailGauges = (p) => {
    const graph = (x0, label, unit, lim, col) => {
      let d = '';
      for (let i = 0; i <= 40; i++) { const u = i / 40; if (u > p * 1.2) break; const step = Math.min(2, Math.floor(u * 3)); const v = [0.18, 0.32, 0.5][step] + 0.04 * Math.sin(i * 1.9); d += `${i ? 'L' : 'M'}${x0 + u * 380} ${560 - v * 380}`; }
      return `<rect x="${x0}" y="180" width="380" height="380" fill="#fff" stroke="#d8d3c4" stroke-width="3"/>
        <rect x="${x0}" y="${560 - lim * 380}" width="380" height="${lim * 380}" fill="#3ddc84" opacity=".15"/>
        <path d="M${x0} ${560 - lim * 380} h380" stroke="#e0453a" stroke-width="4" stroke-dasharray="12 8"/>
        <path d="${d}" stroke="${col}" stroke-width="7" fill="none" stroke-linejoin="round"/>
        <text x="${x0}" y="150" font-size="30" font-weight="900" fill="#2b2b2b">${label}</text><text x="${x0 + 380}" y="150" text-anchor="end" font-size="22" font-weight="800" fill="#6d685c">${unit}</text>`;
    };
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>${graph(60, 'VIBRATION', 'mm/s', 0.72, '#3f6ea6')}${graph(560, 'TEMPERATURE', '°C', 0.72, '#e07a2a')}
      ${['MOTOR', 'EMPTY', 'ORE'].map((l, i) => `<text x="${60 + 63 + i * 127}" y="610" text-anchor="middle" font-size="20" font-weight="800" fill="#8a8576">${l}</text><text x="${560 + 63 + i * 127}" y="610" text-anchor="middle" font-size="20" font-weight="800" fill="#8a8576">${l}</text>`).join('')}
      <text x="500" y="670" text-anchor="middle" font-size="28" font-weight="900" fill="#2b9a5a" ${kit.fade(p * 3 - 2)}>ALL WITHIN LIMITS ✓</text>`);
  };

  // ---------------------------------------------------------------- per-frame
  function update(t) {
    const s = stageState(5);
    let shake = 0;
    // ---- ch1
    const beltIn = ramp(t, S('intro') + 1.0, E('intro') + 0.3, 'out');
    const lower = ramp(t, S('crane') + 0.6, E('crane') + 0.6, 'out');
    const crooked = t < S('shims') ? ramp(t, S('crooked') + 0.6, S('crooked') + 1.8) : 1 - ramp(t, S('shims') + 0.3, S('shims') + 1.6);
    const wear = t < S('shims') ? kit.window(t, S('wear') + 0.2, S('shims') + 0.2, 0.5, 0.3) : 0;
    const shimsOn = t > S('shims') + 0.8;
    const levelVis = kit.window(t, S('shims') + 1.6, S('coupling') + 0.4, 0.4, 0.4);
    // ---- ch2
    const mis = t < S('laser') ? ramp(t, S('fraction') + 0.4, S('fraction') + 1.8) : 1 - ramp(t, S('laser') + 2.0, E('laser') + 0.2);
    const wob = t < S('laser') ? kit.window(t, S('wobble') + 0.2, S('laser') + 0.2, 0.5, 0.3) : 0;
    const laserVis = kit.window(t, S('laser') + 0.4, S('term2') + 0.8, 0.4, 0.4);
    // ---- ch3
    const naiveOre = t < S('steps') ? kit.window(t, S('full') + 0.8, S('steps') + 0.2, 0.6, 0.3) : 0;
    const jam = t < S('steps') ? ramp(t, S('hard') + 0.2, E('hard')) : 1 - ramp(t, S('steps'), S('steps') + 0.6);
    const step1 = S('steps') + 0.8, step2 = S('steps') + Du('steps') * 0.45, step3 = S('steps') + Du('steps') * 0.8;
    const oreP = ramp(t, step3, step3 + 1.0) * (1 - ramp(t, S('outro1'), S('outro2') + 1.2));

    // motor spin: smooth bursts that end on whole turns (so the hand-off frame is identical to rest)
    const turns = (a, b, n) => n * 2 * Math.PI * ramp(t, a, b, 'inOut');
    let spin = turns(S('wear') + 0.2, S('shims') + 0.2, 6) + turns(S('wobble') + 0.1, S('laser') + 0.1, 10)
      + turns(S('full') + 0.6, S('steps') + 0.2, 6) + turns(step1, E('outro2') + 0.8, 24);
    // belt travel: ends on a whole number of cleat spacings
    const beltRun = PERIOD * (Math.round(60 / PERIOD) * ramp(t, S('full') + 0.6, S('steps') + 0.2, 'inOut') + Math.round(120 / PERIOD) * ramp(t, step2, E('outro2') + 0.8, 'inOut'));
    const backwards = 0;

    s.machine = lower > 0 ? 1 : 0;
    s.machineY = (1 - lower) * 4.0 + 0.01 * Math.sin(t * 60) * Math.max(wear, wob * 2);
    s.machineTilt = 0.08 * crooked;
    s.shims = shimsOn ? 1 : 0;
    s.motorOff = 0.55 * mis + 0.02 * Math.sin(t * 70) * wob;
    s.spin = spin;
    s.belt = beltIn > 0 ? 1 : 0;
    s.beltRun = beltRun * (backwards ? -1 : 1);
    s.ore = Math.max(naiveOre, oreP);
    site.set(s, t);
    site.meshes.conveyor.position.y = (1 - beltIn) * 7;
    shake += 0.25 * wear + 0.45 * wob;

    // crane (lowering the drive)
    const cv = Math.min(ramp(t, 0.6, 1.8, 'outBack'), 1 - ramp(t, E('crooked'), E('crooked') + 1, 'in'));
    crane.visible = boomM.visible = line.visible = cv > 0.02;
    crane.scale.setScalar(Math.max(cv, 0.01));
    const hk = [MX, MY + 1.0 + s.machineY, 1.4];
    const tip = [hk[0] + 0.6, 9.2, hk[2] - 0.3], piv = [CP[0] - 0.6, CP[1] + 2.0, CP[2]];
    crane.rotation.y = Math.atan2(-(tip[2] - piv[2]), tip[0] - piv[0]) + Math.PI;
    const sc = (p) => [CP[0] + (p[0] - CP[0]) * cv, CP[1] + (p[1] - CP[1]) * cv, CP[2] + (p[2] - CP[2]) * cv];
    site.between(boomM, sc(piv), sc(tip)); site.between(line, sc(tip), sc(hk));

    // bearing heat + coupling heat
    glows.begin();
    const hot = Math.max(wear, wob);
    if (hot > 0) {
      const pul = 1 + 0.15 * Math.sin(t * 9);
      if (wear > 0) { glows.push(MX, MY + 0.5, -0.45, wear * pul); glows.push(MX, MY + 0.5, 1.25, wear * pul); }
      if (wob > 0) { glows.push(...CPL, wob * pul * 1.1); }
    }
    glows.end();
    sparks.begin();
    if (wob > 0.3) for (let i = 0; i < 60; i++) { const a = fract(t * 2.4 + rand(i, 1)) * 0.45, ang = rand(i, 2) * Math.PI * 2, v = 1.5 + rand(i, 3) * 2; sparks.push(CPL[0] + Math.cos(ang) * v * a, CPL[1] + 2.5 * a - 6 * a * a, CPL[2] + Math.sin(ang) * v * a * 0.5, 1 - a * 2); }
    sparks.end();
    // precision level on the gearbox
    level.visible = levelVis > 0.02;
    level.position.set(MX, MY + 1.08, 1.95); level.rotation.z = 0.05 * crooked;
    bubble.position.x = 0.2 * crooked;
    // laser alignment units
    lasA.visible = lasB.visible = beam.visible = laserVis > 0.02;
    const mo = 0.55 * mis;
    lasA.position.set(MX, MY + 0.95, 2.45); lasB.position.set(MX + mo * 0.5, MY + 0.95 + mo * 0.35, 2.85);
    site.between(beam, [MX, MY + 0.95, 2.45], [MX + mo * 0.5, MY + 0.95 + mo * 0.35, 2.85]);
    beamMat.color.setHex(mis < 0.02 ? 0x3ddc84 : 0xff3b30);
    // naive start: blocked chute -> ore spills around the hopper; warning beacon
    spillP.begin();
    if (jam > 0) for (let i = 0; i < 160; i++) { const r = Math.sqrt(rand(i, 1)) * 1.6 * jam, a = rand(i, 2) * Math.PI * 2; spillP.push(1.6 + Math.cos(a) * r, SLAB + 0.12 + (1.6 * jam - r) * 0.35, 0.4 + Math.sin(a) * r, 1, i, i); }
    spillP.end();
    beacon.visible = jam > 0.05 && Math.sin(t * 14) > 0;
    // ore falling from the feed chute into the hopper
    feedP.begin();
    const feed = Math.max(naiveOre, oreP);
    if (feed > 0.05) for (let i = 0; i < 80; i++) { const u = fract(t * 1.5 + rand(i, 1)); feedP.push(1.6 + (rand(i, 2) - 0.5) * 0.3, lerp(3.4, 0.6, u), 0.4 + (rand(i, 3) - 0.5) * 0.3, feed); }
    feedP.end();
    dirArrow.set([4.5, 1.2, 1.4], [Math.cos(site.bAng), Math.sin(site.bAng), 0], 1.6, kit.window(t, step2, step2 + 2.2, 0.3, 0.4));

    // ---------------------------------------------------------------- camera
    const cam = site.camera(t, [
      { t: 0, ...HANDOFF },
      { t: S('crane') + 1.0, pos: [12, 6, 16], target: [0.5, -0.5, 0.8], move: 2.2 },
      { t: S('crooked') + 1.0, pos: [2.5, 1.0, 12.5], target: [-0.3, -1.4, 1.4], move: 1.6 },
      { t: S('shims') + 1.4, pos: [2.0, 0.2, 11], target: [-0.3, -1.4, 1.6], move: 1.4 },
      { t: S('coupling') + 1.0, pos: [3.0, 0.4, 9.5], target: [-0.3, -1.2, 2.4], move: 1.6 },
      { t: S('laser') + 1.0, pos: [2.4, 0.2, 9.0], target: [-0.3, -1.2, 2.4], move: 1.4 },
      { t: S('full') + 1.2, pos: [12, 5, 15], target: [3, -0.5, 0.5], move: 1.8 },
      { t: S('steps') + 1.0, pos: [10, 4, 13], target: [2, -0.8, 0.8], move: 1.4 },
      { t: E('outro2') + 1.6, ...HANDOFF, move: 3.4 },
    ], T);

    let detail = null;
    const d1 = kit.window(t, S('laser') + 1.0, S('term2') + 0.1, 0.4, 0.35);
    const d2 = kit.window(t, S('measure') - 0.2, S('term3') + 0.1, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailLaser(ramp(t, S('laser') + 1.0, E('laser'), 'linear')), p: d1, anchor: CPL, tag: 'LASER ALIGNMENT' };
    if (d2 > 0) detail = { svg: detailGauges(ramp(t, S('measure') - 0.2, E('measure'), 'linear')), p: d2, anchor: [MX, MY + 0.6, 0.4], tag: 'TEST RUN' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('MOTOR', [MX, MY + 1.3, 3.1], S('crane') + 2.0, E('crane') + 0.6),
      lab('GEARBOX', [MX, MY + 1.4, 1.95], S('crane') + 2.3, E('crane') + 0.6),
      lab('DRUM', [MX, MY + 1.5, 0.4], S('crane') + 2.6, E('crane') + 0.6),
      lab('COUPLING', [CPL[0], CPL[1] + 0.5, CPL[2]], S('coupling') + 0.6, S('fraction') + 0.6),
      lab('1 · MOTOR ALONE', [4, 1.8, 0.4], step1, step2),
      lab('2 · EMPTY LINE', [4, 1.8, 0.4], step2, step3),
      lab('3 · REAL ORE', [4, 1.8, 0.4], step3, E('steps') + 0.6),
    ];
    return { camera: cam, sky: PALETTE.sky, shake, detail, labels };
  }
  return { update };
}
