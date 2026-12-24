// Look sheet: every material, light, particle stream and lens effect of the toon engine in one evening scene. Copy from here.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { THREE, T, kit, orient } = ctx, toon = createToon(ctx), { tumbo, zinka, klonk, gerda } = toon.cast, S = T.start, port = orient === 'portrait';
  toon.light('night'); const town = toon.set('town', { time: 'night', winter: true });
  const at = (o, p, s = 1) => { o.position.set(...p); o.scale.setScalar(s); return o; }, root = tumbo.group.parent;
  // glass, glow and gold on a table made with bevelled boxes
  const table = toon.group([0, 0, 2.6], toon.rbox(7.4, .26, 2.7, .1, toon.mat('glaze', 0x7a3b52), [0, 1.0, 0]), ...[-3.3, 3.3].map(x => toon.lathe([[.12, 0], [.2, .1], [.1, .3], [.16, .6], [.24, .9]], toon.mat('brushed', 0xb98a4a)))); table.children[1].position.x = -3.2; table.children[2].position.x = 3.2; root.add(table);
  const globe = at(toon.prop('snowglobe'), [0, 1.13, 2.7], .95), lan = at(toon.prop('lantern'), [2.1, 1.13, 2.6], .9), jar = at(toon.prop('jar'), [-2.1, 1.13, 2.6], .95);
  const glowL = toon.lamp(0xffa040, { power: 7, reach: 10, pos: [2.1, 2.3, 3.6] }), warm = toon.lamp(0xff9a50, { power: 6, reach: 9, pos: [-2.4, 3.2, 4.4] });
  const row = [['gold'], ['metal', 0xc4cedd], ['glaze', 0xe4405a], ['gummy', 0x8fe06a], ['ice']].map(([k, c], i) => { const m = toon.mesh(toon.smooth(new THREE.IcosahedronGeometry(.3, 0), 3), toon.mat(k, c)); m.position.set(-1.12 + i * .56, 1.33, 3.72); m.scale.setScalar(.75); root.add(m); return m; });
  const snow = toon.stream('snow', { area: [16, 1, 6] }), magic = toon.stream('magic', { n: 34, size: .05, area: [.7, .3, .4] }), sparks = toon.stream('sparks'), bubbles = toon.stream('bubbles', { n: 14 }), embers = toon.stream('embers', { area: [.2, .1, .2] }), confetti = toon.burst(110, { power: 9 });
  const PT = { tumbo: [-3.0, 0, -.9], klonk: [1.0, 0, -.2], zinka: [-.9, 0, .3], gerda: [3.4, 0, -.7] }, PS = { tumbo: [-6.6, 0, -.9], klonk: [2.2, 0, -.2], zinka: [-1.7, 0, .3], gerda: [6.2, 0, -.7] }; // together | room for one at a time
  return { update(t) {
    town.update(t); globe.shake(t, .6); lan.glow(.9 + .1 * Math.sin(t * 9)); glowL.set(.9 + .1 * Math.sin(t * 9)); warm.set(1); row.forEach((m, i) => { m.rotation.y = t + i; });
    const end = t >= S('end'), P = end || t < S('k1') ? PT : PS, table0 = t < S('k1'); [table, globe, lan, jar, ...row].forEach(o => { o.visible = table0; }); if (!table0) { glowL.set(0); warm.set(.7); }
    snow.at(t, { pos: [0, 9, -4] }); magic.at(t, { pos: [0, 2.6, 2.7], to: S('k1') - 1.4 }); embers.at(t, { pos: [2.1, 2.9, 2.6], to: S('k1') - 2 }); sparks.at(t, { from: S('zap') + .9, to: S('zap') + 1.6, pos: [P.zinka[0], 2.2, .5] }); bubbles.at(t, { from: S('nope') - .8, to: S('nope') + 1, pos: [6.2, 1, 1.4], k: 1 }); confetti.at(t, S('end'), [0, 4, 1]);
    const cheer = (k) => end ? { arms: 'up', mood: 'happy', hop: Math.abs(Math.sin((t - S('end')) * 7 + k)) * .35 } : t >= S('t1') && t < S('boomp') ? { mood: k === 2 ? 'smug' : 'surprised' } : { mood: k === 2 ? 'deadpan' : 'happy' };
    Object.entries({ tumbo, zinka, klonk, gerda }).forEach(([w, c], i) => c.pose(t, { pos: P[w], look: table0 ? [-P[w][0] * .2, -.4] : [0, 0], ...cheer(w === 'gerda' ? 2 : i * 1.3) }));
    return toon.frame(t, { sky: town.sky, camera: toon.shots(t, [
      { t: 0, at: [0, 1.0, 2.9], width: port ? 3.4 : 5.2, height: 2.6, tilt: 9, push: .16, range: .9, dof: 1.5 },
      { t: S('k1'), who: 'klonk', size: 'close', angle: 14 }, { t: S('ding') - .08, who: 'klonk', size: 'mid', zoom: port ? 1 : .8, angle: -8 }, { t: S('z1'), who: 'zinka', size: 'close', tilt: 4 }, { t: S('zap') - .08, who: 'zinka', size: 'mid', zoom: port ? 1 : .8, tilt: 4 },
      { t: S('g1'), who: 'gerda', size: 'close' }, { t: S('nope') - .08, who: 'gerda', size: 'mid', zoom: port ? 1 : .8 }, { t: S('t1'), who: 'tumbo', size: 'close', tilt: 2 }, { t: S('boomp') - .08, who: 'tumbo', size: 'mid', zoom: port ? 1 : .8, tilt: 2 },
      { t: S('end'), who: ['tumbo', 'klonk', 'zinka', 'gerda'], size: 'mid', tilt: 7 },
    ]) });
  } };
}
