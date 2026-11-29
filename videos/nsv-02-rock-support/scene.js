// 02 Rock support: scaling -> rock bolts -> shotcrete -> drainage.
import { createSite, stageState, HANDOFF, PALETTE, D } from '../nsv-site.js';

export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end, Du = T.dur;
  const site = createSite({ THREE, kit, scene });
  const { PX0, PZB, Z1, FLOOR, FRONT } = D;
  const LOOSE = site.LOOSE;

  // ---------------------------------------------------------------- props
  const blocks = kit.particles(LOOSE.length, { geometry: new THREE.DodecahedronGeometry(0.34, 0), material: site.mats.stone, cast: true }); scene.add(blocks);
  const warnMat = new THREE.MeshBasicMaterial({ color: 0xe0453a, transparent: true, opacity: 0.35, depthWrite: false });
  const warn = kit.particles(LOOSE.length, { geometry: new THREE.SphereGeometry(0.5, 14, 10), material: warnMat }); scene.add(warn);
  // worker
  const worker = new THREE.Group(); scene.add(worker);
  const vest = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.7 });
  worker.add(kit.box(0.34, 0.6, 0.22, vest, [0, 0.95, 0]), kit.box(0.3, 0.6, 0.2, site.mats.machDark, [0, 0.35, 0]));
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshStandardMaterial({ color: 0xe0b48a })); headM.position.y = 1.42; worker.add(headM);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffd23f })); hat.position.y = 1.47; worker.add(hat);
  worker.position.set(-3.0, FLOOR + 0.22, 2.1); worker.rotation.y = -0.6;
  // machine (scaling rig / shotcrete rig): carrier + two-part boom
  const rig = new THREE.Group(); scene.add(rig);
  const yel = new THREE.MeshStandardMaterial({ color: 0xf2b630, roughness: 0.6 });
  rig.add(kit.box(2.0, 0.45, 1.2, site.mats.machDark, [0, 0.23, 0]), kit.box(1.4, 0.8, 1.1, yel, [0.1, 0.85, 0]), kit.box(0.6, 0.6, 0.6, site.mats.frame, [0.45, 1.45, 0.25]));
  const boomA = site.cyl(0.13, yel), boomB = site.cyl(0.1, yel);
  const tool = kit.box(0.22, 0.22, 0.6, site.mats.machDark, [0, 0, 0]); scene.add(tool);
  // wedge (ch2)
  const W = [[PX0 - 1.4, -1.05], [PX0, -0.45], [PX0, -2.25]];
  const WZ0 = Z1 - 2.0;
  const wedge = kit.profile(new THREE.MeshStandardMaterial({ color: 0x8a8f95, flatShading: true }), WZ0, Z1 + 0.01); scene.add(wedge);
  const cavity = kit.profile(new THREE.MeshStandardMaterial({ color: 0x2a2d31 }), WZ0 + 0.05, Z1 + 0.012, { cast: false }); scene.add(cavity);
  const jointMat = new THREE.MeshBasicMaterial({ color: 0x2a2d31 });
  const joints = kit.particles(30, { geometry: new THREE.BoxGeometry(1, 0.035, 0.02), material: jointMat }); scene.add(joints);
  const jointHi = kit.particles(4, { geometry: new THREE.BoxGeometry(1, 0.09, 0.02), material: new THREE.MeshBasicMaterial({ color: 0xe0453a }) }); scene.add(jointHi);
  const drillRod = site.cyl(0.05, site.mats.bolt);
  // small stones ravelling + shotcrete spray + water
  const pebbles = kit.particles(60, { geometry: new THREE.DodecahedronGeometry(0.1, 0), material: site.mats.stone, cast: true }); scene.add(pebbles);
  const sprayMat = new THREE.MeshStandardMaterial({ color: 0xb8b3a8, roughness: 0.9 });
  const spray = kit.particles(500, { geometry: new THREE.SphereGeometry(0.05, 5, 4), material: sprayMat }); scene.add(spray);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x5fb8ff, emissive: 0x2a7fd4, emissiveIntensity: 0.8, roughness: 0.3 });
  const water = kit.particles(400, { geometry: new THREE.SphereGeometry(0.06, 6, 4), material: waterMat }); scene.add(water);
  const waterBand = kit.box(0.09, -FLOOR, 0.02, new THREE.MeshBasicMaterial({ color: 0x3a9be8 }), [PX0 - 0.05, FLOOR / 2, FRONT + 0.015]); scene.add(waterBand);
  const arrows = Array.from({ length: 4 }, () => { const a = kit.arrow(0xe0453a, 0.09); scene.add(a); return a; });
  const peel = kit.box(0.12, 1.7, 2.0, site.mats.shot, [0, 0, 0]); scene.add(peel);
  const bare = kit.box(0.02, 1.7, 2.0, site.mats.rock, [PX0 + 0.13, -1.3, 1.5]); scene.add(bare);
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x3a3632 });
  const shellCracks = kit.particles(10, { geometry: new THREE.BoxGeometry(0.02, 0.05, 1), material: crackMat }); scene.add(shellCracks);

  const zAx = new THREE.Vector3(0, 0, 1), Z0M = new THREE.Matrix4().makeScale(0, 0, 0);
  const segOn = (mesh, i, x0, y0, x1, y1, z = FRONT + 0.02) => {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, z), new THREE.Quaternion().setFromAxisAngle(zAx, a), new THREE.Vector3(Math.max(L, 1e-3), 1, 1)));
  };
  // joint sets on the cut face (behind the left wall)
  const JOINTS = [];
  for (let i = 0; i < 7; i++) { const y = -0.2 - i * 0.55; JOINTS.push([PX0 - 4.5, y + 0.9, PX0, y - 0.4]); }
  for (let i = 0; i < 6; i++) { const x = PX0 - 0.6 - i * 0.75; JOINTS.push([x, 0, x - 0.7, FLOOR - 1.6]); }

  // ---------------------------------------------------------------- 2D close-ups
  const detailBolt = (p) => kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M0 80 H560 V640 H0 Z" fill="#737980"/>
      <path d="M300 220 L560 140 M300 220 L560 520" stroke="#2a2d31" stroke-width="7"/>
      <path d="M300 220 L560 140 L560 520 Z" fill="#8a8f95"/>
      <rect x="${560 - 470 * clamp(p * 1.6)}" y="318" width="${470 * clamp(p * 1.6)}" height="22" fill="#9aa3ab"/>
      <rect x="560" y="300" width="${110 * clamp(p * 2 - 0.4)}" height="0" />
      <rect x="560" y="270" width="26" height="120" fill="#d9d4c4" ${kit.fade(p * 3 - 1.4)}/>
      <rect x="586" y="314" width="34" height="30" rx="4" fill="#55606b" ${kit.fade(p * 3 - 1.6)}/>
      <rect x="${560 - 470 * clamp(p * 1.6)}" y="308" width="${(470 * clamp(p * 1.6)) * clamp(p * 2.4 - 1.1)}" height="42" fill="#b8b3a8" opacity=".75"/>
      <g ${kit.fade(p * 3 - 0.3)}><text x="650" y="200" font-size="32" font-weight="900" fill="#2b2b2b">WEDGE</text>
      <text x="650" y="240" font-size="24" font-weight="700" fill="#6d685c">cut out by cracks</text></g>
      <g ${kit.fade(p * 3 - 1.2)}><text x="650" y="430" font-size="32" font-weight="900" fill="#2b2b2b">BOLT + GROUT</text>
      <text x="650" y="470" font-size="24" font-weight="700" fill="#6d685c">anchored in solid rock</text></g>
      <text x="40" y="680" font-size="24" font-weight="800" fill="#ffffff" ${kit.fade(p * 3 - 0.8)}>SOLID ROCK</text>`);
  const detailFrost = (p) => {
    const gap = 6 + 26 * clamp(p * 2 - 0.6), out = 70 * clamp(p * 2 - 1);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <path d="M0 0 H520 V700 H0 Z" fill="#737980"/>
      <path d="M${380 + out} ${260} L${520 + out} 230 L${520 + out} 470 L${400 + out} 430 Z" fill="#8a8f95" stroke="#2a2d31" stroke-width="5"/>
      <path d="M300 160 L${380 + out - gap * 0.3} 260 L${400 + out - gap * 0.3} 430 L330 560" stroke="#5fb8ff" stroke-width="${gap}" fill="none" stroke-linejoin="round" ${kit.fade(p * 4)}/>
      <path d="M300 160 L${380 + out - gap * 0.3} 260 L${400 + out - gap * 0.3} 430 L330 560" stroke="#e8f6ff" stroke-width="${gap * 0.55}" fill="none" stroke-linejoin="round" ${kit.fade(p * 3 - 1)}/>
      <g ${kit.fade(p * 4 - 0.2)}><text x="620" y="200" font-size="34" font-weight="900" fill="#3a9be8">WATER</text><text x="620" y="240" font-size="24" font-weight="700" fill="#6d685c">seeps into a crack</text></g>
      <g ${kit.fade(p * 3 - 1)}><text x="620" y="360" font-size="34" font-weight="900" fill="#2b2b2b">ICE +9 %</text><text x="620" y="400" font-size="24" font-weight="700" fill="#6d685c">freezing water expands</text></g>
      <g ${kit.fade(p * 3 - 2)}><text x="620" y="520" font-size="34" font-weight="900" fill="#e0453a">PRIED OUT</text><text x="620" y="560" font-size="24" font-weight="700" fill="#6d685c">a little more every winter</text></g>`);
  };
  const detailDrain = (p) => {
    const h = (x) => `<rect x="${x}" y="150" width="34" height="440" fill="#b8b3a8"/>`;
    const arr = (x, y, L, c = '#e0453a') => `<path d="M${x} ${y} h${L}" stroke="${c}" stroke-width="10" stroke-linecap="round"/><path d="M${x + L + 14} ${y} l-22 -14 v28 z" fill="${c}"/>`;
    const k = 1 - clamp(p * 2 - 0.6);
    return kit.svg(`<rect width="1000" height="700" fill="#f7f5ef"/>
      <text x="250" y="90" text-anchor="middle" font-size="30" font-weight="900" fill="#2b2b2b">NO DRAINS</text>
      <text x="750" y="90" text-anchor="middle" font-size="30" font-weight="900" fill="#2b2b2b" ${kit.fade(p * 3 - 0.6)}>WITH DRAINS</text>
      <rect x="60" y="150" width="230" height="440" fill="#737980"/>${h(290)}
      <rect x="250" y="150" width="40" height="440" fill="#5fb8ff" opacity=".8"/>
      ${[220, 300, 380, 460, 540].map(y => arr(210, y, 120)).join('')}
      <g ${kit.fade(p * 3 - 0.6)}>
      <rect x="560" y="150" width="230" height="440" fill="#737980"/>${h(790)}
      <rect x="750" y="150" width="40" height="440" fill="#5fb8ff" opacity="${0.15 + 0.65 * k}"/>
      ${[260, 420, 540].map(y => `<rect x="790" y="${y - 8}" width="90" height="16" fill="#7d868f"/><circle cx="${905 + (p * 240) % 40}" cy="${y + ((p * 600) % 60)}" r="9" fill="#3a9be8"/>`).join('')}
      ${[220, 300, 380, 460, 540].map(y => arr(710, y, 120 * (0.25 + 0.75 * k))).join('')}</g>`);
  };

  // ---------------------------------------------------------------- per-frame
  function update(t) {
    const s = stageState(1);
    let shake = 0;

    // ---- ch1 scaling
    const warnP = kit.window(t, S('loose') + 0.6, S('hammer') + 0.3, 0.4, 0.4);
    const tDrop = S('drop') + 0.9;
    const dropA = t < S('hammer') ? ramp(t, tDrop, tDrop + 0.8, 'outBounce') : 1 - ramp(t, S('hammer'), S('hammer') + 0.5);
    shake += 0.4 * kit.window(t, tDrop + 0.5, tDrop + 1.1, 0.05, 0.4);
    const rigScale = kit.window(t, S('hammer') - 0.4, S('cracks') - 0.3, 0.6, 0.6);
    const tKnock = (i) => S('hammer') + 1.3 + i * 0.62;
    const swept = ramp(t, S('term1') - 0.4, S('cracks') + 0.6);
    // ---- ch2 bolts
    const jointP = ramp(t, S('cracks') + 0.4, E('cracks'), 'linear') * (1 - ramp(t, S('outro1'), S('outro1') + 1));
    const wedgeHi = kit.window(t, S('wedge') + 0.2, S('drill') + 0.4, 0.5, 0.5);
    const slide = t < S('drill') ? ramp(t, S('slide') + 1.2, E('slide') + 0.3, 'in') : 1 - ramp(t, S('drill'), S('drill') + 0.6);
    const drillP = ramp(t, S('drill') + 0.8, E('drill'), 'linear') * (1 - ramp(t, S('bar') + 0.4, S('bar') + 0.7));
    const firstBolts = ramp(t, S('bar') + 0.3, S('bar') + 1.6, 'linear');
    const allBolts = ramp(t, S('pinned') + 0.6, S('between') - 0.2, 'linear');
    // ---- ch3 shotcrete
    const ravel = kit.window(t, S('between') + 0.2, S('spray') + 1.5, 0.4, 0.6);
    const sprayP = ramp(t, S('spray') + 1.0, E('shell'), 'linear');
    const rigSpray = kit.window(t, S('spray') + 0.2, S('term3') + 0.6, 0.6, 0.6);
    // ---- ch4 drainage
    const waterP = kit.window(t, S('water') + 0.3, E('drop2') + 0.5, 0.6, 0.6);
    const press = t < S('drains') ? ramp(t, S('trapped') + 0.4, E('trapped')) : 1 - ramp(t, S('drains') + 1.8, S('drop2') + 0.6);
    const peelA = t < S('drains') ? ramp(t, S('peel') + 0.6, E('peel') + 0.2, 'in') : 1 - ramp(t, S('drains'), S('drains') + 0.6);
    const crackP = t < S('drains') ? ramp(t, S('peel'), S('peel') + 0.8) : 1 - ramp(t, S('drains'), S('drains') + 0.6);
    const drainsP = ramp(t, S('drains') + 0.8, S('drains') + 2.4, 'linear');

    s.loose = 0;
    s.bolts = Math.max(firstBolts * 3 / 31, allBolts);
    s.shot = sprayP;
    s.drains = drainsP;
    site.set(s, t);
    site.meshes.debris.visible = true;

    // loose blocks: hanging / dropping / knocked down
    blocks.begin(); warn.begin();
    LOOSE.forEach((p, i) => {
      let [x, y, z] = p, sc = 1;
      const toFloor = (a) => { const dx = p[0] < PX0 + 0.5 ? 1 : 0, dz = 1 - dx; return [p[0] + dx * 1.1 * a, lerp(p[1], FLOOR + 0.42, a) + 0.4 * Math.sin(a * Math.PI) * 0, p[2] + dz * 1.1 * a]; };
      if (i === 1 && dropA > 0) [x, y, z] = toFloor(dropA);
      const k = ramp(t, tKnock(i), tKnock(i) + 0.55, 'outBounce');
      if (k > 0) [x, y, z] = toFloor(k);
      if (k > 0) sc = 1 - swept;
      blocks.push(x, y, z, sc, i + k * 3, i * 2 + k * 2);
      if (warnP > 0 && k <= 0) warn.push(x, y, z, warnP * (1 + 0.12 * Math.sin(t * 7 + i)));
    });
    blocks.end(); warn.end();
    worker.visible = kit.window(t, S('drop') - 0.6, S('hammer') + 0.4, 0.5, 0.4) > 0.02;

    // rig: hammer (scaling) or nozzle (shotcrete)
    const rigOn = Math.max(rigScale, rigSpray);
    rig.visible = boomA.visible = boomB.visible = tool.visible = rigOn > 0.02;
    let target = [PX0 + 0.4, -1.2, 0];
    if (rigScale > 0) {
      const i = clamp(Math.floor((t - S('hammer') - 0.7) / 0.62), 0, LOOSE.length - 1), p = LOOSE[i];
      const peck = 0.12 * Math.abs(Math.sin(t * 22));
      target = p[0] < PX0 + 0.5 ? [p[0] + 0.45 + peck, p[1], p[2]] : [p[0], p[1], p[2] + 0.45 + peck];
      rig.position.set(-1.4, FLOOR + 0.22, 0.6); shake = Math.max(shake, 0.12 * rigScale);
    }
    if (rigSpray > 0) {
      const yy = lerp(FLOOR + 0.3, -0.3, sprayP);
      target = [PX0 + 1.6, yy, 0.6 + Math.sin(t * 1.7) * 2.0];
      rig.position.set(-0.6, FLOOR + 0.22, 1.2);
    }
    const piv = [rig.position.x + 0.2, rig.position.y + 1.3, rig.position.z];
    rig.rotation.y = Math.atan2(-(target[2] - piv[2]), target[0] - piv[0]);
    const mid = [(piv[0] + target[0]) / 2, Math.max(piv[1], target[1]) + 1.3, (piv[2] + target[2]) / 2];
    site.between(boomA, piv, mid); site.between(boomB, mid, target);
    tool.position.set(...target); tool.lookAt(mid[0], mid[1], mid[2]);

    // joints + wedge
    joints.begin();
    const nj = Math.round(jointP * JOINTS.length);
    for (let i = 0; i < JOINTS.length; i++) { if (i < nj) { const [a, b, c, d] = JOINTS[i]; segOn(joints, i, a, b, c, d); } else joints.setMatrixAt(i, Z0M); }
    joints.count = JOINTS.length; joints.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 2; i++) { if (wedgeHi > 0) { const [a, b] = i ? [W[0], W[2]] : [W[0], W[1]]; segOn(jointHi, i, ...a, ...b, FRONT + 0.03); } else jointHi.setMatrixAt(i, Z0M); }
    jointHi.count = 2; jointHi.instanceMatrix.needsUpdate = true;
    const dir = [W[2][0] - W[0][0], W[2][1] - W[0][1]], dl = Math.hypot(...dir);
    const off = slide * 2.0;
    wedge.visible = wedgeHi > 0.01 || slide > 0;
    wedge.set(W.map(([x, y]) => [x + dir[0] / dl * off, y + dir[1] / dl * off]));
    wedge.material.color.setHex(0x8a8f95).lerp(new THREE.Color(0xffd23f), 0.35 * wedgeHi);
    cavity.visible = slide > 0.02;
    cavity.set(W.map(([x, y]) => [x + 0.04, y]));
    // drill
    drillRod.visible = drillP > 0.01;
    if (drillRod.visible) site.between(drillRod, [PX0 + 1.0, -1.45, FRONT + 0.05], [PX0 + 1.0 - 3.3 * drillP, -1.45 - 0.35 * drillP, FRONT + 0.05]);

    // ravelling pebbles
    pebbles.begin();
    if (ravel > 0) for (let i = 0; i < 40; i++) {
      const cyc = t * 0.5 + rand(i, 1), a = fract(cyc) * 1.4, onL = i % 2;
      const y0 = -0.4 - rand(i, Math.floor(cyc)) * 2.4, y = y0 - 4.9 * a * a;
      if (y < FLOOR + 0.12) continue;
      if (onL) pebbles.push(PX0 + 0.12 + a * 0.3, y, PZB + 0.3 + rand(i, 3) * (Z1 - PZB - 0.6), ravel);
      else pebbles.push(PX0 + 0.4 + rand(i, 4) * 9, y, PZB + 0.12 + a * 0.3, ravel);
    }
    pebbles.end();

    // spray stream
    spray.begin();
    if (rigSpray > 0.05 && sprayP > 0 && sprayP < 1) for (let i = 0; i < 500; i++) {
      const u = fract(t * 2.2 + rand(i, 1));
      const tx = PX0 + 0.14, ty = target[1] + (rand(i, 2) - 0.5) * 0.7, tz = clamp(target[2] + (rand(i, 3) - 0.5) * 0.8, PZB + 0.2, Z1);
      spray.push(lerp(target[0], tx, u), lerp(target[1], ty, u), lerp(target[2], tz, u), 0.8 + rand(i, 4));
    }
    spray.end();

    // water: along joints towards the wall, then out through the drains
    water.begin();
    if (waterP > 0) {
      for (let i = 0; i < 180; i++) {
        const j = JOINTS[i % 7], u = fract(t * 0.25 + rand(i, 5));
        const x = lerp(j[0], j[2], u), y = lerp(j[1], j[3], u);
        if (x > PX0 - 0.05) continue;
        water.push(x, y, FRONT + 0.05, waterP);
      }
      if (drainsP > 0.3) for (let i = 0; i < 160; i++) {
        const d = [[-1.5], [0], [1.5]][i % 3][0], a = fract(t * 1.2 + rand(i, 6)) * 0.8;
        const x = PX0 + 0.5 + 0.9 * a, y = -2.75 - 4.9 * a * a;
        if (y < FLOOR + 0.25) continue;
        water.push(x, y, d + (rand(i, 7) - 0.5) * 0.1, waterP * (drainsP - 0.3) / 0.7);
      }
    }
    water.end();
    waterBand.visible = press > 0.02 && s.shot > 0.9;
    waterBand.scale.x = 1 + press * 1.5;
    arrows.forEach((a, i) => a.set([PX0 - 1.3, -0.6 - i * 0.7, FRONT + 0.2], [1, 0, 0], 1.2, press));
    // peeling shell
    peel.visible = bare.visible = peelA > 0.01;
    peel.position.set(PX0 + 0.06 + peelA * 1.4, -1.3 - peelA * peelA * 1.4, 1.5);
    peel.rotation.set(0, 0, -peelA * 1.3);
    shellCracks.begin();
    if (crackP > 0) for (let i = 0; i < 10; i++) shellCracks.push(PX0 + 0.13, -0.5 - i * 0.24, 0.5 + rand(i, 9) * 2, crackP, 0, 0);
    shellCracks.end();

    // ---------------------------------------------------------------- camera
    const cam = site.camera(t, [
      { t: 0, ...HANDOFF },
      { t: S('loose') + 1.2, pos: [6, 1.5, 13], target: [-2, -1.4, 0.5], move: 2.2 },
      { t: S('drop') + 0.6, pos: [3, 0.2, 12], target: [-3, -2.0, 1.4], move: 1.2 },
      { t: S('hammer') + 1.0, pos: [8, 3, 15], target: [-1.5, -1.5, 0], move: 1.4 },
      { t: S('cracks') + 0.8, pos: [0, 0.8, 16], target: [-5, -1.6, 2], move: 1.8 },
      { t: S('slide') + 0.5, pos: [-1.5, -0.2, 13.5], target: [-5.2, -1.5, 2.4], move: 1.4 },
      { t: S('pinned') + 0.8, pos: [2, 1.5, 15], target: [-3, -1.5, 0.5], move: 1.6 },
      { t: S('spray') + 1.0, pos: [6, 2.5, 13], target: [-2.5, -1.4, 0.5], move: 1.4 },
      { t: S('term3') + 0.2, pos: [8, 5, 16], target: [-1, -1.5, 0], move: 1.4 },
      { t: S('trapped') + 0.4, pos: [-2.5, -0.8, 11.5], target: [-5.2, -1.6, 2], move: 1.8 },
      { t: S('drains') + 1.2, pos: [1, -0.5, 11], target: [-4, -2.0, 1.2], move: 1.4 },
      { t: E('outro2') + 1.6, ...HANDOFF, move: 3.4 },
    ], T);

    let detail = null;
    const d1 = kit.window(t, S('bar') - 0.1, S('term2') + 0.1, 0.4, 0.35);
    const d2 = kit.window(t, S('frost') + 0.1, E('frost') + 0.4, 0.4, 0.35);
    const d3 = kit.window(t, S('drop2') - 0.2, S('term4') + 0.1, 0.4, 0.35);
    if (d1 > 0) detail = { svg: detailBolt(ramp(t, S('bar') - 0.1, E('bar'), 'linear')), p: d1, anchor: [PX0 - 0.5, -1.4, FRONT], tag: 'CROSS-SECTION' };
    if (d2 > 0) detail = { svg: detailFrost(ramp(t, S('frost'), E('frost'), 'linear')), p: d2, anchor: [PX0, -1.2, 1.2], tag: 'INSIDE A CRACK' };
    if (d3 > 0) detail = { svg: detailDrain(ramp(t, S('drains') + 1, E('drop2'), 'linear')), p: d3, anchor: [PX0 + 0.3, -2.7, 0], tag: 'BEHIND THE SHELL' };
    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('LOOSE BLOCKS', [-2, 0.4, PZB], S('loose') + 0.6, S('drop')),
      lab('WEDGE', [PX0 - 0.6, -0.2, FRONT], S('wedge') + 0.4, S('drill')),
      lab('SOLID ROCK', [PX0 - 2.8, -2.8, FRONT], S('drill') + 0.4, S('pinned')),
      lab('WATER PRESSURE', [PX0 - 1.4, 0.2, FRONT], S('trapped') + 0.3, S('drains')),
    ];
    return { camera: cam, sky: PALETTE.sky, shake, detail, labels };
  }
  return { update };
}
