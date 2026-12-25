// Pinocchio (Carlo Collodi, 1883), our way: every fib makes a BOING - and in the end a really huge fib is exactly what they need.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T, kit } = ctx, { ramp, clamp, lerp } = kit, toon = createToon(ctx, { cast: ['pinocchio', 'geppetto', 'cricket'] }), { pinocchio: P, geppetto: G, cricket: C } = toon.cast;
  const S = T.start, E = T.end, sin = Math.sin, cos = Math.cos, abs = Math.abs, D = Math.PI / 180, port = ctx.orient === 'portrait', back = kit.ease.outBack, talk = (id, t) => t >= S(id) && t < E(id) + .1, at = (id, k) => S(id) + k * (E(id) - S(id));
  const light = toon.light('day', 24), shop = toon.set('workshop'), sea = toon.set('sea'), belly = toon.set('belly');
  const fish = toon.prop('fish'), boat = toon.prop('boat'), rod = toon.prop('rod'), jar = toon.prop('cookiejar'), tea = toon.prop('teatable'), cup = toon.prop('teacup'), bird = toon.prop('bird', { color: 0xffd23f }), dizzy = toon.prop('dizzy'), ring = toon.prop('star'), things = [fish, boat, rod, jar, tea, cup, bird, dizzy, ring]; jar.fill(0);
  const put = (o, p, r = [0, 0, 0], s) => { o.visible = true; o.position.set(...p); o.rotation.set(...r); if (s != null) o.scale.setScalar(s); return o; };
  const by = (p, f, [x, y, z]) => [p[0] + x * cos(f * D) + z * sin(f * D), p[1] + y, p[2] - x * sin(f * D) + z * cos(f * D)];
  const glass = toon.burst(70, { colors: [0xbfe8f6, 0xe8f8ff, 0x9fd8ee], power: 7, size: .2, life: 1.5, salt: 2 }), wet = toon.burst(120, { colors: [0x9fe4ff, 0xe2f8ff, 0x58bfe0], power: 9, size: .2, life: 1.6, salt: 3 }), wet2 = toon.burst(120, { colors: [0x9fe4ff, 0xe2f8ff, 0x58bfe0], power: 12, size: .26, life: 1.8, salt: 4 }), leaves = toon.burst(26, { colors: [0x7ccf57, 0x5fb84a, 0xffd23f], power: 4, size: .11, life: 1.2, salt: 5 }), party = toon.burst(120, { power: 9, salt: 6 }), crumbs = toon.burst(26, { colors: [0xb8763a, 0x7a4526, 0xe0a860], power: 2.4, size: .07, life: .9, salt: 7 }), bursts = [glass, wet, wet2, leaves, party, crumbs];
  const sand = toon.poof(28, { color: 0xf6dca6, life: .9, salt: 1 }), sand2 = toon.poof(24, { color: 0xf6dca6, life: .8, salt: 2 }), gas = toon.poof(34, { color: 0xb5d86a, life: 1.8, salt: 3 }), poofs = [sand, sand2, gas], bubbles = toon.stream('bubbles', { area: [1.6, .2, 1] }), steam = toon.stream('steam', { n: 12, size: .07, area: [.08, .02, .08], spread: .08 }), streams = [bubbles, steam];
  /** nose length over time: [[t, extra length], ...]; longer = BOING with a wobble, shorter = zip */
  const nose = (t, keys) => keys.reduce((v, [a, b]) => (t < a ? v : b > v ? v + (b - v) * (1 - Math.exp(-9 * (t - a)) * cos(17 * (t - a))) : lerp(v, b, ramp(t, a, a + .4))), 0);
  /** point d outside the face on the nose of a puppet at p, facing f, head tilted h */
  const onNose = (p, f, d, h = 0) => by(p, f, [0, 1.92 + (.56 + d) * sin(h * D) + .08 * cos(h * D), (.56 + d) * cos(h * D)]);
  const HUG = [[24, 78], [24, 78]], SCARED = (t) => [[150 + 10 * sin(t * 24), 10], [150 - 10 * sin(t * 24), 10]], NOSEY = [[10, 40], [10, 40]], hopping = (t, id, f = 10, h = .22) => (talk(id, t) ? abs(sin((t - S(id)) * f)) * h : 0);

  // ---------------------------------------------------------------- 1: who ate the cookies?
  function ch1(t) {
    const b1 = S('boing1'), b2 = S('boing2'), b3 = S('boing3'), zp = S('zip1'), gr = S('grows') - .1, cl = S('clicka') - .1, PP = [-2.6, 0, 1.3], GP = [.5, 0, -1.0], CP = [3.0, 0, 1.6];
    const side = t > at('notme', .9) && t < cl, f = !side ? 8 : t >= b3 && t < zp + .3 ? 89 : 72, L = nose(t, [[b1, .9], [b2, 2.7], [b3, 13], [zp, 0]]);
    const tl = talk('grows', t) ? 0 : 0;
    P.pose(t, { pos: PP, face: lerp(8, f, side ? ramp(t, at('notme', .9), at('notme', .9) + .15) : 0), nose: L, crumbs: t < cl, headTilt: tl, mood: talk('okay', t) ? 'sad' : t > b1 && t < gr ? 'surprised' : talk('abird', t) || (t > b2 && t < S('eleph')) ? 'scared' : talk('eleph', t) ? 'happy' : t > b3 && t < cl ? 'scared' : t < S('notme') ? 'surprised' : 'happy',
      look: t < S('this') ? [.6, .3] : talk('this', t) ? [.7 * sin(t * 2.4), 0] : talk('notme', t) ? [.6, .1] : L > .5 && t < b3 ? [0, .2] : [0, 0], eyes: t > b3 && t < b3 + 1.6 ? 1.18 : 1, arms: talk('this', t) || t < S('this') ? [[20 + 5 * sin(t * 14), 110], [20 - 5 * sin(t * 14), 110]] : talk('notme', t) ? [[52, 24], [52, 24]] : talk('eleph', t) ? [[150, 10], [150 + 14 * sin(t * 12), 10]] : talk('okay', t) ? [[10, 24], [10, 24]] : undefined, hop: hopping(t, 'eleph', 10, .2), squash: 1 + .07 * toon.pulse(t, b1, .3) + .07 * toon.pulse(t, b2, .3) + .1 * toon.pulse(t, b3, .3) - (t < S('notme') ? .03 * abs(sin(t * 12)) : 0) });
    if (t < S('notme')) crumbs.at(t, t < S('this') ? .5 : S('this') + .5, [PP[0] + .1, 1.6, PP[2] + .8]);
    if (t < b1 || t > b1 + 0) G.pose(t, { pos: GP, face: t < S('this') ? -20 : t > S('window') - .1 && t < cl ? (talk('window', t) ? 0 : -24) : side ? -26 : 0, mood: t < S('this') ? 'surprised' : talk('window', t) ? 'deadpan' : t > b3 && t < zp ? 'surprised' : t > cl ? 'happy' : t > S('okay') ? 'happy' : 'deadpan', look: t < S('this') ? [-.2, -.5] : t > b3 && t < S('window') - .1 ? [.9, .1] : talk('window', t) ? [0, 0] : [-.5, -.2], arms: t < S('this') ? [[46, 30], [46, 30]] : t > cl ? undefined : 'hips' });
    put(jar, [-.95, 0, 1.9], [0, -.1, .02 * sin(t * 3)], .8);
    // the referee jumps up on the nose and rides it out
    const up = gr + .1, dn = t > zp, d0 = Math.min(L, 13) - .1, seat = (d) => onNose(PP, f, d); let cp = CP, cf = -30, sq = 1, md = 'angry';
    if (t >= up - .25 && !dn) { const j = toon.jump(t, up, up + .5, CP, seat(.75), .9); cp = j.pos; sq = j.squash; if (t > up + .5) cp = seat(Math.min(t < b3 ? d0 - (t > b2 ? .75 : .15) : lerp(2.0, 3.2, ramp(t, b3, b3 + .3)), 3.3)); cf = t > b2 ? (t > S('tweet') - .1 && t < S('eleph') ? 30 : t > b3 ? 60 : -20) : talk('abird', t) ? -40 : 6; md = talk('grows', t) ? 'smug' : t > b3 && t < b3 + 2 ? 'scared' : t > b3 ? 'deadpan' : t > b2 ? 'surprised' : 'smug'; }
    if (dn) { const j = toon.jump(t, zp, zp + .45, seat(3.2), CP, 1); cp = t < zp ? seat(3.2) : j.pos; sq = t > zp + .45 ? j.squash : 1; md = t > S('clicka') ? 'happy' : 'smug'; cf = -30; }
    C.pose(t, { pos: cp, face: cf, squash: sq, mood: md, look: talk('grows', t) ? [-.5, .2] : t > b3 && t < zp ? [.8, .1] : [-.2, .2], arms: talk('grows', t) ? [[14, 20], [90, 20]] : t > b3 && t < b3 + 1.4 ? SCARED(t) : t < S('notme') ? undefined : 'hips' });
    // a very real bird
    const bi = b2 + .7; if (t > b2 + .1 && t < cl) { const tip = seat(d0 + .02), k = ramp(t, b2 + .1, bi), fl = t > b3 ? t - b3 : -1, no = t > S('tweet') + .25 && t < S('tweet') + .95; bird.flap(k < 1 || (fl > 0 && fl < 3) ? t : 0); put(bird, fl > 0 ? [2 + 2 * fl, 2.3 + 3.2 * fl, 1.4 + fl] : [lerp(4.5, tip[0], k), lerp(5.4, tip[1] + .2, k), tip[2]], [0, no ? .1 + .7 * sin((t - S('tweet')) * 20) : fl > 0 ? 1.2 : -.35, 0], .95); }
    glass.at(t, b3 + 1.0, [6.2, 2.4, 1.2]); leaves.at(t, b2 + .05, onNose(PP, 72, 1.6)); if (t > cl) party.at(t, S('clicka') + toonAt('pinocchio')[2], [PP[0], 3.6, PP[2] - .5]);
    const two = { at: [port ? -.9 : -.6, 0, .4], width: port ? 6.0 : 8, height: 4.5, tilt: 4 }, all = { at: [port ? .2 : .2, 0, .8], width: port ? 7.4 : 9, height: 4.6, tilt: 4 };
    return [
      { t: 0, ...two, push: .12 },
      { t: S('this') - .08, who: 'pinocchio', size: 'close', angle: 6, push: .1 },
      { t: S('notme') - .08, at: [PP[0] + .5, .9, PP[2]], width: port ? 3.0 : 4.6, height: 2.3, tilt: 3 },
      { t: b1 - .04, at: [PP[0] + .8, .8, PP[2]], width: port ? 3.6 : 5, height: 2.7, tilt: 3, push: .04 },
      { t: S('fib1') - .06, who: 'cricket', size: 'mid', tilt: 3, angle: -8 },
      { t: gr - .1, at: [port ? -1.4 : -1.2, .3, 1.2], width: port ? 4.4 : 6, height: 3.6, tilt: 4, push: .08 },
      { t: S('abird') - .08, at: [PP[0] + .7, .9, PP[2]], width: port ? 3.4 : 5, height: 2.9, tilt: 3, push: .06 },
      { t: b2 - .04, at: [port ? -.6 : -.4, .3, 1.2], width: port ? 5.6 : 7.4, height: 4.0, tilt: 4, push: .03 },
      { t: S('tweet') - .04, at: [.75, 1.5, 1.6], width: port ? 2.4 : 3.6, height: 2.1, tilt: 3, push: .06 },
      { t: S('eleph') - .08, at: [PP[0] + .8, .5, PP[2]], width: port ? 3.6 : 5.4, height: 3.2, tilt: 3 },
      { t: b3 - .04, ...all, push: -.04 },
      { t: S('window') - .1, at: [.4, .9, -.4], width: port ? 3.6 : 5.6, height: 3.5, tilt: 3, push: .1 },
      { t: S('okay') - .08, at: [PP[0] + .8, .5, PP[2]], width: port ? 3.6 : 5.2, height: 2.8, tilt: 3 },
      { t: zp - .02, ...all, push: .1 },
      { t: cl, who: 'pinocchio', size: 'mid', tilt: 3, angle: 4 },
    ];
  }
  const toonAt = (who) => { const b = T.beats.find(q => q.who === who && q.signature), d = b.end - b.start; return toon.CAST[who].signature.sfx.map(s => s[1] * d); };

  // ---------------------------------------------------------------- 2: can you swim?
  function ch2(t) {
    const gu = S('gulp1'), pa = S('papa') - .1, b4 = S('boing4'), sp = S('splash'), ms = S('mast'), bf = S('bigfish') - .1, g2 = S('gulp2'), BX = 6.2, PP = [-.2, 1.0, .1], CP = [-1.9, 1.0, .5], w = (x, z) => sea.h(x, z, t);
    // papa's boat, and what comes up behind it
    if (t < pa) { const bite = gu + .7, gone = t > bite + .06, y = w(BX, 0) + .06 - 1.1 * ramp(t, gu + .3, bite); if (!gone) { put(boat, [BX, y, 0], [.03 * sin(t * 2), 0, .05 * sin(t * 1.7)]); G.pose(t, { pos: [BX - .2, y + .02, 0], legs: [[10, 82], [10, 82]], face: talk('catch', t) ? 14 : 34, roll: 2 * sin(t * 1.7), mood: t > gu + .1 ? 'surprised' : 'happy', look: t > gu + .1 ? [0, .8] : [.2, .1], arms: talk('catch', t) ? [[150, 10], [22, 66]] : [[20, 60], [22, 66]] }); put(rod, by([BX - .2, y + 1.55, 0], talk('catch', t) ? 14 : 34, [.9, 0, 1.0]), [0, -.2, .06 * sin(t * 2.2)]); }
      const a = S('caught') + .15; if (t > a) { const up = ramp(t, a, a + .9), lung = ramp(t, gu + .1, bite), dn = ramp(t, bite + .3, gu + 1.7); fish.fins(t); put(fish, [BX, lerp(lerp(-7, -2.4, up), -.2, lung) - 7.5 * dn * dn + .1 * sin(t * 2), lerp(-7.5, -2.3, lung) - 2 * dn], [-.16 * Math.sin(Math.PI * lung), 0, 0]); const m = t < bite ? ramp(t, gu + .1, gu + .4, back) : 1 - ramp(t, bite, bite + .09); fish.mouth(Math.min(1.05, m)); fish.puff(t > bite ? 1 - .6 * ramp(t, bite + .1, bite + .5) : 0); fish.eyes(t > bite ? [0, .3] : [0, -.7], t > bite ? .42 : .12, 1); fish.brow(t > bite ? 0 : .8); }
      bubbles.at(t, { pos: [BX, .1, -1.6], from: at('caught', .05), to: gu }); wet.at(t, bite, [BX, .3, 1.6]); }
    // the pier
    const jp = sp + .1, wat = sp + .55, off = t > jp; const cut = t >= S('lala') - .1, X = 5.2 + 1.25 * Math.max(0, t - wat) * .8, Z = 1.6;
    if (t < wat + .02 && !cut) {
      const j = off ? ramp(t, jp, wat) : 0, L = nose(t, [[b4, 1.7], [S('butwood') + .1, 0]]), side = t > at('course', .85) && t < at('butwood', .35);
      P.pose(t, { pos: [lerp(PP[0], 5.4, j), 1.0 + 3.4 * j * (1 - j) - 1.0 * j, lerp(PP[2], Z, j)], face: off ? lerp(40, 90, ramp(j, 0, .3)) : t < gu + .7 ? 56 : talk('papa', t) ? 50 : side ? 66 : 14, lean: -90 * ramp(j, 0, .7), nose: L, mood: t > gu + .1 && t < S('course') ? 'scared' : t > b4 && t < S('butwood') ? 'surprised' : 'happy', look: t > b4 && t < S('butwood') ? [0, .1] : t < gu + .7 ? [.3, 0] : [0, 0], arms: talk('papa', t) ? SCARED(t) : off ? [[150, 10], [150, 10]] : talk('course', t) ? 'hips' : talk('butwood', t) && t > at('butwood', .5) ? [[60, 20], [22, 100 + 20 * sin(t * 22)]] : t < gu ? 'wave' : undefined, squash: 1 + .1 * toon.pulse(t, b4, .3) - .15 * ramp(t, sp - .1, jp) * (off ? 0 : 1), hop: hopping(t, 'papa', 16, .2) });
      if (talk('butwood', t) && t > at('butwood', .5)) { /* knock, knock on his own head */ }
      C.pose(t, { pos: CP, face: t < pa ? 50 : talk('cannot', t) ? 10 : 46, mood: t < gu ? 'happy' : talk('cannot', t) || t > b4 + .5 ? 'deadpan' : 'surprised', look: talk('cannot', t) ? [.2, 0] : [.5, .3], arms: talk('canyou', t) ? [[14, 30], [100 + 14 * sin(t * 12), 20]] : talk('cannot', t) ? 'hips' : t < gu ? 'wave' : undefined, hop: hopping(t, 'canyou', 10, .15) });
    } else if (t >= wat && t < g2 + .62) {
      // he floats. Of course he floats.
      const y = w(X, Z) + .22 - .5 * ramp(t, g2 + .3, g2 + .6), L = nose(t, [[ms, 2.7], [g2 + .05, 0]]), sail = ramp(t, ms + .45, ms + .8, back) * (1 - ramp(t, g2 + .05, g2 + .3)), dy = y - 1.0 * 0, scared = t > at('bigfish', .5);
      P.pose(t, { pos: [X + 1.0, y, Z], face: 90, lean: -90, roll: 0, nose: L, sail: sail > .01 ? sail : 0, mood: scared ? 'scared' : 'happy', arms: scared ? SCARED(t) : [[26 + 20 * sin(t * 5), 30 * cos(t * 5)], [26 + 20 * sin(t * 5), 30 * cos(t * 5)]], legs: scared ? undefined : [[4, 16 * sin(t * 9)], [4, -16 * sin(t * 9)]], headTilt: 0 });
      const cj = toon.jump(t, wat + .2, wat + .75, [1.0, 1.0, .8], [X + .05, y + .46, Z], 1.2); C.pose(t, { pos: t > wat + .75 ? [X + .05, y + .46, Z] : cj.pos, squash: cj.squash, cap: cut, face: t < bf ? 34 : scared ? 172 * 0 + 60 : 30, mood: scared ? 'scared' : talk('ahead', t) ? 'happy' : 'smug', look: scared ? [.8, .5] : [.3, .1], arms: talk('ahead', t) ? [[42, -10], [100, 30]] : scared ? SCARED(t) : t > ms ? 'hips' : undefined, roll: 3 * sin(t * 2.3) });
      leaves.at(t, ms + .05, [X - .9, 2.6, Z]); }
    if (t >= wat) wet.at(t, wat, [5.4, .2, Z]);
    if (t > bf) { const FX = X * 0 + 5.2 + 1.0 * (g2 - wat) + .2, up = ramp(t, bf + .2, bf + 1.4), bite = g2 + .6, lung = ramp(t, g2, bite), dn = ramp(t, bite + .35, g2 + 1.9); fish.fins(t); put(fish, [FX, lerp(lerp(-7.5, -.6, up), -.3, lung) - 7 * dn * dn + .08 * sin(t * 2), lerp(-6.6, -1.0, lung) - 1.5 * dn], [0, 0, 0]); fish.mouth(t < bite ? ramp(t, g2 + .02, g2 + .34, back) * 1.0 : 1 - ramp(t, bite, bite + .09)); fish.puff(t > bite ? 1 - .5 * ramp(t, bite + .1, bite + .5) : 0); fish.eyes(t > bite ? [0, .3] : [-.1, -.8], t > bite ? .42 : t < g2 ? .45 : .1); fish.brow(t > bite ? 0 : t > g2 ? .8 : .1); bubbles.at(t, { pos: [FX, .1, -1], from: bf, to: g2 }); wet2.at(t, bite, [FX, .3, 2.6]); }
    const FB = 5.2 + 1.0 * (g2 - wat) + .2;
    return [
      { t: S('catch') - .3, at: [port ? 5.6 : 4.6, -.4, 0], width: port ? 6 : 11, height: 4.8, tilt: 5, push: .1, range: 4 },
      { t: S('caught') - .06, at: [port ? 6.2 : 5.2, -.6, -2], width: port ? 9.6 : 13, height: 7.2, tilt: 5, push: .04, range: 6 },
      { t: pa, at: [PP[0] - .4, .9, .2], width: port ? 3.8 : 5.6, height: 3.4, tilt: 3 },
      { t: S('canyou') - .08, at: [-1.0, .9, .3], width: port ? 4.2 : 6, height: 3.3, tilt: 4, push: .08 },
      { t: S('course') - .08, at: [PP[0], 1.5, .2], width: port ? 3.2 : 5, height: 2.7, tilt: 3 },
      { t: b4 - .04, at: [port ? .1 : -.2, .9, .3], width: port ? 5.4 : 6.6, height: 3.3, tilt: 4, push: .05 },
      { t: S('cannot') - .08, who: 'cricket', size: 'close', angle: 8 },
      { t: S('butwood') - .08, at: [PP[0] + .2, 1.2, .2], width: port ? 3.4 : 5, height: 3.0, tilt: 3 },
      { t: sp - .02, at: [port ? 3.6 : 3.2, -.4, .8], width: port ? 6.6 : 9.6, height: 5, tilt: 6, push: 0, range: 4 },
      { t: S('lala') - .1, at: [X + .1, -.2, Z], width: port ? 4.6 : 6.8, height: 4.0, tilt: 8, push: .02, range: 3 },
      { t: S('ahead') - .08, at: [X + .1, -.2, Z], width: port ? 4.6 : 6.6, height: 4.2, tilt: 5, push: .05, range: 3, angle: 14 },
      { t: bf, at: [FB - .4, -.4, -1], width: port ? 9.2 : 14, height: 7.6, tilt: 5, push: .1, range: 7 },
      { t: g2 - .02, at: [FB, -.8, 0], width: port ? 9.2 : 13, height: 7.6, tilt: 5, push: .06, range: 7 },
    ];
  }

  // ---------------------------------------------------------------- 3 + 4: inside the fish
  const TB = [-3.7, 0, .5];
  function ch3(t) {
    const te = S('tea') - .05, bu = S('burp'), tk = S('tickle') - .08, st = S('stare'), al = S('alive') - .1, on = t >= te ? 1 : 0, bp = t > bu && t < bu + 1.7 ? sin((t - bu) / 1.7 * Math.PI) : 0; light.dim(on ? .82 : .1); belly.light(on ? 1 : 0); belly.breathe(t, .5 * bp);
    const GP = t >= al ? [-.9, 0, .1] : [-5.7, 0, .2], PP0 = [2.0, 0, .8], CP = [3.9, 0, 1.2], shk = .05 * bp * sin(t * 70);
    if (on) { put(tea, [TB[0] + shk, 0, TB[2]]); steam.at(t, { pos: [TB[0] + .75, 1.9, TB[2] + .35], from: te }); }
    const wk = toon.walk(t, al, al + .7, PP0, [.75, 0, .9], { stride: .6, end: -30 }), turn = ramp(t, st + .5, st + .9);
    if (on) G.pose(t, { pos: [GP[0] + shk, 0, GP[2]], face: t < al ? 30 : talk('see', t) ? 0 : t > st ? lerp(0, 50, turn) : talk('alive', t) ? 40 : 14, mood: talk('see', t) ? 'deadpan' : talk('stick', t) ? 'sad' : t > st ? 'smug' : bp > .1 ? 'surprised' : 'happy', look: talk('see', t) ? [0, 0] : bp > .1 ? [.4, .7] : t > st ? [.2, -.25] : t > tk && t < S('stick') ? [.5, .8] : [.3, -.2], arms: talk('alive', t) ? HUG : t < al ? [[18, 60], [120 + 14 * sin(t * 8), 20]] : talk('stick', t) ? [[88, 0], [88, 0]] : talk('nice', t) ? [[52, 24], [52, 24]] : undefined, squash: 1 - .06 * bp });
    P.pose(t, { pos: [wk.pos[0] + shk, 0, wk.pos[2]], face: t < te ? 4 : wk.face, walk: wk.walk, mood: !on ? 'scared' : talk('how', t) || bp > .1 ? 'scared' : talk('what', t) || t > st + 1 ? 'surprised' : 'happy', look: !on ? [.7 * sin(t * 2.6), .1] : talk('see', t) || talk('nice', t) ? [-.4, .4] : t > tk && t < S('stick') ? [.5, .8] : t > st ? [t > S('what') - .1 ? 0 : .5 * sin(t * 5), 0] : [0, .1], arms: talk('alive', t) ? [[60, 80], [60, 80]] : talk('how', t) ? [[60, 20], [60, 20]] : undefined, hop: hopping(t, 'alive', 12, .2), headYaw: 0, squash: 1 - .06 * bp });
    C.pose(t, { pos: [CP[0] + shk, 0, CP[2]], face: t < te ? -14 : t > st ? lerp(-10, -62, turn) : talk('tickle', t) ? 10 : -34, mood: !on ? 'scared' : bp > .1 ? 'surprised' : t > st || talk('tickle', t) ? 'smug' : 'happy', look: !on ? [-.7 * sin(t * 2.6), .1] : talk('tickle', t) && t > at('tickle', .5) ? [.5, .8] : [-.2, .2], arms: talk('tickle', t) && t > at('tickle', .45) ? [[42, -10], [152, 10]] : bp > .3 ? SCARED(t) : talk('tickle', t) ? 'hips' : undefined });
    gas.at(t, bu + .1, [-1, 1, -3], 3); if (talk('tickle', t) && t > at('tickle', .8)) belly.dangle.scale.setScalar(1 + .12 * abs(sin(t * 9))); else belly.dangle.scale.setScalar(1);
    return [
      { t: S('dark') - .3, at: [2.9, 0, 1], width: port ? 3.8 : 6, height: 3.2, tilt: 3, push: .1 },
      { t: te, at: [port ? -4.4 : -3.6, 0, .4], width: port ? 5.0 : 8, height: 4.7, tilt: 4, push: .1, range: 3.4 },
      { t: al, at: [port ? .2 : -.4, 0, .5], width: port ? 5.0 : 7.6, height: 4.4, tilt: 4, push: .05, range: 3 },
      { t: S('nice') - .08, at: [port ? .9 : .3, 0, .5], width: port ? 6.6 : 9.6, height: 4.8, tilt: 4, push: .08, range: 3.4 },
      { t: S('see') - .08, who: 'geppetto', size: 'close', angle: 0 },
      { t: S('how') - .08, who: 'pinocchio', size: 'close', angle: -8 },
      { t: tk, at: [CP[0], 0, CP[2]], width: port ? 3.2 : 5, height: 2.9, tilt: 2, push: 0 },
      { t: at('tickle', .55), at: [4.8, 0, 0], width: port ? 5 : 9, height: 7.6, tilt: -2, push: .08, move: .6, range: 5 },
      { t: S('stick') - .08, who: 'geppetto', size: 'mid', angle: 4 },
      { t: st - .02, at: [port ? 1.2 : 1.3, 0, .7], width: port ? 6.4 : 8, height: 4.4, tilt: 4, push: .1, range: 3.4 },
      { t: S('what') - .08, who: 'pinocchio', size: 'close', angle: -4, push: .12 },
    ];
  }
  const NP = [-2.6, 0, -1.5], BALL = [5.4, 5.75, -1.6], reachL = Math.hypot(BALL[0] - NP[0], BALL[1] - 1.92) - .56 - .3, reachA = Math.atan2(BALL[1] - 1.92, BALL[0] - NP[0]) / D;
  function ch4(t) {
    const b1 = S('b1'), b2 = S('b2'), b3 = S('b3'), b4 = S('b4'), tk = S('tick'), ah = S('ahh'), ch = S('choo'), out = ch + .1;
    if (t < out) {
      light.dim(.82); belly.light(1); const br = [0, .8, 1.6].reduce((v, q, i) => lerp(v, .34 * (i + 1), ramp(t, ah + q, ah + q + .45, back)), 0) * (t > ah ? 1 : 0); belly.breathe(t, br); const tick = t > tk ? 1 : 0, suck = br;
      const L = nose(t, [[b1, 1.5], [b2, 3.3], [b3, 5.3], [b4, reachL]]), aim = ramp(t, at('tellfib', .6), E('tellfib')), tilt = aim * reachA, wig = tick * (t < ah ? 2.6 * sin(t * 19) : 0), calm = 1.5 * sin(t * 2.6 + 9 * 1.7 + 112) * 0, yaw = L > 3 ? wig : 0;
      P.pose(t, { pos: NP, face: lerp(20, 90, aim), nose: L, still: true, headTilt: tilt + (tick ? .7 * sin(t * 19) : 0), headYaw: yaw, mood: talk('never', t) ? 'smug' : talk('hair', t) ? 'smug' : t > ah ? 'scared' : 'happy', look: talk('hair', t) ? [.2, -.3] : [0, 0], arms: talk('dishes', t) || talk('flowers', t) ? [[120, 20], [120, 20]] : talk('never', t) ? 'hips' : NOSEY, squash: 1 + .1 * (toon.pulse(t, b1, .3) + toon.pulse(t, b2, .3) + toon.pulse(t, b3, .3) + toon.pulse(t, b4, .3)), lean: 0 });
      leaves.at(t, b4 + .05, [2, 4.6, -1.5]); belly.dangle.scale.setScalar(1 + (tick && t < ah + .4 ? .14 * abs(sin(t * 19)) : 0) + .25 * br); if (tick && t < ah + .5) belly.dangle.rotation.z = .16 * sin(t * 19);
      put(tea, [TB[0] - 2.4, 0, TB[2] - .4], [0, 0, -.02 * suck * sin(t * 30)]);
      const hy = t > b3 && t < S('bigger') - .1; G.pose(t, { pos: [.9, 0, -2.9], face: talk('heyhair', t) ? -24 : t > ah ? -10 : t > S('bigger') ? 40 : -44, mood: talk('heyhair', t) ? 'angry' : hy ? 'surprised' : t > ah ? 'scared' : 'happy', look: hy ? [0, .8] : t > S('bigger') ? [.3, .7] : [-.3, -.1], arms: hy ? [[24, 20], [150, 30]] : t > ah ? SCARED(t) : t > tk ? [[60, 40], [60, 40]] : undefined, lean: -7 * suck });
      C.pose(t, { pos: [2.6, 0, 1.3], face: talk('tellfib', t) || talk('bigger', t) ? -20 : t > ah ? -14 : t > tk ? 30 : -40, mood: talk('tellfib', t) || talk('bigger', t) ? 'angry' : t > ah ? 'scared' : 'happy', look: talk('bigger', t) ? [0, .1] : t > b1 ? [.1, .7] : [0, 0], arms: talk('tellfib', t) || talk('bigger', t) ? [[20, 10], [16, 100 + 10 * sin(t * 14)]] : t > ah ? SCARED(t) : t > tk ? [[150, 10], [150, 10]] : undefined, hop: hopping(t, 'bigger', 12, .2) + hopping(t, 'tick', 10, .25), lean: -7 * suck, cap: true });
    } else {
      // CHOOO! - out they come
      light.dim(1); const u = t - out, wy = S('whoa') - .05, sky = t >= wy; fish.fins(t); fish.mouth(t < ch + 1.15 ? 1 : lerp(1, .12, ramp(t, ch + 1.15, ch + 1.6))); fish.puff(0); fish.eyes([0, -.2], .92 - .7 * ramp(t, ch + .9, ch + 1.4)); fish.brow(-.2); if (!sky) put(fish, [14, .1 + .25 * sin(t * 2) - .5 * toon.pulse(t, out, .5), -9 + .6 * toon.pulse(t, out, .4)], [-.12 * toon.pulse(t, out, .5), -.22, 0]);
      wet2.at(t, out, [13.3, 1, -4]); wet.at(t, out + .25, [13.3, 1.2, -3.6]);
      const fly = (d, X, Y) => { const v = Math.max(0, u - d); return sky ? null : [13.6 - X * v, 1 + Y * v - 3.0 * v * v, -4.6 + 5.0 * v]; }, k = t - wy, F = [40 + 0 * k, 12, -10];
      const pose = (who, d, X, Y, o, s) => who.pose(t, { ...o, pos: sky ? s : fly(d, X, Y) });
      pose(P, .02, 9.5, 8.6, { nose: 0, mood: 'happy', roll: sky ? 20 + 12 * sin(k * 3) : u * 300, arms: [[110, 0], [110, 0]], legs: [[30, 0], [30, 0]], face: sky ? 24 : 0 }, [F[0] - 2.5, F[1] + .3 + .2 * sin(t * 4), F[2]]);
      pose(G, .1, 5.2, 7.6, { mood: 'surprised', roll: sky ? -24 + 10 * sin(k * 2.6) : -u * 240, arms: talk('whoa', t) && t > at('whoa', .55) ? [[70, 40], [150, 40]] : SCARED(t), legs: [[30, 0], [30, 0]], face: sky ? 8 : 0, look: sky ? [.6, .6] : [0, 0] }, [F[0] + .6, F[1] - .9 + .2 * sin(t * 3.6 + 1), F[2]]);
      pose(C, .2, .6, 8.8, { cap: true, mood: 'scared', roll: sky ? 30 * sin(k * 2) : u * 400, arms: SCARED(t), face: sky ? -20 : 0 }, [F[0] + 4.2, F[1] + .9 + .3 * sin(t * 4.4 + 2), F[2]]);
      put(cup, sky ? [F[0] + 2.55, F[1] + 2.5 + .3 * sin(t * 3), F[2] + .5] : [13, -9, 0], [0, 0, .5 + .5 * sin(t * 4)], .9);
    }
    const gall = { at: [port ? 1.6 : 1.4, 0, -.6], width: port ? 9.6 : 12, height: 7.2, tilt: 1, range: 6 }, pal = (o) => ({ at: [NP[0] + 1.0, .7, NP[2]], width: port ? 3.8 : 5.8, height: 3.1, tilt: 3, push: .06, ...o });
    return [
      { t: S('tellfib') - .3, who: 'cricket', size: 'mid', angle: -10, tilt: 3 },
      { t: S('dishes') - .08, ...pal() }, { t: b1 - .02, at: [NP[0] + 2, .5, NP[2]], width: port ? 5.4 : 7.4, height: 4.4, tilt: 3, push: 0, range: 4 },
      { t: S('never') - .06, ...pal({ angle: -14 }) }, { t: b2 - .02, at: [NP[0] + 2.8, .3, NP[2]], width: port ? 6.6 : 8.6, height: 5.2, tilt: 3, push: 0, range: 4 },
      { t: S('hair') - .06, at: [port ? -1.5 : -1.3, .5, -.3], width: port ? 4.4 : 6.4, height: 3.8, tilt: 3, push: .06, range: 3 }, { t: b3 - .02, ...gall, push: 0 },
      { t: S('heyhair') - .06, who: 'geppetto', size: 'close', angle: -10 },
      { t: S('bigger') - .08, who: 'cricket', size: 'close', angle: -6 },
      { t: S('flowers') - .08, ...pal({ push: .12 }) }, { t: b4 - .02, ...gall, push: .03 },
      { t: tk - .02, at: [4.7, 4.5, -1.6], width: port ? 3.8 : 5.4, height: 3.0, tilt: -4, push: .05, range: 3 },
      { t: ah - .02, at: [port ? .5 : .5, 0, 0], width: port ? 7.4 : 9.6, height: 5.2, tilt: 3, push: .22, range: 5 },
      { t: out, at: [port ? 11 : 10.4, -.8, -4], width: port ? 12 : 17, height: 9.4, tilt: 4, push: -.05, range: 12 },
      { t: S('whoa') - .05, at: [40.7, 11, -10], width: port ? 7.6 : 8.4, height: 4.9, tilt: -3, push: .08, range: 5 },
    ];
  }

  // ---------------------------------------------------------------- 5: never, ever again
  function ch5(t) {
    const la = S('land'), sv = S('saved') - .1, be = S('better') - .1, le = S('learn') - .1, ne = S('neverever'), b5 = S('boing5'), y = (x, z) => sea.top(x, z) - .03, GP = [-11.6, y(-11.6, 1.2), 1.2], PP0 = [-13.4, y(-13.4, 2.0), 2.0], CP = [-9.3, y(-9.3, 1.9), 1.9], near = t > sv ? 1 : 0, PP = near ? [-13.2, y(-13.2, 1.9), 1.9] : PP0;
    const drop = (t0, p) => { const k = clamp((t - (t0 - .22)) / .22); return [p[0], p[1] + 9 * (1 - k), p[2]]; }, gd = la + .2, pd = la + .7, cd = la + 1.25, L = nose(t, [[b5, 6.4]]), f = t > b5 - .5 ? 74 : 10;
    if (t > be && t < le) { const u = t - be; fish.fins(t, 1.6); fish.mouth(0); fish.puff(.2); fish.eyes([-.3, .1], .22); fish.brow(-.1); put(fish, [13, -.4 + .35 * sin(t * 2), -11], [0, -.3 - .1 * sin(u * 2), .05 * sin(t * 2.4)]); party.at(t, be + .7 * (E('better') - be), [13, 6.5, -8]); }
    const hug = talk('saved', t) || (t > sv && t < be);
    if (t > gd - .25) G.pose(t, { pos: drop(gd, GP), face: hug ? -44 : t > le ? (t > b5 ? -20 : -28) : 0, squash: 1 - .34 * toon.pulse(t, gd, .35), mood: t < sv ? 'surprised' : t > b5 ? 'deadpan' : 'happy', look: t < sv ? [0, .6] : t > b5 + .5 ? [0, 0] : [-.4, -.2], arms: hug ? HUG : t < sv ? [[70, 20], [70, 20]] : t > ne ? 'hips' : undefined });
    if (t > pd - .25) P.pose(t, { pos: drop(pd, PP), face: hug ? 40 : lerp(10, f, ramp(t, b5 - .5, b5 - .3)), nose: L, squash: 1 - .3 * toon.pulse(t, pd, .35) + .12 * toon.pulse(t, b5, .3), mood: t < sv ? 'surprised' : talk('oops', t) ? 'scared' : t > at('neverever', .95) && t < b5 ? 'scared' : t > b5 ? 'surprised' : 'happy', look: talk('oops', t) ? [.1, 0] : t > S('wait') && t < b5 ? [.6 * sin(t * 5), .1] : hug ? [.2, .5] : [0, 0], arms: hug ? [[50, 80], [50, 80]] : talk('neverever', t) ? [[10, 60], [150, 10]] : talk('oops', t) ? [[60, 20], [60, 20]] : undefined, legs: undefined });
    if (t > pd - .05 && t < sv) { put(dizzy, [PP[0], PP[1] + 3.1, PP[2]], [0, 0, 0], .6); dizzy.spin(t, 1); }
    const cf = t > la + .3; if (cf && (t < be || t >= le)) { C.pose(t, { pos: t < le ? [CP[0], CP[1] + Math.max(0, 6 - 3.2 * (t - la - .3)) * (t < sv ? 1 : 0), CP[2]] : CP, cap: true, face: t > b5 ? -40 : talk('learn', t) ? -16 : -34, mood: talk('learn', t) ? 'smug' : t > S('wait') && t < b5 + .6 ? 'deadpan' : 'happy', look: [-.4, .3], arms: talk('learn', t) ? [[42, -10], [16, 94 + 10 * sin(t * 10)]] : t < sv ? 'flap' : 'hips' }); }
    const cy = GP[1] + 3.72; put(cup, t < sv ? [GP[0] + .03, cy + 7 * (1 - clamp((t - (cd - .2)) / .2)), GP[2] + .04] : [GP[0] + (hug ? -.03 : 0), cy + .02 * sin(t * 2.6), GP[2]], [0, 0, 0], .8);
    sand.at(t, gd, GP, 1.4); sand2.at(t, pd, PP0, 1.1); leaves.at(t, b5 + .1, onNose(PP, 74, 2)); if (t > b5) { const tip = onNose(PP, 74, L + .02), k = ramp(t, b5 + .7, b5 + 1.2); bird.flap(k < 1 ? t : 0); put(bird, [tip[0] + 3 * (1 - k), tip[1] + .2 + 3 * (1 - k), tip[2]], [0, -.5, 0], .95); }
    const three = { at: [port ? -11.3 : -11.2, .2, 1.6], width: port ? 6.6 : 8.6, height: 4.9, tilt: 4, range: 4 };
    return [
      { t: la, ...three, push: .06 }, { t: sv, at: [-12.4, .5, 1.6], width: port ? 4.2 : 6.4, height: 4.3, tilt: 4, push: .1 },
      { t: be, at: [13, -1, -8], width: port ? 11 : 16, height: 8.6, tilt: 4, push: .08, range: 9 },
      { t: le, ...three, push: .06 }, { t: ne - .06, at: [PP[0], PP[1] + .4, PP[2]], width: port ? 3.2 : 5, height: 2.9, tilt: 3, push: .12 },
      { t: S('wait') - .02, ...three, push: .1 }, { t: b5 - .02, at: [port ? -10.4 : -10.4, .2, 1.6], width: port ? 8 : 9.6, height: 5, tilt: 4, push: 0, range: 4 },
      { t: S('fib2') - .06, who: 'cricket', size: 'mid', angle: -6, tilt: 3 },
      { t: S('oops') - .08, at: [PP[0] + .7, PP[1] + .9, PP[2]], width: port ? 3.4 : 5.2, height: 2.5, tilt: 2, push: .12 },
    ];
  }

  const chapters = [ch1, ch2, ch3, ch4, ch5], CH = ['who0', 'catch', 'dark', 'tellfib', 'land'];
  return {
    update(t) {
      const n = Math.max(0, CH.findLastIndex(c => t >= S(c) - .3)), set = n === 0 ? shop : n === 1 || n === 4 || (n === 3 && t >= S('choo') + .1) ? sea : belly;
      [shop, sea, belly].forEach(s => { s.group.visible = s === set; }); set.update?.(t); light.dim(1); [...things, ...bursts, ...poofs, ...streams].forEach(o => { o.visible = false; });
      const list = chapters[n](t), dark = set === belly && t < S('tea') - .05, bu = S('burp'), sn = S('choo');
      return toon.frame(t, { sky: dark ? ['#140812', '#2a1220'] : set.sky, camera: toon.shots(t, list), shake: (t > bu && t < bu + 1.5 ? .5 : 0) + 1.1 * toon.pulse(t, S('boing3') + 1.0, .4) + 1.2 * toon.pulse(t, S('gulp1') + .72, .4) + 1.2 * toon.pulse(t, S('gulp2') + .62, .4) + (t > sn && t < sn + .9 ? 1.2 * (1 - (t - sn) / .9) : 0) + toon.pulse(t, S('land') + .2, .3) + .6 * toon.pulse(t, S('land') + .7, .3) });
    },
  };
}
