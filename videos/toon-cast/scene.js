// Cast sheet: every character, its signature sound and the shot helpers. Also the smallest complete example of a toon scene.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T } = ctx, toon = createToon(ctx), { tumbo, zinka, klonk, gerda } = toon.cast;
  toon.light('day');
  const town = toon.set('town'), confetti = toon.burst(90, { power: 9 });
  const P = { tumbo: [-3.1, 0, -.6], klonk: [.4, 0, 0], zinka: [-1.0, 0, 1.9], gerda: [2.9, 0, -.4] };

  return { update(t) {
    town.update(t);
    const end = t >= T.start('all'), mood = end ? 'happy' : undefined, arms = end ? 'up' : undefined;
    const look = (who) => { const b = T.current(t); return b.who === who || !P[b.who] ? [0, 0] : [Math.sign(P[b.who][0] - P[who][0]) * .8, .1]; };
    const z = toon.jump(t, T.start('z1') - .1, T.start('z1') + .45, [-9, 0, 1.9], P.zinka, 1.6);
    const cheer = (k) => (end ? Math.abs(Math.sin((t - T.start('all')) * 7 + k)) * .35 : 0);
    tumbo.pose(t, { pos: P.tumbo, look: look('tumbo'), mood, arms, hop: cheer(0), face: 12 });
    klonk.pose(t, { pos: P.klonk, look: look('klonk'), mood, arms, hop: cheer(1) });
    gerda.pose(t, { pos: P.gerda, look: look('gerda'), mood, arms: end ? 'flap' : undefined, hop: cheer(2) * .5, face: -10 });
    zinka.pose(t, { pos: z.pos, squash: z.squash, look: look('zinka'), mood, arms, hop: cheer(3) });
    confetti.at(t, T.start('all'), [0, 4, 1]);
    const cam = toon.shots(t, [
      { t: 0, who: ['tumbo', 'klonk', 'gerda'], size: 'wide', tilt: 9 },
      { t: T.start('t1'), who: 'tumbo', size: 'close', angle: 10 },
      { t: T.start('t2'), who: 'tumbo', size: 'mid', tilt: -2 },
      { t: T.start('z1') - .15, at: [P.zinka[0], 0, P.zinka[2]], width: 1.9, height: 2.1, size: 'mid' },
      { t: T.start('k1'), who: 'klonk', size: 'mid', angle: 38 },
      { t: T.start('g1'), who: 'gerda', size: 'close' },
      { t: T.start('g2'), who: 'gerda', size: 'mid' },
      { t: T.start('all'), who: ['tumbo', 'zinka', 'klonk', 'gerda'], size: 'mid', tilt: 8 },
    ]);
    return toon.frame(t, { camera: cam, sky: town.sky });
  } };
}
