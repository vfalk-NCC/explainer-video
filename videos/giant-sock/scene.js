// Christmas Eve: one huge present, one giant sock. It is a bad car, a bad drum and a very bad balloon - and just big enough for four.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T, kit } = ctx, { ramp, clamp, lerp } = kit, toon = createToon(ctx), { tumbo, zinka, klonk, gerda } = toon.cast;
  const S = T.start, E = T.end, PI = Math.PI, D = PI / 180, port = ctx.orient === 'portrait', sin = Math.sin, back = kit.ease.outBack;
  const sun = toon.light('night', 24), town = toon.set('town', { winter: true, time: 'night' });
  const gift = toon.prop('gift', { w: 4.3, h: 4.6 }), small = [[-2.6, -4.2, 1.3, 0xe4556b, 0xfff3e0], [2.7, -4.0, 1.1, 0x3d8f9c, 0xffd23f], [3.9, -4.8, 1.5, 0xf2a93c, 0xe4556b]].map(([x, z, w, c, r]) => { const g = toon.prop('gift', { w, h: w * .9, color: c, ribbon: r }); g.position.set(x, 0, z); g.rotation.y = x; return g; });
  const sock = toon.prop('sock'), gsock = toon.prop('sock'), foot = toon.prop('bigfoot'), pile = toon.prop('snowpile'), toast = toon.prop('toast');
  const things = [gift, sock, gsock, foot, pile, toast];
  const confetti = toon.burst(110, { power: 9 }), snow = toon.burst(100, { colors: [0xffffff, 0xeaf3ff, 0xd3e6fa], power: 8, size: .24, life: 1.7, salt: 4 }), gold = toon.burst(120, { colors: [0xffd23f, 0xfff3c0, 0xff9fc0, 0x8fe3ff], power: 10, size: .16, life: 2.4, salt: 9 });
  const cloud = toon.poof(60, { life: 1.2 }), puff = toon.poof(26, { life: .7, salt: 5 });
  const put = (o, p, r = [0, 0, 0]) => { o.visible = true; o.position.set(...p); o.rotation.set(...r); return o; };
  const bounce = (t, a, b, f = 9, h = .3) => (t > a && t < b ? Math.abs(sin((t - a) * f)) * h : 0);
  const talk = (id, t) => t >= S(id) && t < E(id) + .1;

  // ---------------------------------------------------------------- 1: the present
  const P1 = { tumbo: [-5.2, 0, -1.0], zinka: [-2.0, 0, 1.9], klonk: [3.6, 0, .9], gerda: [5.7, 0, -.9] }, C1 = [0, 0, -1.7];
  function ch1(t) {
    const o = S('open'), h = S('hat'), opened = t >= o + .12, onHead = ramp(t, h + .08, h + .5, 'inOut'), worn = t > h + .5;
    if (!opened) { const w = t < S('robot') ? Math.max(0, sin(t * 21)) : t > S('go') ? .6 * ramp(t, S('go'), o) * sin(t * 45) : 0; put(gift, [C1[0] + .05 * w, .1 * Math.abs(w), C1[2]], [0, 0, .015 * w]); gift.scale.set(1, 1 + .03 * w, 1); gift.lid.position.set(0, 4.6, 0); gift.lid.rotation.set(0, 0, 0); }
    else if (t < o + .9) { gift.visible = true; gift.scale.set(.001, .001, .001); }
    confetti.at(t, o + .05, [0, 3, -1]); cloud.at(t, o, [0, 1.8, -1.2], 2.1);
    if (opened) { const s = toon.pulse(t, o + .15, .5), drop = toon.pulse(t, S('stare') + .2, .5);
      if (onHead <= 0) { sock.shape({ h: 4.3 * (1 + .15 * s - .08 * drop), r: 1.25 }); put(sock, C1, [0, -.45, .03 * sin(t * 2)]); }
      else { const k = onHead, q = worn ? 1 - .12 * toon.pulse(t, h + .5, .4) : 1, H = lerp(4.3, 3.7, k), Y = lerp(0, 1.75 + H * q, k) + 3.2 * sin(PI * k); sock.shape({ h: H * q, r: lerp(1.25, 1.95, k), rz: lerp(1, .97, k), foot: lerp(2.6, 2.7, k), rf: .95 }); put(sock, [lerp(0, P1.tumbo[0], k), Y, lerp(C1[2], P1.tumbo[2] + .1, k)], [0, 0, PI * k + (worn ? .04 * sin(t * 6) * (talk('dark', t) ? 1 : .3) : 0)]); } }
    const wow = t > o && t < S('stare'), flat = t >= S('stare') + .25, at = t < o ? [0, .5] : null;
    const L = (x) => (t < o ? [x, .4] : t < S('stare') + .9 ? [x, .3] : t < S('sock') ? [0, 0] : [x, .2]);
    const mood = (d) => (wow ? 'surprised' : flat ? d : 'happy');
    tumbo.pose(t, { pos: P1.tumbo, face: 14, look: L(.8), mood: t > S('tall') ? 'happy' : mood('sad'), arms: wow ? 'up' : t > S('tall') && !worn ? 'up' : t < S('drum') ? undefined : talk('drum', t) ? [[38 - 14 * sin(t * 14), 60], [38 + 14 * sin(t * 14), 60]] : undefined, squash: 1 - .1 * toon.pulse(t, h + .5, .35), hop: bounce(t, 0, S('robot'), 7, .15) });
    zinka.pose(t, { pos: P1.zinka, face: t < o ? (talk('go', t) || talk('huge', t) ? 10 : 25) : t > S('tall') ? -30 : 20, look: t > S('tall') ? [-.8, .5] : L(.7), mood: t > S('tall') ? 'deadpan' : mood('deadpan'), arms: t < S('robot') || talk('go', t) || wow ? 'up' : flat && t < S('tall') ? 'hips' : undefined, hop: bounce(t, 0, S('robot'), 10, .5) + bounce(t, S('go'), o, 10, .35) + bounce(t, o, S('stare'), 12, .6) });
    klonk.pose(t, { pos: P1.klonk, face: t > S('tall') ? -30 : -18, look: t > S('tall') ? [-.8, .3] : L(-.7), mood: t > S('tall') ? 'surprised' : mood('sad'), arms: wow ? 'up' : talk('robot', t) ? 'reach' : talk('other', t) ? 'hips' : undefined, hop: bounce(t, o, S('stare'), 10, .3) });
    gerda.pose(t, { pos: P1.gerda, face: -18, look: L(-.7), mood: 'deadpan' });
    return [
      { t: 0, at: [0, 0, 0], width: port ? 6 : 9.5, height: 5.2, tilt: 2, push: .1 },
      { t: S('robot'), who: 'klonk', size: 'mid', angle: -10 },
      { t: S('drum'), who: 'tumbo', size: port ? 'mid' : 'close', angle: 10 },
      { t: S('quiet'), who: 'gerda', size: 'close', angle: -12 },
      { t: S('go') - .2, who: 'zinka', size: 'mid', angle: 8, push: .12 },
      { t: o - .15, at: [0, 0, -1], width: port ? 6.6 : 11, height: 5.6, tilt: 2 },
      { t: S('stare') + .2, at: [port ? .6 : .2, 0, -.5], width: port ? 7.4 : 12.5, height: 5, tilt: 3 },
      { t: S('sock'), at: [-.6, 0, .3], width: port ? 4.6 : 7, height: 4.4, tilt: 3 },
      { t: S('other'), who: 'klonk', size: 'mid', angle: -8 },
      { t: S('tall'), who: 'tumbo', size: 'mid', angle: 6 },
      { t: h, at: [port ? -4.5 : -3.6, 0, -.8], width: port ? 5.2 : 8.4, height: 6.4, tilt: 2 },
    ];
  }

  // ---------------------------------------------------------------- 2: car, drum
  function car(x, dir, z, sq = 1) { sock.shape({ h: 3.9, r: .95 * sq, foot: 2.5, rf: .85 }); put(sock, [x, .95 * sq, z], [0, dir > 0 ? 0 : PI, PI / 2]); }
  function ch2(t) {
    const r1 = S('ride1'), r2 = S('ride2'), cr = S('crash'), hit = cr + .38, PX = 5.2, moving = t >= r1 && t < hit, Z = 1.7;
    let x = 1.4, dir = 1, wob = 0;
    if (t >= r1 && t < r2) { x = lerp(1.4, 19, ramp(t, r1, r2, 'in')); wob = 1; } else if (t >= r2 && t < S('pile') - .05) { x = lerp(17, -19, ramp(t, r2, E('ride2'), 'linear')); dir = -1; wob = 1.6; } else if (t >= S('pile') - .05 && t < hit) { x = lerp(-14, PX - .5, clamp((t - cr) / .38)); wob = 2; }
    const j = Math.abs(sin(t * 19)) * .12 * wob, before = t < hit, after = t >= S('isdrum') - .2;
    if (before) { car(x, dir, Z, 1 + .05 * wob * sin(t * 23)); sock.position.y += j; }
    pile.scale.setScalar(1); if (t >= S('pile') - .1 && t < S('isdrum') - .2) put(pile, [PX + 1, 0, Z - .3]);
    if (!before && !after) { sock.shape({ h: 2.6, r: 1.05 }); put(sock, [PX + 3.4, 1.0, Z + .4], [0, .4, -1.15]); }
    snow.at(t, hit, [PX + 1, 1.2, Z]); cloud.at(t, hit, [PX + .8, 1.0, Z], 1.7);
    if (moving) puff.at(t, r1 + Math.floor((t - r1) / .35) * .35, [x - dir * 4.4, .2, Z], .6);
    // drum: the sock stands in front of tumbo
    const f = S('flop'), b1 = toon.pulse(t, f + .1, .34), b2 = toon.pulse(t, f + .5, .34), b = Math.max(b1, b2);
    if (after) { sock.shape({ h: 2.5 * (1 - .4 * b), r: 1.35 * (1 + .12 * b), foot: 2.5, rf: .9 }); put(sock, [0, 0, 1.0], [0, -.35, .1 * sin((t - f) * 14) * b]); }
    // cast
    const seat = [x - dir * 2.7, 1.75 + j * 1.3, Z];
    if (before) klonk.pose(t, { pos: t < S('race') - .05 ? [2.6, 0, .6] : seat, face: dir > 0 ? 42 : -42, arms: moving ? 'up' : talk('driver', t) ? [[30, 50], [30, 50]] : [[16, 40], [16, 40]], mood: moving ? 'scared' : 'surprised', look: moving ? [dir * .8, 0] : [0, .1], lean: moving ? -10 : 0 });
    else if (!after) klonk.pose(t, { pos: [PX + 1, 3.35 + .06 * sin(t * 20) * (talk('nocar', t) ? 1 : .2), Z + .1], roll: 180, mood: 'sad', walk: talk('nocar', t) ? t * 9 : undefined });
    else klonk.pose(t, { pos: [3.7, 0, .4], face: -25, look: [-.8, t > f && t < S('nodrum') ? -.2 : .3], mood: t > S('nodrum') ? 'sad' : 'surprised' });
    const run = t >= r1 && t < hit + .02, zx = x + dir * 2.3;
    if (!run && !(t >= hit && !after)) zinka.pose(t, { pos: after ? [-3.6 + (t > S('worst') - .1 ? 1.0 : 0), 0, t > S('worst') - .1 ? 2.2 : 1.6] : [3.9, 0, Z + .1], face: after ? (t > S('worst') - .1 ? 0 : 35) : -10, arms: talk('race', t) ? 'up' : talk('worst', t) ? [[60, 10], [60, 10]] : 'hips', mood: talk('worst', t) || t > S('nodrum') ? 'angry' : t < r1 ? 'smug' : 'deadpan', hop: bounce(t, S('race'), E('race'), 9, .4) + bounce(t, S('worst'), E('worst'), 11, .25), look: after ? [t > S('worst') ? 0 : .8, .2] : [-.3, .1] });
    else if (run) zinka.pose(t, { pos: [zx, 0, Z], face: dir * 80, walk: t * 42, lean: 16, arms: [[25, -50], [25, -50]], mood: 'happy' });
    else { const q = toon.jump(t, hit, hit + .5, [PX - .5, .5, Z], [PX - 3.1, 0, Z + .8], 1.8); zinka.pose(t, { pos: q.pos, squash: q.squash, roll: 360 * (q.u < 1 ? q.u : 0), face: 30, mood: 'surprised', look: [.8, .4] }); }
    const dr = t > S('isdrum') - .2, hitA = 34 - 30 * b;
    if (dr) tumbo.pose(t, { pos: [0, 0, -1.6], face: 0, arms: t < f - .1 ? 'up' : t < S('nodrum') ? [[20, 105 - 60 * b1], [20, 105 - 60 * b2]] : undefined, mood: t < S('flop') + .7 ? 'happy' : 'sad', look: t > S('flop') + .75 && t < S('nodrum') ? [0, 0] : [0, -.7] });
    else if (t < r1) tumbo.pose(t, { pos: [-5.4, 0, -1.4], face: 20, look: [.8, -.2], mood: 'happy' }); 
    else if (t < cr + .1) tumbo.pose(t, { pos: [-5.4, 0, -1.8], face: 10, look: [clamp((x + 5) / 9, -.9, .9), -.3], mood: 'surprised' });
    gerda.pose(t, { pos: dr ? [5.9, 0, -.8] : [3.1, 0, -1.5], face: dr ? -18 : t < S('pile') ? -14 : 0, look: dr ? [-.8, -.2] : t < S('pile') ? [clamp(x / 8, -1, 1), -.3] : t < cr ? [.8, -.2] : [.8, -.4], headYaw: dr || t < r1 ? 0 : t < S('pile') ? clamp(x / 9, -1, 1) * 45 : 25, mood: 'deadpan' });
    const wide = { at: [0, 0, .5], width: port ? 7 : 13, height: 4.4 };
    return [
      { t: S('race') - .3, at: [port ? 1.2 : 1.6, 0, Z], width: port ? 7 : 8.6, height: 3.9, tilt: 4 },
      { t: S('driver'), at: [-1.0, 1.5, Z], width: 3.4, height: 3.1, tilt: 3, angle: -16 },
      { t: r1, at: [Math.min(x, 13) - .8, 0, Z], width: port ? 6.6 : 9.5, height: 4.4, tilt: 3, push: 0 },
      { t: r2, ...wide, tilt: 4, push: 0 },
      { t: S('pile') - .05, at: [port ? 1.4 : 2.4, 0, .4], width: port ? 5 : 9.5, height: 4.6, tilt: 3 },
      { t: cr, at: [PX - (port ? 0 : .4), 0, Z], width: port ? 6.6 : 11, height: 4.6, tilt: 4, push: 0 },
      { t: S('nocar') - .1, at: [PX + .6, 0, Z], width: port ? 4.8 : 7, height: 4.2, tilt: 4 },
      { t: S('isdrum') - .2, at: [0, 0, 0], width: port ? 5 : 8, height: 5.2, tilt: 4 },
      { t: S('nodrum') - .1, who: 'tumbo', size: 'close' },
      { t: S('worst') - .1, who: 'zinka', size: 'mid', push: .12 },
    ];
  }

  // ---------------------------------------------------------------- 3: balloon. Everybody hangs in a chain below the sock, `a` = klonk's feet, `phi` = swing in degrees
  const chain = (a, phi, len) => [a[0] + sin(phi * D) * len, a[1] - Math.cos(phi * D) * len, a[2]];
  function ch3(t) {
    const pf = S('puff'), li = S('lift'), up = S('uhoh') + .35, pk = S('poke') + .35, ff = S('pfft'), end = E('pfft');
    const rise = 5.55 * ramp(t, li + .05, S('zap') + .5, 'inOut'), high = 5.6 * ramp(t, up, E('uhoh') + .4, 'inOut'), u = clamp((t - ff) / (end - ff));
    let A = [0, rise + high, .4], phi = rise > .1 ? 5 * sin(t * 2.3) : 0;
    if (t >= ff) { const w = u * PI * 4.4, amp = (port ? 2.0 : 5.2) * Math.min(1, u * 4) * (1 - ramp(u, .8, 1)); A = [amp * sin(w), 11.15 - 3.2 * ramp(u, 0, .22) + 2.2 * sin(w * 1.5) * (1 - u) - 3.6 * ramp(u, .55, 1, 'in'), lerp(.4, -3, u)]; phi = 40 * sin(w + .8) + 720 * ramp(u, .5, 1, 'in'); }
    const pu = ramp(t, pf + .1, pf + 1.2, back) * (1 - .85 * ramp(t, ff, end, 'linear')), H = lerp(1.7, 4.4, clamp(pu)), on = t >= S('balloon') - .1;
    const w = t > ff ? .08 * sin(t * 60) : 0;
    sock.shape({ h: H, r: lerp(1.3, 1.65, clamp(pu)) * (1 + w), foot: lerp(2.0, 2.7, clamp(pu)), rf: lerp(.75, 1.05, clamp(pu)), puff: clamp(pu) });
    if (!on) { sock.shape({ h: 2.6, r: 1.2 }); put(sock, [-2.6, 0, .2], [0, .5, 0]); }
    else { const top = chain(A, phi, -(2.75 + H)); put(sock, top, [0, 0, PI + phi * D + .03 * sin(t * 3)]); }
    const fly = rise > .05;
    klonk.pose(t, { pos: A, roll: phi, arms: on ? 'up' : undefined, toast: undefined, mood: !on ? 'happy' : t < ff ? (t > pk ? 'surprised' : 'happy') : 'scared', look: t < S('balloon') ? [0, 0] : t > pf && t < li ? [0, .8] : t > pk && t < ff ? [0, .9] : t > S('zap') - .1 && t < S('flying') ? [0, -.8] : [0, 0], squash: t > pf && t < pf + 1.2 ? 1 + .04 * sin(t * 40) : 1 });
    // toast shoots right through the sock
    const tk = (t - pk) / .75; if (tk >= 0 && tk < 1.3) put(toast, [A[0] + 1.4 * tk, A[1] + 5.4 + 5.2 * tk - 3 * tk * tk, .6], [0, 0, -tk * 9]); if (tk >= 0) puff.at(t, pk, [A[0], A[1] + 7.3, .5], .8);
    if (t >= ff) puff.at(t, ff + Math.floor((t - ff) / .3) * .3, chain(A, phi, -7.4), .8);
    const zg = t >= li, zp = zg ? chain(A, phi, 1.75) : [2.2, 0, 1.0], grab = ramp(t, li, li + .25);
    zinka.pose(t, { pos: zg ? [lerp(2.2, zp[0], grab), Math.max(lerp(0, zp[1], grab), 0), lerp(1.0, zp[2] + .1, grab)] : zp, roll: zg ? phi * 1.1 : 0, arms: zg ? 'up' : t < pf ? 'hips' : undefined, mood: zg ? 'scared' : t < S('balloon') ? 'angry' : t < pf ? 'deadpan' : 'surprised', look: zg ? [0, t > S('hold') && t < ff ? -.8 : .2] : [-.7, .6], walk: zg && t > S('zap') ? t * 13 : undefined });
    // tumbo grabs zinka's feet and goes up as well
    const tw = toon.walk(t, S('hold') - .5, S('uhoh') - .1, [-7.5, 0, -.2], [0, 0, .2], { stride: 1.7 }), th = t >= up, tp = th ? chain(A, phi, 5.75) : tw.pos, tk2 = th ? ramp(t, up, up + .2) : 0;
    if (t >= S('hold') - .5 || t < S('zap')) tumbo.pose(t, { pos: t < S('zap') ? [-5.6, 0, -1.4] : th ? tp : tw.pos, walk: th || t < S('zap') ? undefined : tw.walk, face: th ? 0 : t < S('zap') ? 18 : tw.walk == null ? 0 : 60, roll: th ? phi * 1.1 : 0, arms: t > S('uhoh') - .1 ? 'up' : t > S('hold') - .5 ? 'reach' : undefined, mood: th ? (t < S('flying') ? 'surprised' : t < ff ? 'happy' : 'scared') : 'happy', look: th ? [0, t < S('flying') ? -.8 : 0] : [.7, .7] });
    if (t < S('flying') || (t >= S('isee') - .05 && t < S('poke'))) gerda.pose(t, { pos: [5.0, 0, -.8], face: t > S('isee') - .1 ? 0 : -18, look: t > S('isee') ? (t > S('isee') + .9 ? [0, 0] : [0, 1]) : [-.8, fly ? .8 : .1], headTilt: t > li && t < S('isee') + .9 ? 14 : 0, mood: 'deadpan' });
    return [
      { t: S('idea') - .3, who: 'klonk', size: 'mid' },
      { t: S('balloon'), at: [.4, 0, .4], width: port ? 4.2 : 6, height: 5.2, tilt: 3 },
      { t: pf, at: [0, 0, .4], width: port ? 5 : 8, height: 7.6, tilt: 0 },
      { t: S('nope'), who: 'gerda', size: 'mid', angle: -8, zoom: 1.12 },
      { t: li, at: [0, 0, .4], width: port ? 5.5 : 9, height: 9.2, tilt: -1, push: 0 },
      { t: S('zap'), at: [A[0] + .1, A[1] - 2.0, .4], width: port ? 3.2 : 5, height: 4.6, tilt: -4, push: 0 },
      { t: S('hold') - .05, at: [port ? -.6 : -1.4, high * .85, 0], width: port ? 6 : 10, height: 11.5, tilt: 0, push: 0 },
      { t: S('flying'), at: [A[0], A[1] - 5.9, .4], width: port ? 6.5 : 10, height: 13.5, tilt: 4, push: .1, headroom: false },
      { t: S('isee') - .05, who: 'gerda', size: 'close' },
      { t: S('poke'), at: [A[0], A[1] - .2, .4], width: port ? 5.2 : 8, height: 9, tilt: 2, push: 0 },
      { t: ff, at: [0, port ? 4 : 2.5, -1.5], width: port ? 9 : 17, height: 15.5, tilt: 3, push: 0, headroom: false },
    ];
  }

  // ---------------------------------------------------------------- 4 + 5: the sack for four
  const IN = { tumbo: [-.9, 0, -.8], gerda: [2.35, .1, -.4], klonk: [1.0, 1.95, 1.2], zinka: [-1.9, 1.95, 1.1] };
  function sack(t, sq = 0) { sock.shape({ sack: true, h: 2.7 * (1 - sq), r: 3.7 * (1 + .25 * sq), rz: .7, foot: 6.6, rf: 1.15 }); put(sock, [0, 0, 0], [0, -.16, 0]); }
  function inside(t, o) { // everybody in the sock; o[who] = extra pose options
    for (const [k, c] of Object.entries({ tumbo, gerda, klonk, zinka })) { const e = o[k] ?? {}, y = e.dy ?? 0; c.pose(t, { look: [0, 0], mood: 'happy', ...e, pos: [IN[k][0], IN[k][1] + y, IN[k][2]] }); } }
  function ch4(t) {
    const bu = S('bump') + .12, po = S('pops'), bm = S('boom'), wow = S('wow');
    snow.at(t, bu, [0, 2.2, 0]); cloud.at(t, bu, [0, 1.6, .2], 2.6); gold.at(t, wow, [0, 4.5, .6]);
    if (t < bu) { const y = lerp(7, 1, (t - S('bump') + .1) / .22); klonk.pose(t, { pos: [0, y, 0], roll: 150, mood: 'scared', arms: 'up' }); zinka.pose(t, { pos: [2, y + 1, .6], roll: -100, mood: 'scared', arms: 'up' }); tumbo.pose(t, { pos: [-2.4, y + 1, -.8], roll: 60, mood: 'scared', arms: 'up' }); sock.shape({ h: 3, r: 1.2 }); put(sock, [0, y + 3, -.6], [0, 0, 2]); }
    else if (t < po) {
      const sh = (k) => (t > S('brr') - .3 ? .035 * sin(t * 47 + k) : 0), dark = t > S('click') + .4, l = t < S('click') + .3 ? [0, .7] : [0, 0];
      sock.shape({ h: 1.75, r: 1.5, foot: 2.9 }); put(sock, [1.5, 0, -1.2], [0, -.3, 0]);
      tumbo.pose(t, { pos: [-3.3 + sh(0), 0, -.9], face: 10, mood: t < S('sorry') ? 'surprised' : 'sad', look: talk('sorry', t) ? [.8, -.3] : t > S('over') ? [.8, 0] : l, arms: t > S('brr') - .3 ? [[24, 55], [24, 55]] : undefined });
      klonk.pose(t, { pos: [-.4 + sh(1), 0, .9], mood: t < S('sorry') ? 'surprised' : 'sad', look: talk('sorry', t) ? [.1, -.8] : t > S('over') ? [.8, .5] : l, headTilt: talk('sorry', t) ? -10 : 0 });
      zinka.pose(t, { pos: [2.1 + sh(2), 0, 1.7], face: -12, mood: t < S('sorry') ? 'surprised' : 'sad', look: talk('sorry', t) ? [-.8, .2] : t > S('over') ? [.6, .8] : l, arms: t > S('brr') - .3 ? [[20, 60], [20, 60]] : undefined });
      gerda.pose(t, { pos: [4.7, 0, -.6], face: -16, mood: 'deadpan', look: t > S('over') + .9 ? [0, 0] : [-.8, -.4] });
    } else {
      const pop = (i) => -4.6 * (1 - ramp(t, po + .1 + i * .35, po + .38 + i * .35, back)), b = Math.max(...[.04, .33, .57].map(q => toon.pulse(t, bm + q * (E('boom') - bm), .35))), sway = .05 * sin(t * 2.4), glad = t >= wow, up = glad && t < S('best');
      sack(t, .07 * b + Math.max(0, ...[0, 1, 2, 3].map(i => .09 * toon.pulse(t, po + .15 + i * .35, .3))));
      const k = { mood: glad ? (up ? 'surprised' : 'happy') : 'happy' }, h = (q) => .12 * b + (up ? Math.abs(sin(t * 8 + q)) * .14 : 0) + sway * (q % 2 ? 1 : -1);
      inside(t, { gerda: { dy: pop(0) + h(1), mood: up ? 'surprised' : talk('warm', t) || t > S('best') ? 'smug' : 'deadpan', look: up ? [-.3, .8] : t > S('fits') && t < bm ? [-.5, -.4] : [0, 0] }, zinka: { dy: pop(1) + h(2), ...k, look: up ? [.2, .8] : talk('warm', t) ? [.7, .1] : [0, .1] }, klonk: { dy: pop(2) + h(3), ...k, look: up ? [0, .8] : talk('warm', t) ? [-.8, .1] : [0, 0] }, tumbo: { dy: pop(3) + h(4), ...k, look: up ? [.1, .8] : [0, -.1] } });
    }
    const four = { at: [port ? .2 : .6, 0, .2], width: port ? 6.6 : 9, height: 5 };
    return [
      { t: S('bump'), at: [0, 0, 0], width: port ? 6.8 : 11, height: 5.6, tilt: 4, push: 0 },
      { t: S('click'), at: [0, 0, -3], width: port ? 9 : 17, height: 9.2, tilt: 4 },
      { t: S('sorry') - .2, who: 'klonk', size: 'mid', tilt: 8, push: .1 },
      { t: S('brr') - .1, who: 'tumbo', size: port ? 'mid' : 'close' },
      { t: S('over') - .15, who: 'gerda', size: 'close', angle: -10 },
      { t: po - .1, ...four, tilt: 5 },
      { t: S('warm') - .05, at: [-.3, 2.3, 1], width: port ? 4.4 : 6, height: 2.6, tilt: 3 },
      { t: bm - .05, ...four, tilt: 4 },
      { t: wow, at: [port ? .2 : .4, 0, 0], width: port ? 8 : 12, height: 7, tilt: 2, push: .1 },
      { t: S('best') - .05, at: [port ? .4 : .3, 1.7, 1], width: port ? 4.6 : 6.4, height: 3.2, tilt: 3, push: .1 },
    ];
  }
  function ch5(t) {
    const a = S('thump2') + .1, b = S('thump2') + .75, FX = port ? -7.2 : -8.4, GX = port ? 8.2 : 9.6, drop = (t0) => 16 * (1 - ramp(t, t0 - .28, t0, 'in')), hop = Math.max(toon.pulse(t, S('thump1'), .4), toon.pulse(t, a, .4), toon.pulse(t, b, .35)), cz = t >= S('cozy');
    confetti.at(t, S('cozy') + .2, [0, 5, 1]); puff.at(t, t < b ? a : b, [t < b ? FX : GX, .2, 1.4], 1.7);
    put(foot, [FX, drop(a), -3.4], [0, .12, 0]); foot.visible = t > a - .3;
    gsock.shape({ h: 19, r: 2.2, foot: 5.4, rf: 1.5 }); put(gsock, [GX, drop(b), -4.6], [0, -PI / 2 - .2, 0]); gsock.visible = t > b - .3;
    sack(t, .08 * hop);
    const scare = t < S('gran1'), upL = (x) => (t > S('gran1') && t < S('used') - .3 ? [x, .9] : null), sn = t >= S('sniff') && !cz, eye = (x) => (sn ? (t < S('sniff') + .9 ? [0, -.9] : [0, 0]) : upL(x));
    const y = (q) => .45 * hop + (cz ? Math.abs(sin(t * 8 + q)) * .16 : .03 * sin(t * 2.4 + q));
    inside(t, { tumbo: { dy: y(0), mood: scare ? 'surprised' : sn ? 'surprised' : 'happy', look: eye(-.2) ?? (talk('used', t) ? [.6, 0] : [0, 0]), headTilt: talk('granny', t) ? 10 : 0 }, gerda: { dy: y(1), mood: sn || t > S('used') - .5 ? 'deadpan' : scare ? 'surprised' : 'deadpan', look: eye(.2) ?? [0, 0] }, klonk: { dy: y(2), mood: scare ? 'scared' : sn ? 'surprised' : 'happy', look: eye(0) ?? (scare ? [-.7, .3] : talk('used', t) ? [.7, .5] : [0, 0]) }, zinka: { dy: y(3), mood: scare ? 'scared' : sn ? 'surprised' : 'happy', look: eye(.1) ?? (scare ? [.7, .3] : talk('used', t) ? [.7, .5] : [0, 0]) } });
    const four = { at: [port ? .2 : .6, 0, .2], width: port ? 6.6 : 9, height: 5 }, wide = { at: [port ? .4 : .6, 0, -1], width: port ? 13 : 20, height: 8.4 };
    return [
      { t: S('thump1') - .3, ...four, tilt: 4 },
      { t: S('what'), at: [-.3, 2.3, 1], width: port ? 4.4 : 6, height: 2.6, tilt: 3 },
      { t: S('thump2') - .15, ...wide, tilt: 1, push: .03 },
      { t: S('granny') - .1, at: [-1.0, 1.4, 0], width: 4, height: 4, tilt: 9 },
      { t: S('gran2') - .1, ...wide, tilt: -2, push: .08 },
      { t: S('used') - .35, at: [2.3, 2.7, -.2], width: port ? 2.7 : 4.6, height: 2.6, push: .1, tilt: 2, angle: 28 },
      { t: S('sniff'), ...four, tilt: 4 },
    ];
  }

  return { update(t) {
    const c = [S('race') - .3, S('idea') - .3, S('bump'), S('thump1') - .3].filter(q => t >= q).length;
    things.forEach(o => { o.visible = false; }); [confetti, snow, gold].forEach(b => { b.visible = false; }); [cloud, puff].forEach(p => p.at(t, 1e9, [0, 0, 0]));
    town.update(t);
    // power cut: out at 'click', back with a flicker on tumbo's last BOOMP
    const c0 = S('click') + .35, on = S('wow') - .1, fl = (t > c0 - .3 && t < c0) || (t > on - .35 && t < on) ? (sin(t * 70) > 0 ? 1 : .15) : null, lit = fl ?? (t < c0 || t >= on ? 1 : 0), glow = t >= on ? 1 + .5 * (1 - ramp(t, on, on + 1.2)) : 1;
    town.lights(lit * glow); sun.dim(lerp(.42, 1, lit) * (t >= on ? 1 + .15 * (1 - ramp(t, on, on + 1)) : 1));
    const list = [ch1, ch2, ch3, ch4, ch5][c](t);
    const hits = [[S('open') + .05, 1.5], [S('crash') + .38, 2.5], [S('bump') + .12, 3], [S('thump1'), 2.5], [S('thump2') + .1, 3], [S('thump2') + .75, 3]], shake = Math.max(0, ...hits.map(([a, k]) => (t >= a && t < a + .5 ? k * (1 - (t - a) / .5) : 0)));
    return toon.frame(t, { sky: town.sky, shake, camera: toon.shots(t, list) });
  } };
}
