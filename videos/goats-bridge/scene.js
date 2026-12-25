// The Three Billy Goats Gruff, our way: the troll is not hungry, he is tired - and then the bridge turns out to be a drum.
import { createToon } from '/engine/toon.js';

export default function build(ctx) {
  const { T, kit } = ctx, { ramp, clamp, lerp } = kit, toon = createToon(ctx, { cast: ['pip', 'bop', 'boom', 'troll'] }), { pip, bop, boom, troll } = toon.cast;
  const S = T.start, E = T.end, sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, port = ctx.orient === 'portrait', back = kit.ease.outBack, talk = (id, t) => t >= S(id) && t < E(id) + .1, at = (id, k) => S(id) + k * (E(id) - S(id));
  toon.light('day', 24); const B = toon.set('bridge'), bed = toon.prop('trollbed'), crown = toon.prop('crown'), dizzy = toon.prop('dizzy'), things = [bed, crown, dizzy], deck = (x, z = 0) => [x, B.deck(x), z];
  const put = (o, p, r = [0, 0, 0], s) => { o.visible = true; o.position.set(...p); o.rotation.set(...r); if (s != null) o.scale.setScalar(s); return o; };
  const dust = toon.poof(30, { color: 0xe8d6b8, life: .8, salt: 1 }), dust2 = toon.poof(30, { color: 0xe8d6b8, life: .8, salt: 2 }), dust3 = toon.poof(30, { color: 0xe8d6b8, life: .8, salt: 3 }), poofs = [dust, dust2, dust3], wet = toon.burst(150, { colors: [0x9fe4ff, 0xe2f8ff, 0x58bfe0], power: 11, size: .22, life: 1.7, salt: 4 }), party = toon.burst(130, { power: 10, salt: 5 }), chips = toon.burst(60, { colors: [0xb98a5e, 0xa87a50, 0xd8b48a], power: 6, size: .15, life: 1.4, salt: 6 }), bursts = [wet, party, chips];
  const notes = toon.stream('magic', { n: 50, size: .06, area: [5, 1.2, 1] }), streams = [notes];
  const SCARED = (t) => [[150 + 10 * sin(t * 24), 10], [150 - 10 * sin(t * 24), 10]], hopping = (t, id, f = 10, h = .22) => (talk(id, t) ? abs(sin((t - S(id)) * f)) * h : 0), EARS = [[128, 22], [128, 22]];
  const BED = [-3.2, 0, -.6], SIT = [-3.2, .6, -1.1], LG = [[4, 88], [4, 88]], ST = [-.75, 0, 1.6]; // the troll in his bed / standing on the rug and looking up
  /** troll in bed: k = 1 sleeping, 0 sitting up; jolt = lifted by a stomp */
  const inBed = (t, o = {}) => troll.pose(t, { pos: [SIT[0], SIT[1] + (o.jolt ?? 0), SIT[2]], legs: LG, teddy: true, arms: [[12, 62], [12, 62]], mood: 'deadpan', ...o });
  /** stomp of a heavy goat at time a: everything below jumps */
  const jolt = (t, a, h = .5, d = .45) => (t > a && t < a + d ? h * 4 * ((t - a) / d) * (1 - (t - a) / d) : 0);
  const chap = ['hook', 'polite', 'came', 'every', 'again'];

  // ---------------------------------------------------------------- 1: who is on my bridge?
  function ch1(t) {
    const na = S('nap'), tr = S('trip1'), ba = S('baa') - .08, gr = S('grr') - .1, um = at('um', .55), up = t >= gr, hook = t < S('this') - .15;
    put(bed, BED, [0, 0, 0], 1);
    if (hook) troll.pose(t, { pos: ST, face: -8, mood: 'angry', look: [-.1, .8], headTilt: 14, arms: SCARED(t), hop: hopping(t, 'hook', 14, .16), squash: 1.05 });
    else if (!up) { const st = [0, .45, .9, 1.35].findLastIndex(q => t > tr + q), s0 = st < 0 ? 9 : t - tr - [0, .45, .9, 1.35][st]; inBed(t, { sleep: t < tr + .35 ? 1 : 0, mood: t < tr ? 'sleepy' : t < tr + .9 ? 'deadpan' : 'angry', headTilt: t < tr ? -6 + 3 * sin(t * 2.4) : 0, look: t > tr + .3 ? [0, .9] : [0, 0], jolt: jolt(t, tr + [0, .45, .9, 1.35][Math.max(0, st)], .1, .3), eyes: t > tr + 1.35 ? 1.1 : 1 }); }
    else troll.pose(t, { pos: ST, face: talk('grr', t) ? -6 : t > S('quiet') - .1 && t < um ? -6 : -14, headTilt: talk('grr', t) ? 0 : 12, mood: talk('quiet', t) ? 'happy' : t > S('brother') && t < S('quiet') ? 'surprised' : t > um ? 'deadpan' : talk('eatyou', t) && t > at('eatyou', .62) ? 'sleepy' : 'angry', look: [-.1, .75], arms: talk('eatyou', t) ? (t < at('eatyou', .55) ? [[70, 70], [70, 70]] : [[14, 40], [150, 50]]) : talk('quiet', t) ? [[20, 100], [20, 100]] : t < S('brother') ? 'hips' : undefined, hop: talk('eatyou', t) && t < at('eatyou', .5) ? .14 * abs(sin(t * 15)) : 0, cap: true });
    if (!hook || t > 0) { let x = -3.0, w, f = 0, o = {}; if (hook) { x = -2.4; } else if (t < tr - .05) x = null; else if (t < ba) { const u = clamp((t - tr) / 1.8); x = lerp(-9.4, -3.0, u); w = (t - tr) / .45 * PI; f = 84; } else if (t > um) { const u = t - um; x = -2.4 + 11 * u; w = u * 26; f = 84; } else x = t < gr ? -3.0 : -2.4;
      const lean = t >= gr && t < um ? 1 : 0; if (x != null && x < 14) pip.pose(t, { pos: deck(x, hook || lean ? 1.0 : 0), face: f || (hook ? 20 : lean ? 26 : 0), walk: w, lean: lean ? 14 : 0, headTilt: lean ? -16 : 0, look: hook || lean ? [.4, -.7] : [0, 0], mood: hook ? 'surprised' : talk('grr', t) ? 'surprised' : talk('brother', t) ? 'smug' : talk('um', t) && t < um ? 'scared' : 'happy', arms: talk('itis', t) ? [[150 + 14 * sin(t * 12), 10], [24, 0]] : talk('grass', t) ? [[24, 0], [96, 0]] : talk('brother', t) ? 'up' : undefined, hop: hopping(t, 'itis', 11, .2) + hopping(t, 'brother', 9, .2) });
      if (t > tr && t < ba) dust.at(t, tr + .9, deck(-6, .8), .6); if (t > um) dust2.at(t, um + .1, deck(-2.4, .4), .8); }
    const two = { at: [port ? -1.5 : -1.4, .1, .8], width: port ? 6 : 9, height: 7.2, tilt: 2, range: 3.4 };
    return [
      { t: 0, ...two, push: .16 },
      { t: S('this') - .15, at: [SIT[0], .5, .2], width: port ? 4.2 : 6, height: 3.9, tilt: 4, push: .1, range: 3 },
      { t: tr - .06, at: [port ? -4.0 : -4.2, .2, 0], width: port ? 6.6 : 11, height: 7.2, tilt: 2, push: .06, range: 4 },
      { t: ba, who: 'pip', size: 'mid', angle: 8, tilt: 2 },
      { t: gr, at: [ST[0], 0, ST[2]], width: port ? 4.6 : 6.6, height: 4.3, tilt: 3, push: .1 },
      { t: S('itis') - .08, at: deck(-2.3, 1), width: port ? 2.8 : 4.4, height: 2.5, tilt: -3, push: .08 },
      { t: S('eatyou') - .08, ...two, push: .08 },
      { t: at('eatyou', .55), at: [ST[0], .9, ST[2]], width: port ? 3.8 : 5.2, height: 3.3, tilt: 5, push: .05 },
      { t: S('brother') - .08, at: deck(-2.3, 1), width: port ? 2.8 : 4.4, height: 2.5, tilt: -3, push: .08 },
      { t: S('quiet') - .08, at: [ST[0], .9, ST[2]], width: port ? 3.6 : 5, height: 3.2, tilt: 5, push: .08 },
      { t: S('um') - .08, at: [port ? -1.2 : .4, .1, .8], width: port ? 6.4 : 10.5, height: 7.0, tilt: 2, push: 0, range: 4 },
    ];
  }

  // ---------------------------------------------------------------- 2: tippy toe
  function ch2(t) {
    const go = S('good') - .1, tp = S('tippy'), s1 = S('sq1'), s2 = S('sq2'), ru = S('rumble'), di = S('didit') - .06, aw = S('awake') - .1, xs = [[tp, -5.6], [s1, -3.5], [s1 + .02, -3.5], [s2, -3.5], [s2 + .55, -2.4], [s2 + .6, -2.4], [ru, -1.6], [E('tummy'), -1.6], [di, 5.6]];
    let x = -5.6; for (let i = 0; i + 1 < xs.length; i++) if (t >= xs[i][0]) x = lerp(xs[i][1], xs[i + 1][1], clamp((t - xs[i][0]) / Math.max(.02, xs[i + 1][0] - xs[i][0]))); const tip = (t > tp && t < s1) || (t > s2 && t < ru), run = t > E('tummy') + .05 && t < di; if (t >= di) x = 7.9;
    put(bed, BED); const open = t < tp ? 1 : 0, peek = (t > s1 && t < S('shh')) || (t > s2 && t < ru + 1.3);
    if (t < aw) inBed(t, { mood: t < tp ? (talk('good', t) ? 'happy' : 'deadpan') : t > ru ? 'angry' : peek ? 'deadpan' : 'sleepy', sleep: t > tp && !peek && t < ru ? .8 : 0, look: open || peek || t > ru ? [talk('good', t) ? 0 : .1, .9] : [0, 0], covers: 1, arms: t > ru || t > s2 + .6 ? EARS : [[12, 62], [12, 62]], eyes: peek ? 1.1 : 1, jolt: jolt(t, s1, .1, .25) + jolt(t, s2, .1, .25) + jolt(t, s2 + .6, .14, .25) });
    else troll.pose(t, { pos: [SIT[0], .95 + .7 * abs(sin((t - aw) * 7)), .3], mood: 'angry', arms: SCARED(t), legs: [[14, 0], [14, 0]], squash: 1 + .1 * sin((t - aw) * 14), look: [0, .2], shiver: 1 });
    const dy = .1 * abs(sin(t * 5)); bop.pose(t, { pos: deck(x, t < tp ? .9 : .2), face: t < tp ? 20 : t >= di ? (talk('didit', t) ? -4 : -30) : tip || run ? 80 : talk('shh', t) ? 30 : talk('tummy', t) ? 6 : 40, walk: tip ? (t - tp) * 6 : run ? t * 16 : undefined, lean: t < tp ? 12 : talk('shh', t) ? 24 : 0, headTilt: talk('shh', t) ? -24 : t < tp ? -10 : 0, hop: (tip ? dy : 0) + (talk('didit', t) ? .5 * abs(sin((t - di) * 9)) : 0), mood: t < tp ? 'happy' : talk('didit', t) ? 'happy' : talk('shh', t) ? 'angry' : t > aw ? 'surprised' : t > s1 && t < s1 + 1.3 || t > s2 + .55 ? 'scared' : 'smug', look: t < tp ? [.1, -.8] : talk('shh', t) ? [0, -.9] : t > s1 && t < S('shh') ? [.2, -.6] : talk('rumble', t) || talk('tummy', t) ? [0, -.8] : [0, 0], squash: 1 - .1 * toon.pulse(t, s1, .35) - .1 * toon.pulse(t, s2, .35) - .1 * toon.pulse(t, s2 + .6, .35) + (talk('rumble', t) ? .04 * sin(t * 44) : 0), arms: talk('didit', t) ? 'up' : talk('shh', t) ? [[14, 20], [18, 118]] : talk('rumble', t) || talk('tummy', t) ? [[14, 66], [14, 66]] : tip ? [[58, 40], [58, 40]] : undefined });
    pip.pose(t, { pos: deck(9.6, .2), face: -40, mood: 'happy', arms: talk('didit', t) ? 'up' : undefined, hop: talk('didit', t) ? .3 * abs(sin((t - di) * 10)) : 0 }); party.at(t, at('didit', .9), deck(8.4, 0).map((v, i) => v + (i === 1 ? 3.6 : 0)));
    const both = { at: [port ? -2.9 : -2.6, .3, 0], width: port ? 6.0 : 9, height: 7.4, tilt: 2, range: 4 }, foot = (x0, o) => ({ at: [x0, B.deck(x0) - .1, .2], width: port ? 3.2 : 5, height: 3.4, tilt: 3, ...o });
    return [
      { t: S('polite') - .3, at: [port ? -4.6 : -4.4, .3, .2], width: port ? 6.0 : 9, height: 7.6, tilt: 2, push: .1, range: 4 },
      { t: go, at: [SIT[0], .5, .2], width: port ? 4.2 : 6, height: 3.9, tilt: 4, push: .05, range: 3 },
      { t: tp - .06, ...foot(-4.5, { push: .05, width: port ? 4 : 6 }) }, { t: s1 - .02, ...both, push: .1 },
      { t: S('shh') - .08, ...foot(-3.3, { push: .1 }) }, { t: s2 - .04, ...both, push: .06 },
      { t: ru - .04, ...foot(-1.6, { push: .1, height: 3.2 }) },
      { t: E('tummy') + .1, at: [port ? 1.4 : 1.6, .3, 0], width: port ? 7 : 12, height: 7.6, tilt: 2, push: 0, range: 4 }, { t: di, at: deck(8.3, 0), width: port ? 4.2 : 6.6, height: 4.0, tilt: 1, push: .06, range: 3 },
      { t: aw, at: [SIT[0], .3, .2], width: port ? 4.6 : 7, height: 5.2, tilt: 3, push: .1, range: 3 },
    ];
  }

  // ---------------------------------------------------------------- 3: the big one
  function ch3(t) {
    const st = S('steps'), ns = S('notsc') - .1, wh = S('who3') - .1, he = S('hello') - .1, ho = S('hop'), l = ho + .35, S3 = [st, st + .8, st + 1.6], j = S3.reduce((v, q) => v + jolt(t, q, .55, .5), 0), up = t >= wh, XB = 1.4;
    const bj = j * .7; put(bed, [BED[0], bj, BED[2]], [.02 * sin(t * 40) * (bj > 0 ? 1 : 0), 0, .05 * sin(t * 30) * (bj > 0 ? 1 : 0)], 1);
    const fly = t > l ? (t < l + .45 ? 1.15 * sin((t - l) / .45 * PI / 2) : t < l + .8 ? 1.15 * (1 - ((t - l - .45) / .35) ** 2) : 0) : 0;
    if (!up) inBed(t, { jolt: j * 1.3, mood: 'scared', look: t > ns ? [.6 * sin(t * 3), .7] : [0, .9], arms: t > ns ? [[8, 84], [8, 84]] : [[60, 40], [60, 40]], squash: talk('notsc', t) ? 1 + .012 * sin(t * 50) : 1 });
    else troll.pose(t, { pos: [ST[0], fly, ST[2]], face: t < he ? 10 : 16, headTilt: (t < he ? 24 * ramp(t, at('who3', .3), at('who3', .7)) : 16) - (t > l + .8 ? 20 : 0), look: t > l + .8 ? [0, 0] : [.3, .9 * ramp(t, wh, at('who3', .6))], mood: t < he ? (t < at('who3', .4) ? 'angry' : 'surprised') : talk('hello', t) || t < S('voice') ? 'surprised' : talk('nice', t) ? 'happy' : t > l ? 'surprised' : 'deadpan', arms: talk('voice', t) ? [[60, 40], [60, 40]] : talk('nice', t) ? [[14, 20], [34, 110]] : t > l && t < l + .8 ? SCARED(t) : t < at('who3', .4) ? 'hips' : undefined, squash: t > l + .8 ? 1 - .3 * toon.pulse(t, l + .8, .4) : 1 + .1 * (fly > 0 ? 1 : 0) }); if (t > l + .45) put(dizzy, [ST[0], fly + 4.4 * (t > l + .8 ? .92 : 1), ST[2]], [0, 0, 0], .9), dizzy.spin(t, 1);
    const wx = t < ns ? lerp(-13.5, -8.6, clamp((t - st + .5) / 2.4)) : t < he ? -8.6 : XB, wk = t > st - .3 && t < st + 1.75 ? (t - st) / .8 * PI : undefined, hp = t > ho ? (t < l ? 1.1 * sin((t - ho) / .35 * PI) : 0) : 0; if (t < ns || t > at('who3', .45)) boom.pose(t, { pos: deck(t < ns ? wx : XB, .4), face: t < ns ? 78 : -14, walk: wk, hop: hp, squash: 1 - .14 * toon.pulse(t, l, .4), lean: t < ns ? 0 : 7, headTilt: t < ns ? 0 : -16, look: t < ns ? [0, 0] : [-.25, -.75], mood: 'happy', arms: talk('hello', t) ? [[24, 0], [130 + 14 * sin(t * 10), 10]] : talk('bow', t) && t > at('bow', .45) ? [[26, 88], [26, 88]] : talk('thanks', t) ? [[40, 70], [40, 70]] : undefined });
    const dk = [[-10.8, S3[0]], [-9.7, S3[1]], [-8.6, S3[2]]]; [dust, dust2, dust3].forEach((q, i) => q.at(t, dk[i][1], deck(dk[i][0], 1.2), 1.4)); if (t > l) dust.at(t, l, deck(XB, 1.6), 1.6); chips.at(t, l, deck(XB, 0), 1);
    const face = { at: [XB - .1, B.deck(XB) + 2.0, .4], width: port ? 4.4 : 6, height: 3.6, tilt: -4 }, tall = { at: [port ? .5 : .3, 0, .8], width: port ? 7 : 11, height: 10.4, tilt: 0, range: 5 };
    return [
      { t: S('came') - .3, at: [port ? -10.6 : -9.4, 3.6, 0], width: port ? 6 : 9, height: 5.6, tilt: 1, push: .06, range: 4 },
      { t: S3[1] - .1, at: [port ? -4.6 : -5.2, .1, 0], width: port ? 7.6 : 12, height: 9.6, tilt: 1, push: .1, range: 5 },
      { t: ns, at: [SIT[0], .5, .2], width: port ? 4.2 : 6, height: 3.9, tilt: 4, push: .12, range: 3 },
      { t: wh, at: [ST[0], .4, ST[2]], width: port ? 4.2 : 6, height: 4.0, tilt: 5, push: .02 }, { t: at('who3', .5), ...tall, move: .7, push: .03 },
      { t: he, ...face, push: .06 }, { t: S('blink') - .02, ...tall, push: .1 },
      { t: S('voice') - .08, at: [ST[0], .7, ST[2]], width: port ? 3.8 : 5.4, height: 3.6, tilt: 8, push: .06 }, { t: S('bow') - .08, ...face, push: .1 },
      { t: S('nice') - .08, at: [ST[0], .7, ST[2]], width: port ? 3.8 : 5.4, height: 3.6, tilt: 8, push: .06 }, { t: S('thanks') - .08, ...tall, push: .06 },
    ];
  }

  // ---------------------------------------------------------------- 4: the bridge is a drum
  const BT = ['beat1', 'beat2', 'beat3'], PX = [-4.4, -2.2, 2.6]; // pip, bop, boom on the bridge
  function ch4(t) {
    const b1 = S('beat1'), no = S('noise') - .06, ft = S('foot') - .06, tm = S('tum2') - .06, b3 = S('beat3'), lv = S('loveit') - .06, b4 = S('beat4'), ck = S('crack'), op = S('oops') - .06, fa = S('fall'), free = t >= tm + .4, tempo = .4, ph = (t - b1) / tempo, cur = BT.find(b => t >= S(b) && t < S(b) + (b === 'beat2' ? 1.6 : 3.2)), u = cur ? (t - S(cur)) / tempo % 4 : -1, st = (k, h) => (u >= k && u < k + 1 ? h * sin((u - k) * PI) : 0), froz = t >= ck, big = [0, .5, 1.0].map(q => b4 + q);
    B.crack(t > fa ? t - fa : -1); const land = (y0) => (t > fa ? Math.max(0, y0 - 10 * (t - fa) ** 2) : y0), sh = froz && t < fa ? .03 * sin(t * 60) : 0;
    // stomp lands at the END of each hop, on the beat of the pop word (hop starts one beat earlier)
    const pre = (k, h) => { if (!cur) return 0; const v = (t - S(cur)) / tempo, w = ((v - k + 1) % 4 + 4) % 4; return v > k - 1 && w < 1 ? h * sin(w * PI) : 0; }, all4 = (h) => big.reduce((v, q) => v + (t > q - .3 && t < q ? h * sin((t - q + .3) / .3 * PI) : 0), 0), sq = (k) => (cur ? .16 * toon.pulse(t, S(cur) + k * tempo, .3) + .16 * toon.pulse(t, S(cur) + (k + 4) * tempo, .3) : 0);
    const X = PX.map((x, i) => (t < b1 ? lerp(x - 9, x, ramp(t, S('every') - .4, b1 - .1, kit.ease.linear)) : x)), wk = t < b1 - .1, G = [pip, bop, boom], arr = t > lv;
    G.forEach((g, i) => { const y0 = B.deck(X[i]), y = land(y0); if (t > fa + .72 && t < fa + 5) { } const h = i === 0 ? pre(0, .5) + pre(1, .5) : i === 1 ? pre(2, .5) : pre(3, .7); g.pose(t, { pos: [X[i] + sh, y, .2], face: wk ? 80 : froz ? 0 : i === 2 ? -10 : 8, walk: wk ? t * (i === 2 ? 7 : 14) : undefined, hop: froz ? 0 : h + all4(.7), squash: 1 - (i === 0 ? sq(0) + sq(1) : i === 1 ? sq(2) : sq(3)), mood: froz ? (t > fa ? 'scared' : 'surprised') : 'happy', look: froz && t < fa ? [0, -.8] : [0, 0], legs: i === 0 && cur && h > 0 ? (u >= 3 || u < 0 ? [[0, 40], [0, 0]] : [[0, 0], [0, 40]]) : undefined, arms: t > fa ? SCARED(t) : froz ? (talk('oops', t) && i === 2 ? [[34, 74], [34, 74]] : [[60, 10], [60, 10]]) : talk('every', t) && i === 0 ? 'wave' : t > b3 && !froz ? [[120 + 30 * sin(ph * PI), 10], [120 - 30 * sin(ph * PI), 10]] : undefined, roll: t > fa ? (i - 1) * -14 * ramp(t, fa, fa + .5) : t > b3 && !froz ? 6 * sin(ph * PI / 1) : 0 }); });
    // the troll fights his own foot
    const TX = -.4, tap = t > at('noise', .8) && t < lv, dance = t >= b3 && t < ck, foot = tap ? 24 * Math.max(0, sin(ph * 2 * PI)) : 0; put(bed, [BED[0] - 1.2, jolt(t, big[2], .4), BED[2] - .4], [0, 0, 0], 1);
    const tb = t > tm + .3; troll.pose(t, { pos: [TX + (dance ? .5 * sin(ph * PI / 2) : 0), dance ? .35 * abs(sin(ph * PI)) : 0, 1.7], face: dance ? 22 * sin(ph * PI / 2) : 0, mood: froz ? (t > fa ? 'scared' : 'surprised') : dance || t > lv ? 'happy' : t < at('noise', 1) ? 'angry' : 'surprised', look: froz ? [0, .9] : talk('foot', t) || (t > ft - .3 && t < tm) ? [.2, -.9] : talk('tum2', t) ? [0, -.8] : dance ? [0, 0] : [0, .8], headTilt: froz ? 14 : talk('foot', t) || talk('tum2', t) ? -14 : dance ? 6 * sin(ph * PI) : t < ft ? 12 : 0, arms: froz ? (t > fa ? [[150, 30], [150, 30]] : [[60, 20], [60, 20]]) : dance ? [[100 + 50 * sin(ph * PI), 20], [100 - 50 * sin(ph * PI), 20]] : talk('noise', t) ? [[70, 60], [70, 60]] : talk('foot', t) ? [[14, 20], [30, 60]] : talk('tum2', t) ? [[22, 66], [22, 66]] : t < no ? EARS : undefined, legs: dance ? [[10, 40 * Math.max(0, sin(ph * PI))], [10, 40 * Math.max(0, -sin(ph * PI))]] : [[4, 0], [6, foot]], roll: dance ? 10 * sin(ph * PI) : tb ? 5 * sin(ph * PI) : 0, squash: tb && !dance && !froz ? 1 + .07 * sin(ph * 2 * PI) : dance ? 1 + .06 * sin(ph * 2 * PI) : 1 });
    if (dance) notes.at(t, { pos: [0, 3.4, 2] }); if (t > lv && t < ck) party.at(t, lv + .1, [0, 6, 1]); if (t >= b4) { chips.at(t, t < fa ? ck + .02 : fa + .1, deck(1, 0)); dust.at(t, big[0], deck(PX[2], 1.4), 1.2); dust2.at(t, big[1], deck(PX[2], 1.4), 1.3); dust3.at(t, big[2], deck(PX[2], 1.4), 1.6); } else { dust.at(t, b1 + 1.2, deck(PX[2], 1.4), 1); dust2.at(t, S('beat2') + 1.2, deck(PX[2], 1.4), 1); dust3.at(t, b3 + 1.2, deck(PX[2], 1.4), 1); } wet.at(t, fa + .75, [3.4, .4, 1.4]);
    const wide = { at: [port ? -.2 : -.4, 0, .6], width: port ? 9.2 : 13, height: 10.2, tilt: 1, range: 6 }, low = (y, h, o) => ({ at: [TX, y, 1.7], width: port ? 3.8 : 5.6, height: h, tilt: 4, ...o }), top = { at: [port ? -.4 : -.6, 4.5, .2], width: port ? 9 : 11, height: 5.8, tilt: 1, range: 5 };
    return [
      { t: S('every') - .4, ...top, push: .05 }, { t: b1 + 1.55, ...wide, push: .08 },
      { t: no, ...low(0, 4.3, { push: .1 }) }, { t: S('beat2') - .02, at: [TX + .1, -.1, 2.2], width: port ? 2.4 : 3.2, height: 1.4, tilt: 7, push: .05, headroom: false },
      { t: ft, ...low(0, 4.2, { push: .06, tilt: 8 }) }, { t: tm, ...low(.5, 3.5, { push: .12, tilt: 6 }) },
      { t: b3 - .02, ...wide, push: .16 }, { t: lv, ...low(.4, 4.3, { push: .1 }) }, { t: b4 - .05, ...wide, push: .04 },
      { t: ck - .02, ...top, push: .1 }, { t: op, at: [PX[2], 6.2, .4], width: port ? 4.6 : 6.4, height: 4.0, tilt: 1, push: .05 },
      { t: fa - .02, ...wide, push: 0 },
    ];
  }

  // ---------------------------------------------------------------- 5: good night, troll
  function ch5(t) {
    const on = S('onme') - .1, so = S('soft') - .1, fi = S('final') - .1, sn = S('snore1'), wh = S('whois') - .06, dr = S('dream') - .06, sg = S('sing') - .08, cu = S('cute') - .08, late = t >= so; B.crack(9);
    const rum = (t > sn && t < sn + 2.0 ? sin((t - sn) / 2 * PI) : 0), BP = [-.9, 0, 1.0], breath = .02 * sin(t * 2.2) + .05 * rum;
    put(bed, [-3.9, -.42, -.8], [0, .25, -.22], 1); bed.quilt.visible = true;
    // the big goat sits; the troll sinks into the wool
    boom.pose(t, { pos: late ? BP : [2.2, 0, .5], legs: [[14, 86], [14, 86]], hop: -.24, scale: 1, face: late ? 0 : -22, squash: 1 + breath + (rum ? .02 * sin(t * 60) * rum : 0), roll: talk('song', t) ? 3.5 * sin((t - S('song')) * 2.6) : 0, mood: t > sn && t < cu ? 'surprised' : 'happy', look: late ? (t > cu && t < dr ? [0, -.9] : t > wh && t < cu ? [.4, -.5] : t > sn ? [0, 0] : [-.1, -.5]) : [-.5, -.3], arms: talk('cute', t) ? [[18, 62], [16, 104]] : talk('onme', t) ? [[60, 40], [60, 40]] : late ? [[18, 62], [18, 62]] : undefined, headTilt: late ? -6 : 0 });
    if (!late) troll.pose(t, { pos: [-1.6, 0, 1.6], face: t > on ? 40 : talk('mybed', t) && t > at('mybed', .6) ? -50 : 0, cap: true, mood: t > on ? 'surprised' : 'sad', look: t > on ? [.4, .6] : t > S('mybed') && t < at('mybed', .55) ? [0, .8] : [-.4, -.3], arms: talk('mybed', t) ? [[70, 20], [70, 20]] : undefined });
    else troll.pose(t, { pos: [BP[0] + .06, .12 + breath, BP[2] + 2.3], legs: [[8, 62], [8, 62]], lean: -30, scale: .8, teddy: true, sleep: t > at('song', .6) ? 1 : 0, mood: talk('soft', t) || t > S('song') ? 'sleepy' : 'happy', arms: [[12, 62], [12, 62]], headTilt: -20 + 8 * rum, roll: 0, squash: 1 + .1 * rum + (rum ? .012 * sin(t * 70) : 0), look: [0, 0] });
    const lul = t > S('song') && t < fi; const PP = late ? [-4.6, 0, 1.6] : [3.6, .1, 2.6], QP = late ? [2.7, 0, 1.4] : [5.2, .1, 1.6], wide = t > sn + .15 && t < cu, nap = t > S('song') && t < sn + .1;
    pip.pose(t, { pos: PP, face: late ? (talk('whois', t) ? 22 : 24) : 0, roll: lul ? 6 * sin((t - S('song')) * 2.6) : 0, mood: nap ? 'sleepy' : wide ? (t > wh ? 'angry' : 'surprised') : t > cu ? 'deadpan' : 'happy', eyes: wide ? 1.15 : 1, hop: hopping(t, 'again', 10, .4) + hopping(t, 'whois', 14, .14) + .1 * rum * abs(sin(t * 30)), arms: talk('again', t) ? 'up' : talk('whois', t) ? SCARED(t) : rum > .2 ? EARS : undefined, look: late && !talk('whois', t) ? [.3, .1] : [0, 0] });
    bop.pose(t, { pos: QP, face: late ? -22 : -14, roll: lul ? 6 * sin((t - S('song')) * 2.6) : 0, mood: nap ? 'sleepy' : wide ? 'surprised' : t > cu ? 'deadpan' : late ? 'happy' : 'surprised', arms: rum > .2 ? EARS : late ? undefined : [[40, 10], [40, 10]], eyes: wide ? 1.1 : 1, hop: .1 * rum * abs(sin(t * 31 + 1)), look: late ? [-.3, .1] : [0, 0] });
    if (late) put(crown, [BP[0], 4.72 + 0 * breath, BP[2] + .25], [.1, .4, .06], 0.001);
    crown.visible = false; if (!late) wet.at(t, S('again') - .5, [3.4, .4, 1.4]);
    const all = { at: [port ? -.8 : -.9, 0, 1.4], width: port ? 8.4 : 11, height: 5.8, tilt: 4, range: 5 };
    return [
      { t: S('again') - .2, at: [port ? 3.8 : 3.4, 0, 1.6], width: port ? 5.4 : 8, height: 5.2, tilt: 4, push: .06, range: 4 },
      { t: S('mybed') - .08, at: [port ? -2.2 : -2.4, 0, .8], width: port ? 5.2 : 7.4, height: 4.5, tilt: 5, push: .08, range: 3.4 },
      { t: on, at: [port ? .9 : .6, 0, 1], width: port ? 6.6 : 8.6, height: 5.4, tilt: 3, push: .1, range: 4 },
      { t: so, at: [BP[0], .5, BP[2] + 1.4], width: port ? 4.2 : 5.8, height: 3.8, tilt: 4, push: .08, range: 3 },
      { t: sg, at: [BP[0], 2.0, BP[2] + .6], width: port ? 4.4 : 6, height: 3.2, tilt: 3, push: .06, range: 3 }, { t: S('song') - .06, ...all, push: .1 }, { t: fi, at: [BP[0], .6, BP[2] + 1.4], width: port ? 4.4 : 6.2, height: 4.1, tilt: 4, push: .1, range: 3 }, { t: S('still') - .02, ...all, push: .06 }, { t: sn - .02, ...all, push: -.05 },
      { t: wh, at: [PP[0] + .1, 0, PP[2]], width: port ? 2.8 : 4.4, height: 2.5, tilt: 3, push: .1 },
      { t: cu, at: [BP[0], 1.6, BP[2] + .8], width: port ? 4.4 : 6, height: 3.6, tilt: 3, push: .08, range: 3 },
      { t: dr, at: [BP[0], .8, BP[2] + 1.4], width: port ? 3.8 : 5.4, height: 3.4, tilt: 4, push: .14, range: 3 },
    ];
  }

  const chapters = [ch1, ch2, ch3, ch4, ch5];
  return {
    update(t) {
      const n = Math.max(0, chap.findLastIndex(c => t >= S(c) - .3)); B.crack(-1); B.update(t); [...things, ...bursts, ...poofs, ...streams].forEach(o => { o.visible = false; }); bed.scale.setScalar(1);
      const list = chapters[n](t), sn = S('snore1'), P = (a, k, d = .35) => k * toon.pulse(t, a, d), st = S('steps'), b4 = S('beat4');
      return toon.frame(t, { sky: B.sky, camera: toon.shots(t, list), shake: P(st, .8) + P(st + .8, 1) + P(st + 1.6, 1.3) + P(S('hop') + .35, 1.5) + ['beat1', 'beat3'].reduce((v, b) => v + P(S(b) + 1.2, .5) + P(S(b) + 2.8, .5), P(S('beat2') + 1.2, .5)) + P(b4, .7) + P(b4 + .5, .9) + P(b4 + 1, 1.3) + P(S('fall') + .75, 1.4, .5) + (t > sn && t < sn + 2 ? .5 * sin((t - sn) / 2 * PI) : 0) });
    },
  };
}
