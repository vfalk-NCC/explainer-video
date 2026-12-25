// Little Red Riding Hood, our way: the wolf only wants the cake, his disguises are terrible, and Granny is the strongest person in the forest.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T, kit } = ctx, { ramp, clamp, lerp, rand } = kit, toon = createToon(ctx, { cast: ['red', 'wolf', 'granny'] }), { red, wolf, granny } = toon.cast;
  const S = T.start, E = T.end, PI = Math.PI, sin = Math.sin, abs = Math.abs, port = ctx.orient === 'portrait', back = kit.ease.outBack, talk = (id, t) => t >= S(id) && t < E(id) + .1;
  toon.light('day', 24); const wood = toon.set('forest', { cottage: 24 }), room = toon.set('bedroom');
  const gnome = toon.prop('gnome'), hive = toon.prop('hive'), puddle = toon.prop('puddle', { r: 2.2 }), dizzy = toon.prop('dizzy'), bird = toon.prop('bird'), box1 = toon.prop('crate', { s: 1.3 }), box2 = toon.prop('crate', { s: 1.27, color: 0xc98a5a }), things = [gnome, hive, puddle, dizzy, bird, box1, box2];
  const put = (o, p, r = [0, 0, 0], s) => { o.visible = true; o.position.set(...p); o.rotation.set(...r); if (s != null) o.scale.setScalar(s); return o; }, hopping = (t, id, f = 10, h = .25) => (talk(id, t) ? abs(sin((t - S(id)) * f)) * h : 0);
  const puff = toon.poof(30, { color: 0xfff6e6, life: .8, salt: 1 }), puff2 = toon.poof(30, { color: 0xfff6e6, life: .8, salt: 2 }), puff3 = toon.poof(30, { color: 0xfff0dc, life: .8, salt: 3 }), run = toon.poof(22, { color: 0xeed2a8, life: .7, salt: 4 }), slamDust = toon.poof(34, { color: 0xffeedd, life: 1, salt: 5 }), poofs = [puff, puff2, puff3, run, slamDust];
  const mud = toon.burst(80, { colors: [0x7a5138, 0x8f6244, 0x65412d], power: 8, size: .24, life: 1.4 }), crumbs = toon.burst(80, { colors: [0xfff3e2, 0xff9fc0, 0xe4293f, 0xd9964f], power: 6, size: .2, life: 1.4, salt: 3 }), leaves = toon.burst(90, { colors: [0x57b87a, 0x7ccf77, 0x3f9f7f], power: 6, size: .3, life: 2, salt: 6 }), party = toon.burst(130, { power: 10, salt: 8 }), stars = toon.burst(50, { colors: [0xffd23f, 0xfff3c0, 0x8fe3ff], power: 7, size: .17, salt: 9 }), bursts = [mud, crumbs, leaves, party, stars];
  const magic = toon.stream('magic', { n: 40, size: .05, area: [.7, .5, .5] }), petals = toon.stream('petals', { area: [12, 1, 5] }), sparkle = toon.stream('sparks', { n: 40 }), steam = toon.stream('steam');
  const zz = (x) => wood.pz(x) + .15;                                    // middle of the path

  // ---------------------------------------------------------------- 1: the worst disguise ever
  function ch1(t) {
    const R0 = [0, 0, zz(0)], tr = S('tree'), fl = S('flower'), yo = S('you'), rp = S('ripp') - .15, WP = [3.3, 0, .3];
    const w = toon.walk(t, S('once') - .1, S('cake') + .2, [-8, 0, zz(-8)], R0, { stride: .62, end: 0 }), hook = t < S('once') - .1, look = t > S('hello') - .1 && t < tr;
    red.pose(t, { pos: hook ? [0, 0, zz(0)] : w.pos, walk: hook ? undefined : w.walk, face: hook ? -8 : w.walk ? 76 : look ? lerp(0, 60, ramp(t, S('hello') - .1, S('hello') + .3)) : t > tr ? 30 : 0, basket: true, open: 0, look: hook ? [-.7, .3] : look ? [.7 * sin((t - S('hello')) * 5), .2] : t > tr ? [.7, t > S('tail') - .1 || t > S('talk') - .1 && t < fl || t > S('teethno') - .1 && t < yo ? -.05 : .45] : [0, .1], arms: talk('tail', t) ? [[20, 0], [30, 88]] : undefined,
      mood: hook ? 'happy' : look ? 'scared' : t > S('crick') && t < S('tail') ? 'deadpan' : t > S('talk') - .1 && t < fl ? 'deadpan' : t > S('teethno') - .1 && t < yo ? 'deadpan' : t > yo && t < S('crick') ? 'surprised' : t > S('tail') - .1 ? 'smug' : t > tr ? 'surprised' : 'happy' });
    if (t < S('skip')) magic.at(t, { pos: [red.group.position.x + 1.05, 1.6, zz(0) + .3], from: S('cake') - .3, to: S('cake') + 1.2 });
    const sn = sin((t - .05) * 9.6), hid = [5.55, 0, -6.2];
    if (hook) wolf.pose(t, { pos: [3.15, 0, .1], face: -46, lean: 25 + 2 * sn, squash: .93, look: [-.35, -.6], mood: 'happy', headTilt: 5 * sn, arms: [[20, 20], [20, 20]], wag: .8 });
    else if (t < S('awoo') - .05) wolf.pose(t, { pos: [hid[0] + .35 * sin(t * 1.3), 0, hid[2]], roll: -9, face: -12, look: talk('lovecake', t) && t > S('lovecake') + .9 ? [0, 0] : [-.8, .1], mood: 'happy', wag: .8 });
    else if (t < tr - .15) wolf.pose(t, { pos: [6.8, 0, -4.4], face: -8, look: [-.5, 0], mood: t > S('hello') - .1 ? 'scared' : 'happy', wag: .8 });
    else if (t < rp) {
      const j = toon.jump(t, tr - .15, tr + .12, [6.8, 0, -4.4], WP, 1.4), wear = t < fl ? 'tree' : t < yo ? 'flower' : 'hood', seen = t > S('crick') + .4;
      wolf.pose(t, { pos: j.pos, squash: j.squash, wear, face: t < yo ? -10 : seen ? -34 : -10, look: talk('tree', t) || talk('flower', t) || talk('you', t) ? [0, .1] : talk('ohno', t) ? [.8, -.4] : t > S('talk') && t < fl ? [(t * 1.6 % 1 < .5 ? -.7 : .7), 0] : [-.6, -.3], grin: wear === 'flower' && t > fl + .55 ? ramp(t, fl + .55, fl + .8, back) : 0, eyes: wear === 'flower' ? 1.12 : 1,
        mood: t < fl ? (t < E('tree') ? 'scared' : 'deadpan') : wear === 'hood' ? (talk('ohno', t) ? 'scared' : seen ? 'smug' : 'happy') : 'happy', arms: wear === 'tree' ? [[128 + 4 * sin(t * 3), 0], [128 - 4 * sin(t * 3), 0]] : wear === 'flower' ? [[62, 0], [62, 0]] : t < S('crick') ? [[112, 10], [112, 10]] : [[38, -6], [38, -6]], wag: seen ? 1.6 : 0, tailUp: seen, hop: hopping(t, 'you', 11, .2) });
    } else { const u = ramp(t, rp + .1, rp + .85, 'in'); wolf.pose(t, { pos: [lerp(WP[0], 17, u), 0, lerp(WP[2], 1, u)], face: 86, walk: t * 26, wear: 'hood', mood: 'scared', lean: 12, arms: [[60, 60 * sin(t * 26)], [60, -60 * sin(t * 26)]], wag: 1 }); run.at(t, rp + .12, [WP[0] + 1, .3, .6], 1.3); }
    puff.at(t, tr - .12, [WP[0], 1.6, .5], 1.0); puff2.at(t, fl - .12, [WP[0], 2.2, .8], 1.2); puff3.at(t, yo - .12, [WP[0], 2.2, .8], 1.2); if (t > tr - .1 && t < fl) leaves.at(t, tr, [WP[0], 4.4, .5]);
    bird.flap(t); if (!hook && t < tr) put(bird, [-3.5 + 2.6 * (t - S('once')) * .55, 4.1 + .3 * sin(t * 3), -.6], [0, 1.2, 0]);
    return [
      { t: 0, at: [port ? 1.35 : 1.6, .35, .8], width: port ? 4.2 : 6.4, height: 3.9, tilt: 5, push: .1, range: 2.4 },
      { t: S('once') - .1, at: [port ? -1.6 : 0, 0, 0], width: port ? 7 : 14, height: 6.4, tilt: 7, push: .1, dof: .6 },
      { t: S('cake') - .1, at: [port ? .75 : .8, .35, 1.4], width: port ? 2.7 : 4.0, height: 2.5, tilt: 8, push: .1 },
      { t: S('skip') - .08, who: 'red', size: 'mid', tilt: 5 },
      { t: S('lovecake') - .1, at: [5.0, 1.0, -5.6], width: port ? 3.6 : 6, height: 4.0, tilt: 3, push: .12 },
      { t: S('awoo') - .06, who: 'wolf', size: 'mid', angle: -6, tilt: 3 },
      { t: S('hello') - .1, who: 'red', size: 'close', angle: 6 },
      { t: tr - .15, zoom: .86, at: [port ? 2.1 : 1.9, 0, .6], width: port ? 6.2 : 8.6, height: port ? 6.0 : 5.7, tilt: 5, push: .04 },
      { t: S('talk') - .08, who: 'red', size: 'close', angle: 14 },
      { t: fl - .15, at: [WP[0], 1.3, .6], width: 4.4, height: 4.1, tilt: 3, push: .1 },
      { t: S('teethno') - .08, who: 'red', size: 'close', angle: 12 },
      { t: yo - .15, zoom: .86, at: [port ? 2.2 : 2.0, 0, .6], width: port ? 5.8 : 8, height: 5.6, tilt: 5, push: .04 },
      { t: S('tail') - .08, who: 'red', size: 'mid', angle: 10 },
      { t: S('ohno') - .08, at: [WP[0], 1.2, .3], width: 4.6, height: 4.1, tilt: 3 },
      { t: rp, zoom: .86, at: [port ? 4.2 : 4.6, 0, .6], width: port ? 7 : 11, height: 5.4, tilt: 5 },
    ];
  }

  // ---------------------------------------------------------------- 2: the short cut
  function ch2(t) {
    const R0 = [0, 0, zz(0)], z1 = S('zoom1'), W0 = [3.1, 0, .2], mu = S('splash') + .4, be = S('bees') - .08, tr = S('atree') - .08, bk = S('bonk') + .35, sk = S('skip2') - .1;
    if (t < S('mud') - .06) {
      red.pose(t, { pos: R0, face: talk('togranny', t) ? 10 : 28, basket: true, look: talk('togranny', t) ? [0, .1] : [.7, .5], mood: 'happy', arms: talk('togranny', t) ? [[20, 0], [92, 20]] : undefined, hop: hopping(t, 'togranny', 9, .12) });
      const u = ramp(t, z1 + .28, z1 + .75, 'in'), wind = t > z1 && t < z1 + .28; wolf.pose(t, { pos: [lerp(W0[0], 18, u) - (wind ? .5 * ramp(t, z1, z1 + .28) : 0), 0, W0[2]], face: t > z1 ? 84 : talk('shortcut', t) ? 0 : -20, walk: t > z1 ? t * 26 : undefined, lean: wind ? -14 : t > z1 ? 14 : 0, look: talk('shortcut', t) || (talk('going', t) && t < S('going') + 1.3) ? [0, .1] : [-.6, -.7], mood: talk('shortcut', t) ? 'smug' : t < S('going') + 1.2 ? 'deadpan' : 'smug', arms: t > z1 ? [[40, 70 * sin(t * 26)], [40, -70 * sin(t * 26)]] : talk('shortcut', t) ? [[20, 0], [60, 60]] : 'hips', wag: .6 }); run.at(t, z1 + .28, [W0[0] + .6, .3, .5], 1.5);
    } else if (t < be) {
      const X = -13, Z = zz(X), a = S('mud') - .1, dn = t >= mu; put(puddle, [X, 0, Z]);
      const u = clamp((t - a) / (S('splash') - a)), j = toon.jump(t, S('splash'), mu, [X - 2.6, 0, Z], [X, 0, Z], 1.8), out = ramp(t, mu + .35, mu + .6, back);
      wolf.pose(t, { pos: t < S('splash') ? [lerp(X - 8.5, X - 2.6, u), 0, Z] : dn ? [X, -2.2 + 1.9 * out, Z] : j.pos, face: dn ? 10 : 84, walk: t < S('splash') ? t * 24 : undefined, roll: !dn && t > S('splash') ? -34 * ramp(t, S('splash'), mu) : 0, lean: t < S('splash') ? 12 : 0, mud: dn, mood: dn ? 'deadpan' : t > S('splash') ? 'scared' : 'smug', look: [0, .05], arms: t < S('splash') ? [[40, 70 * sin(t * 24)], [40, -70 * sin(t * 24)]] : dn ? undefined : 'up', wag: 0 }); mud.at(t, mu, [X, .4, Z]);
      return shots2(t);
    } else if (t < tr) {
      const X = -20, u = clamp((t - be) / (tr - be)), x = lerp(X - (port ? 5 : 6.5), X + (port ? 5 : 6.5), u); wolf.pose(t, { pos: [x, 0, .8], face: 80, walk: t * 26, lean: 12, mud: true, mood: 'scared', look: [.3, .5], arms: [[150 + 14 * sin(t * 26), 0], [150 - 14 * sin(t * 26), 0]], wag: .3 }); const hd = u; put(hive, [x + .75, 4.0 + .1 * abs(sin(t * 26)), .8], [0, 1.3, .1 * sin(t * 26)], 1.25); hive.bees(t, 1, 1.9);
    } else {
      const X = 10.5, Z = -7.7, hit = t >= bk, a = tr, u = clamp((t - a) / (bk - a)), j = toon.pulse(t, bk, .4), sink = ramp(t, bk + .35, bk + .8);
      wolf.pose(t, { pos: hit ? [lerp(X - 1.75, X - 2.4, sink), -.85 * sink, Z + .9 * sink] : [lerp(X - 8, X - 1.75, u), 0, Z], face: hit ? lerp(84, 12, sink) : 84, walk: hit ? undefined : t * 26, lean: hit ? 0 : 12, squash: 1 + .28 * j, roll: hit ? 7 * sin(t * 2.4) * sink : 0, legs: sink > .1 ? [[14, 84 * sink], [14, 84 * sink]] : undefined, mud: true, mood: hit ? 'sleepy' : 'happy', headYaw: hit ? 0 : -60 * ramp(t, bk - .7, bk - .4), look: [0, .1], arms: hit ? [[24, 20], [24, 20]] : [[40, 70 * sin(t * 26)], [40, -70 * sin(t * 26)]], wag: 0 });
      if (t > bk + .3) { put(dizzy, [X - 2.4 + .2 * sin(t * 2.4), lerp(4.7, 3.9, sink), Z + .9 * sink]); dizzy.spin(t, 1.0); } leaves.at(t, bk, [X - .5, 6.5, Z + 1]); petals.at(t, { from: bk, to: bk + 1.6, pos: [X - 1, 6, Z + 2], k: .6 });
      if (t >= sk) { const x = lerp(X - 5.8, X + 1.6, (t - sk) / (S('best') - sk)); if (t < S('best') - .06) { red.pose(t, { pos: [x, 0, zz(x) + .2], face: 66, walk: t * 9, basket: true, mood: 'happy', look: [.2, .3], hop: .18 * abs(sin(t * 9)), arms: [[30, 20], [120 + 14 * sin(t * 9), 20]] }); put(bird, [x + 1.4, 3.2 + .2 * sin(t * 5), zz(x) + .6], [0, 1.1, 0]); bird.flap(t); } }
    }
    return shots2(t);
  }
  const shots2 = (t) => [
    { t: S('going') - .3, at: [port ? 1.9 : 1.7, 0, .6], width: port ? 6 : 8.4, height: 5.5, tilt: 5 },
    { t: S('togranny') - .08, who: 'red', size: 'mid', angle: 6 },
    { t: S('shortcut') - .08, who: 'wolf', size: 'close', angle: -6 },
    { t: S('zoom1') - .02, at: [port ? 3.4 : 4.2, 0, .4], width: port ? 7 : 11, height: 5.4, tilt: 5, push: 0 },
    { t: S('mud') - .06, at: [-13 - (port ? .8 : 1.6), 0, zz(-13)], width: port ? 6.4 : 9.5, height: 5.4, tilt: 6, push: .06 },
    { t: S('bees') - .08, at: [-20, 0, .8], width: port ? 6.6 : 11, height: 6.0, tilt: 4, push: .03 },
    { t: S('atree') - .08, at: [port ? 9.2 : 9.0, 0, -7.4], width: port ? 6.6 : 10, height: 5.8, tilt: 3, push: .08 },
    { t: S('skip2') - .1, at: [port ? 8.6 : 8.4, 0, 0], width: port ? 6 : 9.5, height: 5.2, tilt: 7, push: .04, dof: .25 },
    { t: S('best') - .06, at: [8.1, 1.0, -6.6], width: 4.0, height: 4.0, tilt: 3, push: .12 },
  ];

  // ---------------------------------------------------------------- 3: what big teeth you have
  const BED = [0, -.85, -4.05], inside = (t) => t >= S('gown') - .1;
  function ch3(t) {
    const C = 24;
    if (!inside(t)) {
      const op = ramp(t, S('home') - .15, S('home') + .7), kn = t < S('knock') + .75, go = ramp(t, S('home') + .7, S('gown') - .15); wood.door.open(op);
      wolf.pose(t, { pos: [C + .1, 0, lerp(-.35, -2.6, go)], face: go > .02 || kn ? 176 : lerp(176, 330, ramp(t, S('knock') + .8, S('home') + .1)), arms: kn ? [[14, 0], [30, 96 + 16 * abs(sin((t - S('knock')) * 15))]] : [[24, 20], [24, 20]], walk: go > .02 ? t * 9 : undefined, mood: 'smug', look: [0, 0], wag: .9, scale: lerp(1, .9, go) });
      return shots3(t);
    }
    const ih = S('ihave') - .1, inBed = t >= S('comein') - .1, te = S('toeat'), up = t >= te + .55, tc = S('thecake') - .1, ch = S('chomp') + .15, ow = S('ow');
    room.door.open(t < ih ? 0 : ramp(t, ih, ih + .35, back));
    const RB = [3.0, 0, -.9], rw = toon.walk(t, S('comein') + .2, S('eyes') - .1, [7.0, 0, -4.0], RB, { stride: .62, end: -48 });
    if (t > ih - .1) red.pose(t, { pos: rw.pos, walk: rw.walk, face: t < S('comein') ? -24 : rw.walk ? -48 : talk('eyes', t) || talk('ears', t) || t > S('atail') - .1 ? -40 : -44, basket: true, look: t < S('eyes') - .1 ? [-.3, .2] : [-.35, .55], headTilt: 6, squash: talk('eek', t) ? .9 : 1, hop: t < S('comein') ? hopping(t, 'ihave', 9, .2) : 0,
      mood: t < S('eyes') - .1 ? 'happy' : talk('atail', t) ? 'deadpan' : t > S('teeth') - .1 && t < tc ? 'scared' : t > tc ? 'deadpan' : 'surprised', arms: talk('eek', t) || t > te + .5 && t < tc ? [[120, 30], [20, 0]] : undefined });
    if (!inBed) { const gw = S('gown'), sp = 360 * ramp(t, gw + .1, gw + .8); wolf.pose(t, { pos: [0, 0, 1.6], face: t < ih ? sp : 30, wear: 'gown', mood: t < ih ? 'happy' : 'surprised', look: t < ih ? [0, .1] : [.8, .1], arms: t < ih ? [[70 + 8 * sin(t * 8), 10], [70 - 8 * sin(t * 8), 10]] : [[110, 20], [110, 20]], wag: .5 }); puff.at(t, gw - .1, [0, 2, 1.9], 1.4); stars.at(t, gw, [0, 3.2, 2]); }
    else if (!up) {
      const ear = ramp(t, S('hear'), S('hear') + .35, back) * (1 - ramp(t, S('atail') - .2, S('atail'))), eye = 1 + .42 * ramp(t, S('see'), S('see') + .25, back) * (1 - ramp(t, S('ears') - .2, S('ears'))), out = ramp(t, S('atail') - .35, S('atail') - .1, back) * (1 - ramp(t, S('teeth') - .3, S('teeth'))), du = talk('dust', t), g = ramp(t, S('teeth') + .55, S('teeth') + 1.25);
      wolf.pose(t, { pos: BED, wear: 'gown', ears: ear, eyes: eye, grin: g, tailOut: out > .02 ? .98 * out + (du ? .16 * sin(t * 20) : 0) : 0, tailUp: true, tailLong: 1 + .55 * out, wag: du ? 0 : .12, mood: g > .3 ? 'smug' : talk('atail', t) ? 'scared' : 'happy', look: talk('see', t) || talk('hear', t) || talk('dust', t) ? [.25, -.1] : t > S('teeth') + .5 ? [.2, -.1] : [.7, -.3], arms: [[34, 62], [34, 62]], hop: t < S('comein') + .4 ? .3 * toon.pulse(t, S('comein') - .05, .35) : 0, lean: 6 * g });
      if (du || t > E('dust') && t < S('teeth')) slamDust.at(t, S('dust') + .5, [-2.7, 2.6, -4.0], .4);
    } else {
      const a = te + .55, b = a + .4, j = toon.jump(t, a, b, [0, .4, -3.2], [.4, 0, .1], 1.3), bite = t > ch - .35 && t < ow + .05, low = ramp(t, ch - .35, ch), hurt = t >= ow;
      const Q = hurt ? [-1.0, 0, 1.6] : [.4, 0, .1]; wolf.pose(t, { pos: t < b ? j.pos : hurt ? kit.lerp3([.4, 0, .1], Q, ramp(t, ow, ow + .3)) : Q, squash: j.squash, wear: 'gown', face: hurt ? 6 : t < tc ? 26 : 74, lean: bite ? 34 * low : 0, grin: t < tc ? 1 : bite ? .9 : hurt ? .8 : 0, sore: hurt, mood: hurt ? 'scared' : t < tc ? 'angry' : t < ch - .4 ? 'deadpan' : t > ch + .28 ? 'surprised' : 'happy', look: talk('thecake', t) && t > S('thecake') + .8 ? [0, 0] : hurt ? [0, .2] : [.4, -.6], arms: hurt ? [[18, 0], [-8, 140]] : t < tc ? [[118, 26], [118, 26]] : talk('thecake', t) ? [[10, 0], [20, 72]] : [[20, 40], [20, 40]], hop: hurt ? .5 * abs(sin((t - ow) * 9)) : 0, wag: hurt ? 0 : .6 }); crumbs.at(t, ch, [2.6, 1.8, -.4]); if (hurt) sparkle.at(t, { from: ow, to: ow + 1.2, pos: [-.4, 3.2, 2.8], k: .8 });
    }
    return shots3(t);
  }
  const shots3 = (t) => [
    { t: S('knock') - .1, at: [24 + (port ? 0 : .3), 0, -2], width: port ? 6 : 10, height: 6.2, tilt: 5, angle: 16, push: .12 },
    { t: S('gown') - .1, at: [0, 0, 1.6], width: 4.2, height: 5.0, tilt: 5, push: .06 },
    { t: S('ihave') - .1, at: [port ? 7.4 : 6.9, 0, -4.6], width: port ? 4 : 6.4, height: 4.8, tilt: 5, angle: -10 },
    { t: S('comein') - .1, at: [0, .7, -3], width: port ? 4.2 : 6.6, height: 3.9, tilt: 6, push: .1, range: 2.4 },
    { t: S('eyes') - .1, at: [port ? 1.6 : 1.4, 0, -2.4], width: port ? 5.6 : 7.6, height: 4.6, tilt: 6, push: .04, range: 3 },
    { t: S('see') - .06, at: [0, 1.6, -3.4], width: port ? 2.9 : 4, height: 2.7, tilt: 2, push: .12, angle: 5 },
    { t: S('ears') - .08, who: 'red', size: 'close', angle: -26 },
    { t: S('hear') - .06, at: [0, 1.4, -3.4], width: port ? 3.8 : 5, height: 3.5, tilt: 2, push: .06, angle: 5 },
    { t: S('atail') - .35, at: [port ? -.6 : -.2, .5, -3], width: port ? 5.8 : 8, height: 4.0, tilt: 5, push: .03, range: 3.4 },
    { t: S('dust') - .06, at: [port ? -1.5 : -1.3, .9, -3.6], width: port ? 4.6 : 5.6, height: 3.4, tilt: 3, push: .04, range: 3 },
    { t: S('teeth') - .08, who: 'red', size: 'close', angle: -26 },
    { t: S('teeth') + .5, at: [0, 1.55, -3.2], width: port ? 2.8 : 3.8, height: 2.6, tilt: 0, push: .16, angle: 5 },
    { t: S('toeat') + .5, zoom: .86, at: [.7, 0, 0], width: port ? 5.6 : 7.6, height: 6, tilt: 0, push: .05, range: 3 },
    { t: S('eek') - .06, who: 'red', size: 'close', angle: -20 },
    { t: S('thecake') - .1, at: [port ? 1.7 : 1.7, 0, -.2], width: port ? 5.2 : 7, height: 5.0, tilt: 5, push: .04, range: 3 },
    { t: S('ow') - .02, at: [-1.0, 1.0, 1.8], width: port ? 4 : 5, height: 4.6, tilt: 2, push: .06 },
  ];

  // ---------------------------------------------------------------- 4: Granny is home
  const seat = (t, o) => wolf.pose(t, { pos: [-1.0, -.7, 1.4], legs: [[16, 84], [16, 84]], wear: 'gown', face: 40, ...o });
  function ch4(t) {
    const bm = S('bam') + .05, lf = S('lift') - .05, op = S('open') - .1, pu = S('pull'), pp = pu + 1.75, gnm = S('gnome') - .1; room.door.open(t < bm ? 0 : 1.05 - .12 * Math.exp(-(t - bm) * 4) * sin((t - bm) * 22));
    const rp = [-3.6, 0, 1.4], tug = t >= pu - .3 && t < gnm;
    if (t < lf) {
      const inn = t < S('hup') - .1; slamDust.at(t, bm, [7.9, .3, -5.0], .55); sparkle.at(t, { from: bm, to: bm + .4, pos: [7.4, 4.5, -4.6] });
      granny.pose(t, { pos: inn ? [6.9, 0, -4.0] : [1.9, 0, 1.9], face: inn ? -30 : -8, bells: true, mood: 'angry', look: inn ? [-.3, .2] : [0, 0], arms: t < S('whois') ? [[56, 0], [56, 0]] : inn ? [[40, 30], [40, 30]] : undefined, squash: 1 + .1 * toon.pulse(t, bm, .3) });
      wolf.pose(t, { pos: [-1.0, 0, 1.4], wear: 'gown', face: 20, squash: .84, sore: true, mood: 'scared', look: [.5, -.3], arms: [[10, 104 + 5 * sin(t * 22)], [10, 104 - 5 * sin(t * 22)]], roll: 1.4 * sin(t * 26), ears: -.5, wag: 0 }); red.pose(t, { pos: rp, face: 40, basket: true, mood: t < S('hup') ? 'surprised' : 'happy', look: [.7, .1] });
    } else if (t < op) {
      const u = ramp(t, lf, lf + .5, back), wob = sin(t * 5) * 3; granny.pose(t, { pos: [.6, 0, 1.9], arms: [[158, 8], [158, 8]], mood: 'happy', look: [0, .1], squash: 1 - .08 * toon.pulse(t, lf, .3), hop: .12 * abs(sin(t * 7)) });
      wolf.pose(t, { pos: [.6 + 2.3 * u, lerp(0, 3.35, u) + .12 * abs(sin(t * 7)), 1.8], wear: 'gown', sore: true, roll: 90 * u + wob, mood: 'scared', look: [0, .2], eyes: 1.15, arms: [[90 + 30 * sin(t * 13), 20], [90 - 30 * sin(t * 13), 20]], legs: [[20, 40 * sin(t * 13)], [20, -40 * sin(t * 13)]], ears: -.4, wag: 0 }); red.pose(t, { pos: [-3.3, 0, 1.9], face: 14, basket: true, mood: 'smug', look: talk('gym', t) ? [0, 0] : [.8, .6] });
    } else if (t < gnm) {
      const p1 = toon.pulse(t, pu, .8), p2 = toon.pulse(t, pu + .85, .85), free = ramp(t, pp, pp + .35), k = tug ? p1 + p2 : 0; put(box1, [1.75, 0, 2.3]); put(box2, [3.12, 0, 2.38]);
      const mouthO = t > S('tweez') - .1; seat(t, { sore: t < pp, grin: mouthO ? 1 : 0, mood: 'scared', look: talk('tweez', t) ? [.6, .1] : [.5, .1], arms: t > pu - .3 ? [[70, 40], [70, 40]] : [[14, 50 + 4 * sin(t * 20)], [14, 50 - 4 * sin(t * 20)]], lean: 6 * k, ears: -.4, wag: 0, eyes: 1.1 + .15 * k });
      const fall = free * (1 - 0); granny.pose(t, { pos: [1.75 + .32 * k + .9 * fall, 1.25 + .9 * toon.pulse(t, pp, .5) - .0, 2.3], face: tug || talk('fix', t) ? -84 : -46, tweezers: true, lamp: 1, clamp: tug ? 1 : .5 + .5 * sin(t * (talk('fix', t) ? 12 : 3)), mood: tug ? (t < pp ? 'angry' : 'surprised') : 'smug', look: tug ? [0, .1] : talk('open', t) ? [-.5, .4] : [0, 0], arms: tug ? [[14, 84], [14, 84 + 40 * free]] : [[36, 0], [26, 70]], lean: tug ? -16 * k - 20 * free : 0, squash: 1 + .1 * k });
      red.pose(t, { pos: tug ? [3.15 + .3 * k + .7 * fall, 1.25, 2.3] : rp, face: tug ? -84 : 50, basket: !tug, arms: tug ? [[14, 84], [14, 84]] : undefined, lean: tug ? -16 * k - 20 * free : 0, mood: tug ? (t < pp ? 'angry' : 'surprised') : 'happy', look: [.6, .2] });
      if (t >= pp) { const u = clamp((t - pp) / .95), y = 2.3 + 5.4 * u - 7.7 * u * u; put(gnome, [lerp(.0, .9, u), Math.max(0, y), lerp(2.3, 4.2, u)], [0, 0, 0], .95); gnome.rotation.z = -6.283 * u; stars.at(t, pp, [.2, 2.6, 2.8]); }
    } else {
      const wt = S('wait') - .1, G = [.6, 0, 3.6]; put(gnome, G, [0, .1, 0], .95); if (t < wt) seat(t, { mood: talk('cookie', t) ? 'sad' : 'surprised', look: talk('cookie', t) ? [.1, -.2] : [.5, -.7], face: talk('cookie', t) ? 6 : 24, arms: [[14, 40], [14, 40]], ears: -.6, wag: 0 });
      else wolf.pose(t, { pos: [-1.0, 0, 1.2], wear: 'gown', face: 4, mood: t < S('awoo2') ? 'surprised' : 'happy', look: [0, .1], arms: t < S('awoo2') ? [[14, 0], [-8, 140]] : undefined, hop: hopping(t, 'wait', 9, .3), wag: 1.2, squash: 1 + .1 * toon.pulse(t, wt, .3) });
      granny.pose(t, { pos: [2.5, 0, 2.2], face: -20, mood: talk('gnome', t) ? 'surprised' : t > wt ? 'happy' : 'deadpan', look: t < S('cookie') ? [-.6, -.5] : [-.7, .4], arms: talk('gnome', t) ? [[60, 60], [60, 60]] : 'hips' }); red.pose(t, { pos: [-3.7, 0, 2.0], face: 30, basket: true, mood: talk('youate', t) ? 'deadpan' : t > wt ? 'happy' : 'surprised', look: [.7, .5] }); if (t > S('awoo2')) party.at(t, S('awoo2') + .62 * (E('awoo2') - S('awoo2')), [-1, 5, 1.5]);
    }
    return [
      { t: S('bam') - .1, zoom: .86, at: [port ? 7.3 : 6.8, 0, -4.4], width: port ? 4 : 6.6, height: 5.2, angle: -12, tilt: 3, push: .08 },
      { t: S('whois') - .06, who: 'granny', size: 'close', angle: -20 },
      { t: S('hurt') - .08, at: [-1, .5, 1.4], width: port ? 4 : 5.4, height: 4.0, tilt: 7, push: .08 },
      { t: S('hup') - .1, who: 'granny', size: 'mid', tilt: 3 },
      { t: lf, zoom: .86, at: [.7, 0, 1.8], width: port ? 5.6 : 8, height: 5.4, tilt: 2, push: .05, range: 3 },
      { t: S('gym') - .08, who: 'red', size: 'close', angle: 6 },
      { t: op, at: [port ? .5 : .6, 0, 1.8], width: port ? 5.2 : 7, height: 4.8, tilt: 5, push: .06, range: 2.6 },
      { t: S('tweez') - .08, at: [-.6, 1.4, 1.8], width: port ? 3 : 4, height: 2.7, tilt: 3, angle: 16, push: .1 },
      { t: S('fix') - .08, at: [1.4, 1.9, 2.4], width: port ? 3 : 4, height: 2.7, tilt: 1, angle: -22, push: .1 },
      { t: pu - .1, zoom: .86, at: [port ? 1.2 : 1.1, 0, 2.2], width: port ? 6.2 : 8, height: 5.0, tilt: 4, push: .05, range: 3 },
      { t: gnm, at: [port ? 1.5 : 1.5, 0, 3], width: port ? 3.6 : 4.6, height: 2.8, tilt: 5, push: .06, range: 2.2 },
      { t: S('youate') - .08, who: 'red', size: 'close', angle: 14 },
      { t: S('cookie') - .08, at: [-.9, .9, 1.8], width: port ? 3.2 : 4.4, height: 3.0, tilt: 4, push: .1 },
      { t: S('wait') - .08, at: [-1, 1.2, 1.2], width: port ? 4 : 5, height: 4.0, tilt: 3, push: .06 },
      { t: S('awoo2') - .06, zoom: .86, at: [port ? -.7 : -.6, 0, 1.6], width: port ? 6.4 : 9, height: 5.6, tilt: 4, push: .04, range: 3 },
    ];
  }

  // ---------------------------------------------------------------- 5: one more big thing
  function ch5(t) {
    const em = S('empty'), tu = S('tummy') - .1, ev = S('ever') - .1, G = [4.6, 0, 1.2], all = t >= ev; put(gnome, all ? [.9, 0, 4.2] : [8, 0, 2], [0, 0, 0], .95); room.door.open(.9);
    const RP = [-1.9, 0, 1.9], WP = [1.0, 0, .7], sadW = t < E('please') + .2;
    red.pose(t, { pos: RP, face: t >= em - .1 && t < S('where') - .05 ? 18 : talk('where', t) || talk('ask', t) ? 14 : t > tu ? 58 : 24, basket: true, cake: t < em - 1, open: t < em - .1 ? 0 : 0, mood: all ? 'happy' : t < em ? 'happy' : t < S('where') + .1 ? 'surprised' : t > tu ? 'smug' : 'surprised', look: t >= em - .1 && t < S('where') - .05 ? [.8, -.7] : talk('where', t) ? [0, .1] : [.7, t > tu ? 0 : .5], arms: all ? [[150, 10], [30, 0]] : undefined, hop: hopping(t, 'ofcourse', 9, .2) + (all ? .3 * abs(sin((t - ev) * 7)) : 0) });
    wolf.pose(t, { pos: WP, wear: 'gown', face: all ? 0 : t > tu ? 60 : -20, mood: all ? 'happy' : sadW ? 'sad' : t < em ? 'happy' : talk('notme', t) ? 'scared' : 'surprised', ears: sadW ? -.6 : 0, look: talk('please', t) ? [0, .3] : all ? [0, .1] : t > em && t < S('where') ? [-.8, -.8] : t > tu ? [.7, -.3] : [-.7, -.6], arms: all ? 'up' : talk('please', t) ? [[8, 96], [8, 96]] : talk('notme', t) ? [[90, 40], [90, 40]] : undefined, headTilt: talk('please', t) ? 10 : 0, wag: t > S('ofcourse') && t < em || all ? 1.4 : .2, hop: all ? .35 * abs(sin((t - ev) * 7 + 1)) : 0 });
    const op = S('oops'); granny.pose(t, { pos: all ? [3.4, 0, 1.9] : G, face: t < tu + .2 ? 150 : lerp(150, -14, ramp(t, tu + .15, tu + .5)) * (all ? .5 : 1), full: 1 + .1 * toon.pulse(t, op + .8 * (E('oops') - op), .4), mood: t < op ? 'surprised' : all ? 'happy' : 'smug', look: t < op ? [-.7, 0] : [0, 0], arms: all ? [[140, 10], [140, 10]] : [[26, 40], [26, 40]], squash: 1 + .1 * toon.pulse(t, op + .8 * (E('oops') - op), .35), hop: all ? .2 * abs(sin((t - ev) * 7 + 2)) : 0 });
    crumbs.at(t, op + .8 * (E('oops') - op), [G[0], 1.6, 2]); party.at(t, ev + .3, [.5, 5.6, 1.5]); gnome.wink(t > S('wink') + .4 && t < S('wink') + .85 ? 1 : 0);
    return [
      { t: S('ask') - .3, at: [port ? -.4 : -.4, 0, 1.2], width: port ? 5 : 7, height: 5.0, tilt: 5, push: .05, range: 2.6 },
      { t: S('please') - .08, at: [1.0, 1.5, .8], width: port ? 3.4 : 4.4, height: 3.4, tilt: 5, push: .12 },
      { t: S('ofcourse') - .08, who: 'red', size: 'mid', angle: 6 },
      { t: em - .06, at: [port ? -1.2 : -1.2, .2, 1.8], width: port ? 2.8 : 4.2, height: 2.5, tilt: 14, push: .1 },
      { t: S('where') - .06, at: [port ? -.4 : -.4, 0, 1.2], width: port ? 5 : 7, height: 5.0, tilt: 5, push: .05, range: 2.6 },
      { t: tu, who: 'red', size: 'close', angle: 18 },
      { t: tu + (S('oops') - tu) * .5, at: [G[0], 0, G[2]], width: port ? 3.2 : 5, height: 3.0, tilt: 5, push: .1 },
      { t: ev, zoom: .86, at: [port ? .8 : .9, 0, 1.6], width: port ? 7 : 9.6, height: 6.2, tilt: 5, push: .04, range: 3.4 },
      { t: S('wink') - .02, at: [.9, 0, 4.2], width: 2.0, height: 1.9, tilt: 6, push: .16 },
    ];
  }

  return { update(t) {
    const c = [S('going') - .3, S('knock') - .1, S('bam') - .1, S('ask') - .3].filter(q => t >= q).length, indoors = c > 2 || (c === 2 && inside(t));
    things.forEach(o => { o.visible = false; }); bursts.forEach(b => { b.visible = false; }); poofs.forEach(p => p.at(t, 1e9, [0, 0, 0])); [magic, petals, sparkle, steam].forEach(s => { s.visible = false; });
    wood.group.visible = !indoors; room.group.visible = indoors; if (indoors) room.update(t); wood.door.open(0);
    const list = [ch1, ch2, ch3, ch4, ch5][c](t), now = [...list].reverse().find(s => s.t <= t) ?? list[0], tgt = now.at?.[0] ?? toon.cast[[].concat(now.who)[0]].group.position.x; if (!indoors) wood.update(t, tgt);
    const hits = [[S('splash') + .4, 2.2], [S('bonk') + .35, 3], [S('toeat') + .95, 2.6], [S('chomp') + .42, 1.6], [S('bam') + .05, 3], [S('pull') + 1.75, 2], [S('tree') + .1, 1.4], [S('ow'), 1.8]], sh = Math.max(0, ...hits.map(([a, k]) => (t >= a && t < a + .45 ? k * (1 - (t - a) / .45) : 0)));
    return toon.frame(t, { sky: indoors ? room.sky : wood.sky, shake: sh, camera: toon.shots(t, list) });
  } };
}
