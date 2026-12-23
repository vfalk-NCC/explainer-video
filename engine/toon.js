// Toon library: the four recurring characters, sets, props, automatic framing and pop words for "style": "toon" videos.
// Used by videos/<slug>/scene.js:  import { createToon } from '/engine/toon.js';
// Everything is a pure function of t (the renderer seeks to arbitrary times) - no Math.random, no state between frames.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const CAST = await (await fetch(new URL('./toon-cast.json', import.meta.url))).json();

const POP_COLORS = ['#ffd23f', '#6ff0ff', '#ff6fb5', '#9dff7a'];
await document.fonts.load('700 40px Fredoka');
const MOODS = { // lid 0 open..1 shut, brow degrees (+ = inner end up), up = brow lift, smile -1..1, eye = size, open = mouth
  happy: { lid: .1, brow: 6, up: .15, smile: 1 }, angry: { lid: .36, brow: -24, up: -.15, smile: -.7 },
  scared: { lid: 0, brow: 24, up: .35, smile: -.5, eye: 1.16 }, sad: { lid: .38, brow: 26, up: .1, smile: -1 },
  smug: { lid: .46, brow: -6, up: .1, smile: .8 }, surprised: { lid: 0, brow: 6, up: .55, smile: 0, eye: 1.22, open: .7 },
  deadpan: { lid: .5, brow: 0, up: -.05, smile: 0 }, sleepy: { lid: .85, brow: 10, up: 0, smile: .2 },
};

export function createToon({ THREE, kit, scene, T, W, H, orient }) {
  const { clamp, lerp, ramp, rand, ease } = kit, D = Math.PI / 180;
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .62, metalness: 0, ...o });
  const mesh = (geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; return m; };
  const ball = (r, mat, pos, scale) => mesh(new THREE.SphereGeometry(r, 36, 24), mat, pos, scale);
  const capsule = (r, len, mat, pos, rot) => mesh(new THREE.CapsuleGeometry(r, len, 8, 20), mat, pos, [1, 1, 1], rot);
  const cone = (r, h, mat, pos, rot, seg = 20) => mesh(new THREE.ConeGeometry(r, h, seg), mat, pos, [1, 1, 1], rot);
  const cyl = (r, h, mat, pos, rot) => mesh(new THREE.CylinderGeometry(r, r, h, 20), mat, pos, [1, 1, 1], rot);
  const rbox = (w, h, d, r, mat, pos, rot) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat, pos, [1, 1, 1], rot);
  const group = (pos = [0, 0, 0], ...kids) => { const g = new THREE.Group(); g.position.set(...pos); if (kids.length) g.add(...kids); return g; };
  const white = M(0xffffff, { roughness: .3 }), black = M(0x14121c, { roughness: .25 }), dark = M(0x4a1526), tongue = M(0xff6f7d);

  // ------------------------------------------------------------ beats
  const beatsOf = (who) => T.beats.filter(b => b.who === who);
  /** mouth opening 0..1 from the loudness of this character's voice */
  const mouth = (who, t) => { const b = T.beats.find(b => b.who === who && t >= b.start && t < b.end); return b ? (b.env?.length ? b.env[Math.min(b.env.length - 1, Math.floor((t - b.start) * 30))] : Math.abs(Math.sin(t * 14)) * .7) : 0; };
  const talking = (who, t) => T.beats.some(b => b.who === who && b.say && t >= b.start && t < b.end);
  /** seconds since the signature beat began, or -1 */
  const sigTime = (who, t) => { const b = T.beats.find(b => b.who === who && b.signature && t >= b.start && t < b.end + 1); return b ? t - b.start : -1; };
  // signature sfx/word times are fractions of the line's length, so they follow the voice
  const sigAt = (who) => { const b = T.beats.find(b => b.who === who && b.signature), d = b ? b.end - b.start : 1.5; return CAST[who].signature.sfx.map(s => s[1] * d); };
  const pulse = (s, at, len = .35) => (s < at || s > at + len ? 0 : Math.sin(Math.PI * (s - at) / len));

  // ------------------------------------------------------------ face parts
  function eye(r, iris, lidMat, pos, flat = .62) {
    const g = group(pos), ir = ball(r * .6, M(iris, { roughness: .25 })), pu = ball(r * .4, black), hi = ball(r * .15, M(0xffffff, { emissive: 0xffffff, emissiveIntensity: .7 }));
    const lid = mesh(new THREE.SphereGeometry(r * 1.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
    lidMat.side = THREE.DoubleSide; g.add(ball(r, white), ir, pu, hi, lid);
    g.set = (look, closed, size = 1) => {
      const x = clamp(look[0], -1, 1) * .5, y = clamp(look[1], -1, 1) * .45, z = Math.sqrt(1 - x * x - y * y);
      ir.position.set(x * r * .55, y * r * .55, z * r * .47); pu.position.set(x * r * .84, y * r * .84, z * r * .72); hi.position.set(x * r * .84 - r * .14, y * r * .84 + r * .2, z * r * 1.0);
      lid.rotation.x = lerp(-78, 88, closed) * D; hi.visible = closed < .42; g.scale.set(size, size, size * flat);
    };
    return g;
  }
  function mouthPart(w, mat, pos) {
    const g = group(pos), hole = ball(w * .72, dark, [0, 0, 0], [1, .6, .4]), tg = ball(w * .42, tongue, [0, -w * .22, w * .1], [1, .5, .5]);
    const arc = mesh(new THREE.TorusGeometry(w * .72, w * .085, 8, 28, Math.PI), mat); g.add(hole, tg, arc);
    g.set = (open, smile) => {
      const o = clamp(open); hole.visible = tg.visible = o > .1; arc.visible = !hole.visible;
      hole.scale.set(1 - .18 * o, .18 + .78 * o, .4); tg.scale.y = .5 * o; tg.position.y = -w * .4 * o;
      const s = Math.abs(smile) < .12 ? .06 : smile * .62; arc.scale.set(1, -s, 1); arc.position.y = s * w * .35;
    };
    return g;
  }
  const brow = (len, r, mat, pos) => { const m = capsule(r, len, mat, pos, [0, 0, 90 * D]); m.userData.y = pos[1]; return m; };
  /** limb hanging from its joint; set(out, fwd) in degrees: 0 = down, 90 = straight out, 170 = up */
  const limb = (side, pos, ...parts) => { const g = group(pos, ...parts); g.rotation.order = 'YXZ'; g.set = (out = 12, fwd = 0) => g.rotation.set(-fwd * D, 0, side * out * D); return g; };

  // ------------------------------------------------------------ the four characters (feet at y = 0, facing +z)
  function tumbo() { // giant teal softie: pear body, cream belly, stubby horns, orange tuft
    const skin = M(0x25b9ab), deep = M(0x178a86), cream = M(0xfff0cf), horn = M(0xffe3a3), hair = M(0xff8f1f), lid = M(0x1fa195), nail = M(0xfff7e6);
    const pear = [[0, .45], [.9, .5], [1.5, .85], [1.78, 1.45], [1.66, 2.1], [1.3, 2.75], [.95, 3.15], [0, 3.3]].map(p => new THREE.Vector2(...p));
    const body = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pear).getPoints(64).map(p => (p.x = Math.max(0, p.x), p)), 96), skin); skin.side = THREE.DoubleSide;
    const belly = mesh(new THREE.SphereGeometry(1.4, 96, 64), cream, [0, 1.62, .62], [1, 1.02, .88]);
    const hd = group([0, 3.55, 0]), eyes = [-1, 1].map(s => eye(.36, 0x6b3fa0, lid, [s * .46, .34, .92]));
    const mo = mouthPart(.55, black, [0, -.45, 1.42]);
    const brows = [-1, 1].map(s => brow(.36, .075, deep, [s * .48, .86, 1.0]));
    hd.add(ball(1.22, skin, [0, 0, 0], [1.06, .96, 1]), ball(.8, cream, [0, -.3, .72], [1.12, .74, .86]), ball(.3, black, [0, .02, 1.36], [1.25, .85, .8]), mo, ...eyes, ...brows,
      ...[-1, 1].flatMap(s => [cone(.2, .62, horn, [s * .62, 1.2, 0], [0, 0, -s * 22 * D]), ball(.34, skin, [s * 1.36, .3, -.1], [1, .62, .5]), ball(.2, M(0xff9db0), [s * 1.42, .3, .02], [1, .6, .5])]),
      ...[-.24, 0, .24].map((x, i) => cone(.17, .72 - Math.abs(x), hair, [x, 1.34, .1], [.25, 0, -x * 1.8])));
    const arms = [-1, 1].map(s => limb(s, [s * 1.12, 2.62, .1], capsule(.36, 1.0, skin, [0, -.65, 0]), ball(.46, cream, [0, -1.42, .04], [1, .9, 1])));
    const legs = [-1, 1].map(s => limb(s, [s * .82, 1.0, 0], capsule(.55, .2, skin, [0, -.35, 0]), ball(.68, skin, [0, -.7, .3], [1, .46, 1.35]), ...[-.36, 0, .36].map(x => ball(.17, nail, [x, -.72, 1.12 - Math.abs(x) * .4]))));
    const spots = [[1.3, 2.2, -.9], [-1.2, 1.7, -1.2], [.3, 2.6, -1.2], [-.6, 2.4, -1.25]].map(p => ball(.3, deep, p, [1, 1, .6]));
    return { parts: [body, belly, hd, ...arms, ...legs, ...spots], head: hd, eyes, brows, mouth: mo, arms, legs, rest: 16, headY: 3.6,
      sig(s) { const p = Math.max(...sigAt('tumbo').map(a => pulse(s, a, .38))); belly.scale.set(1 + .16 * p, 1.02 - .1 * p, .88 + .2 * p); return s < 0 ? null : { squash: 1 - .12 * p, arms: [[38 - 20 * p, 62], [38 - 20 * p, 62]], shake: 1.6 * p, open: .9 * p, mood: 'happy' }; } };
  }
  function zinka() { // tiny purple speedster with electric yellow spikes and orange sneakers
    const fur = M(0x7a3cf0), light = M(0xe6d4ff), spike = M(0xffd21f, { emissive: 0xffb300, emissiveIntensity: .12 }), shoe = M(0xff5a36), lid = M(0x6a2fdc);
    const hd = group([0, 1.12, 0]), eyes = [-1, 1].map(s => eye(.23, 0x18a86b, lid, [s * .235, .06, .44]));
    const mo = mouthPart(.2, black, [0, -.27, .53]), brows = [-1, 1].map(s => brow(.17, .035, spike, [s * .25, .38, .47])), spikes = [];
    for (let r = 0; r < 4; r++) for (let i = -1; i <= 1; i++) { const a = (8 + r * 40) * D, b = i * 34 * D, d = new THREE.Vector3(Math.sin(b), Math.cos(a) * Math.cos(b), -Math.sin(a) * Math.cos(b)).normalize();
      const h = .52 - .05 * r - .08 * Math.abs(i), c = cone(.13, h, spike, d.clone().multiplyScalar(.52 + h * .32).toArray(), [0, 0, 0], 4); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); c.userData.h = c.position.clone(); spikes.push(c); }
    hd.add(ball(.58, fur, [0, 0, 0], [1.08, .96, .95]), ball(.4, light, [0, -.14, .26], [1.12, .82, .8]), ball(.07, black, [0, -.08, .62], [1.3, .9, 1]), mo, ...eyes, ...brows, ...spikes,
      ...[-1, 1].map(s => ball(.17, fur, [s * .5, .42, .02], [.8, 1.2, .5])));
    const arms = [-1, 1].map(s => limb(s, [s * .3, .7, .02], capsule(.075, .22, fur, [0, -.17, 0]), ball(.12, light, [0, -.36, 0])));
    const legs = [-1, 1].map(s => limb(s, [s * .16, .34, 0], capsule(.08, .12, fur, [0, -.1, 0]), ball(.16, shoe, [0, -.25, .08], [.9, .56, 1.45]), ball(.15, white, [0, -.3, .08], [.95, .25, 1.5])));
    const bolt = [cone(.1, .4, spike, [0, .5, -.42], [-1.9, 0, 0], 4), cone(.08, .34, spike, [0, .68, -.66], [-.5, 0, 0], 4)];
    return { parts: [ball(.36, fur, [0, .56, 0], [1, 1.1, .92]), ball(.27, light, [0, .53, .14], [.95, 1.05, .8]), hd, ...arms, ...legs, ...bolt], head: hd, eyes, brows, mouth: mo, arms, legs, rest: 28, headY: 1.15,
      sig(s, t) { const on = s < 0 ? 0 : s < sigAt('zinka')[2] ? .35 : 1 - ramp(s, sigAt('zinka')[2] + .5, sigAt('zinka')[2] + 1); spike.emissiveIntensity = .12 + 1.5 * on * (.6 + .4 * Math.sin(t * 70));
        spikes.forEach((c, i) => { c.scale.setScalar(1 + .4 * on); c.position.copy(c.userData.h).multiplyScalar(1 + .12 * on); });
        return s < 0 ? null : { dx: .05 * on * Math.sin(t * 83), squash: 1 + .06 * Math.sin(t * 61) * on, arms: s < sigAt('zinka')[2] ? [[60, 40], [60, 40]] : [[150, 10], [150, 10]], shake: .5 * on, mood: 'happy' }; } };
  }
  function klonk() { // well-meaning toaster robot: every idea pops up as toast (and is usually bad)
    const shell = M(0xff6a45, { roughness: .35 }), panel = M(0xffe9cc), metal = M(0xaab4c4, { roughness: .3, metalness: .35 }), slot = M(0x2a1c22), crust = M(0xb9702f), crumb = M(0xf7cf8b), bulb = M(0xfff2a8, { emissive: 0xffdd33, emissiveIntensity: .15 }), lid = M(0xe0532f), blue = M(0x2c6fe0);
    const hd = group([0, 1.55, 0]), eyes = [-1, 1].map(s => eye(.29, 0x2c9be8, lid, [s * .38, .2, .78])), mo = mouthPart(.34, black, [0, -.32, .8]), brows = [-1, 1].map(s => brow(.26, .05, slot, [s * .4, .6, .82]));
    const toast = group([0, .5, 0], rbox(.95, .85, .16, .08, crust), rbox(.8, .7, .24, .07, crumb)), lever = group([1.06, .3, 0], rbox(.28, .13, .34, .06, slot, [.1, 0, 0])), light = ball(.13, bulb, [-.62, 1.32, 0]);
    hd.add(rbox(1.9, 1.5, 1.3, .3, shell), rbox(1.6, 1.16, .2, .09, panel, [0, 0, .64]), rbox(1.25, .1, .34, .04, slot, [0, .75, 0]), rbox(.06, .8, .16, .03, slot, [.95, 0, 0]), cyl(.035, .55, metal, [-.62, 1.0, 0]), toast, lever, light, mo, ...eyes, ...brows, ...[-1, 1].map(s => ball(.1, blue, [s * .66, -.38, .74], [1, 1, .4])));
    const arms = [-1, 1].map(s => limb(s, [s * .98, 1.45, 0], ball(.17, metal), cyl(.085, .7, metal, [0, -.36, 0]), ball(.23, blue, [0, -.8, 0]), ball(.1, blue, [-s * .18, -.74, .1])));
    const legs = [-1, 1].map(s => limb(s, [s * .5, .82, 0], cyl(.1, .6, metal, [0, -.35, 0]), rbox(.5, .26, .74, .12, blue, [0, -.69, .1])));
    return { parts: [hd, ...arms, ...legs], head: hd, eyes, brows, mouth: mo, arms, legs, rest: 14, headY: 1.75,
      sig(s, t, o) { const a = sigAt('klonk')[2], up = o.toast ?? (s < 0 ? 0 : s < a ? -.12 : ease.outBack(clamp((s - a) / .22)) * (1 - ramp(s, a + .8, a + 1.1)));
        toast.position.y = .27 + .75 * up; toast.rotation.z = up > .2 ? .12 * Math.sin(t * 9) : 0; lever.position.y = .3 - (s >= 0 && s < a ? .5 * ramp(s, 0, .15) : 0); bulb.emissiveIntensity = s >= a ? 1.6 : .15;
        return s < 0 ? null : { dx: s < a ? .03 * Math.sin(t * 75) : 0, dy: .5 * pulse(s, a, .4), squash: s < a ? .95 : 1.04, arms: s < a ? [[20, 20], [20, 20]] : [[35, 30], [160, 10]], shake: .6 * pulse(s, a, .3), mood: s < a ? 'deadpan' : 'surprised' }; } };
  }
  function gerda() { // very tall, very unimpressed pink bird with pearls, a tiny hat and an elastic neck
    const pink = M(0xff78ae), hot = M(0xe84a8a), beakM = M(0xffa51f), pearl = M(0xffffff, { roughness: .15 }), shadow = M(0x37c6c0), navy = M(0x2b2f77);
    const L0 = 1.35, hd = group([0, 3.75, .34]), neck = mesh(new THREE.CylinderGeometry(.17, .24, 1, 24), pink), pearls = Array.from({ length: 10 }, (_, i) => ball(.085, pearl, [Math.cos(i / 10 * 6.283) * .27, 2.36 + .05 * Math.sin(i / 10 * 6.283), .3 + Math.sin(i / 10 * 6.283) * .25]));
    const eyes = [-1, 1].map(s => eye(.21, 0x2b2f77, shadow, [s * .2, .14, .28])), brows = [-1, 1].map(s => brow(.15, .03, hot, [s * .22, .42, .3]));
    const top = ball(.24, beakM, [0, 0, 0], [.95, .5, 1.75]), low = group([0, -.16, .34], ball(.2, M(0xe88510), [0, -.03, .22], [.9, .34, 1.5])), beak = group([0, -.08, .6], top);
    hd.add(ball(.42, pink, [0, 0, 0], [1, 1.02, .98]), beak, low, ...eyes, ...brows, cyl(.3, .05, navy, [.06, .42, -.06], [0, 0, -.18]), cyl(.18, .26, navy, [.09, .55, -.06], [0, 0, -.18]), ball(.09, M(0xffd23f), [.26, .5, .08]));
    const arms = [-1, 1].map(s => limb(s, [s * .72, 2.1, 0], ball(.42, hot, [0, -.42, -.04], [.36, 1.15, .85]), ball(.26, pink, [s * .06, -.75, -.1], [.34, 1, .8])));
    const legs = [-1, 1].map(s => limb(s, [s * .3, 1.25, 0], cyl(.055, 1.2, beakM, [0, -.6, 0]), ball(.09, beakM, [0, -.55, 0]), ball(.26, beakM, [0, -1.19, .12], [.95, .22, 1.35])));
    const tail = [-.3, 0, .3].map(x => cone(.17, .75, hot, [x, 2.05, -1.0], [-2.1, 0, -x], 12));
    return { parts: [ball(.86, pink, [0, 1.78, 0], [.92, .84, 1.12]), neck, hd, ...pearls, ...arms, ...legs, ...tail], head: hd, eyes, brows, arms, legs, rest: 8, headY: 3.75, defaultMood: 'deadpan',
      mouth: { set(o) { low.rotation.x = .55 * o; beak.rotation.x = -.16 * o; } },
      sig(s, t, o) { const a = sigAt('gerda')[1], ext = (o.neck ?? 0) + (s < 0 ? 0 : s < a ? 1.3 * ramp(s, .1, a) : 1.3 * (1 - ramp(s, a + .35, a + .8)));
        const len = L0 + ext; neck.scale.y = len; neck.position.set(0, 2.25 + len / 2 - .1, .33); hd.position.y = 3.75 + ext; neck.scale.x = neck.scale.z = 1 / Math.sqrt(1 + ext * .35);
        return s < 0 ? null : { headYaw: s >= a ? 34 * Math.sin((s - a) * 17) * (1 - ramp(s, a + .4, a + .85)) : 0, mood: s < a ? 'smug' : 'deadpan', shake: .4 * pulse(s, a, .3) }; } };
  }

  // ------------------------------------------------------------ shared rig
  const build = { tumbo, zinka, klonk, gerda }, cast = {}, state = {};
  let shake = 0;
  for (const who of Object.keys(build)) {
    const r = build[who](), outer = new THREE.Group(), inner = new THREE.Group();
    inner.add(...r.parts); outer.add(inner); outer.visible = false; scene.add(outer);
    /**
     * pose(t, o) once per frame for every character on screen (one that is not posed is hidden).
     * o: pos [x,y,z], face (deg, 0 = camera, 90 = right), scale, mood, look [x,y] (-1..1), arms [[out,fwd] left,right] or 'up'|'hips'|'wave'|'reach'|'flap',
     *    walk (phase, e.g. distance*2), hop (height), squash (1 = normal, <1 flat, >1 tall), lean, roll (deg), headYaw, headTilt, still; klonk: toast; gerda: neck
     */
    const pose = (t, o = {}) => {
      const seed = who.length * 1.7 + who.charCodeAt(0), s = sigTime(who, t), sg = r.sig(s, t, o) || {}, talk = talking(who, t);
      const m = MOODS[sg.mood ?? o.mood ?? r.defaultMood ?? 'happy'] ?? (() => { throw new Error(`unknown mood "${o.mood}"`); })();
      const pos = o.pos ?? [0, 0, 0], sc = o.scale ?? 1, w = o.walk, br = o.still ? 0 : Math.sin(t * 2.6 + seed), open = Math.max(mouth(who, t), sg.open ?? 0, talk ? 0 : m.open ?? 0);
      outer.visible = true; outer.position.set(pos[0] + (sg.dx ?? 0) * sc, pos[1] + ((o.hop ?? 0) + (sg.dy ?? 0) + (w == null ? 0 : Math.abs(Math.sin(w)) * .09 * r.headY / 2)) * sc, pos[2]);
      outer.rotation.set(0, (o.face ?? 0) * D, 0); outer.scale.setScalar(sc);
      const q = (o.squash ?? 1) * (sg.squash ?? 1) * (1 + .012 * br + (talk ? .03 * open : 0)); inner.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
      inner.rotation.set((o.lean ?? 0) * D, 0, ((o.roll ?? 0) + (w == null ? 0 : 5 * Math.sin(w))) * D);
      r.head.rotation.set((-(o.headTilt ?? 0) - (talk ? 6 * open : 0)) * D, ((o.headYaw ?? 0) + (sg.headYaw ?? 0)) * D, (talk ? 4 * Math.sin(t * 5 + seed) : 1.5 * br) * D);
      const bk = (t + seed * .37) % 3.1, blink = o.still ? 0 : bk < .16 ? Math.sin(bk / .16 * Math.PI) : 0;
      r.eyes.forEach(e => e.set(o.look ?? [0, 0], Math.max(m.lid, blink), m.eye ?? 1));
      r.brows.forEach((b, i) => { const k = i ? 1 : -1; b.rotation.z = (90 - k * m.brow) * D; b.position.y = b.userData.y * (1 + .16 * m.up); });
      r.mouth.set(open, m.smile);
      const A = { up: [[160, 8], [160, 8]], hips: [[42, -10], [42, -10]], wave: [[r.rest, 0], [150 + 18 * Math.sin(t * 11), 10]], reach: [[14, 85], [14, 85]], flap: [[90 + 55 * Math.sin(t * 24), 0], [90 + 55 * Math.sin(t * 24), 0]] };
      if (typeof o.arms === 'string' && !A[o.arms]) throw new Error(`unknown arms "${o.arms}" - use ${Object.keys(A).join(', ')} or [[out,fwd],[out,fwd]]`);
      const ar = sg.arms ?? (typeof o.arms === 'string' ? A[o.arms] : o.arms) ?? [0, 1].map(i => [r.rest + 2 * br + (talk ? 16 * open : 0), w == null ? (talk ? 22 * open : 0) : 34 * Math.sin(w + i * Math.PI)]);
      r.arms.forEach((a, i) => a.set(...ar[i])); r.legs.forEach((l, i) => l.set(0, w == null ? 0 : 36 * Math.sin(w + (1 - i) * Math.PI)));
      shake = Math.max(shake, (sg.shake ?? 0) * Math.min(2, sc));
      state[who] = { pos, sc, w: CAST[who].size[0] * sc, h: (CAST[who].size[1] + (who === 'gerda' ? (o.neck ?? 0) + (s >= 0 ? 1.3 : 0) : who === 'klonk' && s >= 0 ? .8 : 0)) * sc };
      return cast[who];
    };
    cast[who] = { who, group: outer, pose, height: CAST[who].size[1], sigTime: (t) => sigTime(who, t) };
  }

  // ------------------------------------------------------------ camera: frames characters in any aspect
  const FOV = 32, tanV = Math.tan(FOV / 2 * D), tanH = tanV * W / H;
  function frameShot(s) {
    const who = s.who ? [].concat(s.who) : null, box = who
      ? who.map(w => { const c = state[w]; if (!c) throw new Error(`shot frames "${w}", but it is not posed at this time`); const cut = s.size === 'close' ? .52 : 0; return [c.pos[0] - c.w / 2, c.pos[0] + c.w / 2, c.pos[1] + c.h * cut, c.pos[1] + c.h, c.pos[2]]; })
      : [[s.at[0] - (s.width ?? 6) / 2, s.at[0] + (s.width ?? 6) / 2, s.at[1], s.at[1] + (s.height ?? 4), s.at[2]]];
    if (s.headroom) box.forEach(b => { b[3] += (orient === 'landscape' ? .34 : .5) * (b[3] - b[2]); });
    const lo = (i) => Math.min(...box.map(b => b[i])), hi = (i) => Math.max(...box.map(b => b[i]));
    const w = hi(1) - lo(0), h = hi(3) - lo(2), m = { wide: 1.55, mid: 1.16, close: 1.12 }[s.size ?? 'mid'], low = orient === 'landscape' ? .2 : .06; // room for captions below
    const d = Math.max(h * (1 + low) / 2 / tanV, w / 2 / tanH) * m * (s.zoom ?? 1) + Math.max(...box.map(b => b[1] - b[0])) * .3, a = (s.angle ?? 0) * D, e = (s.tilt ?? 6) * D;
    const target = [(lo(0) + hi(1)) / 2, lo(2) + h * (.5 - low / 2), (lo(4) + hi(4)) / 2];
    const pos = [target[0] + d * Math.sin(a) * Math.cos(e), Math.max(.35, target[1] + d * Math.sin(e)), target[2] + d * Math.cos(a) * Math.cos(e)];
    return { pos, target, fov: FOV, k: { landscape: 1, portrait: 1, square: 1 } };
  }
  /** shots(t, [{ t, who|at, size: wide|mid|close, angle, tilt, zoom, push, move }]) - a hard cut at each t, or a glide of `move` seconds */
  function shots(t, list) {
    let i = 0; while (i + 1 < list.length && list[i + 1].t <= t) i++;
    const one = (k) => { const s = list[k], end = list[k + 1]?.t ?? T.duration, c = frameShot({ headroom: popList.some(q => q.a < end - .1 && q.b > s.t + .5), ...s }),  p = 1 - (s.push ?? .06) * clamp((t - s.t) / Math.max(.5, end - s.t)); c.pos = c.pos.map((v, j) => c.target[j] + (v - c.target[j]) * p); return c; };
    const cur = one(i), mv = list[i].move; if (!mv || !i || t > list[i].t + mv) return cur;
    const prev = one(i - 1), k = ramp(t, list[i].t, list[i].t + mv); return { ...cur, pos: kit.lerp3(prev.pos, cur.pos, k), target: kit.lerp3(prev.target, cur.target, k) };
  }

  // ------------------------------------------------------------ pop words
  const cx = document.createElement('canvas').getContext('2d'), popPx = Math.min(W, H) / 100 * (orient === 'landscape' ? 11.5 : 13); // = .pop font size in player.css
  const textWidth = (s) => { cx.font = `700 ${popPx}px Fredoka`; return cx.measureText(s).width + popPx * .3; };
  const popList = T.beats.flatMap(b => {
    const txt = b.signature ? CAST[b.who].signature.pop : b.pop; if (!txt) return [];
    const words = b.signature ? txt.replace(/\.\.\./g, '').split(/[\s-]+/).reduce((a, w) => (a.length && a.at(-1).length < 3 && b.who === 'gerda' ? (a[a.length - 1] += '-' + w, a) : (a.push(w), a)), []) : txt.split('|');
    const at = b.signature ? sigAt(b.who) : words.map((_, i) => i * Math.min(.35, (b.end - b.start) / words.length));
    const land = orient === 'landscape';
    return words.map((text, i) => { // one huge word at a time, as wide as the frame allows (measured in the pop font)
      const start = b.start + (at[i] ?? i * .4), end = i + 1 < words.length ? b.start + at[i + 1] : b.end + .45;
      return { text, a: start, b: end, color: POP_COLORS[i % 4], rot: [-4, 3, -3, 4][i % 4], x: .5, y: land ? .14 : .165, size: Math.min(land ? 1.4 : 2.3, (land ? .8 : .9) * W / textWidth(text)) }; });
  });
  /** last call of update(t): adds shake + pop words and hides characters that were not posed */
  function frame(t, out) {
    for (const w of Object.keys(cast)) if (!state[w]) cast[w].group.visible = false; else delete state[w];
    const sh = Math.max(shake, out.shake ?? 0); shake = 0;
    return { ...out, shake: sh, pops: [...popList.filter(p => t >= p.a && t < p.b).map(p => ({ ...p, p: ease.outBack(clamp((t - p.a) / .2)) * (t > p.b - .12 && !popList.some(q => q !== p && Math.abs(q.a - p.b) < .01) ? (p.b - t) / .12 : 1) })), ...(out.pops ?? [])] };
  }

  // ------------------------------------------------------------ light
  /** light('day'|'sunset'|'night'|'show', extent): bright and candy-coloured; extent = half-size of the shadowed area (raise it for a giant Tumbo) */
  function light(time = 'day', extent = 22) {
    const [sunK, hemiK, sun, sky] = { day: [2.9, 2.0, 0xfff2da, 0xe8f4ff], sunset: [2.6, 1.9, 0xffc890, 0xe0d0ff], night: [1.5, 1.7, 0xbccbff, 0xa9b4ff], show: [2.8, 1.8, 0xffffff, 0xd8ccff] }[time];
    const l = kit.lights({ extent, sun: [9, 17, 15], intensity: sunK }); l.dir.color.set(sun); l.hemi.color.set(sky); l.hemi.groundColor.set(0xb59f94); l.hemi.intensity = hemiK; return l;
  }

  // ------------------------------------------------------------ sets
  const inst = (geo, list, o = {}) => { // list: {p, s, r, c}
    const m = new THREE.InstancedMesh(geo, M(0xffffff, o), list.length), d = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((e, i) => { d.position.set(...e.p); d.scale.set(...(e.s ?? [1, 1, 1])); d.rotation.set(...(e.r ?? [0, 0, 0])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(e.c ?? 0xffffff)); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  const unit = new THREE.BoxGeometry(1, 1, 1), sph = new THREE.SphereGeometry(1, 20, 14), pyr = new THREE.ConeGeometry(.72, 1, 4);
  const clouds = (n, y, z, spread) => inst(sph, Array.from({ length: n * 3 }, (_, i) => { const k = Math.floor(i / 3), j = i % 3, s = 2.6 + 2 * rand(k, 3); return { p: [(rand(k, 1) - .5) * spread + (j - 1) * s * 1.2, y + rand(k, 2) * 9 - (j === 1 ? 0 : s * .25), z - rand(k, 5) * 14], s: [s * (j === 1 ? 1.3 : .9), s * (j === 1 ? .8 : .55), s * .7] }; }), { emissive: 0xffffff, emissiveIntensity: .25 });
  const trees = (pts) => group([0, 0, 0], inst(new THREE.CylinderGeometry(.16, .22, 1, 10), pts.map(([x, z, s]) => ({ p: [x, .8 * s, z], s: [s, 1.6 * s, s], c: 0x8a5a35 }))), inst(sph, pts.flatMap(([x, z, s], i) => [{ p: [x, 2.3 * s, z], s: [1.15 * s, 1.2 * s, 1.15 * s], c: [0x55b84a, 0x6cc94f, 0x3fa65a][i % 3] }, { p: [x + .5 * s, 3.1 * s, z + .1], s: [.75 * s, .75 * s, .75 * s], c: 0x7ad65a }])));
  const ground = (color, r = 160) => { const m = mesh(new THREE.CircleGeometry(r, 48), M(color, { roughness: .95 }), [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]); m.castShadow = false; return m; };
  const SETS = {
    /** street with a square in front: characters act around z = 0, houses from z = -9 back. time: day | sunset | night; winter: snow + a big Christmas tree (call set.update(t)) */
    town({ time = 'day', winter = false } = {}) {
      const night = time === 'night', g = group([0, 0, 0], ground(winter ? (night ? 0xaab8e8 : 0xf4f8ff) : night ? 0x47566e : 0x8fd06a)), walls = [], roofs = [], win = [], cols = [0xffb3a7, 0xffe08a, 0xa8dcff, 0xc9f2b2, 0xe3c4ff, 0xffffff];
      for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) { const k = r * 20 + i, w = 3.6 + rand(k, 1) * 1.6, h = 3 + rand(k, 2) * 3, x = (i - 6) * 6.4 + (r % 2) * 3, y = r * r * .55, z = -11 - r * 8.5;
        walls.push({ p: [x, y + h / 2 - 1.5, z], s: [w, h + 3, 4], c: cols[Math.floor(rand(k, 3) * 6)] }); roofs.push({ p: [x, y + h + .85, z], s: [w * 1.12, 1.7, 4.6], r: [0, Math.PI / 4, 0], c: winter && rand(k, 6) < .6 ? 0xffffff : [0xe8573f, 0x3f7fd0, 0xd98032][Math.floor(rand(k, 4) * 3)] });
        if (r < 3) for (const s of [-1, 1]) win.push({ p: [x + s * w * .23, y + h * .62, z + 2.02], s: [.85, 1, .1] }); if (r < 2) win.push({ p: [x, y + .85, z + 2.02], s: [.95, 1.7, .12], c: 0x7a4a2c }); }
      roofs.forEach(o => { o.r = [0, 0, 0]; }); const roofG = pyr.clone().rotateY(Math.PI / 4);
      g.add(inst(unit, walls), inst(roofG, roofs), inst(unit, win.map(o => ({ c: night ? 0xffdf7a : 0x5b93c9, ...o })), night ? { emissive: 0xffc84a, emissiveIntensity: .45 } : {}));
      const road = mesh(unit, M(night ? 0x3b4152 : 0x6d7484), [0, .015, 0], [118, .05, 9]); road.castShadow = false;
      g.add(road, inst(unit, Array.from({ length: 24 }, (_, i) => ({ p: [(i - 11.5) * 5, .06, 0], s: [2.2, .05, .22] }))), ...[-5.1, 5.1].map(z => mesh(unit, M(0xd9d4c8), [0, .13, z], [120, .2, 1.3])));
      g.add(trees([[-14, -7.4, 1.1], [-7.5, -7.6, .9], [8.4, -7.4, 1], [15.5, -7.6, 1.2], [-21, -7.5, 1], [22, -7.4, .9]])); if (!night) g.add(clouds(7, 24, -60, 130));
      let update = () => {};
      if (winter) {
        const L = [[3.1, 3.2, 1.9], [2.5, 3, 3.7], [1.85, 2.7, 5.4], [1.2, 2.3, 7]], tree = group([0, 0, -7.2], cyl(.4, 1, M(0x7a4a2c), [0, .5, 0]), ...L.map(([r, h, y]) => cone(r, h, M(0x1f9a4c), [0, y, 0], [0, 0, 0], 28)), cone(.62, .95, M(0xffffff), [0, 7.9, 0], [0, 0, 0], 28));
        const star = props.star(); star.position.set(0, 8.75, 0); tree.add(star, inst(sph, Array.from({ length: 44 }, (_, i) => { const l = L[i % 4], a = i * 2.4, k = .25 + .65 * rand(i, 2); return { p: [Math.cos(a) * l[0] * k, l[2] + l[1] * (.5 - k), Math.sin(a) * l[0] * k], s: [.17, .17, .17], c: [0xff3b4e, 0xffd23f, 0x45b8ff, 0xff7fd0][i % 4] }; }), { emissive: 0xffffff, emissiveIntensity: .08 }));
        const snow = kit.particles(420, { radius: .06, material: M(0xffffff, { emissive: 0xffffff, emissiveIntensity: .5 }) }); g.add(tree, snow);
        update = (t) => { snow.begin(); for (let i = 0; i < 420; i++) { const y = 14 * (1 - kit.fract(t * (.07 + .05 * rand(i, 3)) + rand(i, 1))); snow.push((rand(i, 2) - .5) * 34 + Math.sin(t + i) * .4, y, 7 - 24 * rand(i, 4), .6 + rand(i, 5)); } snow.end(); star.rotation.y = t; };
      }
      return { group: g, update, sky: { day: ['#4ea6f2', '#d9f1ff'], sunset: ['#6b5bd0', '#ffc08a'], night: ['#141b4d', '#4b4a9c'] }[time] };
    },
    /** soft hills, flowers and trees */
    meadow() {
      const g = group([0, 0, 0], ground(0x86d655), inst(sph, [[-26, -34, 17], [4, -44, 22], [33, -36, 16], [-52, -52, 24], [60, -56, 26]].map(([x, z, s], i) => ({ p: [x, -s * .42, z], s: [s * 1.3, s, s], c: [0x6cc44a, 0x5bb548, 0x79cf52][i % 3] })), { roughness: .95 }));
      const fl = Array.from({ length: 110 }, (_, i) => [(rand(i, 1) - .5) * 46, -14 + rand(i, 2) * 17]).filter(([x, z]) => z < -2.6 || Math.abs(x) > 7);
      g.add(inst(sph, fl.flatMap(([x, z], i) => [{ p: [x, .28, z], s: [.2, .1, .2], c: [0xff7eb6, 0xffffff, 0xffd23f, 0x9a7bff][i % 4] }, { p: [x, .36, z], s: [.08, .07, .08], c: 0xffb01f }])), inst(new THREE.CylinderGeometry(.03, .03, .3, 5), fl.map(([x, z]) => ({ p: [x, .14, z], c: 0x3f9a3a }))),
        trees([[-9, -9, 1.3], [10, -10, 1.5], [-17, -15, 1.7], [18, -14, 1.4], [3, -19, 1.6], [-5, -22, 1.8]]), clouds(8, 20, -60, 130));
      return { group: g, sky: ['#48b2f5', '#e4f8ff'] };
    },
    /** round show stage with a bobbing blob crowd: contests, races, talent shows. Call set.update(t, excitement 0..1) */
    arena() {
      const g = group([0, 0, 0], ground(0x3a3270), mesh(new THREE.CylinderGeometry(11, 11.4, .3, 64), M(0xffb648), [0, -.13, 0]), mesh(new THREE.TorusGeometry(9.6, .09, 8, 80), M(0xffffff), [0, .04, 0], [1, 1, .5], [Math.PI / 2, 0, 0]));
      const seats = [], fans = [], cols = [0xff6fa8, 0x5ed0ff, 0xffd84d, 0x8de36a, 0xb48cff, 0xff9a55];
      for (let r = 0; r < 7; r++) { const R = 14.5 + r * 2.1, n = 26 + r * 3; for (let i = 0; i < n; i++) { const a = (-100 + 200 * i / (n - 1)) * D, p = [Math.sin(a) * R, r * 1.25, -Math.cos(a) * R]; seats.push({ p: [p[0], p[1] - .3, p[2]], s: [2.4, 1.3, 2.1], r: [0, -a, 0], c: r % 2 ? 0x57479f : 0x65529f }); fans.push([p, cols[Math.floor(rand(i, r + 7) * 6)], a]); } }
      const fm = inst(sph, fans.flatMap(([p, c, a]) => [{ p, s: [.62, .8, .55], c }, { p: [p[0] - Math.sin(a) * .5 - Math.cos(a) * .2, p[1] + .3, p[2] + Math.cos(a) * .5 - Math.sin(a) * .2], s: [.11, .15, .11], c: 0x15121f }, { p: [p[0] - Math.sin(a) * .5 + Math.cos(a) * .2, p[1] + .3, p[2] + Math.cos(a) * .5 + Math.sin(a) * .2], s: [.11, .15, .11], c: 0x15121f }]));
      g.add(inst(unit, seats), fm); const base = fm.instanceMatrix.array.slice();
      return { group: g, sky: ['#1b1550', '#5a3fa8'], update(t, ex = .3) { for (let i = 0; i < fans.length; i++) { const dy = Math.abs(Math.sin(t * (4 + 3 * ex) + rand(i, 9) * 6)) * (.15 + .75 * ex); for (let j = 0; j < 3; j++) fm.instanceMatrix.array[(i * 3 + j) * 16 + 13] = base[(i * 3 + j) * 16 + 13] + dy; } fm.instanceMatrix.needsUpdate = true; } };
    },
  };
  /** set(name, options) -> { group, sky, update? }; several per episode are fine: s.group.visible = condition */
  const set = (name, o) => { if (!SETS[name]) throw new Error(`unknown set "${name}" - available: ${Object.keys(SETS).join(', ')}`); const s = SETS[name](o); s.group.position.y = -.01; scene.add(s.group); return s; };

  // ------------------------------------------------------------ props (origin on the ground unless noted)
  const props = {
    ball: ({ r = .6, color = 0xff7a2f } = {}) => { const g = group([0, 0, 0], ball(r, M(color))), ln = M(0x2a1c22); [[0, 0, 0], [0, Math.PI / 2, 0], [Math.PI / 2, 0, 0]].forEach(q => g.add(mesh(new THREE.TorusGeometry(r, r * .035, 8, 48), ln, [0, 0, 0], [1, 1, 1], q))); return g; }, // origin = centre
    button: ({ color = 0xff2f3f } = {}) => { const cap = mesh(new THREE.CylinderGeometry(.62, .68, .4, 36), M(color, { roughness: .3 }), [0, .62, 0]), g = group([0, 0, 0], rbox(1.9, .5, 1.9, .14, M(0xffd23f), [0, .25, 0]), cap); g.press = (k) => { cap.position.y = .62 - .24 * k; }; return g; },
    crate: ({ s = 1.4, color = 0xd79a55 } = {}) => group([0, 0, 0], rbox(s, s, s, .08, M(color), [0, s / 2, 0]), ...[-1, 1].flatMap(k => [rbox(s * 1.05, s * .16, s * 1.05, .04, M(0xa86d33), [0, s / 2 + k * s * .4, 0])])),
    cake: ({ s = 1 } = {}) => { const g = group([0, 0, 0], ...[[1.2, .7, .35, 0xff9ccf], [.85, .6, 1.0, 0xfff0d6], [.5, .5, 1.55, 0xb7a0ff]].map(([r, h, y, c]) => mesh(new THREE.CylinderGeometry(r, r, h, 36), M(c), [0, y, 0])), ball(.2, M(0xff2f4f), [0, 1.97, 0])); g.scale.setScalar(s); return g; },
    balloon: ({ color = 0xff4f7f } = {}) => group([0, 0, 0], ball(.6, M(color, { roughness: .2 }), [0, 0, 0], [1, 1.18, 1]), cone(.1, .14, M(color), [0, -.76, 0]), cyl(.012, 1.6, white, [0, -1.6, 0])), // origin = balloon
    sign: ({ color = 0xffd23f } = {}) => group([0, 0, 0], cyl(.07, 1.6, M(0x8a5a35), [0, .8, 0]), rbox(1.8, .95, .14, .07, M(color), [0, 1.85, 0])),
    star: ({ color = 0xffd23f } = {}) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 36 * D, r = i % 2 ? .27 : .6; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return group([0, 0, 0], mesh(new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }), M(color, { emissive: 0xffa000, emissiveIntensity: .25 }), [0, 0, -.07])); }, // origin = centre
  };
  const prop = (name, o) => { if (!props[name]) throw new Error(`unknown prop "${name}" - available: ${Object.keys(props).join(', ')}`); const g = props[name](o); scene.add(g); return g; };
  /** burst of confetti / sparks / crumbs: b.at(t, t0, [x,y,z]) every frame */
  const burst = (n = 60, { colors = [0xff6fb5, 0xffd23f, 0x6fe0ff, 0x9dff7a], power = 7, size = .14, life = 2.2, salt = 0 } = {}) => {
    const m = inst(unit, Array.from({ length: n }, (_, i) => ({ p: [0, -99, 0], c: colors[i % colors.length] }))), d = new THREE.Object3D(); scene.add(m);
    m.at = (t, t0, p) => { const s = t - t0; m.visible = s >= 0 && s < life; if (!m.visible) return; for (let i = 0; i < n; i++) { const a = rand(i, salt) * 6.283, v = power * (.35 + .65 * rand(i, salt + 1)), up = power * (.5 + .8 * rand(i, salt + 2)); d.position.set(p[0] + Math.cos(a) * v * s * .6, Math.max(.05, p[1] + up * s - 6.5 * s * s), p[2] + Math.sin(a) * v * s * .6); d.rotation.set(s * 7 + i, s * 5, i); d.scale.set(size, size * .7, size * .25).multiplyScalar(1 - ramp(s, life - .5, life)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; };
    return m; };

  // ------------------------------------------------------------ motion helpers
  /** arc from a to b between t0 and t1 -> { pos, u, squash } (anticipation + landing squash) */
  const jump = (t, t0, t1, a, b, h = 2) => { const u = clamp((t - t0) / (t1 - t0)), p = kit.lerp3(a, b, u); p[1] += 4 * h * u * (1 - u);
    const sq = t < t0 ? 1 - .22 * ramp(t, t0 - .25, t0) : t < t1 ? 1 + .16 * Math.sin(Math.PI * u) : 1 - .26 * pulse(t, t1, .3); return { pos: p, u, squash: sq }; };
  /** walk along x/z from a to b -> { pos, walk, face }; walk is undefined when standing. stride = step length for that character */
  const walk = (t, t0, t1, a, b, { stride = 1, end = 0 } = {}) => { const u = clamp((t - t0) / (t1 - t0)), dx = b[0] - a[0], dz = b[2] - a[2], on = t > t0 && t < t1; return { pos: kit.lerp3(a, b, u), walk: on ? Math.hypot(dx, dz) * u / stride * Math.PI : undefined, face: on ? Math.atan2(dx, dz) / D : end }; };

  return { cast, light, set, prop, burst, shots, frame, mouth, talking, sigTime, jump, walk, pulse, M, mesh, ball, capsule, cone, cyl, rbox, group, inst, CAST };
}
