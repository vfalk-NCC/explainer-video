// Zinka wants to be the first one ever to see Santa. Three traps, each bigger, catch everybody but him - and then she sleeps through it.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T, kit } = ctx, { ramp, clamp, lerp } = kit, toon = createToon(ctx), { tumbo, zinka, klonk, gerda, santa } = toon.cast;
  const S = T.start, E = T.end, PI = Math.PI, sin = Math.sin, abs = Math.abs, port = ctx.orient === 'portrait', back = kit.ease.outBack, talk = (id, t) => t >= S(id) && t < E(id) + .1;
  const sun = toon.light('sunset', 26), room = toon.set('livingroom');
  const heap = [[-1.9, -3.4, 1.5, 0xe4556b, 0xfff3e0], [3.0, -3.3, 1.3, 0x7b62c4, 0xffd23f], [4.2, -3.9, 1.8, 0x3d8f9c, 0xff8fc0]].map(([x, z, w, c, r]) => { const g = toon.prop('gift', { w, h: w * .8, color: c, ribbon: r }); g.position.set(x, 0, z); g.rotation.y = x; return g; });
  const basket = toon.prop('basket'), rope = toon.cyl(.05, 1, toon.M(0xf0d3a0)), cookie = toon.prop('cookie'), snack = toon.prop('cookie'), box = toon.prop('gift', { w: 3.4, h: 2.8, color: 0x7b62c4, ribbon: 0xffd23f }), dark = toon.rbox(3.0, .1, 3.0, .04, toon.M(0x2a1c30)), net = toon.prop('lightnet'), button = toon.prop('button'), wall = toon.prop('gift', { w: 2.6, h: 1.7, color: 0xe4556b, ribbon: 0xfff3e0 }), wall2 = toon.prop('gift', { w: 2.2, h: 1.4, color: 0x2fa37c, ribbon: 0xffd23f });
  const PW = port ? 9.6 : 12.4, PH = port ? 11.4 : 9.4, PC = [port ? 1.6 : 1.0, port ? 6.1 : 5.15, 4.2], photo = toon.prop('frame', { w: PW, h: PH, t: .55 }), matt = toon.M(0x2f6f7c), card = toon.group([0, 0, 0], ...[-1, 1].flatMap(q => [toon.rbox(60, 20, .2, .05, matt, [0, q * (PH / 2 + 10.1), -.3]), toon.rbox(20, PH + 2, .16, .05, matt, [q * (PW / 2 + 10.1), 0, -.36])]));
  const mini = toon.prop('frame', { w: 1.5, h: 1.1, t: .16 }), pic = toon.rbox(1.5, 1.1, .06, .03, toon.M(0xffe3b8), [0, 0, -.03]), dots = [[-.3, 0, .3, 0x2f9e8f], [.05, -.16, .2, 0xf2643d], [.22, .1, .17, 0xff78ae], [-.12, -.24, .13, 0x7b45e8], [.55, -.12, .22, 0xd8323f]].map(([x, y, r, c]) => toon.ball(r, toon.M(c), [x, y, .03], [1, 1, .25])); mini.add(pic, ...dots);
  const root = zinka.group.parent; card.add(toon.rbox(80, .1, 60, .04, matt, [0, -(PH / 2 + .4), 29.5])); root.add(rope, dark, card);
  const things = [basket, rope, cookie, snack, box, dark, net, button, wall, wall2, photo, card, mini];
  const crumbs = toon.burst(70, { colors: [0xd9964f, 0xb9743a, 0xffffff], power: 5, size: .2, life: 1.3 }), crumbs2 = toon.burst(70, { colors: [0xd9964f, 0xb9743a, 0x6b3a24], power: 6, size: .22, life: 1.3, salt: 5 }), confetti = toon.burst(120, { power: 9, salt: 2 }), sparks = toon.burst(70, { colors: [0xffd23f, 0xfff3c0, 0x8fe3ff], power: 7, size: .15, salt: 7 }), bursts = [crumbs, crumbs2, confetti, sparks];
  const dust = toon.poof(34, { color: 0xffeedd, life: 1.0, salt: 4 }), soot = toon.poof(28, { color: 0x8a7480, life: 1.0 }), run = toon.poof(20, { color: 0xffeedd, life: .6, salt: 6 });
  const put = (o, p, r = [0, 0, 0], s) => { o.visible = true; o.position.set(...p); o.rotation.set(...r); if (s != null) o.scale.setScalar(s); return o; };
  const bounce = (t, a, b, f = 9, h = .3) => (t > a && t < b ? abs(sin((t - a) * f)) * h : 0);
  const C = [0, 0, .2];
  /** basket with its rope: y = height of the rim */
  const trap = (y, x = C[0], z = C[2], tilt = 0, line = true) => { put(basket, [x, y, z], [0, 0, tilt]); if (line) { put(rope, [x, y + 2.8 + 7, z]); rope.scale.set(1, 14, 1); } };

  // ---------------------------------------------------------------- 1: the cookie trap
  function ch1(t) {
    const hit = S('snap') + .32, lift = ramp(t, S('works') + .5, E('works')), bg = S('big') + .35, gone = t > S('dark') + .1, UP = 6.6;
    trap(t < hit ? lerp(UP, 0, ramp(t, S('snap') + .05, hit, 'in')) : t < S('works') + .5 ? .16 * abs(sin((t - hit) * 14)) * Math.exp(-(t - hit) * 5) : UP * lift);
    if (t < S('big')) put(snack, C, [0, 0, 0], .5); else { const y = t < bg ? lerp(11, 0, ramp(t, S('big'), bg, 'in')) : 0; put(cookie, [C[0], y, C[2]], [0, 0, 0], 1.65); cookie.scale.y = 1.65 * (1 - .25 * toon.pulse(t, bg, .35)); }
    dust.at(t, t < S('big') ? hit : bg, [0, .4, .4], 1.2);
    const j = toon.pulse(t, hit, .4) + toon.pulse(t, bg, .4), hiding = t > S('hide') + .7, hd = ramp(t, S('hide') + .8, S('dark'));
    zinka.pose(t, { pos: [lerp(-3.1, 4.4, hd), 0, 1.7 + .6 * sin(PI * hd)], face: hd > 0 && hd < 1 ? 80 : 14, walk: hd > 0 && hd < 1 ? t * 40 : undefined, look: talk('works', t) || talk('ever', t) || talk('hide', t) ? [0, .1] : t > S('big') - .1 && t < S('nope') ? [.8, .7] : [.8, .1], mood: t < S('works') ? 'surprised' : t > S('why') && t < S('ever') ? 'deadpan' : 'happy', arms: talk('works', t) || talk('ever', t) ? 'up' : 'hips', hop: .3 * j + bounce(t, S('works'), E('works'), 10, .18) + bounce(t, S('ever'), E('ever'), 9, .25) });
    tumbo.pose(t, { pos: [-5.9, 0, -1.3], face: 26, look: [.8, t > S('big') && t < bg ? .9 : -.1], mood: t > S('big') ? (t < bg + .3 ? 'surprised' : 'happy') : 'happy', hop: .15 * j, arms: t > bg + .4 ? [[20, 50 + 14 * sin(t * 8)], [20, 50 - 14 * sin(t * 8)]] : undefined });
    klonk.pose(t, { pos: [3.5, 0, .9], face: -14, look: talk('bigger', t) || talk('idea', t) ? [0, .1] : t > S('big') - .1 && t < bg + .2 ? [-.6, .9] : [-.7, .1], mood: t < S('works') ? 'surprised' : 'happy', arms: talk('bigger', t) ? [[70, 20], [70, 20]] : undefined, hop: .25 * j });
    gerda.pose(t, { pos: [5.9, 0, -1.0], face: -12, look: talk('why', t) ? [-.5, 0] : t > S('big') - .1 && t < bg + .2 ? [-.6, .9] : t > S('nope') ? [0, 0] : [-.8, 0], mood: 'deadpan', hop: .15 * j });
    return [
      { t: 0, at: [port ? .2 : .2, 0, .2], width: port ? 6.2 : 10, height: 5.4, tilt: 5, push: .05 },
      { t: S('works') - .02, who: 'zinka', size: 'mid', tilt: 5, push: .1 },
      { t: S('why') - .08, who: 'gerda', size: 'close', angle: -8 },
      { t: S('ever') - .08, at: [port ? -2.4 : -2.0, 0, 1], width: port ? 4 : 7, height: 4.6, tilt: 5 },
      { t: S('idea') - .1, who: 'klonk', size: 'mid', angle: -5 },
      { t: S('big') - .05, at: [port ? 0 : .2, 0, 0], width: port ? 7.4 : 13, height: 5.8, tilt: 4, push: .05 },
      { t: S('nope') - .1, at: [5.9, 0, -1], width: 3, height: port ? 6.4 : 5.6, angle: -6 },
      { t: S('hide') - .1, at: [port ? -.9 : 0, 0, .6], width: port ? 5.6 : 12, height: 5.4, tilt: 5 },
    ];
  }

  // ---------------------------------------------------------------- 2: got him!
  const lit = S('lights') + .12;
  function ch2(t) {
    const mu = S('munch'), hit = S('snap2') + .32, ag = S('again'), HX = 5.0, w = toon.walk(t, S('stomp') - .1, mu - .1, [-9, 0, -1.2], [0, 0, -1.3], { stride: 1.7, end: 0 }), eat = clamp((t - mu) / 1.5), bites = Math.floor(eat * 4) / 4;
    // hiding place on the right
    put(wall, [HX, 0, 1.0], [0, -.15, 0]); put(wall2, [HX + 2.3, 0, .6], [0, .25, 0]);
    const out = t > S('got') - .1, peek = .25 * abs(sin(t * 2.2));
    gerda.pose(t, { pos: [HX + 1.7, 0, -1.4], face: -16, look: t > S('notsanta') - .1 && t < ag ? [talk('notsanta', t) ? 0 : -.5, 0] : [-.8, .1], mood: 'deadpan' });
    klonk.pose(t, { pos: [HX + .4, .25 + peek * .4 - (t > S('notsanta') - .1 && t < ag ? 1.7 : 0), -.4], face: talk('hear', t) ? 0 : -18, look: talk('hear', t) ? [t % .8 < .4 ? -.7 : .7, .1] : [-.8, .1], mood: t < lit ? 'surprised' : 'surprised' });
    const zj = toon.jump(t, S('got') - .15, S('got') + .2, [HX - .8, 0, 2.2], [-3.4, 0, 1.7], 2.2);
    zinka.pose(t, { pos: out ? zj.pos : [HX - 1.6, 0, .8], squash: out ? zj.squash : 1, face: out ? 25 : -10, look: talk('got', t) || talk('again', t) ? [.1, .1] : [.8, .6], mood: t < lit ? 'happy' : t < ag - .1 ? (t < S('hi') ? 'surprised' : 'deadpan') : 'angry', arms: talk('got', t) ? 'up' : talk('again', t) ? [[60, 10], [60, 10]] : undefined, hop: bounce(t, S('got') + .3, E('got') + .2, 11, .5) + bounce(t, ag, E('again'), 11, .25) });
    const on = t >= hit, push = ramp(t, lit + .15, lit + .5, back), k = 1.65 * (1 - .8 * bites);
    if (eat < 1 && !on) { put(cookie, [C[0], 0, C[2] + .5], [0, 0, .06 * sin(t * 30) * (t > mu ? 1 : 0)], k); }
    crumbs.at(t, mu + .05 + .4 * Math.floor(Math.max(0, t - mu) / .4) * (t > mu ? 1 : 0), [0, 2, 1]); if (t > mu + .8) crumbs2.at(t, mu + .8, [0, 2, 1]);
    tumbo.pose(t, { pos: [w.pos[0], 0, w.pos[2]], walk: w.walk, face: w.walk ? 80 : 0, mood: t < lit + .3 ? 'happy' : t < S('hi') ? 'surprised' : 'happy', arms: t > mu - .1 && t < hit ? [[14, 80 + 12 * sin(t * 16)], [14, 80 - 12 * sin(t * 16)]] : on && push > .1 ? [[158, 6], [158, 6]] : undefined, look: t < mu ? [.8, .1] : on ? [0, .1] : [0, -.3], squash: 1 - .18 * toon.pulse(t, hit, .35), hop: t > S('got') && t < lit ? .12 * abs(sin(t * 12)) : 0 });
    if (t < hit) trap(t < S('snap2') ? 9.5 : lerp(9.5, 2.0, ramp(t, S('snap2') + .05, hit, 'in')), 0, -1.2); else trap(lerp(1.9, 4.55, push) + (t < lit ? .12 * abs(sin(t * 12)) : 0), 0, -1.2, .05 * sin(t * (t < lit ? 20 : 3)), t < hit + .5);
    dust.at(t, hit, [0, 2.4, 0], 1.4);
    return [
      { t: S('stomp') - .15, at: port ? [Math.min(w.pos[0] + .8, 0), 0, -1] : [-2.2, 0, -.6], width: port ? 5 : 9, height: port ? 3.4 : 2.7, tilt: 3, push: 0, headroom: false },
      { t: S('hear') - .1, at: [HX - .2, .8, .6], width: port ? 4.4 : 6.4, height: 3.8, tilt: 4, angle: -8, push: .1 },
      { t: mu - .1, at: [0, 0, 0], width: port ? 5 : 8, height: 5.6, tilt: 3 },
      { t: S('got') - .05, at: [port ? -1.3 : -1.0, 0, 0], width: port ? 6 : 9.5, height: 6.2, tilt: 4 },
      { t: S('hi') - .1, at: [0, 1.4, -1.2], width: 5, height: 5.4, tilt: 3, push: .1 },
      { t: S('notsanta') - .1, who: 'gerda', size: 'close', angle: -8 },
      { t: ag - .1, who: 'zinka', size: 'mid', push: .12 },
    ];
  }

  // ---------------------------------------------------------------- 3: a better trap
  const IN = { tumbo: [-1.0, -.1, -.9], gerda: [1.9, .8, -.9], klonk: [1.15, .75, 1.25], zinka: [-1.35, 1.0, 1.75] }, CY = 2.45, R = 3.75, HANG = 3.1;
  /** everybody tangled up in the net, whose middle is at [x, y + CY, z] */
  function bundle(t, y, o = {}, k = 1) {
    const sx = .22 * sin(t * 1.7); for (const [w, c] of Object.entries({ tumbo, gerda, klonk, zinka })) { const e = o[w] ?? {}, p = IN[w]; c.pose(t, { look: [0, 0], mood: 'happy', roll: 3 * sin(t * 1.7 + 1) + { tumbo: 0, gerda: -5, klonk: -7, zinka: 6 }[w], ...(o.all ?? {}), ...e, pos: [p[0] + sx, y + p[1] + (e.dy ?? 0), p[2] + .3] }); }
    put(net, [sx, y + CY, .2], [0, .2 + .05 * sin(t), .02 * sin(t * 1.7)]); net.scale.set(R * (1 + .06 * (1 - k)), R * k, R * .92); net.glow(t, 1);
  }
  function ch3(t) {
    const ch = S('chomp'), sl = ch + .75, mo = S('more'), zi = S('zips'), wh = S('whoosh'), B = [1.2, 0, -.2], web = t >= mo - .1;
    if (t >= wh) {
      button.visible = true; put(button, [4.9, 0, 1.6]); button.press(1 - ramp(t, wh + .3, wh + .5));
      const u = ramp(t, wh + .12, wh + .75, back), y = HANG * u + .5 * sin((t - wh) * 9) * Math.exp(-(t - wh) * 2.2) * (t > wh + .7 ? 1 : 0); bundle(t, y, { all: { mood: 'surprised', arms: 'up', look: [0, .1] }, gerda: { mood: 'deadpan', arms: undefined } }, clamp(.05 + u)); sparks.at(t, wh + .15, [0, 3, 1]); dust.at(t, wh + .12, [0, .5, .5], 1.6);
    } else if (web) {
      const g = ramp(t, zi, E('zips')), gl = t > S('zap') + 1.0 ? 1 : .15, a = (t - zi) * 9, racing = t >= zi && t < E('zips') - .05;
      if (g > 0) { put(net, [0, .11, .5]); net.scale.set(4.9 * g, .02, 3.1 * g); net.glow(t, gl * 1.4); } if (t > S('zap') + 1.0) sparks.at(t, S('zap') + 1.0, [-2.8, 2, 2]);
      put(button, [3.1, 0, 2.0]); button.press(0);
      zinka.pose(t, { pos: racing ? [4.4 * Math.cos(a), 0, .4 + 2.5 * sin(a)] : [t < zi ? -1.9 : -2.8, 0, t < zi ? 2.2 : 1.9], face: racing ? -a * 180 / PI + (0) : 0, walk: racing ? t * 44 : undefined, mood: 'happy', arms: talk('more', t) ? 'up' : t > S('red') ? 'hips' : undefined, look: t > S('red') ? [.8, .2] : [0, .1], hop: bounce(t, mo, E('more'), 10, .4) }); if (racing) run.at(t, zi + Math.floor((t - zi) / .22) * .22, [4.4 * Math.cos(a), .2, .4 + 2.5 * sin(a)], .5);
      const tp = t > S('red') + 1.2; tumbo.pose(t, { pos: t < S('red') ? [-4.6, 0, -1.6] : [2.5, 0, -.3], face: t < S('red') ? 20 : 0, look: t < S('red') ? [.5, -.4] : talk('thisone', t) ? [t < S('thisone') + .35 ? .3 : .1, t < S('thisone') + .35 ? -.9 : .1] : t > E('thisone') ? [0, 0] : [.3, -.9], mood: 'happy', arms: t > S('thisone') - .2 ? [[12, 0], [-4, 42 - 12 * ramp(t, wh - .12, wh)]] : undefined, lean: t > S('thisone') - .2 ? 7 : 0 });
      klonk.pose(t, { pos: [-.3, 0, -1.4], face: 8, look: t < zi ? [0, .1] : t > S('red') ? [.8, 0] : [racing ? Math.cos(a) * .8 : -.6, -.3], mood: t > E('thisone') ? 'scared' : 'surprised' });
      gerda.pose(t, { pos: [5.5, 0, -.6], face: -18, look: talk('red', t) ? [t < S('red') + 1.1 ? 0 : -.6, t < S('red') + 1.1 ? 0 : -.6] : [-.8, -.2], mood: t > E('thisone') ? 'surprised' : 'deadpan' });
    } else {
      const j = toon.jump(t, ch, ch + .55, [4.6, 0, .9], [B[0], 2.9, B[2]], 2.0), sink = ramp(t, ch + .52, sl, 'in'), inn = t >= sl, pk = ramp(t, S('inside') - .2, S('inside') + .1, back) * (1 - ramp(t, mo - .3, mo - .1)), op = inn ? 0 : 1, wb = inn ? toon.pulse(t, sl, .4) + (talk('inside', t) ? .25 * abs(sin(t * 11)) : 0) : 0;
      put(box, B, [0, 0, .03 * wb * sin(t * 40)]); box.scale.set(1 + .06 * wb, 1 - .07 * wb, 1 + .06 * wb);
      box.lid.position.set(-2.2 * op, inn ? 2.8 + 1.35 * pk : 2.8 + .5, op * -1.9 * (1 - ramp(t, sl - .12, sl, 'in'))); box.lid.rotation.z = inn ? -.08 * pk : lerp(1.15, 0, ramp(t, sl - .12, sl, 'in')); if (!inn && t > sl - .12) box.lid.position.x = -2.2 * (1 - ramp(t, sl - .12, sl, 'in'));
      if (!inn || pk > .05) put(dark, [B[0], 2.78, B[2]]);
      if (t < sl || pk > .02) klonk.pose(t, { pos: t < ch ? [4.6, 0, .9] : t < ch + .55 ? j.pos : [B[0], inn ? lerp(-.3, 1.35, pk) : lerp(2.9, -.3, sink), B[2]], squash: t < ch + .5 ? j.squash : 1, face: t < ch ? -14 : 0, mood: 'happy', arms: talk('better', t) ? [[110, 10], [30, 0]] : t > ch - .1 && t < sl ? 'up' : inn ? [[4, 0], [4, 0]] : undefined, look: talk('likethis', t) ? [-.6, .2] : [0, .1] });
      gerda.pose(t, { pos: [-2.6, 0, -.5], face: 14, look: talk('how', t) ? [.5, .1] : t > sl + .5 && t < S('inside') ? [0, 0] : [.8, .2], mood: t > ch && t < sl + .4 ? 'surprised' : 'deadpan' });
      zinka.pose(t, { pos: [-4.3, 0, 1.4], face: 20, look: [.8, .3], mood: t > ch ? 'surprised' : 'happy', arms: 'hips' });
      tumbo.pose(t, { pos: [-6.4, 0, -1.2], face: 24, look: [.8, .1], mood: 'happy' }); dust.at(t, sl, [B[0], 2.9, .8], 1.2);
    }
    return [
      { t: S('better') - .2, at: [port ? 2.7 : 1.2, 0, .2], width: port ? 6 : 11, height: 5.6, tilt: 5 },
      { t: S('how') - .08, who: 'gerda', size: 'close', angle: 6 },
      { t: S('likethis') - .08, who: 'klonk', size: 'mid', angle: -8 },
      { t: ch - .02, at: [port ? 2.0 : 1.4, 0, 0], width: port ? 6.4 : 10, height: 6.8, tilt: 5, push: .04 },
      { t: S('inside') - .2, at: [B[0], .4, 0], width: 5, height: 4.8, tilt: 5, push: .1 },
      { t: mo - .1, at: [-1.8, 0, 2.2], width: 2.6, height: 2.6, tilt: 7 },
      { t: zi, at: [0, 0, .2], width: port ? 9.4 : 13, height: 5.4, tilt: 12, push: 0 },
      { t: S('zap') - .02, at: [-2.8, 0, 1.9], width: 3.0, height: 2.8, tilt: 8 },
      { t: S('red') - .1, who: 'gerda', size: 'close', angle: -8 },
      { t: S('thisone') - .12, at: [2.7, 0, .6], width: 5, height: 5.6, tilt: 6, push: .1 },
      { t: wh - .02, at: [port ? .2 : .4, 0, 0], width: port ? 7.6 : 9, height: 8, tilt: 1, push: .04 },
    ];
  }

  // ---------------------------------------------------------------- 4: shhh! (tab(t) = the pose for the photo, also used in the picture frame)
  function tab(t) {
    bundle(t, HANG, { all: { mood: 'happy', look: [.1, -.1] }, gerda: { mood: 'smug' }, zinka: { mood: 'sleepy', headTilt: -10, roll: 16, look: [0, -.4] }, tumbo: { arms: [[30, 40], [100, 30]] }, klonk: { arms: [[20, 30], [130, 20]] } });
    santa.pose(t, { pos: [5.3, 0, 1.3], face: -10, mood: 'happy', arms: [[125, 20], [70, 42]], look: [0, 0] }); put(snack, [6.75, 2.2, 2.2], [0, 0, .3], .5);
  }
  function ch4(t) {
    const sn = S('snore'), th = S('thump') + .1, fl = S('flash'), bm = S('boomp'), b = Math.max(...[.04, .33, .57].map(q => toon.pulse(t, bm + q * (E('boomp') - bm), .32))), asleep = t > sn - .1, seen = t > S('hoho');
    const zl = asleep ? { mood: 'sleepy', headTilt: -10 - 5 * sin(t * 2.6), roll: 14, look: [0, -.4], squash: 1 + .05 * sin(t * 2.6) } : t > bm + .6 ? { mood: 'sleepy', look: [0, -.2] } : talk('awake', t) ? { mood: t > S('awake') + 1.0 ? 'surprised' : 'angry', look: [0, 0] } : { mood: 'sad' };
    if (t >= fl) tab(t); else {
      bundle(t, HANG, { tumbo: { dy: .12 * b, mood: seen ? 'surprised' : asleep ? 'sleepy' : 'happy', look: seen ? (talk('him', t) ? [-.5, -.2] : [-.8, -.6]) : [0, 0] }, gerda: { dy: -.1 * b, mood: seen ? 'surprised' : asleep ? 'sleepy' : 'deadpan', look: seen ? [-.8, -.6] : talk('us', t) ? [0, 0] : [-.6, -.3] }, klonk: { dy: .1 * b, mood: seen ? 'surprised' : asleep ? 'sleepy' : 'sad', look: seen ? [-.9, -.6] : [0, -.2] }, zinka: { dy: .14 * b, ...zl } });
      if (t > S('thump') - .3) { const wk = toon.walk(t, th + .7, S('hoho') + .1, [-5.6, 0, -3.1], [-5.2, 0, .9], { stride: 1.2, end: 28 }), y = t < th ? lerp(12, 0, ramp(t, th - .35, th, 'in')) : 0; santa.pose(t, { pos: t < th + .7 ? [-5.6, y, t < th + .3 ? -5.3 : lerp(-5.3, -3.1, ramp(t, th + .3, th + .7))] : wk.pos, walk: wk.walk, face: wk.walk ? 10 : t > S('shh') - .1 ? 10 : 28, squash: 1 - .25 * toon.pulse(t, th, .35), mood: talk('hoho', t) && t > S('hoho') + .7 ? 'surprised' : 'happy', look: t > S('hoho') + .4 && t < S('shh') ? [.7, .8] : talk('shh', t) ? [0, 0] : [0, 0], headTilt: t > S('hoho') + .5 && t < S('shh') ? 12 : 0, arms: talk('shh', t) ? [[14, 10], [-14, 118]] : t < th ? 'up' : undefined }); soot.at(t, th, [-5.6, .6, -4], 1.3); }
    }
    const cy = HANG + CY;
    return [
      { t: S('us') - .12, at: [1.0, HANG + 1.7, .4], width: port ? 4.6 : 6.6, height: 3.8, tilt: 3 },
      { t: S('awake') - .1, at: [IN.zinka[0], HANG + IN.zinka[1], 2], width: 2.6, height: 2.5, tilt: 3, push: .1 },
      { t: bm - .1, at: [0, HANG - .5, .2], width: port ? 6.8 : 8, height: 6.4, tilt: 1 },
      { t: sn - .05, at: [IN.zinka[0], HANG + IN.zinka[1] - .1, 2], width: 3.4, height: 2.9, tilt: 3, push: .1 },
      { t: S('thump') - .2, at: [port ? -5.4 : -4.4, 0, -3], width: port ? 5.6 : 9.5, height: 5.8, tilt: 4 },
      { t: S('hoho') - .02, at: [-5.2, 0, .9], width: 4.6, height: 5.2, tilt: 4, push: .08 },
      { t: S('him') - .1, at: [-.9, HANG + 1.0, 1], width: port ? 4.6 : 6.2, height: 4.6, tilt: 2 },
      { t: S('snore2') - .02, at: [IN.zinka[0], HANG + IN.zinka[1], 2], width: 2.3, height: 2.2, tilt: 3, push: .12 },
      { t: S('shh') - .1, at: [-5.2, 1.2, .9], width: 4.2, height: 4, tilt: 3, push: .06 },
      { t: fl - .02, at: [port ? 1.5 : 1.2, 0, .5], width: port ? 9.4 : 10, height: 8, tilt: 1, push: 0 },
    ];
  }
  function ch5(t) {
    const ph = S('photo'), am = S('amazing'), dr = S('drop'), hit = dr + .5;
    if (t >= ph - .02 && t < am - .08) { tab(S('flash') + .6); put(photo, PC); put(card, PC); return [{ t: ph - .02, at: [PC[0], port ? 5.0 : 2.5, PC[2]], width: port ? 9.2 : 1, height: port ? 4 : 9.1, tilt: 0, push: .04, headroom: false }]; }
    if (t < hit) {
      const no = S('nooo'), y = t < dr ? HANG : lerp(HANG, 0, ramp(t, dr + .08, hit, 'in')), jig = talk('nooo', t) || talk('amazing', t) ? .12 * abs(sin(t * 12)) : 0;
      bundle(t, y, { all: t >= dr ? { mood: 'scared', arms: 'up', look: [0, 0] } : {}, tumbo: { mood: t < dr ? 'happy' : 'scared', look: talk('down', t) ? [0, 0] : [-.2, -.5] }, gerda: { mood: 'deadpan', arms: undefined, look: talk('missed', t) ? [-.4, -.2] : [0, 0] }, klonk: { mood: t < dr ? 'happy' : 'scared', look: talk('left', t) ? [-.4, .1] : [-.6, .1], arms: t > S('left') - .15 && t < dr ? [[10, 92], [10, 92]] : undefined }, zinka: { dy: jig, mood: t < S('missed') + .4 ? 'happy' : t < S('left') ? 'scared' : t < am - .1 ? 'sad' : 'happy', look: t > S('left') - .1 && t < ph ? [.8, .2] : [0, .1], arms: talk('morning', t) || t > am ? 'up' : talk('nooo', t) ? [[120, 20], [120, 20]] : undefined } });
      if (t > S('left') - .15 && t < dr) put(mini, [IN.klonk[0] + .22 * sin(t * 1.7) - .05, HANG + IN.klonk[1] + 1.35, 3.05], [-.1, 0, -.1]);
    } else {
      const s = toon.pulse(t, hit, .4), f = ramp(t, hit, hit + .35), P = { tumbo: [-1.3, 0, -.9], gerda: [3.2, 0, -.9], klonk: [1.5, 0, 1.3], zinka: [-1.3, 5.0, -.6] };
      tumbo.pose(t, { pos: [-1.3, 0, -.9], squash: 1 - .3 * s, mood: t < hit + .5 ? 'surprised' : 'happy', look: [0, t > hit + .5 ? .9 : 0] }); gerda.pose(t, { pos: [lerp(1.9, 3.2, f), 0, -.9], squash: 1 - .2 * s, mood: 'deadpan', look: [0, 0] });
      klonk.pose(t, { pos: [lerp(1.15, 1.6, f), 0, 1.3], squash: 1 - .2 * s, roll: 180 * f, ...(f > .9 ? { pos: [1.6, 2.4, 1.3] } : {}), mood: 'surprised', look: [0, 0] });
      const z = toon.jump(t, hit, hit + .55, [-1.35, 1.2, 1.9], [-1.3, 4.95, -.5], 1.2); zinka.pose(t, { pos: z.pos, squash: z.squash, roll: 360 * z.u, mood: 'happy', arms: z.u >= 1 ? 'up' : undefined, look: [0, 0] });
      put(net, [0, .12, .4]); net.scale.set(5.2, .02, 3.3); net.glow(t, 1); dust.at(t, hit, [0, .6, .8], 1.8); confetti.at(t, hit + .5, [-1.3, 6.5, 0]);
    }
    return [
      { t: S('morning') - .12, at: [IN.zinka[0] + .2, HANG + IN.zinka[1] - .1, 2], width: port ? 3 : 4, height: 2.8, tilt: 3 },
      { t: S('missed') - .08, at: [1.9, HANG + 3.5, -.2], width: 2.4, height: 2.1, tilt: 3 },
      { t: S('nooo') - .03, at: [IN.zinka[0], HANG + IN.zinka[1] - .1, 2], width: 2.5, height: 2.4, tilt: 3, push: .16 },
      { t: S('left') - .12, at: [port ? .9 : .4, HANG + .5, 1.6], width: port ? 4 : 6, height: 3.6, tilt: 3 },
      { t: am - .08, at: [IN.zinka[0] + .2, HANG + IN.zinka[1] - .1, 2], width: port ? 3 : 4, height: 2.8, tilt: 3 },
      { t: S('down') - .1, at: [-1.0, HANG + 2.2, -.5], width: port ? 4.2 : 5, height: 3.4, tilt: 2 },
      { t: dr - .02, at: [port ? .3 : .6, 0, 0], width: port ? 7.2 : 9, height: 6.9, tilt: 2, push: .05 },
    ];
  }

  return { update(t) {
    const c = [S('stomp') - .15, S('better') - .2, S('us') - .12, S('morning') - .12].filter(q => t >= q).length;
    things.forEach(o => { o.visible = false; }); bursts.forEach(b => { b.visible = false; }); [dust, soot, run].forEach(p => p.at(t, 1e9, [0, 0, 0])); box.lid.position.set(0, 2.8, 0); box.lid.rotation.z = 0;
    room.doors.forEach(d => d.open(0)); room.update(t); room.morning(c === 4 && !(t >= S('photo') - .02 && t < S('amazing') - .08));
    // light: evening, pitch dark for the hunt, night while they hang there, a camera flash, morning
    const nightK = t >= S('dark') + .08 && t < lit ? .2 : c === 3 ? .66 : t >= S('photo') - .02 && t < S('amazing') - .08 ? .95 : c === 4 ? 1.12 : 1, fl = S('flash') + .32, flash = t >= fl && t < fl + .5 ? 2.6 * (1 - (t - fl) / .5) : 0; sun.dim(nightK + flash); room.lights(t >= S('dark') + .08 && t < lit ? .12 : 1);
    const list = [ch1, ch2, ch3, ch4, ch5][c](t);
    const hits = [[S('snap') + .32, 2], [S('big') + .35, 3], [S('snap2') + .32, 2.5], [S('chomp') + .75, 2.5], [S('thump') + .1, 2], [S('drop') + .5, 3], ...[0, .45, .9, 1.35].map(q => [S('stomp') + q, 1.8])], sh = Math.max(0, ...hits.map(([a, k]) => (t >= a && t < a + .45 ? k * (1 - (t - a) / .45) : 0)));
    return toon.frame(t, { sky: room.sky, shake: sh, camera: toon.shots(t, list) });
  } };
}
