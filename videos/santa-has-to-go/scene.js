// Christmas Eve indoors: everybody has waited for Santa all night. He has no time for hugs, cocoa or waterfalls. He has to GO.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T, kit } = ctx, { ramp, clamp, lerp } = kit, toon = createToon(ctx), { tumbo, zinka, klonk, gerda, santa } = toon.cast, all = { tumbo, zinka, klonk, gerda, santa };
  const S = T.start, E = T.end, PI = Math.PI, sin = Math.sin, abs = Math.abs, port = ctx.orient === 'portrait', back = kit.ease.outBack, talk = (id, t) => t >= S(id) && t < E(id) + .1;
  toon.light('sunset', 26); const room = toon.set('livingroom'), star = room.tree.children.at(-1);
  const mugs = Array.from({ length: 10 }, (_, i) => toon.prop('mug', { color: [0xe4556b, 0x3d8f9c, 0xffd23f, 0x8a62c4][i % 4] })), big = toon.prop('mug', { color: 0x3d8f9c }), box = toon.prop('gift', { w: 2, h: 1.3, color: 0x3d8f9c, ribbon: 0xffd23f });
  const heap = [[-1.7, -3.3, 1.5, 0xe4556b, 0xfff3e0], [2.9, -3.0, 1.3, 0x7b62c4, 0xffd23f], [4.0, -3.9, 1.8, 0x3d8f9c, 0xff8fc0], [-.9, -2.4, 1.0, 0xf2a93c, 0xe4556b]].map(([x, z, w, c, r]) => { const g = toon.prop('gift', { w, h: w * .8, color: c, ribbon: r }); g.position.set(x, 0, z); g.rotation.y = x; return g; });
  const fall = toon.prop('waterfall'), mop = toon.prop('mop'), mop2 = toon.prop('mop', { color: 0x6fd0e8 }), bucket = toon.prop('bucket'), own = [[8.0, .9, 0x2f9e8f], [10.5, 1.5, 0x7b45e8], [16.2, 1.0, 0xf2643d], [18.3, .4, 0xff78ae]].map(([x, z, c]) => { const g = toon.prop('gift', { w: 1.1, h: 1, color: c }); g.position.set(x, 0, z + .4); return g; });
  const headStar = toon.prop('star'), plugs = [-1, 1].map(() => toon.capsule(.12, .16, toon.M(0xff8a2b), [0, 0, 0], [0, 0, PI / 2])); plugs.forEach(p => toon.cast.gerda.group.parent.add(p));
  const deer = [0xa8693f, 0xc08a58, 0x8a5638, 0xb5764a, 0xa06a48, 0xc89a68, 0x94603f, 0xb07a50].map((coat, i) => toon.prop('reindeer', { coat, scarf: [0xe4405a, 0x2f9e8f, 0xffd23f, 0x7b62c4][i % 4], nose: [0x3a2430, 0x5a3040][i % 2] }));
  const balls = Array.from({ length: 34 }, (_, i) => toon.ball(.34 + .2 * kit.rand(i, 3), toon.M([0xff5d73, 0xffd23f, 0x6fd0e8, 0xc58bff, 0x8fe06a][i % 5]), [0, 0, 0])); balls.forEach(b => toon.cast.gerda.group.parent.add(b));
  const cocoaM = toon.M(0x6b3a24), cocoa = Array.from({ length: 26 }, () => { const b = toon.ball(.11, cocoaM, [0, 0, 0]); toon.cast.gerda.group.parent.add(b); return b; });
  const things = [...mugs, big, box, fall, mop, mop2, bucket, ...own, headStar, ...plugs, ...deer, ...balls, ...cocoa];
  const confetti = toon.burst(120, { power: 9 }), needles = toon.burst(120, { colors: [0x2f9468, 0x3da878, 0xffd23f, 0xe4405a], power: 9, size: .17, salt: 3 }), gold = toon.burst(100, { colors: [0xffd23f, 0xfff3c0, 0x8fe3ff], power: 9, size: .15, salt: 5 }), wet = toon.burst(110, { colors: [0x7fd6ff, 0xbfeaff, 0x4fb8ff], power: 8, size: .2, life: 1.6, salt: 8 });
  const soot = toon.poof(26, { color: 0x8a7480, life: 1.0 }), dust = toon.poof(34, { color: 0xffeedd, life: 1.0, salt: 4 }), bursts = [confetti, needles, gold, wet];
  const put = (o, p, r = [0, 0, 0], s) => { o.visible = true; o.position.set(...p); o.rotation.set(...r); if (s != null) o.scale.setScalar(s); return o; };
  const bounce = (t, a, b, f = 9, h = .3) => (t > a && t < b ? abs(sin((t - a) * f)) * h : 0);
  /** the bathroom dance: k 0..1 */
  const need = (t, k = 1) => ({ legs: [[-26 * k, 16 * k + 8 * k * sin(t * 15)], [-26 * k, -12 * k - 8 * k * sin(t * 15)]], arms: [[-6, 38 + 6 * sin(t * 15)], [-6, 38 - 6 * sin(t * 15)]], hop: abs(sin(t * 7.5)) * .22 * k, roll: 5 * k * sin(t * 7.5), squash: 1 - .05 * k * abs(sin(t * 7.5)) });
  const FX = -5.6, FZ = -5.5;

  // ---------------------------------------------------------------- 1: waiting
  function ch1(t) {
    const th = S('thump') + .1, sl = S('slide'), hit = sl + 1.1, up = t > S('roof') - .1 && t < hit, st = t >= hit, jolt = toon.pulse(t, th, .4), j2 = toon.pulse(t, hit, .35), L = (x, y = .2) => (t < th ? [x, y] : up ? [x, .95] : st ? [x < 0 ? -.8 : x, .1] : [0, .9]);
    const m = (d) => (t >= th && t < S('roof') ? 'surprised' : t >= sl ? 'surprised' : d);
    zinka.pose(t, { pos: [-3.5, 0, 1.4], face: t > S('roof') - .1 ? -25 : -10, look: talk('coming', t) ? [0, .1] : L(-.6), mood: m('happy'), arms: talk('coming', t) || talk('roof', t) ? 'up' : undefined, hop: bounce(t, 0, E('coming'), 10, .6) + bounce(t, S('roof'), E('roof'), 11, .35) + .4 * jolt + .3 * j2 });
    tumbo.pose(t, { pos: [-1.2, 0, -1.1], face: st ? -30 : 0, look: talk('hug', t) ? [0, 0] : L(-.6), mood: m('happy'), arms: talk('hug', t) ? [[50, 45 + 20 * sin(t * 7)], [50, 45 + 20 * sin(t * 7)]] : undefined, hop: .25 * jolt + .15 * j2 });
    klonk.pose(t, { pos: [1.5, 0, .7], face: st ? -35 : -8, look: talk('cocoa', t) ? [.3, 0] : L(-.7), mood: m('happy'), arms: talk('cocoa', t) ? [[14, 0], [95, 20]] : undefined, hop: .35 * jolt + .2 * j2 });
    gerda.pose(t, { pos: [5.4, 0, -.7], face: -12, look: talk('nothing', t) ? [0, 0] : L(-.7), mood: st ? 'surprised' : 'deadpan', hop: .3 * jolt });
    mugs.forEach((m, i) => { const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3, k = i - [0, 4, 7, 9][row]; put(m, [3.05 + (k - (3 - row) / 2) * .62 + .02 * jolt * sin(t * 60 + i), row * .52 + .12 * jolt * (row + 1), 1.5], [0, i * .9, 0], .52); });
    room.tree.rotation.z = .03 * jolt * sin(t * 40);
    if (t > sl) santa.pose(t, { pos: [FX, st ? 2.1 + .12 * sin(t * 9) : lerp(12, 2.05, ramp(t, sl + .1, hit, 'in')), FZ], legs: [[8 + 10 * sin(t * 16), 30 * sin(t * 19)], [8 - 10 * sin(t * 16), -30 * sin(t * 19)]], roll: 5 * sin(t * 9), face: 0 });
    soot.at(t, hit, [FX, 2.2, -3.7], 1.1);
    return [
      { t: 0, at: [port ? -2.6 : -.9, 0, -.4], width: port ? 6.4 : 11.5, height: 5.4, tilt: 5, push: .1 },
      { t: S('hug') - .05, who: 'tumbo', size: port ? 'mid' : 'close', angle: 6 },
      { t: S('cocoa') - .05, at: [2.0, 0, 1.2], width: 4.2, height: 3.3, tilt: 6, angle: -6 },
      { t: S('nothing') - .05, who: 'gerda', size: 'close', angle: -8, push: .1 },
      { t: S('thump') - .25, at: [port ? .2 : .6, 0, -.4], width: port ? 7 : 12.5, height: 5.4, tilt: 5 },
      { t: S('roof') - .05, who: 'zinka', size: 'mid', tilt: 10, angle: 8 },
      { t: sl - .1, at: [FX + (port ? .3 : 1.2), 0, -3], width: port ? 6 : 9.5, height: 5.6, tilt: 4, push: 0 },
      { t: hit + .3, at: [FX, .3, -4.2], width: 4.4, height: 3.8, tilt: 1, push: .1 },
    ];
  }

  // ---------------------------------------------------------------- 2: pull
  function ch2(t) {
    const p1 = S('pull1'), p2 = S('pull2'), po = S('popout'), la = S('land'), pulling = t > S('pull') + .5 && t < po, k = .55 * ramp(t, p1, p1 + .8) + .45 * ramp(t, p2, p2 + .9), sh = pulling ? .05 * sin(t * 50) : 0, sy = 2.1 - 1.0 * k;
    const slide = ramp(t, la, la + .6, 'in'), stand = ramp(t, S('ohno') - .1, S('ohno') + .2, back), SX = .5, SZ = -1.2;
    if (t < po) santa.pose(t, { pos: [FX + sh, sy, FZ], legs: pulling ? [[6, 12], [6, 12]] : [[8, 26 * sin(t * 13)], [8, -26 * sin(t * 13)]], roll: pulling ? 3 * sin(t * 30) : 4 * sin(t * 8), squash: 1 + .25 * k });
    else if (t < la) { const u = (t - po) / (la - po); santa.pose(t, { pos: [lerp(FX, SX, u), lerp(1.4, 3.6, u) + 9 * u * (1 - u), lerp(-3.4, -2.9, u)], roll: -900 * u, arms: 'up', legs: [[25, 20], [25, -20]], mood: 'surprised' }); }
    else { const sit = 1 - stand, c = ramp(t, S('cross') - .15, S('cross') + .1), d = need(t, c), y = lerp(3.6, -.62 * sit, slide); santa.pose(t, { pos: [SX, y, lerp(-2.9, SZ, slide)], squash: (c > 0 ? d.squash : 1) * (1 - .22 * toon.pulse(t, la + .6, .35)), roll: slide < 1 ? 14 * sin(t * 20) : c > 0 ? d.roll : 0, hop: c > 0 ? d.hop : 0, legs: c > 0 ? d.legs : [[14, 80 * sit], [14, 80 * sit]], arms: c > .4 ? d.arms : slide < 1 ? 'up' : [[34, 20], [34, 20]], mood: t < S('hat') ? 'surprised' : t < S('ohno') + .7 ? 'happy' : 'scared', look: t < la + .9 ? [0, .5] : talk('hat', t) ? [.7, .3] : t > S('ohno') + .6 && t < S('cross') ? [0, -.8] : [0, 0] });
      const bob = c > 0 ? d.hop : 0; put(headStar, [SX + .1, y + 4.75 + bob, lerp(-2.9, SZ, slide)], [0, .3 * sin(t * 2), -.2 + .04 * sin(t * 9)], 1.15); }
    star.visible = t < la; room.tree.rotation.z = t > la ? .16 * sin((t - la) * 15) * Math.exp(-(t - la) * 2.4) : 0; needles.at(t, la, [SX, 3.6, -2.4]); dust.at(t, po, [FX, 1.6, -3.4], 1.3); soot.at(t, la + .6, [SX, .4, SZ], 1.3);
    // the rescuers: zinka and klonk hang on the boots, tumbo pulls klonk
    const fl = clamp((t - po) / .7), arc = 4 * fl * (1 - fl), hang = ramp(t, S('pull') + .15, S('pull') + .5, back), look = t >= po ? [t < la ? .3 : .9, t < la ? .9 : .3] : null, after = t >= S('hat') - .2;
    zinka.pose(t, { pos: t < po ? [lerp(-7.9, FX - .7, hang) + sh, lerp(0, Math.max(0, sy - .75), hang), lerp(-1.8, -3.75, hang)] : [lerp(FX - .6, -7.0, fl), .4 * (1 - fl) + 1.6 * arc, lerp(-3.7, -1.4, fl)], face: t < S('pull') ? (talk('feet', t) ? 20 : 30) : t < po ? 0 : 35, roll: t >= po && fl < 1 ? -360 * fl : 0, arms: hang > .3 && t < po ? 'up' : talk('feet', t) ? [[20, 20], [130, 40]] : undefined, walk: pulling ? t * 20 : undefined, look: look ?? (talk('feet', t) ? [.3, .7] : [.2, .8]), mood: pulling ? 'angry' : t < S('pull') || t >= po ? 'surprised' : 'happy', hop: bounce(t, S('feet'), E('feet'), 10, .3) });
    klonk.pose(t, { pos: t < po ? [lerp(-3.4, FX + .85, hang) + sh, lerp(0, Math.max(0, sy - 2.2), hang), lerp(-.6, -3.3, hang)] : [lerp(FX + .8, -4.2, fl), 1.0 * arc, lerp(-3.3, -.2, fl)], face: t < S('pull') ? -20 : t < po ? 0 : 25, roll: t >= po && fl < 1 ? 360 * fl : 0, arms: hang > .3 && t < po ? 'up' : undefined, mood: pulling ? 'angry' : 'surprised', look: look ?? [-.5, .6] });
    const tx = -2.1; tumbo.pose(t, { pos: [tx + (pulling ? .35 * k : 0) + (t > po ? .5 * (1 - fl) : 0), 0, -1.9], face: t < S('pull') ? -28 : t < po ? -62 : 30, lean: pulling ? -9 - 5 * k : 0, arms: talk('hello', t) ? 'wave' : t > S('pull') + .3 && t < po ? [[8, 78], [8, 78]] : undefined, mood: pulling ? 'angry' : t < po ? 'happy' : 'surprised', look: look ?? [-.6, .1], squash: 1 - .15 * toon.pulse(t, po, .4) });
    gerda.pose(t, { pos: [after ? 4.0 : 4.6, 0, -.9], face: -22, look: t < po ? [-.8, .1] : t < la ? [-.4, 1] : talk('hat', t) || !after ? [-.7, .3] : [-.7, 0], mood: t > po && t < la + .8 ? 'surprised' : 'deadpan' });
    return [
      { t: S('feet') - .3, at: [port ? FX - .3 : FX + .8, 0, -2.4], width: port ? 5.2 : 9.4, height: 5.2, tilt: 3 },
      { t: S('hello') - .05, at: [-3.8, 0, -2.8], width: port ? 5.6 : 8, height: 5, tilt: 4, angle: -8 },
      { t: S('help') - .05, at: [FX, .3, -4.2], width: 4.4, height: 3.8, tilt: 2 },
      { t: S('pull') - .05, at: [FX + (port ? .9 : 1.4), 0, -3], width: port ? 6.2 : 9, height: 5.2, tilt: 3, push: .12 },
      { t: po - .02, at: [port ? -2.4 : -2.3, 0, -2.4], width: port ? 9.5 : 13.5, height: 7.8, tilt: 2, push: 0 },
      { t: la - .05, at: [port ? .5 : .8, 0, -2], width: port ? 6 : 10, height: 7, tilt: 4, push: .05 },
      { t: S('hat') - .1, at: [port ? 2.3 : 2.1, 0, -1], width: port ? 5.2 : 8, height: 5.4, tilt: 4 },
      { t: S('ohno') - .1, at: [SX, 0, SZ], width: 4.4, height: 5.4, tilt: 3, push: .1 },
    ];
  }

  // ---------------------------------------------------------------- 3: just one thing
  function ch3(t) {
    const hu = S('hugging'), ca = S('careful'), dr = S('drink'), pr = S('pour'), wa = S('water'), sp = S('splash'), P = [0, 0, .3], sq = [.04, .33, .57].map(q => toon.pulse(t, S('boomp') + q * (E('boomp') - S('boomp')), .3)), b = Math.max(...sq);
    const hugged = t >= hu + .1 && t < ca, lift = hugged ? .9 * ramp(t, hu + .1, hu + .35, back) : .9 * (1 - ramp(t, ca, ca + .15)) * (t >= ca && t < ca + .2 ? 1 : 0), full = ramp(t, pr, pr + 1.8), drink = t >= pr - .2 && t < E('pour') + .1, n = need(t, t > S('nowater') || t > sp ? 1.35 : 1);
    santa.pose(t, { pos: [P[0], lift, P[2]], ...(hugged ? { arms: [[40, 10], [40, 10]], legs: [[12, 20 * sin(t * 17)], [12, -20 * sin(t * 17)]], squash: 1 + .22 * b } : n), ...(drink ? { hop: 0, headTilt: 16, arms: [[55, 10], [55, 10]] } : {}), ...(t > S('nowater') - .05 ? { arms: [[95 + 20 * sin(t * 16), 20], [95 - 20 * sin(t * 16), 20]] } : {}), ...(t < hu ? { arms: [[30, 50 + 8 * sin(t * 9)], [30, 50 - 8 * sin(t * 9)]] } : {}), scale: 1, squash: hugged ? 1 + .24 * b : n.squash * (1 - .1 * full), mood: t < hu ? 'sad' : hugged ? 'surprised' : drink ? 'surprised' : t > sp ? 'scared' : 'scared', look: drink ? [.3, .7] : t > wa && t < S('nowater') ? [-.9, -.1] : t > S('ding') && t < pr ? [.8, .1] : [0, 0] });
    // tumbo hugs from behind
    const tb = t < hu ? toon.walk(t, hu - .5, hu + .1, [-3.8, 0, -.9], [0, 0, -1.65], { stride: 1.6 }) : null, away = ramp(t, dr - .3, dr + .3);
    tumbo.pose(t, { pos: tb ? tb.pos : [lerp(0, -.6, away), 0, lerp(-1.65, -3.1, away)], walk: tb?.walk, face: tb?.walk ? 50 : 0, arms: t > hu - .3 && t < ca + .2 ? [[16, 82], [16, 82]] : undefined, mood: 'happy', look: t > wa ? [-.7, -.2] : t > dr ? [.6, .3] : [0, -.3] });
    // klonk: a cup as big as a bathtub
    const kx = 2.75, up = ramp(t, dr - .1, dr + .3, back), tip = ramp(t, pr - .15, pr + .15) * (1 - ramp(t, E('pour') - .1, E('pour') + .1)), kk = t < wa;
    if (t >= dr - .2) put(box, [kx, 0, .3], [0, .2, 0]);
    klonk.pose(t, { pos: [kx, t >= dr - .2 ? 1.42 * up : 0, .3], face: t > dr && kk ? -18 : -12, arms: t > dr - .1 && kk ? [[158, 8], [158, 8]] : undefined, mood: t > S('nowater') ? 'surprised' : 'happy', look: t < S('ding') ? [-.6, .2] : talk('ding', t) || talk('drink', t) ? [0, .1] : [-.7, .1] });
    if (t >= dr - .1 && kk) { put(big, [kx - .1 - .75 * tip, 1.42 * up + 2.45 + .75 * tip, .75], [0, PI, 0], 1.75 * Math.max(.01, up)); big.rotation.set(0, 0, 1.75 * tip); big.fill(1 - full); }
    if (tip > .6) cocoa.forEach((c, i) => { const u = kit.fract(t * 2.2 + i / 26); put(c, [lerp(kx - 1.9, .12, u), lerp(4.6, 2.85, u * u), lerp(.9, 1.55, u)], [0, 0, 0], .8 + .5 * sin(i * 3)); });
    if (t >= wa + 0) put(big, [kx + 1.6, 0, 1.3], [0, .5, 0], 1.75);
    // zinka's waterfall
    const g = ramp(t, wa - .15, wa + .2, back), on = ramp(t, S('zap') + 1.1, sp + .1), W = [-3.7, 0, .5];
    if (t > wa - .2) { put(fall, W, [0, .3, 0], Math.max(.01, g)); fall.flow(t, on); } wet.at(t, sp, [W[0], 2.6, W[2] + .5]);
    zinka.pose(t, { pos: t < wa - .15 ? [-2.7, 0, 1.6] : [W[0] - 2.1, 0, 1.5], face: t < wa - .15 ? 20 : 15, look: t < wa - .15 ? [.8, .4] : talk('water', t) ? [0, .1] : t < S('nowater') ? [.8, .3] : [.8, .1], mood: t > S('nowater') ? 'surprised' : 'happy', arms: talk('water', t) ? [[20, 10], [120, 30]] : undefined, hop: bounce(t, wa, E('water'), 9, .3) });
    gerda.pose(t, { pos: [5.9, 0, -1.7], face: -20, look: [-.8, 0], mood: 'deadpan' });
    const sz = { width: 4.4, height: 5.2 };
    return [
      { t: S('please') - .15, at: [0, 0, .3], ...sz, tilt: 4, push: .1 },
      { t: hu - .12, at: [0, 0, -.6], width: port ? 5 : 7.5, height: 6, tilt: 3 },
      { t: ca - .02, at: [0, 1.3, .3], width: 3.8, height: 3.7, tilt: 4 },
      { t: S('ding') - .1, at: [kx, 0, .3], width: 3.6, height: 4.2, tilt: 5, angle: -6 },
      { t: dr - .1, at: [port ? 1.5 : 1.4, 0, .3], width: port ? 5.6 : 8, height: 6.4, tilt: 3 },
      { t: pr + .75, at: [.7, 1.6, .5], width: port ? 4 : 5, height: 3.8, tilt: 2, push: .1 },
      { t: wa - .1, at: [W[0] - .7, 0, .8], width: port ? 5 : 7, height: 4.6, tilt: 5 },
      { t: sp - .05, at: [port ? -1.9 : -2.0, 0, .4], width: port ? 6.8 : 10, height: 6, tilt: 4 },
      { t: S('nowater') - .05, at: [0, 1.0, .3], width: 4.2, height: 4, tilt: 3, push: .12 },
    ];
  }

  // ---------------------------------------------------------------- 4: which door?
  const DX = [6.6, 10.2, 13.8], WAIT = { tumbo: [9.6, 0, -1.5], zinka: [11.8, 0, .2], klonk: [16.3, 0, -.9], gerda: [18.4, 0, -1.8] };
  function crowd(t, look, mood = 'surprised', o = {}) { const F = { tumbo: 35, zinka: 25, klonk: -30, gerda: -32 }; for (const w of ['tumbo', 'zinka', 'klonk', 'gerda']) all[w].pose(t, { pos: WAIT[w], face: F[w], look: [look[0] * (F[w] > 0 ? 1 : -1), look[1]], mood: w === 'gerda' ? 'deadpan' : mood, ...(o.all ?? {}), ...(o[w] ?? {}) }); }
  function ch4(t) {
    const ru = S('run'), d1 = S('d1'), d2 = S('d2'), th = S('this'), d3 = S('d3'), fx = S('flush'), ho = S('hooo'), legs = (sp = 26) => ({ walk: t * sp }), n = need(t, 1.2);
    let sp = null, o = {};
    const w8 = t >= S('wait') - .1;
    if (t < ru) { sp = [0, 0, .3]; o = { ...n, mood: 'scared' }; }
    else if (t < d1) { sp = [lerp(-1.5, 7.9, ramp(t, ru, d1, 'linear')), 0, -.8]; o = { face: 70, walk: t * 30, lean: 12, arms: [[24, 40], [24, 40]], mood: 'scared' }; }
    else if (t < d2) { const b = d1 + .62; sp = [8.35, 0, -2.0]; o = { ...n, face: -22, look: t < b ? [-.8, .3] : [0, 0], mood: t < b ? 'happy' : 'deadpan', squash: 1 - .25 * toon.pulse(t, b, .3) };
      room.doors[0].open(ramp(t, d1 + .1, d1 + .35, back)); const f = ramp(t, d1 + .28, b - .08, 'in'); put(mop, [6.3, 0, -4.3], [0, 0, 0]); mop.rotation.set(.62 * f, 0, -.5 * f); put(mop2, [7.2, 0, -4.4], [0, 0, 0]); mop2.rotation.set(1.42 * ramp(t, d1 + .4, d1 + .95, 'in'), 0, .55 * ramp(t, d1 + .4, d1 + .95, 'in'));
      const y = t < b ? lerp(9, 5.0, ramp(t, d1 + .3, b, "in")) : 4.8 + n.hop - .2 * toon.pulse(t, b, .3); if (t > d1 + .3) put(bucket, [8.4, y, -1.95], [PI, .4, .08], 1.25); dust.at(t, b, [8.4, 4.2, -1.6], .7); }
    else if (t < th) { const b = d2 + .35; sp = [11.95, .9 * ramp(t, b + .2, b + .6) , -1.9]; o = { ...n, face: -22, look: t < b ? [-.8, .2] : [0, .2], mood: t < b ? 'happy' : 'surprised', arms: t > b + .1 ? 'up' : n.arms }; room.doors[1].open(ramp(t, d2 + .1, d2 + .35, back));
      if (t > d2 + .1) balls.forEach((q, i) => { const s = Math.max(0, t - b - .3 * kit.rand(i, 1)), r = q.geometry.parameters.radius, vx = (kit.rand(i, 2) - .4) * 5, vz = 2.5 + 4.5 * kit.rand(i, 4), per = .75, y0 = 3.6 * kit.rand(i, 5) + r, tf = Math.sqrt(y0 / 9); let y = y0 - 9 * s * s; if (s > tf) { const u = kit.fract((s - tf) / per), nb = Math.floor((s - tf) / per); y = r + 1.5 * .5 ** nb * 4 * u * (1 - u); } const e = Math.min(s, 1.4); put(q, [10.2 + (kit.rand(i, 6) - .5) * 1.8 + vx * e * (s > 0 ? 1 : 0), Math.max(r, y), -4.4 + vz * e], [s * 5, 0, s * 4]); }); }
    else if (t < d3) { sp = [.2, 0, .6]; o = { ...n, face: 14, arms: [[10, 40], [40, 72]], look: talk('this', t) ? [.6, -.6] : [-.8, .3], mood: talk('this', t) ? 'happy' : 'sad' }; put(big, [2.6, 0, 1.3], [0, .5, 0], 1.75); }
    else if (t < d3 + .6) { const u = clamp((t - d3) / .5); sp = [lerp(7.5, 13.8, u), 0, lerp(-.6, -4.6, Math.max(0, u * 2 - 1))]; o = { face: u > .8 ? 180 : 80, walk: t * 34, lean: 14, mood: 'scared' }; room.doors[2].open(1 - ramp(t, d3 + .5, d3 + .6, 'in')); }
    else if (t >= ho) { const u = ramp(t, ho, ho + .35, back); sp = [13.8, 0, lerp(-4.4, -1.9, u)]; o = { arms: t > ho + .3 ? 'up' : undefined, mood: 'happy', hop: bounce(t, ho + .8, E('hooo') + .3, 9, .3) }; room.doors[2].open(ramp(t, ho - .05, ho + .12, back)); }
    if (sp) santa.pose(t, { ...o, pos: sp });
    if (t >= d3 && t < ho) { const k = t > fx && t < fx + 1.8 ? 1 - .4 * (t - fx) : 0, bang = toon.pulse(t, d3 + .6, .3); const g = room.doors[2].group; g.rotation.z = .025 * k * sin(t * 55) + .03 * bang; g.scale.set(1 + .05 * k * sin(t * 23), 1 - .05 * k * sin(t * 23), 1); }
    gold.at(t, ho + .1, [13.8, 2.6, -2.2]); dust.at(t, t > fx - .5 ? fx + .3 : d3 + .6, [13.8, .5, -3.4], .6);
    if (t < d2) {
      if (t < d1) { gerda.pose(t, { pos: [3.6, 0, -.6], face: t < ru ? -14 : 25, look: talk('knows', t) ? [t > S('knows') + .9 ? 0 : -.6, 0] : [.8, 0], mood: 'deadpan' }); tumbo.pose(t, { pos: [-3.3, 0, -.9], face: 20, look: [t < ru ? .5 : .9, .1], mood: t < S('ohh') - .1 ? 'happy' : 'surprised' }); klonk.pose(t, { pos: [1.6, 0, -2.2], face: 10, look: [t < ru ? -.5 : .9, 0], mood: 'surprised' }); if (t >= ru) zinka.pose(t, { pos: [-5.4, 0, .8], face: 30, look: [.8, .1], mood: 'surprised' }); }
    } else if (t >= th && t < d3) { klonk.pose(t, { pos: [4.7, 0, .7], face: -20, look: [-.7, -.3], mood: 'scared', arms: [[70, 20], [70, 20]] }); gerda.pose(t, { pos: [-2.6, 0, -.3], face: 12, look: talk('this', t) ? [.7, -.2] : [0, 0], mood: 'deadpan', arms: t > S('nope') + 1.5 ? [[8, 0], [95, 10]] : undefined }); }
    else if (w8) { const f = t > fx && t < E('flush'), out = t >= ho; crowd(t, out ? [.8, .1] : t > S('wait') + 1.0 && t < fx ? [0, 0] : [.8, .1], f ? 'scared' : out ? 'happy' : t > S('wait') + 1.0 ? 'surprised' : 'surprised', { all: { hop: f ? .06 * abs(sin(t * 40)) : 0, squash: f ? .95 : 1, arms: out && t > ho + .7 ? 'up' : undefined } }); }
    const D = (i, w = 7) => ({ width: port ? 5 : w + 1, height: 5.8, tilt: 3 });
    return [
      { t: S('knows') - .25, at: [port ? 1.9 : 1.9, 0, 0], width: port ? 6 : 9, height: 5.4, tilt: 4 },
      { t: S('knows') + .75, who: 'gerda', size: 'close', angle: -6 },
      { t: S('ohh') - .15, who: 'tumbo', size: port ? 'mid' : 'close' },
      { t: ru, at: [port ? Math.max(0, sp?.[0] ?? 0) : 3.4, 0, -1], width: port ? 6 : 14, height: 5.6, tilt: 4, push: 0 },
      { t: d1, at: [7.6, 0, -2.6], ...D(0) },
      { t: d2, at: [11.2, 0, -2.4], ...D(1) },
      { t: th - .05, at: [port ? 1.2 : 1.2, 0, .8], width: port ? 5.4 : 8, height: 5.2, tilt: 5 },
      { t: S('nope') - .1, who: 'gerda', size: 'mid', angle: 6 },
      { t: d3 - .02, at: [port ? 12.6 : 11.6, 0, -2.6], width: port ? 6 : 10, height: 5.8, tilt: 3, push: 0 },
      { t: S('wait') - .1, at: [port ? 13.6 : 13.9, 0, -1.6], width: port ? 9.4 : 13.5, height: 5.6, tilt: 5, push: .12 },
      { t: ho - .1, at: [port ? 13.8 : 13.6, 0, -2], width: port ? 6 : 10.5, height: 6, tilt: 3, push: .08 },
    ];
  }

  // ---------------------------------------------------------------- 5: next!
  function ch5(t) {
    const kn = S('knock'), li = S('line'), nx = S('next'), q = t >= li - .05, me = S('merry'); room.doors[2].open(q ? 1 : 1 - ramp(t, me - .1, me + .2));
    confetti.at(t, me + .05, [13.8, 4, -.6]);
    if (!q) {
      santa.pose(t, { pos: [13.8, 0, -1.9], arms: talk('merry', t) || t < me + 1.2 ? 'up' : 'hips', mood: t > kn ? 'surprised' : 'happy', look: t > kn ? [-.8, 0] : [0, 0], hop: bounce(t, me, E('merry'), 8, .25) });
      const lk = t > kn ? [0, 0] : [.3, -.7]; crowd(t, lk, t > kn ? 'surprised' : 'happy', { all: { arms: t < E('merry') + .1 ? 'up' : undefined, hop: bounce(t, me, E('merry') + .1, 9, .3) }, gerda: { face: -10, look: t > S('plugs') - .1 && t < kn ? [0, 0] : t > kn ? [0, 0] : [-.5, -.6], mood: t > S('plugs') - .1 && t < kn ? 'smug' : 'deadpan' }, ...(t > kn ? { tumbo: { face: -30, look: [-.7, .1] }, zinka: { face: -20, look: talk('whois', t) ? [-.6, .1] : [-.8, .1] } } : {}) });
      own.forEach((g, i) => { const k = ramp(t, me + .1 + i * .08, me + .4 + i * .08, back); if (k > 0) { g.visible = true; g.scale.setScalar(k); g.lid.position.y = 1 + (i === 3 && t > S('plugs') - .2 ? 0 : 0); } });
      if (t > S('plugs') - .15) plugs.forEach((p, i) => { p.visible = true; p.position.set(WAIT.gerda[0] + (i ? 1 : -1) * .5 * Math.cos(.17) - .06, 3.85, WAIT.gerda[2] + .34 + (i ? 1 : -1) * .08); });
    } else {
      const adv = nx + .35, G = [16.6, 0, -1.7];
      deer.forEach((d, i) => { const first = i === 0 && t > adv, x = 11.9 - i * 2.25, y = abs(sin(t * 8 + i * 1.3)) * .16; put(d, first ? [lerp(x, 13.6, ramp(t, adv, adv + .4)), y * 1.5, lerp(-.9, -3.0, ramp(t, adv, adv + .4))] : [x + (t > adv ? .5 * ramp(t, adv, adv + .5) : 0), y, -.9 - .35 * (i % 2)], [0, .18, .035 * sin(t * 8 + i)]); d.set({ look: first ? [.4, .4] : t > li + 1.2 ? [0, 0] : [.7, .1], cross: 1, bob: sin(t * 8 + i), blink: kit.fract(t * .4 + i * .37) < .05 ? 1 : 0 }); });
      gerda.pose(t, { pos: G, face: -12, look: talk('next', t) ? [-.6, .1] : [-.8, 0], mood: 'deadpan', arms: talk('next', t) ? [[120, 20], [8, 0]] : undefined });
      plugs.forEach((p, i) => { p.visible = true; p.position.set(G[0] + (i ? 1 : -1) * .5 - .07, 3.85, G[2] + .34 + (i ? 1 : -1) * .1); });
      tumbo.pose(t, { pos: [20.2, 0, -1.2], face: -25, look: [talk('all', t) ? -.4 : -.8, .1], mood: 'surprised', arms: talk('all', t) ? [[60, 30], [60, 30]] : undefined });
      zinka.pose(t, { pos: [18.4, 0, .9], face: -30, look: [-.8, .1], mood: 'surprised' });
    }
    return [
      { t: me - .2, at: [port ? 13.7 : 13.9, 0, -1.2], width: port ? 8.4 : 13, height: 6, tilt: 5, push: .06 },
      { t: S('plugs') - .15, who: 'gerda', size: 'close', push: .12 },
      { t: kn, at: [port ? 12 : 13.6, 0, -1.2], width: port ? 7.4 : 13, height: 5.6, tilt: 5 },
      { t: S('whois') - .05, who: 'zinka', size: 'mid', angle: 10 },
      { t: li - .05, at: port ? [10.6 - 5.5 * ramp(t, li + .4, E('line'), 'inOut'), 0, -1] : [6.6, 0, -1], width: port ? 7.6 : 17.5, height: 5, tilt: 6, push: .05 },
      { t: S('all') - .05, who: 'tumbo', size: port ? 'mid' : 'close', angle: -6 },
      { t: nx - .2, at: [port ? 13.9 : 13.4, 0, -1.6], width: port ? 6.6 : 11, height: 5.6, tilt: 4, push: .05 },
    ];
  }

  return { update(t) {
    const c = [S('feet') - .3, S('please') - .15, S('knows') - .25, S('merry') - .2].filter(q => t >= q).length;
    things.forEach(o => { o.visible = false; }); bursts.forEach(b => { b.visible = false; }); [soot, dust].forEach(p => p.at(t, 1e9, [0, 0, 0])); fall.flow(t, 0);
    room.doors.forEach(d => { d.open(0); d.group.rotation.z = 0; d.group.scale.setScalar(1); }); room.tree.rotation.z = 0; star.visible = c < 1; heap.forEach((h, i) => { h.visible = !(c >= 1 && i === 3); }); room.update(t);
    const list = [ch1, ch2, ch3, ch4, ch5][c](t);
    const hits = [[S('thump') + .1, 3], [S('slide') + 1.1, 2], [S('popout'), 2], [S('land'), 3], [S('d1') + .62, 1.5], [S('d3') + .6, 2.5], [S('knock'), 1.2], [S('knock') + .35, 1.2]], sh = Math.max(t > S('flush') && t < E('flush') ? 1.1 : 0, ...hits.map(([a, k]) => (t >= a && t < a + .5 ? k * (1 - (t - a) / .5) : 0)));
    return toon.frame(t, { sky: room.sky, shake: sh, camera: toon.shots(t, list) });
  } };
}
