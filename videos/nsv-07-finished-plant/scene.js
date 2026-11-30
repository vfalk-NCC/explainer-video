// 07 The finished plant: building envelope -> start-up -> what holds it up (recap of 01-06).
import { createSite, stageState, HANDOFF, PALETTE, D } from '../nsv-site.js';

export default function build({ THREE, kit, scene, T }) {
  const { ramp, clamp, lerp, rand, fract } = kit;
  const S = T.start, E = T.end, Du = T.dur;
  const site = createSite({ THREE, kit, scene });
  const { FLOOR, SLAB, PED, EAVE, CX, FZ0, Z1, FRONT, PX0, PZB } = D;

  const snowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  const snow = kit.particles(900, { geometry: new THREE.SphereGeometry(0.05, 5, 3), material: snowMat }); scene.add(snow);
  const drift = kit.particles(120, { geometry: new THREE.SphereGeometry(0.4, 10, 6), material: new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 0.8 }) }); scene.add(drift);
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0, roughness: 0.3, depthWrite: false });
  const ice = kit.box(1.5, 1.3, 3.8, iceMat, [-0.3, SLAB + 1.1, 1.45]); scene.add(ice);
  const warm = new THREE.PointLight(0xffd7a0, 0, 16); warm.position.set(0, EAVE - 0.5, 0.4); scene.add(warm);
  const feedP = kit.particles(80, { geometry: new THREE.DodecahedronGeometry(0.12, 0), material: site.mats.ore }); scene.add(feedP);
  const dropP = kit.particles(80, { geometry: new THREE.DodecahedronGeometry(0.12, 0), material: site.mats.ore }); scene.add(dropP);

  function update(t) {
    const s = stageState(6);
    // ---- ch1 envelope
    const winter = kit.window(t, S('winter') - 0.3, E('flow') - 0.5, 1.2, 2.5);
    const inside = t < S('panels') ? ramp(t, S('freeze') - 0.2, E('freeze')) : 1 - ramp(t, S('panels') + 0.4, E('panels') + 0.4);
    const clad = ramp(t, S('panels') + 0.3, E('panels') + 0.6, 'linear');
    // ---- ch2 start-up
    const run = ramp(t, S('flow') - 0.2, S('flow') + 1.5, 'in');
    const runT = Math.max(0, t - (S('flow') - 0.2));
    const oreP = ramp(t, S('flow') + 1.2, S('flow') + 3.0);
    const pile = ramp(t, S('flow') + 3.5, T.duration, 'out');
    // ---- ch3 recap
    const xray = kit.window(t, S('look') + 0.2, S('outro') + 1.2, 0.8, 1.2);
    const g = (id, nxt) => kit.window(t, S(id) - 0.1, S(nxt) + 0.1, 0.35, 0.35);

    s.clad = clad;
    s.cladAlpha = 1 - 0.85 * xray;
    s.spin = runT * 9 * run;
    s.beltRun = runT * 2.2 * run;
    s.ore = oreP;
    s.pile = pile;
    s.glow = { mach: g('r_mach', 'r_steel'), steel: g('r_steel', 'r_found'), found: g('r_found', 'r_anchor'), anchor: g('r_anchor', 'r_walls'), support: g('r_walls', 'r_pit'), rock: g('r_pit', 'outro') };
    site.set(s, t);

    // snow: outside always, inside only while the building is open
    snow.begin();
    if (winter > 0.01) for (let i = 0; i < 900; i++) {
      const x = -11.5 + rand(i, 31) * 23, z = -6.8 + rand(i, 32) * 10.2, y = 10 - fract(t * 0.2 + rand(i, 33)) * 14;
      const inB = Math.abs(x) < CX + 0.3 && z > -2.4 && z < 3.1 && y < EAVE + 0.5;
      if (inB && clad > 0.95) continue;
      const floor = inB ? SLAB + 0.05 : (x < PX0 ? 0.15 : (z < PZB && x < 5 ? 0.15 : FLOOR + 0.25));
      if (y < floor) continue;
      snow.push(x + Math.sin(t * 0.8 + i) * 0.3, y, z, winter);
    }
    snow.end();
    let nd = 0;
    if (inside > 0.01) for (let i = 0; i < 120; i++) {
      const x = -CX + 0.3 + rand(i, 41) * (2 * CX - 0.6), z = -2.0 + rand(i, 42) * 4.9;
      if (Math.abs(x + 0.3) < 0.9 && z > -0.5 && z < 3.3) continue;
      drift.setMatrixAt(nd++, new THREE.Matrix4().compose(new THREE.Vector3(x, SLAB + 0.02, z), new THREE.Quaternion(), new THREE.Vector3(1.3, 0.35, 1.1).multiplyScalar(inside * (0.5 + rand(i, 43) * 0.8))));
    }
    drift.count = nd; drift.instanceMatrix.needsUpdate = true;
    iceMat.opacity = 0.55 * inside;
    ice.visible = inside > 0.01;
    const cold = winter * (1 - 0.5 * clad);
    site.lights.dir.intensity = lerp(2.5, 1.3, cold);
    site.lights.hemi.intensity = lerp(1.15, 0.85, cold);
    warm.intensity = 14 * run * (1 - xray * 0.5);
    const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
    const sky = [mix(PALETTE.sky[0], '#7f91a3', winter), mix(PALETTE.sky[1], '#dbe2e8', winter)];

    // ore into the hopper and off the head end onto the stockpile
    feedP.begin(); dropP.begin();
    if (oreP > 0.05) for (let i = 0; i < 80; i++) {
      const u = fract(t * 1.5 + rand(i, 1));
      feedP.push(1.6 + (rand(i, 2) - 0.5) * 0.3, lerp(3.6, 0.6, u), 0.4 + (rand(i, 3) - 0.5) * 0.3, oreP);
      const a = fract(t * 1.1 + rand(i, 4)) * 0.9, [hx, hy] = D.BELT1;
      const y = hy + 0.5 + 0.8 * a - 4.9 * a * a, top = FLOOR + 0.22 + (0.4 + 1.3 * pile) * (1 - Math.abs(hx + 0.4 + 1.2 * a - (hx + 0.4)) / 1.6);
      if (y > top) dropP.push(hx + 0.3 + 1.2 * a, y, 0.4 + (rand(i, 5) - 0.5) * 0.6, oreP);
    }
    feedP.end(); dropP.end();

    // ---------------------------------------------------------------- camera
    const cam = site.camera(t, [
      { t: 0, ...HANDOFF },
      { t: S('winter') + 1.2, pos: [13, 7, 19], target: [0, 0.5, 0], move: 2.0 },
      { t: S('freeze') + 1.0, pos: [5, 1.5, 11], target: [-0.3, -1.2, 0.8], move: 1.6 },
      { t: S('panels') + 1.2, pos: [14, 7, 19], target: [0, 0.5, -0.5], move: 1.6 },
      { t: S('flow') + 0.6, pos: [17, 6, 18], target: [4, 0, 0], move: 2.0 },
      { t: S('look') + 1.4, pos: [12, 5, 18], target: [0, 0, 0], move: 1.8 },
      { t: S('r_mach') + 0.8, pos: [4, 0.6, 10], target: [-0.3, -1.2, 1.2], move: 1.4 },
      { t: S('r_steel') + 0.8, pos: [12, 6, 17], target: [0, 1, 0], move: 1.4 },
      { t: S('r_found') + 0.8, pos: [8, 0, 13], target: [0, -2.3, 1], move: 1.4 },
      { t: S('r_anchor') + 0.8, pos: [5, -3.5, 15], target: [0, -4.4, 2.5], move: 1.4 },
      { t: S('r_walls') + 0.8, pos: [4, 0.5, 14], target: [-3.5, -1.5, 0], move: 1.4 },
      { t: S('r_pit') + 0.8, pos: [16, 5, 23], target: [0, -2, 0], move: 1.4 },
      { t: E('outro') + 1.6, ...HANDOFF, move: 3.4 },
    ], T);

    const lab = (text, pos, a, b) => ({ text, pos, p: kit.window(t, a, b, 0.3, 0.3) });
    const labels = [
      lab('06 · MACHINES', [-0.3, SLAB + 2.0, 1.4], S('r_mach'), S('r_steel')),
      lab('05 · STEEL FRAME', [0, EAVE + 1.0, -0.8], S('r_steel'), S('r_found')),
      lab('04 · FOUNDATION', [2.5, SLAB + 0.2, Z1], S('r_found'), S('r_anchor')),
      lab('03 · ROCK ANCHORS', [0, -5.4, FRONT], S('r_anchor'), S('r_walls')),
      lab('02 · ROCK SUPPORT', [PX0 + 0.3, 0.5, 1], S('r_walls'), S('r_pit')),
      lab('01 · BLASTED PIT', [PX0 + 2.5, -3.9, FRONT], S('r_pit'), S('outro') + 0.6),
    ];
    return { camera: cam, sky, labels };
  }
  return { update };
}
