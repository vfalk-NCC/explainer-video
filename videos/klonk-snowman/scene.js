// Klonk the toaster loves snowmen. He is warm, so every hug melts one: small, seven, giant... and finally a snow copy of himself.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T, kit } = ctx, { ramp, clamp, lerp, rand, fract } = kit, toon = createToon(ctx), { tumbo, zinka, klonk, gerda } = toon.cast;
  const S = T.start, E = T.end, D = Math.PI / 180, port = ctx.orient === 'portrait';
  toon.light('day');
  const town = toon.set('town', { winter: true }), hill = toon.set('hill'), H = hill.height;
  const chap = (t) => T.current(t).chapter;
  const COL = [0xe4556b, 0x4aa58c, 0xf2a93c, 0x7b62c4, 0x3d8f9c, 0xd9608c, 0xf0824f];

  const first = toon.prop('snowman'), giant = toon.prop('snowman', { scale: 2 }), mini = COL.map((c, i) => toon.prop('snowman', { scale: .52, scarf: c, hat: COL[(i + 3) % 7] }));
  const twin = toon.prop('snowklonk'), ballP = toon.prop('snowball'), toast = toon.prop('toast');
  const things = [first, giant, ...mini, twin, ballP, toast];
  const splash = toon.burst(50, { colors: [0xffffff, 0xcfe9fb, 0xa9dcf5], power: 5, size: .2, life: 1.3 }), chunks = toon.burst(110, { colors: [0xffffff, 0xeaf3ff, 0xd3e6fa], power: 9, size: .24, life: 1.8, salt: 4 }), confetti = toon.burst(80, { power: 8 });
  const cloud = toon.poof(70, { life: 1.5 }), cloud2 = toon.poof(60, { life: 1, salt: 9 }), puff = toon.poof(30, { life: .8, salt: 5 });

  // chapter 2: seven little snowmen in a row, number 6 (right end) survives until Tumbo sits down
  const MX = (i) => -3.9 + i * 1.3, MZ = .6, born = (i) => S('build') + .1 + i * .165, dies = (i) => S('plop') + .3 + i * .3;
  // chapter 3: x of the snowball centre along the hill
  const roll0 = S('push') + .55, eat1 = S('gulp1') + .15, eat2 = S('gulp2') + .3, off = E('gulp2') + .1;
  const X0 = -11.4, XZ = -2.2, XT = 9.6;
  const bx = (t) => (t < roll0 ? X0 : t < S('stop') ? lerp(X0, -9.6, ramp(t, roll0, S('stop'), 'in')) : t < eat1 ? lerp(-9.6, XZ - 1.2, ramp(t, S('zap') + .4, eat1, 'in')) : t < eat2 ? lerp(XZ - 1.2, XT - 2.3, ramp(t, eat1, eat2, 'linear')) : lerp(XT - 2.3, 34, clamp((t - eat2) / (off - eat2))));
  const br = (x) => lerp(.6, 2.15, clamp((x - X0) / (XT - 2 - X0)));
  const lump = (x) => (x > XT - 2.3 ? .6 * Math.abs(Math.cos((ang(x) - ang(XT - 2.3)) * D)) * Math.min(1, (x - XT + 2.3) / 1.5) : 0); // tumbo's head and feet stick out: it wobbles
  const bc = (x) => { const r = br(x), sl = (H(x + .1) - H(x - .1)) / .2; return [x, H(x) + r * Math.sqrt(1 + sl * sl) * .97 + lump(x), 0]; };
  const ang = (x) => { let a = 0; for (let q = X0; q < x; q += .25) a += Math.min(.25, x - q) / br(q); return a / D; }; // degrees rolled so far
  /** someone stuck in the snowball: `out` = distance from ball centre to the feet */
  const stuck = (c, a, out) => ({ pos: [c[0] + Math.sin(a * D) * out, c[1] + Math.cos(a * D) * out, c[2]], roll: -a });

  function ch1(t) {
    const k = lerp(.22, .5, ramp(t, S('hug'), S('melt'), 'linear')) + .5 * ramp(t, S('melt'), S('melt') + .38, 'in');
    first.visible = true; first.position.set(1.1, 0, 0); first.melt(k); first.rotation.y = -.3;
    splash.at(t, S('melt') + .25, [1.1, .4, .3]);
    const hug = t < S('melt') + .3, seek = t >= S('where') && t < S('toaster');
    const kn = toon.pulse(t, S('melt') + .2, .3), up = t > S('more');
    klonk.pose(t, { pos: [-.75, 0, .35], face: hug ? 48 : seek ? 25 : t < S('where') ? 0 : 12, lean: hug ? 6 : 0, arms: hug ? 'reach' : up ? 'up' : seek ? 'hips' : undefined, squash: 1 - .12 * kn, headTilt: seek ? -10 : 0,
      hop: up ? Math.abs(Math.sin((t - S('more')) * 8)) * .4 : t > S('thanks') && t < E('thanks') ? Math.abs(Math.sin((t - S('thanks')) * 8)) * .2 : 0,
      mood: hug ? 'happy' : t < S('toaster') ? 'surprised' : t < S('thanks') ? 'surprised' : t < S('warm') ? 'happy' : t < S('idea') ? 'deadpan' : 'happy',
      look: hug ? [.7, .2] : seek ? [.8, -.8] : t < S('where') ? [0, 0] : [.8, .5] });
    gerda.pose(t, { pos: [4.0, 0, -.5], face: -22, look: t > S('thanks') && t < S('warm') ? [0, 0] : [-.8, -.35], mood: 'deadpan', headTilt: 0, lean: up ? -5 : 0 });
    if (t > S('idea') - .2) { const z = toon.jump(t, S('more') - .1, S('more') + .4, [-8, 0, .9], [-3.1, 0, 1.0], 1.4); zinka.pose(t, { pos: z.pos, squash: z.squash, face: 25, mood: 'smug', arms: 'hips', look: [.7, .3] }); }
    return [
      { t: 0, at: [.3, 0, .2], width: 3.7, height: 3.1, size: 'mid', tilt: 4, zoom: .88 },
      { t: S('cricket'), who: 'klonk', size: 'mid', push: .12, zoom: 1.02 },
      { t: S('where'), at: [.2, 0, .3], width: 3.7, height: 2.9, tilt: 14 },
      { t: S('toaster'), who: 'gerda', size: 'close', angle: -14 },
      { t: S('thanks'), who: 'klonk', size: 'mid', angle: 8 },
      { t: S('warm') - .35, who: 'gerda', size: 'close', angle: -14 },
      { t: S('idea'), who: 'klonk', size: 'mid', angle: 10 },
      { t: S('more'), who: port ? ['zinka', 'klonk'] : ['zinka', 'klonk', 'gerda'], size: 'mid', tilt: 5 },
    ];
  }

  function ch2(t) {
    mini.forEach((m, i) => { const b = ramp(t, born(i), born(i) + .18, kit.ease.outBack), sat = i === 6 && t > S('sit') + .58; m.visible = b > .01; m.position.set(MX(i), 0, MZ); m.scale.set(.52, .52 * Math.max(.02, b), .52); m.rotation.y = -MX(i) * .06;
      m.melt(i < 6 ? ramp(t, dies(i) - .3, dies(i) + .06, 'in') : sat ? 1 : 0); if (sat) m.visible = t > S('sit') + .58; });
    const k = clamp(Math.floor((t - dies(0)) / .3), 0, 5); splash.at(t, dies(k), [MX(k), .3, MZ + .2]);
    // klonk hugs his way along the row from left to right
    const hx = lerp(-5.6, MX(5) - .9, ramp(t, S('plop') + .05, dies(5), 'linear')), run = t > S('plop') && t < dies(5), after = t >= S('bob');
    klonk.pose(t, { pos: t < S('friends') ? [-5.6, 0, .2] : [hx - 1.6 * ramp(t, S('last') - .3, S('last')), 0, -1.0], face: t < S('done') ? 60 : run ? 75 : after ? 0 : 45, walk: run ? t * 13 : undefined, arms: t > S('friends') && t < dies(5) + .1 ? 'reach' : after && t < S('last') ? 'wave' : undefined,
      mood: t < S('plop') ? 'happy' : run ? 'happy' : t < S('last') ? 'sad' : t < S('sit') ? 'happy' : 'surprised', look: after && t < S('last') ? [-.5, -.7] : t < S('done') ? [.4, 0] : [.6, -.4], hop: t > S('friends') && t < S('plop') ? Math.abs(Math.sin(t * 9)) * .3 : 0 });
    // zinka: intro, blur along the row, victory, horror, then guards the last one
    const zb = t >= S('build') && t < S('done'), idx = clamp((t - born(0)) / .165, 0, 6.6);
    const guard = t >= S('last') - .15, gx = MX(6);
    const zp = t < S('build') ? [-2.6, 0, 1.6] : zb ? [MX(idx) + .5, 0, 1.5 + .25 * Math.sin(t * 40)] : guard ? toon.jump(t, S('last') - .15, S('last') + .2, [MX(6) + 1.6, 0, 1.6], [gx - 1.35, 0, 1.3], 1).pos : [MX(6) + 1.6, 0, 1.6];
    const flee = ramp(t, S('sit') + .1, S('sit') + .4); if (guard) zp[0] -= .7 * flee;
    zinka.pose(t, { pos: zp, walk: zb ? t * 45 : undefined, face: zb ? 80 : t < S('build') ? 0 : guard ? 10 : -25, lean: zb ? 14 : 0,
      hop: t > S('done') && t < S('friends') ? Math.abs(Math.sin((t - S('done')) * 9)) * .5 : 0,
      arms: t > S('done') && t < S('friends') ? 'up' : t > S('plop') && t < S('bob') ? 'up' : guard && t < S('sit') ? [[80, 10], [80, 10]] : guard ? [[25, 0], [25, 0]] : 'hips',
      mood: t < S('plop') ? (zb ? 'happy' : 'smug') : t < S('bob') ? 'scared' : t < S('sit') ? 'angry' : t < S('cold') ? 'surprised' : 'angry', look: t < S('plop') ? [0, 0] : guard ? (t > S('chair') ? [.8, .7] : [0, 0]) : [-.8, 0] });
    if (t > S('last')) { // tumbo strolls in and sits down
      const w = toon.walk(t, S('chair') - .7, S('sit') - .05, [10.5, 0, -.7], [gx + .9, 0, -.35], { stride: 1.7 }), j = toon.jump(t, S('sit') + .12, S('sit') + .58, [gx + .9, 0, -.35], [gx + .15, 0, MZ - .1], 1.5), sit = t > S('sit') + .58, up = t >= S('sit');
      const q = sit ? .8 - .16 * toon.pulse(t, S('sit') + .58, .35) : j.squash;
      tumbo.pose(t, { pos: up ? j.pos : w.pos, walk: up ? undefined : w.walk, face: up ? 0 : w.walk == null ? 0 : -60, squash: q, arms: up && !sit ? 'up' : sit ? [[30, 20], [30, 20]] : undefined, mood: t < S('cold') ? 'happy' : 'surprised', look: sit ? (t > S('cold') ? [0, 0] : [0, .1]) : [-.6, -.6] });
      puff.at(t, S('sit') + .58, [gx + .15, .1, .2], 2); splash.at(t, S('sit') + .58, [gx, .5, 1.6]);
    }
    const row = { at: [port ? 0 : -.3, 0, MZ], width: port ? 9.2 : 13.4, height: 2.4, size: 'mid' };
    return [
      { t: S('easy') - .3, who: 'zinka', size: 'mid', angle: 6 },
      { t: S('one'), who: 'klonk', size: 'close' },
      { t: S('build'), ...row, tilt: 8, zoom: port ? .8 : .85 },
      { t: S('done'), at: [MX(5) + (port ? 1.7 : .8), 0, 1], width: port ? 3.6 : 5.5, height: 2.6, tilt: 5 },
      { t: S('friends'), who: 'klonk', size: 'mid', angle: 25 },
      port ? { t: S('plop'), at: [clamp(hx + .9, -3.2, 2), 0, .4], width: 4.4, height: 3.2, tilt: 7, push: 0 } : { t: S('plop'), ...row, height: 3.2, tilt: 9, zoom: .85 },
      { t: S('bob'), at: [MX(5) - 1.4, 0, -.2], width: port ? 3.6 : 5, height: 3, tilt: 9, angle: -8 },
      { t: S('last') - .15, at: [gx - .6, 0, 1], width: 3, height: 2.3, tilt: 4 },
      { t: S('chair'), who: port ? ['tumbo'] : ['zinka', 'tumbo'], size: 'mid', tilt: -1, push: 0 },
      { t: S('sit'), at: [gx - .3, 0, .4], width: port ? 4.8 : 6.4, height: 5.4, tilt: 4 },
      { t: S('cold') - .5, at: [gx + .15, 0, .6], width: 4, height: 4.5, tilt: 3, push: .12 },
    ];
  }

  function ch3(t) {
    const x = bx(t), c = bc(x), r = br(x), a = ang(x), free = t < roll0;
    ballP.visible = t < off; ballP.position.set(...c); ballP.scale.setScalar(r); ballP.rotation.z = -a * D;
    const pushK = ramp(t, S('push') + .2, roll0, 'in') * (1 - ramp(t, roll0 + .1, roll0 + .5));
    if (t < S('stop') || t >= S('shovel') - .2) {
      klonk.pose(t, { pos: [-13.3 + .5 * pushK, 8, .3], face: free ? 50 : 30, lean: 8 * pushK, arms: t >= S('small') && t < S('nope') ? 'up' : t < S('roll') && t > S('push') ? 'reach' : t >= S('roll') && t < S('stop') ? 'up' : [[60, 40], [60, 40]], mood: t < S('push') ? (t > S('nope') ? 'smug' : 'happy') : t < S('stop') ? 'happy' : 'scared', look: t >= S('nope') && t < S('push') ? [-.8, .5] : [.8, -.3], hop: t > S('roll') && t < E('roll') ? Math.abs(Math.sin(t * 9)) * .35 : 0 });
      gerda.pose(t, { pos: [-16.3, 8, -.4], face: 14, mood: 'deadpan', look: t > E('shovel') ? [0, 0] : [.7, -.3] });
    }
    if (t >= S('stop')) { // zinka: brave, electric, swallowed
      const e = t >= eat1, s0 = 0, p = e ? stuck(c, a - ang(bx(eat1)) + 62, r * .52) : { pos: [XZ, H(XZ) + .02, .5], roll: 0 };
      if (t < off) zinka.pose(t, { ...p, face: e ? 0 : -35, arms: e ? 'up' : t < S('zap') ? [[85, 30], [85, 30]] : 'up', mood: e ? 'scared' : t < S('zap') ? 'angry' : 'scared', look: e ? [0, 0] : [-.8, .5], scale: 1 });
    }
    if (t >= S('gulp1')) { const e = t >= eat2, p = e ? stuck(c, a - ang(bx(eat2)), -2.65) : { pos: [XT, H(XT), 0], roll: 0 };
      if (t < off) tumbo.pose(t, { ...p, face: e ? 0 : -30, arms: e ? [[95, 0], [95, 0]] : 'reach', mood: e ? 'surprised' : 'happy', look: e ? [0, 0] : [-.8, .4], hop: 0 }); }
    puff.at(t, t < eat2 ? eat1 : eat2, t < eat2 ? [XZ, H(XZ) + 1, 1] : [XT - .5, 2.4, 1.5], t < eat2 ? 1 : 1.8); chunks.at(t, eat2, [XT - 1, 3, 1]);
    const follow = (w, h) => ({ at: [c[0] + .4, c[1] - r, 0], width: w, height: h, push: 0, headroom: false });
    return [
      { t: S('small') - .4, at: [-12.4, 8, 0], width: port ? 3.6 : 6, height: 3.6, tilt: 6 },
      { t: S('nope'), who: 'gerda', size: 'mid', angle: 6, zoom: 1.16 },
      { t: S('push'), at: [port ? -12.2 : -11.4, 7.9, 0], width: port ? 3.6 : 5, height: 3.1, tilt: 5 },
      { t: S('roll'), at: [port ? -11.4 : -11, 6.6, 0], width: port ? 4.8 : 8, height: port ? 4.8 : 6.2, tilt: 5 },
      { t: S('stop'), who: 'zinka', size: 'mid', angle: 8, tilt: 3 },
      { t: S('zap'), at: [XZ - 1, H(XZ) - .2, 0], width: port ? 4 : 6.5, height: 3.8, tilt: 3 },
      { t: S('gulp1') + .1, ...follow(port ? 4.6 : 7.5, 5.2), tilt: 5 },
      { t: S('ball'), who: 'tumbo', size: 'mid', tilt: 0, push: 0, angle: 6 },
      { t: S('gulp2'), ...(t < eat2 + .75 ? { at: [Math.min(12.5, c[0] + 1), 0, 0] } : { at: [12.5, 0, 0] }), width: port ? 6.4 : 12, height: 6.4, tilt: 4, push: 0 },
      { t: S('shovel') - .15, who: port ? 'gerda' : ['gerda', 'klonk'], size: port ? 'close' : 'mid', tilt: 4 },
    ];
  }

  function ch4(t) {
    const hit = S('crash') + .72, gone = S('boom') + (E('boom') - S('boom')) * .6, G = [0, 0, -.8];
    if (t < hit + .1) { // the ball, now with two passengers
      const u = clamp((t - S('crash') + .5) / 1.22), x = lerp(-19, 0, u), a = x * 21 + 400, c = [x, 2.7 + Math.abs(Math.sin(u * Math.PI * 2)) * 1.3, -.8];
      ballP.visible = true; ballP.position.set(...c); ballP.scale.setScalar(2.1); ballP.rotation.z = -a * D;
      tumbo.pose(t, { ...stuck(c, a, -2.75), arms: [[95, 0], [95, 0]], mood: 'surprised' }); zinka.pose(t, { ...stuck(c, a + 95, 1.15), arms: 'up', mood: 'scared' });
    }
    chunks.at(t, t < gone - .1 ? hit : gone, [0, 3, .8]);
    const tm = toon.mouth('tumbo', t), sn = S('sneeze'), choo = sn + (E('sneeze') - sn) * .68, loom = ramp(t, S('loom') + .1, S('loom') + 1.1) * (1 - ramp(t, S('alive') + .1, S('alive') + .5));
    const back = ramp(t, sn, choo) * (1 - ramp(t, choo, choo + .1)), fwd = toon.pulse(t, choo + .02, .6), boomP = t >= S('boom') ? Math.max(...[.04, .33].map(q => toon.pulse(t, S('boom') + q * (E('boom') - S('boom')), .35))) : 0;
    giant.visible = t > hit + .12 && t < gone; giant.position.set(G[0], 0, G[2]);
    giant.melt(0); giant.face({ open: t < gone ? tm : 0, blink: (t > choo - .15 && t < choo + .3) || (t > S('moved') + .5 && t < S('moved') + .65) || (t > S('loom') + 1.3 && t < S('loom') + 1.45) ? 1 : 0, look: [0, -1 * loom] });
    giant.rotation.x = -.14 * back + .2 * fwd + .42 * loom; const q = 1 - .12 * boomP, gr = 2 * Math.max(.2, ramp(t, hit + .12, hit + .75, kit.ease.outBack)); giant.scale.set(gr / Math.sqrt(q), gr * q, gr / Math.sqrt(q));
    if (t >= gone) { const s = toon.pulse(t, gone, .4); tumbo.pose(t, { pos: G, squash: 1 + .1 * s, mood: 'happy', arms: t > S('good') ? 'wave' : 'up', look: t > E('good') ? [0, 0] : [0, -.2] }); }
    cloud.at(t, hit, [0, 2.2, .6], 2.8); cloud2.at(t, gone, [0, 2, 0], 2.4);
    const panic = t >= S('alive'), after = t >= gone;
    /** the two leap into each other's arms, and are blown apart again when the snow flies off */
    const huddle = (p, x) => { const a = ramp(t, S('alive') - .05, S('alive') + .3), b = ramp(t, gone, gone + .45), k = a * (1 - b); p[0] = lerp(p[0], x, k); p[2] = lerp(p[2], 2.5, k); p[1] += 1.2 * Math.sin(Math.PI * a) + 1.6 * Math.sin(Math.PI * b); };
    if (t > S('crash') + 1.45) { const j = toon.jump(t, S('crash') + 1.5, S('giant') - .02, [-7.5, 0, 1.6], [-2.9, 0, 1.7], 1); huddle(j.pos, -1.0);
      const turn = ramp(t, S('loom') + 1.45, S('loom') + 1.85); // they slowly turn round
      klonk.pose(t, { pos: j.pos, squash: j.squash, face: t < S('sneeze') ? 35 : panic ? 20 : lerp(10, 130, turn), arms: t < S('sneeze') ? 'up' : panic && !after ? [[25, 60], [25, 60]] : after ? undefined : 'hips', mood: t < S('sneeze') ? 'happy' : t < S('moved') ? 'surprised' : panic ? (after ? 'surprised' : 'scared') : 'smug', look: t < S('sneeze') ? [.8, .8] : panic ? [.7, .8] : t < S('loom') ? [.8, 0] : [0, 0], hop: panic && !after ? Math.abs(Math.sin(t * 16)) * .12 : t < E('giant') ? Math.abs(Math.sin(t * 8)) * .25 : 0 });
    }
    if (t > hit + .1) { const j = toon.jump(t, hit + .1, hit + .75, [0, 4, 0], [2.9, 0, 1.9], 1.8), _ = huddle(j.pos, .85), run = panic && !after, dizzy = t < S('giant');
      zinka.pose(t, { pos: j.pos, squash: j.squash, roll: 360 * (j.u < 1 ? j.u : 0), face: t < S('giant') ? 0 : panic ? -20 : t >= S('loom') + 1.45 ? lerp(-20, -130, ramp(t, S('loom') + 1.45, S('loom') + 1.85)) : -25, arms: run ? [[25, 60], [25, 60]] : t < S('giant') ? 'up' : t > S('good') ? 'hips' : undefined, mood: dizzy ? 'surprised' : t < S('sneeze') ? 'deadpan' : after ? (t > S('good') ? 'angry' : 'surprised') : 'scared', look: t < S('loom') && t > S('moved') ? [-.8, .2] : panic ? [-.7, .8] : [0, 0], hop: run ? Math.abs(Math.sin(t * 17)) * .15 : 0 });
    }
    if (after) gerda.pose(t, { pos: [5.6, 0, -.6], face: -15, mood: 'deadpan', look: [-.7, 0] });
    const all = { at: [0, 0, 0], width: port ? 6.2 : 9, height: 6.9 };
    return [
      { t: S('crash') - .4, at: [-.6, 0, 0], width: port ? 7 : 12, height: 7, tilt: 3 },
      { t: S('giant'), ...all, ...(port && { width: 7.8 }), tilt: -1 },
      { t: S('sneeze'), at: [0, 3.6, 0], width: 3.6, height: 3.5, tilt: -4 },
      { t: S('moved'), at: [port ? 1.6 : .2, 0, 1.6], width: port ? 3.4 : 8, height: 2.7, tilt: 4 },
      { t: S('dont'), who: 'klonk', size: 'mid', angle: 6 },
      { t: S('loom'), ...all, ...(port && { width: 7.8 }), tilt: 2, push: .1 },
      { t: S('alive'), at: [-.15, 0, 2.5], width: 3.5, height: 2.7, tilt: 2, zoom: .95 },
      { t: S('boom'), ...all, tilt: 0 },
      { t: S('good'), ...(port ? { at: [0, 0, 0], width: 7.2, height: 5.4 } : { who: ['klonk', 'tumbo', 'zinka', 'gerda'], size: 'mid' }), tilt: 3 },
    ];
  }

  function ch5(t) {
    const KX = -1.0, tw = [6.6, 0, .4], runK = ramp(t, S('me2') + .5, S('nohug') + .55), stop = S('nohug') + .55, together = t < S('reveal');
    const tj = toon.jump(t, S('bighug') + .02, S('bighug') + .38, [-4.7, 0, -.9], [-2.6, 0, -1.0], .7), hugging = t > S('bighug') + .35 && t < S('who');
    const zj = toon.jump(t, S('me') - .1, S('me') + .35, [-7, 0, 1.6], [-2.35, 0, 1.9], 1.4);
    const gw = toon.walk(t, S('heating') - .75, S('heating') + .5, [4.4, 0, -.6], [1.3, 0, -1.2], { stride: 1.4, end: -18 }), melt = t > S('slide');
    first.visible = t < S('reveal'); first.position.set(1.0, 0, 1.0); first.melt(1); if (t > S('heating') - .8) first.visible = false;
    // tumbo + gerda + zinka stay where they are; klonk runs to his snow twin
    const watch = t >= S('reveal');
    tumbo.pose(t, { pos: tj.pos, squash: tj.squash, face: 14, arms: hugging ? [[12, 40], [48, 62]] : watch && t < S('noidea') ? 'up' : t > S('nohug') && t < S('wave') ? 'up' : undefined, mood: t > S('nohug') && t < S('wave') ? 'scared' : melt ? 'surprised' : t > S('toast') + .5 ? 'surprised' : 'happy', look: watch ? [.8, -.2] : [.6, -.5] });
    if (t > S('me') - .2) zinka.pose(t, { pos: zj.pos, squash: zj.squash, face: watch ? 40 : 28, arms: watch ? (t > S('nohug') && t < S('wave') ? 'up' : undefined) : 'reach', mood: t > S('nohug') && t < S('wave') ? 'scared' : melt ? 'surprised' : 'happy', look: [.7, .3], hop: watch && t < S('noidea') ? Math.abs(Math.sin(t * 9)) * .3 : 0 });
    gerda.pose(t, { pos: gw.pos, walk: gw.walk, face: gw.walk == null ? (t > S('noidea') && t < S('me2') ? -30 : watch ? 10 : -18) : gw.face, arms: hugging && t > S('heating') + .5 ? [[8, 0], [30, 50]] : undefined, mood: t > S('heating') && t < S('who') ? 'smug' : t > S('noidea') && t < S('me2') ? 'smug' : 'deadpan', look: t > S('called') + .2 ? [0, 0] : t > S('noidea') && t < S('me2') ? [-.6, .6] : t > S('heating') + .8 && t < S('who') ? [0, 0] : watch ? [.8, -.2] : [-.6, -.4] });
    const kx = lerp(KX, tw[0] - 2.15, runK), sk = t > stop ? toon.pulse(t, stop, .35) : 0, popT = S('toast');
    const inT = clamp((t - popT) / 1.25), flying = t >= popT, headTop = 1.72 + .82;
    klonk.pose(t, { pos: [kx, 0, lerp(.55, .7, runK)], face: t < S('who') ? 0 : runK > 0 && runK < 1 ? 80 : t > stop ? (t > S('called') - .5 ? 15 : 45) : 35, walk: runK > 0 && runK < 1 ? kx * 3.2 : undefined, lean: runK > 0 && runK < 1 ? 10 : -10 * sk, squash: 1 - .08 * sk - .1 * toon.pulse(t, popT - .1, .25), toast: 0,
      arms: hugging ? [[70, 20], [70, 20]] : runK > 0 && t < S('wave') - .3 ? 'reach' : t >= S('wave') && t < popT ? 'wave' : melt ? [[60, 30], [60, 30]] : undefined,
      mood: t < S('bighug') ? 'sad' : t < S('who') ? 'happy' : t < S('reveal') ? 'surprised' : t < S('nohug') ? 'happy' : t < S('wave') ? 'scared' : t < popT ? 'happy' : melt ? 'sad' : 'surprised', headTilt: t < S('bighug') ? -14 : 0,
      look: t < S('idont') ? [.5, -.8] : t < S('bighug') ? [-.7, .6] : t < S('who') ? [0, .2] : flying && t < popT + 1.3 ? [.7, .8] : [.8, .1] });
    // gerda's secret snow-Klonk, and the toast that lands on its head
    twin.visible = t > S('who') + .3; twin.position.set(...tw); twin.rotation.y = -.32; twin.slide(ramp(t, S('slide'), S('slide') + .72, 'linear'));
    toast.visible = flying; const wob = t > popT + 1.25 ? .1 * Math.sin((t - popT) * 12) * (1 - ramp(t, popT + 1.6, S('slide'))) : 0;
    if (melt) { const h = twin.head; h.updateWorldMatrix(true, false); const p = h.position.clone().set(0, .8 + .31, 0).applyMatrix4(h.matrixWorld); toast.position.copy(p); toast.rotation.set(0, -.32, h.rotation.z); }
    else { toast.position.set(lerp(kx, tw[0], inT), lerp(2.4, 1.72 + 1.11, inT) + 4 * 1.7 * inT * (1 - inT), lerp(.7, tw[2], inT)); toast.rotation.set(0, -.32 * inT, -(1 - (1 - inT) ** 1.5) * Math.PI * 4 + wob); }
    twin.scale.y = 1 - .07 * toon.pulse(t, popT + 1.25, .25);
    puff.at(t, S('slide') + .72, [tw[0] + 1.9, .1, .5], .8); chunks.at(t, S('slide') + .72, [tw[0] + 1.8, .4, .8]); confetti.at(t, S('reveal'), [tw[0], 3, 1]);
    const pair = { at: [5.6, 0, .5], width: port ? 4.7 : 6.8 };
    return [
      { t: S('sad') - .4, who: 'klonk', size: 'mid', tilt: 9, push: .1 },
      { t: S('idont'), who: 'tumbo', size: 'close', angle: 8 },
      { t: S('bighug'), at: [-1.9, 0, 0], width: port ? 4.4 : 6.4, height: 5.2, tilt: 5 },
      { t: S('me'), at: [-1.8, 0, .2], width: port ? 3.8 : 5, height: 4.6, tilt: 5 },
      { t: S('heating') - .4, at: [-1.1, 0, 0], width: port ? 5.6 : 7.5, height: 5.3, tilt: 4 },
      { t: S('who'), at: [KX + .3, 0, .6], width: 3, height: 3.0, tilt: 5 },
      { t: S('reveal'), at: [tw[0], 0, tw[2]], width: 2.8, height: 2.8, tilt: 4, push: .14 },
      { t: S('noidea'), who: 'gerda', size: 'close' },
      { t: S('me2'), at: [kx + .8, 0, .4], width: port ? 3.6 : 5, height: 3.6, tilt: 5, push: 0 },
      { t: S('nohug'), ...(port ? pair : { at: [2.6, 0, .4], width: 10 }), height: 3.8, tilt: 4 },
      { t: S('wave'), ...pair, height: 3.2, tilt: 4 },
      { t: popT, ...pair, height: 4.6, tilt: 3 },
      { t: S('slide'), at: [port ? 6.8 : 6.3, 0, .5], width: port ? 6 : 7, height: 3.6, tilt: 4 },
      { t: S('called') - .3, who: 'gerda', size: 'close', push: .1 },
    ];
  }

  return { update(t) {
    const c = [S('easy') - .3, S('small') - .4, S('crash') - .4, S('sad') - .4].filter(q => t >= q).length;
    things.forEach(o => { o.visible = false; }); [splash, chunks, confetti].forEach(b => { b.visible = false; }); cloud.at(t, 1e9, [0, 0, 0]); cloud2.at(t, 1e9, [0, 0, 0]); puff.at(t, 1e9, [0, 0, 0]);
    town.group.visible = c !== 2; hill.group.visible = c === 2; const set = c === 2 ? hill : town; set.update(t);
    const list = [ch1, ch2, ch3, ch4, ch5][c](t);
    const hits = [[S('melt') + .25, 1], [S('sit') + .58, 3], [eat1, 1.5], [eat2, 2.5], [S('crash') + .72, 3], [S('slide') + .72, 1.2]], shake = Math.max(0, ...hits.map(([a, k]) => (t >= a && t < a + .5 ? k * (1 - (t - a) / .5) : 0)));
    return toon.frame(t, { sky: set.sky, shake, camera: toon.shots(t, list) });
  } };
}
