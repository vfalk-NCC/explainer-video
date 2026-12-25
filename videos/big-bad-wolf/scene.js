// The Three Little Pigs, our way: it is the wolf's birthday, he only wants to practice blowing out one candle - and every kind word he says sounds terrible.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T, kit } = ctx, { ramp, clamp, lerp } = kit, toon = createToon(ctx, { cast: ['wolf', 'noodle', 'twig', 'bricks'] }), { wolf, noodle, twig, bricks } = toon.cast;
  const S = T.start, E = T.end, sin = Math.sin, abs = Math.abs, D = Math.PI / 180, port = ctx.orient === 'portrait', back = kit.ease.outBack, talk = (id, t) => t >= S(id) && t < E(id) + .1, at = (id, k) => S(id) + k * (E(id) - S(id));
  toon.light('day', 24); const field = toon.set('meadow'), logs = toon.set('stickroom'), room = toon.set('brickroom');
  const cake = toon.prop('bdaycake'), duck = toon.prop('duck'), table = toon.prop('partytable'), wind = toon.prop('wind', { n: 12 }), shower = toon.prop('shower'), ketchup = toon.prop('ketchup'), star = toon.prop('star'), dizzy = toon.prop('dizzy'), balloons = [0xff6fa5, 0xffd23f, 0x6fc3d8, 0x9dd86a].map(color => toon.prop('balloon', { color })), things = [cake, duck, table, wind, shower, ketchup, star, dizzy, ...balloons];
  const put = (o, p, r = [0, 0, 0], s) => { o.visible = true; o.position.set(...p); o.rotation.set(...r); if (s != null) o.scale.setScalar(s); return o; }, hopping = (t, id, f = 10, h = .25) => (talk(id, t) ? abs(sin((t - S(id)) * f)) * h : 0);
  /** a point in front of somebody who stands at p and faces f degrees */
  const by = (p, f, [x, y, z]) => [p[0] + x * Math.cos(f * D) + z * sin(f * D), p[1] + y, p[2] - x * sin(f * D) + z * Math.cos(f * D)];
  const run = toon.poof(22, { color: 0xf3e2b8, life: .7, salt: 4 }), dust = toon.poof(34, { color: 0xffeedd, life: 1, salt: 5 }), soot = toon.poof(34, { color: 0x4a4250, life: 1.1, salt: 6 }), soot2 = toon.poof(18, { color: 0x4a4250, life: .9, salt: 7 }), poofs = [run, dust, soot, soot2];
  const strawB = toon.burst(90, { colors: [0xf2c766, 0xe6b34e, 0xf8d888], power: 8, size: .2, life: 2, salt: 2 }), foamB = toon.burst(60, { colors: [0xffffff, 0xe6f7ff], power: 6, size: .22, life: 1.4, salt: 3 }), party = toon.burst(130, { power: 10, salt: 8 }), stars = toon.burst(50, { colors: [0xffd23f, 0xfff3c0, 0x8fe3ff], power: 7, size: .17, salt: 9 }), bursts = [strawB, foamB, party, stars];
  const smoke = toon.stream('smoke'), bubbles = toon.stream('bubbles', { area: [1.2, .8, .6] }), magic = toon.stream('magic', { n: 40, size: .05, area: [.7, .5, .5] }), sparks = toon.stream('sparks', { n: 40 }), streams = [smoke, bubbles, magic, sparks];
  const huffing = (t, id) => .5 * ramp(t, S(id), S(id) + .35) + .5 * ramp(t, at(id, .6), at(id, .6) + .35, back);
  const HA = [[8, 104], [8, 104]], HAPPY = [[62, 20], [62, 20]], SCARED = (t) => [[150 + 10 * sin(t * 24), 10], [150 - 10 * sin(t * 24), 10]];

  /** house number i takes off: u = seconds since the start; it shakes, lifts and turns away over the hills */
  const lift = (h, t, u, X) => { if (u < 0) return; const w = clamp(u / .45), f = Math.max(0, u - .45); h.position.set(X + .06 * sin(t * 60) * w * (f < .1 ? 1 : 0) + 7 * f * f, .1 + 2.4 * f + 7.5 * f * f, -4.6 - 3 * f * f); h.rotation.set(0, .5 * f, .05 * sin(t * 50) * w * (f < .1 ? 1 : 0) - .75 * f * f); h.visible = f < 1.9; };

  // ---------------------------------------------------------------- 1: he blew my house away
  function ch1(t) {
    const WP = [-6.4, 0, -1.2], NP = [0, .02, -4.2], fl = S('fly0'), ag = S('again0') - .1, th = S('this') - .12, wh = S('whoosh'), nk = S('ask1') - .1, rn = S('run1') - .05, dk = S('duck') - .15;
    // the house: gone, wound back, and gone again
    let u = t < ag ? t - fl - .05 : t < th ? 2.35 * (1 - ramp(t, ag + .3, th - .1)) : t - wh - .55; if (u > 0) lift(field.straw, t, u, 0); if (u <= .4 && u > 0 && t < ag) field.straw.visible = true;
    const home = t < th || t > wh; if (home) { const ride = t > rn, x = ride ? 9 * (t - rn) ** 1.2 : 0; if (!(ride && t > dk)) noodle.pose(t, { pos: ride ? [x, 0, NP[2] + 1.6 * ramp(t, rn, rn + .4)] : NP, tub: true, lift: ride ? .28 : 0, face: ride ? 70 : t > nk && t < rn ? -14 : -4, walk: ride ? t * 24 : undefined, hop: ride ? .15 * abs(sin(t * 24)) : 0, look: talk('that', t) || talk('hey', t) ? [0, .1] : t > S('oops1') - .1 ? [-.8, .1] : t < ag && u > .5 ? [.4, .9] : [0, 0], mood: talk('that', t) ? 'deadpan' : t > S('aaah') - .2 ? 'scared' : u > .4 ? 'surprised' : 'happy', arms: talk('aaah', t) || ride ? SCARED(t) : [[60, 30], [60, 30]], squash: 1 + .1 * toon.pulse(t, S('aaah'), .3) });
      if (t < rn) { put(duck, [NP[0] - 1.35, 1.2, NP[2] + .62], [0, .3, .1 * sin(t * 3)], .62); duck.squeeze(toon.pulse(t, at('that', .9), .3)); } }
    if (t < ag) { wolf.pose(t, { pos: WP, face: 62, blow: t < fl + 1.5, party: true, mood: t < fl + 1.5 ? 'happy' : 'scared', look: [.3, .1], arms: [[24, -30], [24, -30]], lean: 8 }); wind.blow(t, -1, fl + 1.25, [-5.0, 2.9, -2.2], { len: 11 }); strawB.at(t, fl + .5, [0, 4, -3.4]); }
    else if (t >= th) {
      const pf = huffing(t, 'huff'), bl = t >= wh && t < wh + 2.0, pr = t > S('prac') - .1, c = t < nk, sg = talk('awoo', t); let P = c ? WP : [-3.7, 0, -1.4], f = t < S('prac') ? 6 : t < S('huff') - .1 ? 12 : c && t < S('oops1') - .1 ? 62 : 40; if (t > dk) { P = [-1.2, 0, -.6]; f = 34; }
      wolf.pose(t, { pos: P, face: talk('oops1', t) ? 24 : f, party: true, puff: t < S('huff') ? 0 : t < wh ? pf : pf * (1 - ramp(t, wh, wh + 1.9)), blow: bl, mood: talk('oops1', t) || (t > wh + 1.6 && t < nk) ? 'scared' : pf > 0 && t < wh ? 'smug' : 'happy', look: talk('icake', t) ? (t > at('icake', .5) ? [-.8, .2] : [-.7, -.4]) : t > dk ? [0, .05] : t > nk ? [.5, -.4] : [0, .1], lean: bl ? 10 : -10 * pf * (t < wh ? 1 : 0),
        arms: talk('this', t) && t > at('this', .7) ? 'up' : talk('icake', t) ? [[30, 0], [30, 0]] : talk('oops1', t) ? HA : talk('ask1', t) ? HAPPY : t > dk ? [[14, 0], [18, 96]] : pr && t < S('huff') ? 'hips' : bl ? [[24, -30], [24, -30]] : pf > 0 ? [[50 * pf + 14, 0], [50 * pf + 14, 0]] : undefined, wag: t > nk ? 1.2 : .8, hop: hopping(t, 'icake', 9, .22) });
      if (c) { put(cake, [WP[0] - 2.4, 0, WP[2] + .4], [0, 0, 0], .66); cake.flame(t, 1, bl ? 0 : 0); } if (talk('icake', t)) magic.at(t, { pos: [WP[0] - 2.4, 2.0, WP[2] + .8] }); party.at(t, at('this', .72), [WP[0], 5.4, WP[2]]);
      if (bl || t < wh + 2.6 && t > wh) wind.blow(t, wh, wh + 1.9, [-5.0, 2.9, -2.2], { len: 11 }); strawB.at(t, wh + 1.05, [0, 4, -3.4]);
      if (t > dk) { const h = by([-1.2, 0, -.6], 34, [.95, 2.05, 1.75]); put(duck, h, [0, .3, 0], .8); duck.squeeze(toon.pulse(t, at('duck', .95), .35)); }
      else if (t > rn) put(duck, [-1.35, Math.max(0, 1.2 - 5 * (t - rn) ** 2), -3.4], [0, .3, 0], .62); run.at(t, rn, [.6, .3, -3.2], 1.2);
    }
    return [
      { t: 0, at: [port ? -3.0 : -2.4, 0, -3], width: port ? 9.8 : 12, height: 6.4, tilt: 4, push: .06, range: 4, zoom: .88 },
      { t: S('that') - .08, at: [NP[0], .2, NP[2]], width: port ? 3.8 : 5, height: 2.9, tilt: 5, push: .12 },
      { t: ag, at: [port ? -1 : -1.6, 0, -3.6], width: port ? 8 : 12, height: 6.6, tilt: 4, push: 0, range: 4 },
      { t: th, at: [WP[0] - .9, 0, WP[2]], width: port ? 6 : 8.5, height: 5.8, tilt: 4, push: .08, range: 3 },
      { t: S('awoo') - .06, who: 'wolf', size: 'mid', tilt: 3, angle: 6 },
      { t: S('icake') - .08, at: [WP[0] - 1.2, 0, WP[2]], width: port ? 5 : 7, height: 5.0, tilt: 5, push: .08 },
      { t: S('prac') - .08, who: 'wolf', size: 'close', angle: 10 },
      { t: S('huff') - .08, at: [WP[0], .9, WP[2]], width: port ? 4.6 : 6, height: 4.6, tilt: 3, angle: 22, push: .12 },
      { t: wh, at: [WP[0] + 1.2, .8, WP[2]], width: port ? 5 : 7, height: 4.7, tilt: 3, push: .05 },
      { t: wh + .5, at: [port ? -2.9 : -2.4, 0, -3], width: port ? 9.8 : 11.6, height: 6.8, tilt: 4, push: .06, range: 4, zoom: .9 },
      { t: S('hey') - .08, at: [NP[0], .2, NP[2]], width: port ? 3.8 : 5, height: 2.9, tilt: 5, push: .1 },
      { t: S('oops1') - .08, who: 'wolf', size: 'close', angle: 14 },
      { t: nk, at: [port ? -1.9 : -1.9, 0, -2.8], width: port ? 6.2 : 8.4, height: 5.2, tilt: 5, push: .05, range: 3.2 },
      { t: S('aaah') - .08, at: [NP[0], .2, NP[2]], width: port ? 3.6 : 4.8, height: 3.1, tilt: 5, push: .12 },
      { t: rn, at: [port ? 1.0 : 1.6, 0, -2.8], width: port ? 7.4 : 11, height: 5.4, tilt: 5, push: 0, range: 4 },
      { t: dk, at: [-1.0, 0, -.6], width: port ? 4.8 : 6.6, height: 5.0, tilt: 4, push: .08 },
    ];
  }

  // ---------------------------------------------------------------- 2: very strong sticks
  const stage2 = (t) => (t >= S('hehas') - .1 && t < S('mybday') - .1) || (t >= S('nonono') - .06 && t < S('whoosh2')) ? 'logs' : 'field';
  function ch2(t) {
    const X = 24, tk = S('tok') - .1, kn = S('knock1') - .08, wh = S('whoosh2'), ga = S('goaway') - .12, rn = S('run2') - .05, WF = [18.2, 0, -1.0];
    if (stage2(t) === 'logs') {
      const wet = t >= ga; put(shower, [1.9, 0, -.6], [0, 0, 0]);
      if (wet) { bubbles.at(t, { pos: [1.9, 1.6, 0] }); foamB.at(t, ga, [1.9, 1.8, 0]); }
      const nn = t > S('nonono') - .06; twig.pose(t, { pos: wet ? [1.9, .18, -.6] : [1.0, 0, .3], shower: wet, brush: wet, mood: talk('goaway', t) ? 'angry' : 'scared', look: wet ? (nn ? [0, 0] : [-.5, .1]) : talk('monster', t) ? [0, 0] : [-.6, -.2], shiver: 1, face: wet ? -14 : -18, arms: nn ? SCARED(t) : wet ? [[14, 62], [20, 118 + 16 * sin(t * 16)]] : talk('monster', t) ? [[8, 108], [8, 108]] : undefined, hop: nn ? .2 * abs(sin(t * 14)) : 0 });
      noodle.pose(t, { pos: [-1.5, 0, .4], face: 20, mood: 'scared', look: talk('hehas', t) ? [0, .05] : [.7, .2], arms: talk('hehas', t) || nn ? SCARED(t) : [[14, 90], [14, 90]], hop: nn ? .2 * abs(sin(t * 14 + 1)) : hopping(t, 'hehas', 11, .2) });
      return shots2(t);
    }
    if (t < kn) {
      const w = toon.walk(t, S('runs') - .3, S('runs') + .75, [17, 0, -.2], [22.2, 0, .3], { stride: .5, end: 40 }), look = t > tk + .3;
      noodle.pose(t, { pos: w.pos, face: w.walk ? 86 : 40, walk: w.walk, tub: t < S('ofsticks') - .1, lift: .28, arms: talk('runs', t) ? SCARED(t) : undefined, mood: t < S('ofsticks') ? 'scared' : look ? 'surprised' : 'happy', look: look ? [.7, -.6] : [.7, .3] }); run.at(t, S('runs') + .1, [19.4, .3, .2], 1);
      twig.pose(t, { pos: [24.7, 0, -.4], face: talk('strong', t) ? 0 : look ? 50 : -24, mood: talk('strong', t) ? 'deadpan' : t < S('ofsticks') ? 'surprised' : look ? 'scared' : 'smug', look: talk('strong', t) ? [0, 0] : look ? [.6, -.7] : talk('ofsticks', t) ? [0, .1] : [-.7, 0], arms: talk('ofsticks', t) ? [[30, 0], [104 + 8 * sin(t * 9), 0]] : undefined }); field.sticks.drop(t - tk);
      return shots2(t);
    }
    field.sticks.drop(9);
    if (t < wh) {
      const k = t < S('ihaveduck') - .05, my = t > S('mybday') - .1, pf = t > S('huff2') - .1 ? huffing(t, 'huff2') : 0, P = my ? WF : [23.2, 0, -1.2], f = k ? 172 : pf > 0 ? 62 : my ? 14 : 24;
      wolf.pose(t, { pos: P, face: f, party: true, puff: pf, mood: pf > 0 ? 'smug' : 'happy', look: [0, .1], lean: -10 * pf, wag: 1.2, arms: k ? [[14, 0], [30, 96 + 16 * abs(sin((t - S('knock1')) * 15))]] : pf > 0 ? [[14 + 50 * pf, 0], [14 + 50 * pf, 0]] : my ? [[30, 0], [152, 12]] : [[14, 0], [18, 104]], hop: hopping(t, 'mybday', 9, .25) });
      if (!my) { if (!k) { put(duck, by(P, f, [.95, 2.3, 1.75]), [0, .1, 0], .8); duck.squeeze(toon.pulse(t, at('ihaveduck', .9), .35)); } } else { put(duck, [WF[0] - 1.9, 0, .4], [0, .5, 0], .8); if (pf === 0) magic.at(t, { pos: by(P, f, [.2, 5.2, .3]) }); }
      return shots2(t);
    }
    const u = (t - wh - .35) / 1.1; field.sticks.fly(clamp(u, 0, 1.7)); dust.at(t, wh + .35, [X, 1.6, -3], 1.3); const go = t > rn, x = go ? 10 * (t - rn) ** 1.3 : 0;
    if (u > 0) { put(shower, [X + 1.0, .1, -4.8]); bubbles.at(t, { from: wh, to: rn, pos: [X + 1.0, 1.8, -4.4], k: .6 }); twig.pose(t, { pos: go ? [X + 1.0 + x, 0, -3.4] : [X + 1.0, .28, -4.8], face: go ? 80 : talk('iwas', t) ? 0 : t > S('sorry') - .1 ? -50 : 0, walk: go ? t * 26 : undefined, shower: true, brush: true, shiver: go ? 1 : 0, mood: u < .8 ? 'surprised' : t < S('sorry') ? 'deadpan' : 'scared', look: t < S('sorry') ? [0, 0] : [-.7, 0], arms: go ? SCARED(t) : [[14, 62], [20, 118 + (u > .8 ? 0 : 16 * sin(t * 16))]] });
      noodle.pose(t, { pos: go ? [X - 1.4 + x * .9, 0, -2.6] : [X - 1.4, .1, -4.2], face: go ? 80 : t > S('sorry') - .1 ? -50 : 0, walk: go ? t * 26 : undefined, mood: u < .8 ? 'surprised' : t < S('sorry') ? 'deadpan' : 'scared', look: t < S('sorry') ? [.4, .1] : [-.7, 0], arms: go ? SCARED(t) : undefined }); if (go) run.at(t, rn + .05, [X, .3, -2.6], 1.4); }
    const bl = t < wh + 1.5, sr = t > S('sorry') - .1; wolf.pose(t, { pos: sr ? [20.4, 0, -1.2] : WF, face: bl ? 62 : 52, party: true, blow: bl, puff: 1 - ramp(t, wh, wh + 1.4), mood: bl ? 'happy' : 'scared', look: [.4, 0], lean: bl ? 10 : 0, arms: bl ? [[24, -30], [24, -30]] : sr && t < at('sorry', .4) ? HA : HAPPY, wag: .4 }); wind.blow(t, wh, wh + 1.4, [WF[0] + 1.4, 2.9, -2], { len: 11 }); put(duck, [WF[0] - 1.9, 0, .4], [0, .5, 0], .8);
    return shots2(t);
  }
  const shots2 = (t) => [
    { t: S('runs') - .3, at: [port ? 23.4 : 23.0, 0, 0], width: port ? 6.0 : 9, height: 5.4, tilt: 5, push: .06, range: 3 },
    { t: S('ofsticks') - .08, at: [24.7, .5, -.8], width: port ? 4.2 : 6, height: 3.6, tilt: 2, push: .08 },
    { t: S('tok') - .08, at: [port ? 24.9 : 24.6, 0, -.6], width: port ? 6 : 8, height: 6.0, tilt: 3, push: 0, range: 4 },
    { t: S('strong') - .08, who: 'twig', size: 'close' },
    { t: S('knock1') - .08, at: [23.7, 0, -1.8], width: port ? 6 : 8.4, height: 6, tilt: 4, push: .06, range: 3 },
    { t: S('ihaveduck') - .05, who: 'wolf', size: 'mid', angle: 10, tilt: 3 },
    { t: S('hehas') - .1, at: [port ? -.4 : -.2, 0, .3], width: port ? 4.8 : 6.4, height: 3.6, tilt: 4, push: .08 },
    { t: S('monster') - .06, who: 'twig', size: 'close', angle: -8 },
    { t: S('goaway') - .12, at: [1.7, 0, -.4], width: port ? 4 : 6, height: 4.4, tilt: 4, push: .08 },
    { t: S('mybday') - .1, at: [18.2, 0, -1], width: port ? 4.6 : 7, height: 5.9, tilt: 3, push: .06 },
    { t: S('huff2') - .08, at: [18.2, .9, -1], width: port ? 4.6 : 6, height: 4.6, tilt: 3, angle: 22, push: .12 },
    { t: S('nonono') - .06, at: [.2, 0, 0], width: port ? 5 : 7, height: 4.0, tilt: 4, push: .1 },
    { t: S('whoosh2'), at: [port ? 21.5 : 21.8, 0, -3], width: port ? 9.8 : 12, height: 6.6, tilt: 4, push: .04, range: 4, zoom: .92 },
    { t: S('iwas') - .3, at: [port ? 24.3 : 24.2, 0, -4.6], width: port ? 4.8 : 6.6, height: 5, tilt: 3, push: .1 },
    { t: S('sorry') - .1, at: [port ? 22.2 : 22.4, 0, -2.6], width: port ? 7 : 9.4, height: 5.4, tilt: 4, push: .04, range: 3.4 },
    { t: S('run2') - .05, at: [port ? 24.6 : 24.8, 0, -2.8], width: port ? 7.6 : 11, height: 5.2, tilt: 4, push: 0, range: 4 },
  ];

  // ---------------------------------------------------------------- 3: I want to have you for dinner
  const in3 = ['tenlocks', 'oinka', 'eatus', 'candles', 'faint'], out3 = ['locks', 'little', 'nono', 'ketchup', 'notwell', 'dinner'];
  const stage3 = (t) => { let k = 'tenlocks'; for (const id of [...in3, ...out3]) if (S(id) - .1 <= t && S(id) > S(k)) k = id; return in3.includes(k) ? 'room' : 'field'; };
  const ROW = { noodle: [-2.5, 0, 1.0], bricks: [0, 0, 1.3], twig: [2.4, 0, .9] };
  function ch3(t) {
    if (stage3(t) === 'room') {
      const te = S('oinka') - .1, sc = t > S('eatus') - .1, fa = S('faint') + .3, fall = ramp(t, fa, fa + .4, 'in'), pant = t < te; room.fire(t, .8); const ket = t > S('faint') - .1;
      noodle.pose(t, { pos: ROW.noodle, face: talk('candles', t) ? 6 : 14, mood: pant ? 'scared' : 'scared', look: talk('candles', t) || sc ? [0, .1] : [.6, 0], arms: talk('candles', t) || ket || (sc && t < S('eatus') + 1.4) ? SCARED(t) : [[14, 90], [14, 90]], squash: pant ? 1 + .05 * sin(t * 14) : 1, hop: ket && t < fa ? .2 * abs(sin(t * 13)) : 0 });
      bricks.pose(t, { pos: ROW.bricks, face: 0, mood: talk('tenlocks', t) ? 'smug' : sc ? (ket ? 'scared' : 'surprised') : 'angry', look: sc && ket && t > fa + .4 ? [.7, -.5] : [0, .1], arms: talk('tenlocks', t) ? (t > at('tenlocks', .6) ? [[20, 60], [20, 60]] : 'hips') : ket && t < fa + .4 ? SCARED(t) : 'hips' });
      twig.pose(t, { pos: [ROW.twig[0], .16 * fall, ROW.twig[2]], roll: -86 * fall, face: talk('eatus', t) ? -4 : -16, mood: fall > .9 ? 'sleepy' : 'scared', shiver: 1, look: talk('eatus', t) ? [0, .05] : [-.6, 0], arms: fall > 0 ? [[80, 0], [80, 0]] : talk('eatus', t) || ket ? SCARED(t) : [[14, 80], [14, 80]], squash: pant ? 1 + .05 * sin(t * 15 + 1) : 1, hop: hopping(t, 'eatus', 12, .25) });
      dust.at(t, S('faint') + .7, [4.3, .3, 1.2], .8); if (fall > .95) { put(dizzy, [5.2, 1.3, 1.1], [0, 0, 0], .8); dizzy.spin(t, .8); }
      return shots3(t);
    }
    const lk = S('locks'), kn = t >= S('knock2') - .06 && t < S('little') - .05, ch = t > S('chimney') - .1, ke = t > S('ketchup') - .1 && t < S('notwell') - .1; field.brick.locks(t < S('knock2') - .06 ? clamp((t - lk) / 1.35) : 1);
    if (t < S('knock2') - .06) return shots3(t);
    const P = ch ? [44.0, 0, -.9] : [47.0, 0, -.9], f = kn ? 172 : ch ? 34 : 16; wolf.pose(t, { pos: P, face: talk('notwell', t) ? 4 : f, party: true, wag: talk('notwell', t) ? 0 : 1, mood: talk('notwell', t) ? 'deadpan' : talk('nono', t) ? 'scared' : ch ? 'smug' : 'happy', look: talk('notwell', t) || talk('dinner', t) ? [0, 0] : ch ? (t > at('chimney', .4) ? [.7, .8] : [0, .1]) : [.4, 0], ears: talk('notwell', t) ? -.6 : 0,
      arms: kn ? [[14, 0], [30, 96 + 16 * abs(sin((t - S('knock2')) * 15))]] : talk('dinner', t) ? HAPPY : talk('nono', t) ? [[60 + 30 * sin(t * 14), 50], [60 - 30 * sin(t * 14), 50]] : ke ? [[24, 0], [18, 104]] : ch && t > at('chimney', .4) ? [[24, 0], [128, 20]] : undefined, hop: hopping(t, 'little', 9, .2) + hopping(t, 'ketchup', 10, .2) });
    if (ke) put(ketchup, by([P[0], P[1] + hopping(t, 'ketchup', 10, .2), P[2]], f, [.95, 2.2, 1.6]), [0, .2, .1 * sin(t * 9)], .95);
    return shots3(t);
  }
  const shots3 = (t) => [
    { t: S('tenlocks') - .3, at: [0, 0, .9], width: port ? 7.2 : 8.6, height: 4.4, tilt: 4, push: .1, range: 3 },
    { t: S('locks') - .1, at: [48, 0, -2.2], width: port ? 3.2 : 5, height: 3.5, tilt: 3, push: .14 },
    { t: S('knock2') - .06, at: [47.6, 0, -1.6], width: port ? 6.0 : 8.6, height: 6, tilt: 4, push: .06, range: 3 },
    { t: S('little') - .08, at: [47.2, 0, -1], width: port ? 5 : 7.4, height: 5.4, tilt: 3, push: .06 },
    { t: S('oinka') - .1, at: [0, 0, 1.1], width: port ? 7.4 : 8, height: 4.0, tilt: 3, push: .04, range: 3 },
    { t: S('dinner') - .1, who: 'wolf', size: 'mid', tilt: 3 },
    { t: S('eatus') - .1, at: [port ? 1.2 : .8, 0, 1.1], width: port ? 5 : 7, height: 4.0, tilt: 3, push: .12, range: 3 },
    { t: S('nono') - .1, who: 'wolf', size: 'close', angle: 12 },
    { t: S('candles') - .1, who: 'noodle', size: 'close', angle: 8 },
    { t: S('ketchup') - .1, who: 'wolf', size: 'mid', angle: 8, tilt: 3 },
    { t: S('faint') - .1, at: [port ? 1.4 : .9, 0, 1.1], width: port ? 8.6 : 9, height: 4.2, tilt: 3, push: .04, range: 3 },
    { t: S('notwell') - .1, who: 'wolf', size: 'close' },
    { t: S('chimney') - .1, at: [port ? 45.9 : 46.2, 0, -2.6], width: port ? 6.6 : 10, height: 7.4, tilt: 1, push: .04, range: 4 },
  ];

  // ---------------------------------------------------------------- 4: a bottom in the fireplace
  const HE = [0, 1.32, -4.95], SEAT = [-1.2, -.7, 1.3];
  function ch4(t) {
    const sq = S('squeeze'), hv = S('heave'), pp = hv + 1.7, ld = hv + 2.0, free = t >= pp, nb = S('nobody') - .1, db = S('duckback') - .1, wi = S('with') - .1, is = S('isaid') - .1, di = S('didyou') - .1; room.fire(t, 0);
    soot2.at(t, S('rumble') + .25, [0, .9, -4.2], .8); soot.at(t, sq + .35, [0, 1.4, -4.0], .9); if (t > sq + .1 && !free) {
      const k = ramp(t, sq + .1, sq + .5, back), tug = t > hv ? toon.pulse(t, hv, .8) + 1.3 * toon.pulse(t, hv + .85, .8) : 0, kick = talk('stuck', t) || t < sq + 1.2 || tug > 0 ? 1 : .25;
      wolf.pose(t, { pos: [0, lerp(4.6, HE[1], k) - .22 * tug, HE[2]], face: 6 * sin(t * 6) * kick, legs: [[10, 34 * sin(t * 13) * kick], [10, -34 * sin(t * 13) * kick]], arms: [[4, 0], [4, 0]], soot: true, wag: 0, squash: 1 + .1 * tug, still: true }); }
    const pull = t > S('pullsay') - .1 && t < pp, k = pull && t > hv ? toon.pulse(t, hv, .8) + 1.3 * toon.pulse(t, hv + .85, .8) : 0, tum = free ? ramp(t, pp, pp + .3) : 0, near = t < S('whatis') - .1;
    if (t < S('dont') - .1) {
      const L = [[bricks, 1.7, -3.0], [noodle, 3.2, -2.3], [twig, 4.7, -1.7]]; L.forEach(([c, x, z], i) => { const talkers = ['bottom', 'whatis', '']; const lk = pull ? [0, .1] : talkers[i] && talk(talkers[i], t) ? [0, .1] : [-.7, .3], far = [[3.0, .9], [-3.1, .8], [4.9, .2]][i];
        const P = pull || free ? [x + .3 * k + 1.0 * tum, 0, z + .15 * k] : [far[0], 0, far[1]]; c.pose(t, { pos: P, face: pull ? -106 : free ? -70 : far[0] < 0 ? 24 : talkers[i] && talk(talkers[i], t) ? -10 : -34, look: lk, mood: free ? 'surprised' : pull ? 'angry' : i === 0 && talk('bottom', t) ? 'deadpan' : near ? 'surprised' : i === 0 ? 'deadpan' : 'scared', arms: pull ? [[12, 86], [12, 86]] : free ? [[80, 30], [80, 30]] : i === 0 ? (talk('bottom', t) ? [[20, 0], [94, 10]] : 'hips') : [[14, 84], [14, 84]], lean: -14 * k - 22 * tum * (1 - ramp(t, ld, ld + .5)), squash: 1 + .08 * k, hop: t < sq + .5 && t > S('rumble') ? .1 * abs(sin(t * 20)) : 0 }); });
      if (free) { const j = toon.jump(t, pp, ld, HE, [-1.2, 0, 1.3], .6); wolf.pose(t, { pos: j.pos, squash: t > ld ? .72 + .2 * ramp(t, ld, ld + .5) : 1.1, soot: true, party: true, mood: 'surprised', arms: SCARED(t), wag: 0 }); soot.at(t, ld, [-1.2, .3, 1.4], 1.4); stars.at(t, pp, [0, 2, -3.4]); }
      return shots4(t);
    }
    const st = t < is, up = !st; const w = { soot: true, party: true, wag: di < t ? 1 : 0 };
    const give = ramp(t, db + .15, db + .55) * (1 - ramp(t, wi - .1, wi + .1)); wolf.pose(t, { ...w, pos: SEAT, legs: [[16, 84], [16, 84]], face: talk('eatyou', t) ? 26 : t > nb && t < db ? 4 : up ? 24 : 40, mood: talk('eatyou', t) ? 'surprised' : t > di ? 'happy' : 'sad', ears: t > nb && t < di ? -.7 : 0, look: talk('eatyou', t) ? [.6, 0] : t > nb && t < db ? [0, -.6] : [.6, 0], arms: give > 0 ? [[16, 40], [16, 40 + 46 * give]] : talk('isaid', t) ? [[96, 20], [96, 20]] : [[14, 44], [14, 44]] });
    const NB = [2.0, 0, 1.6], hand = db < t && t < S('duckback') + .6; if (t > db) { const g = by(SEAT, 40, [.95, 2.0, 1.75]), a = kit.lerp3(g, [1.35, .75, 2.5], ramp(t, S('duckback') + .4, S('duckback') + .7)); put(duck, a, [0, .3, 0], .8); duck.squeeze(toon.pulse(t, S('duckback') + .6, .4)); }
    const hug = t < nb; noodle.pose(t, { pos: t < db ? [4.2, 0, .3] : NB, face: talk('didyou', t) ? -6 : -36, mood: hug ? 'scared' : t > di ? 'happy' : t > S('duckback') + .5 ? 'happy' : 'surprised', look: talk('didyou', t) ? [0, .1] : [-.7, .3], arms: t > db ? [[4, 58], [4, 58]] : [[14, 84], [14, 84]], hop: hopping(t, 'didyou', 11, .3) });
    twig.pose(t, { pos: hug ? [2.7, 0, 1.4] : [5.1, 0, .9], face: talk('dont', t) ? -30 : -40, shiver: hug ? 1 : 0, mood: hug ? 'scared' : t > di ? 'happy' : 'surprised', look: [-.6, .1], arms: talk('dont', t) ? [[10, 100], [10, 100]] : [[14, 60], [14, 60]] }); bricks.pose(t, { pos: hug ? [5.2, 0, .8] : [3.7, 0, .2], face: talk('with', t) ? -24 : -36, mood: talk('with', t) ? 'surprised' : hug ? 'angry' : t > di ? 'happy' : 'deadpan', look: [-.7, .4], arms: talk('with', t) ? HAPPY : undefined });
    return shots4(t);
  }
  const shots4 = (t) => [
    { t: S('rumble') - .3, at: [0, 0, -2.4], width: port ? 7 : 9.6, height: 5.6, tilt: 4, push: .1, range: 4 },
    { t: S('whatis') - .1, who: 'noodle', size: 'close', angle: 10 },
    { t: S('bottom') - .4, at: [port ? 0 : 0, .1, -4], width: port ? 3.6 : 5, height: 3.3, tilt: 3, push: .1 },
    { t: S('bottom') + .55, who: 'bricks', size: 'close', angle: -6 },
    { t: S('stuck') - .1, at: [0, 0, -4], width: port ? 4 : 6, height: 3.8, tilt: 3, push: .08 },
    { t: S('pullsay') - .1, at: [port ? 2.1 : 2.2, 0, -3], width: port ? 7.6 : 8, height: 4.4, tilt: 4, push: .05, range: 3.4 },
    { t: S('heave') + 1.66, at: [port ? 1.4 : 1.6, 0, -.8], width: port ? 8 : 10.5, height: 5.6, tilt: 4, push: 0, range: 4 },
    { t: S('dont') - .1, at: [port ? 3.6 : 3.6, 0, 1], width: port ? 5 : 6.6, height: 3.9, tilt: 4, push: .08, range: 2.6 },
    { t: S('eatyou') - .1, at: [-1.0, .3, 1.4], width: port ? 4 : 5.6, height: 4.4, tilt: 3, push: .06 },
    { t: S('nobody') - .1, at: [-1.1, .1, 1.6], width: port ? 4 : 5.6, height: 4.3, tilt: 8, push: .16 },
    { t: S('duckback') - .1, at: [port ? .6 : .6, 0, 1.6], width: port ? 5.4 : 7.4, height: 4.6, tilt: 4, push: .06 },
    { t: S('with') - .1, at: [3.6, .2, .8], width: port ? 4 : 5.4, height: 3.2, tilt: 3, push: .08, range: 2.6 },
    { t: S('isaid') - .1, at: [-1.0, .3, 1.4], width: port ? 4.4 : 5.6, height: 4.4, tilt: 3, push: .06 },
    { t: S('didyou') - .1, at: [port ? 3.2 : 3.2, 0, 1.2], width: port ? 5 : 6.6, height: 3.9, tilt: 4, push: .1, range: 2.6 },
  ];

  // ---------------------------------------------------------------- 5: do NOT blow out the candle
  const cut5 = () => S('whoosh3') + .55, SKY = [48, 0, 0];
  function ch5(t) {
    const out = t >= cut5(), O = out ? [48, .1, -5.6] : [0, 0, 0], q = (p) => [p[0] + O[0], p[1] + O[1], p[2] + O[2]], wh = S('whoosh3'), pf = t > S('huff3') - .1 ? huffing(t, 'huff3') : 0, bl = t >= wh && t < wh + 1.9, ny = S('nextyear') - .1, big = S('nobig') - .1, pff = S('pff') + .5, cr = S('crash') + .45, dead = t > S('crick') - .1 && t < S('tryagain') - .1, sil = t > wh + 1.9 && t < S('crick') + 1.2;
    room.fire(t, .8); put(table, q([0, 0, 1.6])); put(cake, q([-1.0, 1.36, 1.6]), [0, 0, 0], .55); const lit = t < pff ? 1 : 1 - ramp(t, pff, pff + .12); cake.flame(t, lit, bl ? -1.1 : t > S('pff') + .4 && t < pff ? .5 : 0); if (t > pff) smoke.at(t, { from: pff, to: pff + 1.2, pos: q([-1.0, 3.15, 1.6]), k: .5, size: .4 });
    balloons.forEach((b, i) => { if (!out) put(b, [[-4.9, 4.2], [-4.0, 4.9], [4.6, 4.8], [5.4, 4.0]][i].concat(-.6 + .2 * i).map((v, j) => (j === 1 ? v + .15 * sin(t * 1.7 + i) : v)), [0, 0, .06 * sin(t * 1.3 + i)]); });
    const pu = t < wh ? pf : t < S('tryagain') ? pf * (1 - ramp(t, wh, wh + 1.7)) : t < big ? .8 * ramp(t, at('tryagain', .7), E('tryagain')) : .8 * (1 - ramp(t, big, big + .3)), cheer = talk('party', t), shock = t > S('notin') - .1 && t < wh, no = t > big && t < S('pff') - .1, love = t > S('youcome') - .1;
    wolf.pose(t, { pos: q([.25, 0, -.5]), face: t > cr - .1 ? 24 : pu > .05 || bl ? -24 : 0, party: true, puff: pu, blow: bl, soot: !out && false, mood: t > S('oops2') - .1 ? 'scared' : dead ? 'deadpan' : sil ? 'surprised' : no ? 'scared' : pf > 0 && t < wh ? 'smug' : 'happy', look: t > cr - .3 && t < S('oops2') - .1 ? [.8, .3] : t > S('oops2') - .1 ? [0, .05] : talk('wish', t) ? [.6, -.5] : out && t < S('ting') + 1 ? [.3, .9] : dead || t > S('pff') - .1 && t < S('whatwish') ? [0, -.7] : talk('youcome', t) ? [-.4, -.3] : [0, 0], lean: bl ? 14 : -8 * pu, wag: 1, arms: cheer ? 'up' : bl ? [[30, -30], [30, -30]] : pu > .1 ? [[14 + 40 * pu, 0], [14 + 40 * pu, 0]] : talk('youcome', t) ? [[10, 84], [10, 84]] : talk('nextyear', t) ? HAPPY : t > S('oops2') - .1 ? HA : undefined, hop: cheer ? .3 * abs(sin(t * 8)) : hopping(t, 'nextyear', 10, .2), headTilt: talk('youcome', t) ? 8 : 0 });
    const guest = (c, x, z, id, face) => c.pose(t, { pos: q([x, id === 'noodle' && t > S('pff') - .1 && t < S('whatwish') - .1 ? .75 : id === 'twig' ? .3 : .5, z]), face: no ? face * .4 : talk('youcome', t) || t > S('whatwish') - .1 && t < ny ? face * 1.3 : face, shower: false, shiver: shock ? 1 : 0, mood: shock ? 'scared' : no ? 'angry' : out && t < S('crick') - .1 ? 'surprised' : dead || talk('tryagain', t) && t < at('tryagain', .5) ? 'deadpan' : t > cr - .1 ? 'surprised' : talk('tryagain', t) ? 'scared' : 'happy', look: t > cr - .3 ? [.8, .3] : out && t < S('ting') + 1 ? [.3, .9] : dead && !talk('still', t) ? [x < 0 ? .5 : -.5, -.1] : talk('still', t) || no ? [0, .1] : [x < 0 ? .7 : -.7, .5],
      arms: cheer ? 'up' : shock || t > cr && t < cr + .6 ? SCARED(t) : no ? [[-24, 128], [-24, 128]] : id === 'bricks' && talk('wish', t) ? [[20, 0], [60, 70]] : undefined, hop: cheer ? .3 * abs(sin(t * 8 + x)) : shock ? .2 * abs(sin(t * 14 + x)) : 0, squash: id === 'noodle' ? 1 + .1 * toon.pulse(t, pff - .2, .3) : 1 });
    guest(noodle, -2.5, .1, 'noodle', 24); guest(bricks, 2.25, -.1, 'bricks', -20); guest(twig, 3.8, .2, 'twig', -26);
    if (out && t < wh + 1.0) [noodle, bricks, twig, wolf].forEach(c => { c.group.visible = false; });
    if (!out) { wind.blow(t, wh, wh + 1.9, [-.3, 3.1, .9], { len: 7 }); wind.rotation.y = Math.PI + .45; } else { const u = t - wh - .5; if (t < S('crash') - .1) lift(field.brick, t, u + .1, 48); else { const v = ramp(t, S('crash'), cr, 'in'), b = toon.pulse(t, cr, .5); field.brick.visible = true; field.brick.position.set(56.6, lerp(16, .1, v) + .7 * b, -5.2); field.brick.rotation.set(0, -.25, .16 - .05 * b); } if (t < wh + 1.95) wind.blow(t, wh, wh + 1.7, [48.6, 3.4, -4.4], { len: 9 }); }
    dust.at(t, out && t < cr - 1 ? wh + 1.0 : cr, out && t < cr - 1 ? [48, .4, -2.6] : [56.4, .4, -2.4], 1.5); party.at(t, S('party') + .1, [0, 5.6, 1.4]); stars.at(t, S('youcome') + 9e9, [0, 0, 0]);
    const tg = S('ting') + .35; if (t > S('ting') - .05 && t < S('crick') - .1) { const k = toon.pulse(t, tg, .7); field.brick.visible = t < tg; field.brick.position.set(48 + 3 * (t - S('ting')), 13.5 + 3 * (t - S('ting')), -26); field.brick.scale.setScalar(Math.max(.02, .42 * (1 - ramp(t, S('ting') - .1, tg)))); field.brick.rotation.set(0, 0, -t * 5); if (k > 0) put(star, [49.0, 14.6, -26], [0, 0, t * 5], .05 + 1.6 * k); }
    return [
      { t: S('party') - .3, at: [port ? .3 : .3, 0, .6], width: port ? 7 : 10, height: 5.8, tilt: 5, push: .08, range: 3.4 },
      { t: S('wish') - .1, at: [2.4, 1.0, .4], width: port ? 3.8 : 5.4, height: 2.8, tilt: 4, push: .08, range: 2.6 },
      { t: S('huff3') - .1, at: [0, 1.2, .2], width: port ? 4.4 : 6, height: 4.2, tilt: 2, push: .12, range: 2.6 },
      { t: S('notin') - .1, at: [3.0, .9, .4], width: port ? 4 : 5.4, height: 3.2, tilt: 3, push: .12 },
      { t: S('whoosh3') - .02, at: [.2, .9, .6], width: port ? 5 : 7, height: 4.6, tilt: 3, push: .04, range: 3 },
      { t: cut5(), at: [port ? 48.6 : 48.6, 0, -4.4], width: port ? 8.4 : 12, height: 8.4, tilt: 3, push: .02, range: 5 },
      { t: S('ting') - .05, at: [49, 11, -26], width: port ? 7 : 11, height: 7.4, tilt: -6, push: 0, dof: 0 },
      { t: S('crick') - .1, at: [port ? 48.4 : 48.5, 0, -4.8], width: port ? 7 : 10, height: 5.4, tilt: 5, push: .14, range: 3.4 },
      { t: S('still') - .1, at: [46.3, 1.1, -5], width: port ? 3.4 : 5, height: 2.8, tilt: 4, push: .08, range: 2.6 },
      { t: S('tryagain') - .1, at: [48, 1.2, -5.4], width: port ? 4.4 : 6, height: 4.2, tilt: 2, push: .1, range: 2.6 },
      { t: S('nobig') - .1, at: [port ? 48.6 : 48.7, 0, -4.8], width: port ? 7 : 9.6, height: 5.0, tilt: 4, push: .1, range: 3.4 },
      { t: S('pff') - .1, at: [46.5, 1.2, -4.6], width: port ? 3.8 : 5.4, height: 3.0, tilt: 3, push: .06, range: 2.8 },
      { t: S('whatwish') - .1, at: [46.3, 1.1, -5], width: port ? 3.6 : 5, height: 2.8, tilt: 4, push: .08, range: 2.6 },
      { t: S('youcome') - .1, at: [48, 1.4, -5.6], width: port ? 3.8 : 5.4, height: 3.8, tilt: 3, push: .16 },
      { t: ny, at: [port ? 48.5 : 48.6, 0, -4.8], width: port ? 7 : 9.6, height: 5.4, tilt: 4, push: .05, range: 3.4 },
      { t: S('crash') - .1, at: [port ? 53.0 : 52.6, 0, -4.8], width: port ? 11.5 : 14.5, height: 7, tilt: 4, push: 0, range: 6, zoom: port ? .82 : .92 },
      { t: S('oops2') - .1, at: [48, 1.4, -5.6], width: port ? 3.8 : 5.2, height: 3.8, tilt: 2, push: .08 },
    ];
  }

  return { update(t) {
    const c = [S('runs') - .3, S('tenlocks') - .3, S('rumble') - .3, S('party') - .3].filter(q => t >= q).length, where = c === 1 ? stage2(t) : c === 2 ? stage3(t) : c === 3 ? 'room' : c === 4 && t < cut5() ? 'room' : 'field';
    things.forEach(o => { o.visible = false; }); wind.rotation.y = 0; bursts.forEach(b => { b.visible = false; }); poofs.forEach(p => p.at(t, 1e9, [0, 0, 0])); streams.forEach(s => { s.visible = false; });
    field.group.visible = where === 'field'; logs.group.visible = where === 'logs'; room.group.visible = where === 'room'; field.reset(); field.update(t); if (c !== 3 && c !== 2 && c !== 4) room.fire(t, 0);
    if (c > 0) field.straw.visible = false; if (c > 1) field.sticks.visible = false;
    const list = [ch1, ch2, ch3, ch4, ch5][c](t);
    const hits = [[S('fly0') + .1, 1.4], [S('whoosh') + .5, 2.2], [S('tok') + .62, 1], [S('whoosh2') + .3, 3], [S('locks') + 1.0, 1], [S('faint') + .7, 1.6], [S('rumble') + .1, 1.6], [S('rumble') + .6, 1.6], [S('squeeze') + .4, 2], [S('heave') + 2.0, 3], [S('whoosh3') + .1, 2], [S('whoosh3') + .8, 3], [S('nobig'), 1.4], [S('crash') + .45, 3]], sh = Math.max(0, ...hits.map(([a, k]) => (t >= a && t < a + .45 ? k * (1 - (t - a) / .45) : 0)));
    return toon.frame(t, { sky: { field, logs, room }[where].sky, shake: sh, camera: toon.shots(t, list) });
  } };
}
