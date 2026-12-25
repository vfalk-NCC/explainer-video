// Toon library: the four recurring characters, sets, props, automatic framing and pop words for "style": "toon" videos.
// Used by videos/<slug>/scene.js:  import { createToon } from '/engine/toon.js';
// Everything is a pure function of t (the renderer seeks to arbitrary times) - no Math.random, no state between frames.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOOKS } from './look.js';
import { tales } from './tales.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
export const CAST = await (await fetch(new URL('./toon-cast.json', import.meta.url))).json();

const POP_COLORS = ['#ffd23f', '#6ff0ff', '#ff6fb5', '#9dff7a'];
await document.fonts.load('700 40px Fredoka');
const MOODS = { // lid 0 open..1 shut, brow degrees (+ = inner end up), up = brow lift, smile -1..1, eye = size, open = mouth
  happy: { lid: .1, brow: 6, up: .15, smile: 1 }, angry: { lid: .36, brow: -24, up: -.15, smile: -.7 },
  scared: { lid: 0, brow: 24, up: .35, smile: -.5, eye: 1.16 }, sad: { lid: .38, brow: 26, up: .1, smile: -1 },
  smug: { lid: .46, brow: -6, up: .1, smile: .8 }, surprised: { lid: 0, brow: 6, up: .55, smile: 0, eye: 1.22, open: .7 },
  deadpan: { lid: .5, brow: 0, up: -.05, smile: 0 }, sleepy: { lid: .85, brow: 10, up: 0, smile: .2 },
};

/** createToon(ctx) = Wobbleton; createToon(ctx, { cast: ['red', 'wolf', 'granny'] }) = the characters of a fairy tale (engine/tales.js) */
export function createToon({ THREE, kit, scene, T, W, H, orient }, { cast: wanted = ['tumbo', 'zinka', 'klonk', 'gerda', 'santa'] } = {}) {
  const { clamp, lerp, ramp, rand, ease } = kit, D = Math.PI / 180;
  // soft toy material: felt grain fixed to the object (not the world, so it never swims) + a warm glow along the silhouette
  const felt = { rimColor: { value: new THREE.Color(0xffe2c4) }, rimK: { value: .34 } };
  const grain = (() => { // value noise, 3 octaves, tileable
    const N = 256, d = new Uint8Array(N * N * 4), v = (x, y, f, k) => { const a = x / N * f, b = y / N * f, i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, h = (p, q) => rand((p % f) + (q % f) * f, k), su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w); return lerp(lerp(h(i, j), h(i + 1, j), su), lerp(h(i, j + 1), h(i + 1, j + 1), su), sw); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = (y * N + x) * 4; d[q] = d[q + 1] = d[q + 2] = 255 * (.4 * v(x, y, 6, 1) + .3 * v(x, y, 24, 2) + .3 * v(x, y, 72, 3)); d[q + 3] = 255; }
    const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
  const M = (color, { plain = false, ...o } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .78, metalness: 0, ...o });
    if (plain) return m;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uRim: felt.rimColor, uRimK: felt.rimK, uGrain: { value: grain } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vObj = position; vObj *= vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)) / max(.001, length(modelMatrix[1].xyz));`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vObj; uniform vec3 uRim; uniform float uRimK;
        uniform sampler2D uGrain;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        float fN = texture2D(uGrain, vec2(vObj.x + vObj.z * .73, vObj.y * .45 + vObj.z * .21) * .5).r; diffuseColor.rgb *= .84 + .3 * fN;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6); totalEmissiveRadiance += uRim * diffuseColor.rgb * fr * uRimK * (.55 + .45 * normal.y) * 2.2; }`);
    };
    m.customProgramCacheKey = () => 'felt';
    return m;
  };
  // ------------------------------------------------------------ PBR materials (physically based: roughness, metalness, clear coat, transmission)
  const PBR = { // everything reflects the sky/room environment; colour in, material out
    metal: (c) => [{ color: c, metalness: 1, roughness: .24 }, 1.1], brushed: (c) => [{ color: c, metalness: .9, roughness: .46 }, 1], gold: (c) => [{ color: c ?? 0xffc24a, metalness: 1, roughness: .2 }, 1.2],
    glaze: (c) => [{ color: c, roughness: .34, clearcoat: 1, clearcoatRoughness: .06 }, .7], // enamel, ceramic, toys, car paint
    satin: (c) => [{ color: c, roughness: .5, sheen: 1, sheenRoughness: .4, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), .5) }, .4],
    gummy: (c) => [{ color: c, roughness: .22, clearcoat: .6, clearcoatRoughness: .2, emissive: c, emissiveIntensity: .22 }, .7], // jelly, candy
    ice: (c) => [{ color: c ?? 0xcdefff, roughness: .16, transmission: .7, thickness: .8, ior: 1.31, attenuationColor: 0x9fdcff, attenuationDistance: 2.5 }, .9],
    glass: (c) => [{ color: c ?? 0xffffff, roughness: .02, transmission: 1, thickness: .35, ior: 1.45, specularIntensity: 1, ...(c ? { attenuationColor: c, attenuationDistance: 1.2 } : {}) }, 1.3], // see-through and refracting; a scene with glass on screen renders about 1.6x slower
    water: (c) => [{ color: c ?? 0x8fdcff, roughness: .06, transmission: .85, thickness: .6, ior: 1.33, attenuationColor: 0x5cc4f0, attenuationDistance: 1.8 }, 1],
  };
  /** mat('glaze', 0xff5533, { roughness: .2 }): physically based material. mat('glow', color, { k: 3 }) shines by itself and blooms */
  const mat = (kind, color, { k = 2.4, ...o } = {}) => { if (kind === 'glow') return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .5, ...o });
    if (!PBR[kind]) throw new Error(`unknown material "${kind}" - available: glow, ${Object.keys(PBR).join(', ')}`); const [p, env] = PBR[kind](color), m = kit.reflect(new THREE.MeshPhysicalMaterial({ ...p, ...o }), env * envLevel); shiny.push([m, env]); return m; };
  let snowy = false, envLevel = 1; const shiny = []; // night: dimmer reflections, or glass and metal look lit by a sun that is not there

  // ------------------------------------------------------------ geometry: bevels, subdivision, procedural shapes
  /** cylinder with rounded rims, so edges catch the light: same arguments as CylinderGeometry */
  const bevel = (rt, rb, h, seg = 32, b = Math.min(.07, h * .3, Math.min(rt, rb) * .3)) => { const p = [[0, -h / 2], [Math.max(0, rb - b * 1.6), -h / 2]], arc = (r, y, a0) => { for (let i = 0; i <= 4; i++) { const a = a0 + i / 4 * Math.PI / 2; p.push([r - b + b * Math.cos(a), y + b * Math.sin(a)]); } };
    arc(rb, -h / 2 + b, -Math.PI / 2); p.push([lerp(rb, rt, .06 + b / h), -h / 2 + b + (h - 2 * b) * .06], [lerp(rb, rt, .94 - b / h), h / 2 - b - (h - 2 * b) * .06]); arc(rt, h / 2 - b, 0); p.push([Math.max(0, rt - b * 1.6), h / 2], [0, h / 2]); return new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg); };
  /** Loop subdivision: a coarse shape in, a smooth organic one out. smooth(new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), 2) = a pebble */
  function smooth(geo, levels = 2) {
    let g = geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g = mergeVertices(g, 1e-4);
    for (let l = 0; l < levels; l++) { const P = g.attributes.position, ix = [...g.index.array], n = P.count, v = (i) => [P.getX(i), P.getY(i), P.getZ(i)], out = [], E = new Map(), nb = Array.from({ length: n }, () => new Set()), rim = Array.from({ length: n }, () => []);
      for (let f = 0; f < ix.length; f += 3) for (let e = 0; e < 3; e++) { const a = ix[f + e], b = ix[f + (e + 1) % 3], c = ix[f + (e + 2) % 3], k = a < b ? a + '_' + b : b + '_' + a; nb[a].add(b); nb[b].add(a); if (!E.has(k)) E.set(k, { a, b, opp: [] }); E.get(k).opp.push(c); }
      for (const { a, b, opp } of E.values()) if (opp.length === 1) { rim[a].push(b); rim[b].push(a); }
      for (let i = 0; i < n; i++) { const p = v(i), N = rim[i].length === 2 ? rim[i] : [...nb[i]], be = rim[i].length === 2 ? 1 / 8 : N.length === 3 ? 3 / 16 : 3 / (8 * N.length); out.push(p.map((x, j) => x * (1 - N.length * be) + be * N.reduce((s, q) => s + v(q)[j], 0))); }
      for (const e of E.values()) { const A = v(e.a), B = v(e.b); e.i = out.length; out.push(e.opp.length === 2 ? A.map((x, j) => .375 * (x + B[j]) + .125 * (v(e.opp[0])[j] + v(e.opp[1])[j])) : A.map((x, j) => (x + B[j]) / 2)); }
      const id = (a, b) => E.get(a < b ? a + '_' + b : b + '_' + a).i, tri = []; for (let f = 0; f < ix.length; f += 3) { const [a, b, c] = [ix[f], ix[f + 1], ix[f + 2]], x = id(a, b), y = id(b, c), z = id(c, a); tri.push(a, x, z, b, y, x, c, z, y, x, y, z); }
      g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.flat(), 3)); g.setIndex(tri); }
    g.computeVertexNormals(); return g; }
  /** bend a shape by a function of its vertices: warp(geo, ([x,y,z], i) => [x,y,z]) - crooked, dented, twisted, lumpy */
  const warp = (geo, f) => { const g = geo.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f([p.getX(i), p.getY(i), p.getZ(i)], i)); g.computeVertexNormals(); return g; };
  /** vase, bell, bottle, lamp: [[radius, y], ...] turned round the y axis, smoothed through the points */
  const lathe = (pts, material, { seg = 48, round = true } = {}) => { const v = pts.map(q => new THREE.Vector2(...q)); return mesh(new THREE.LatheGeometry(round ? new THREE.SplineCurve(v).getPoints(pts.length * 7).map(q => (q.x = Math.max(0, q.x), q)) : v, seg), material); };
  /** pipe, rope, tail, handle: a round tube through the points */
  const tube = (pts, r, material, seg = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), seg, r, 14), material);
  const mesh = (geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; return m; };
  const ball = (r, mat, pos, scale) => mesh(new THREE.SphereGeometry(r, ...(r > .5 ? [56, 36] : r > .2 ? [32, 22] : [18, 12])), mat, pos, scale); // detail follows size
  const capsule = (r, len, mat, pos, rot) => mesh(new THREE.CapsuleGeometry(r, len, 8, 20), mat, pos, [1, 1, 1], rot);
  const cone = (r, h, mat, pos, rot, seg = 20) => mesh(new THREE.ConeGeometry(r, h, seg), mat, pos, [1, 1, 1], rot);
  const cyl = (r, h, mat, pos, rot) => mesh(bevel(r, r, h, r > .3 ? 40 : 20), mat, pos, [1, 1, 1], rot);
  const rbox = (w, h, d, r, mat, pos, rot) => mesh(new RoundedBoxGeometry(w, h, d, r > .1 ? 6 : 4, r), mat, pos, [1, 1, 1], rot);
  const group = (pos = [0, 0, 0], ...kids) => { const g = new THREE.Group(); g.position.set(...pos); if (kids.length) g.add(...kids); return g; };
  /** plush fur: n little tufts growing from a mesh, combed downwards; `avoid` = balls that cover the skin (face, belly) */
  const TUFT = (() => { const g = new THREE.ConeGeometry(.3, 1, 5, 2); g.translate(0, .42, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + .22 * p.getY(i) ** 2); g.computeVertexNormals(); return g; })();
  function fur(m, n, len, { colors, avoid = [], salt = 1, where = () => true } = {}) {
    m.updateMatrix(); const src = new THREE.Mesh(m.geometry.clone().applyMatrix4(m.matrix)); let k = 0;
    const smp = new MeshSurfaceSampler(src).setRandomGenerator(() => rand(++k, salt)).build(), base = m.material.color.clone();
    const p = new THREE.Vector3(), nrm = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), list = [];
    for (let i = 0; i < n; i++) {
      smp.sample(p, nrm); if (!where(p)) continue;
      if (avoid.some(b => { b.updateMatrix(); return q.copy(p).applyMatrix4(b.matrix.clone().invert()).length() < b.geometry.parameters.radius * 1.03; })) continue;
      nrm.y -= .85; nrm.normalize(); d.position.copy(p).addScaledVector(nrm, -len * .12); d.quaternion.setFromUnitVectors(up, nrm); const L = len * (.65 + .6 * rand(i, salt + 5)); d.scale.set(L * .8, L, L * .8); d.updateMatrix();
      list.push([d.matrix.clone(), colors ? new THREE.Color(colors[Math.floor(rand(i, salt + 7) * colors.length)]) : base.clone().multiplyScalar(.86 + .3 * rand(i, salt + 6))]);
    }
    const fm = M(0xffffff, { roughness: .95 }); fm.defines.FUR_SHADOW = ''; const im = new THREE.InstancedMesh(TUFT, fm, list.length); list.forEach(([mm, c], i) => { im.setMatrixAt(i, mm); im.setColorAt(i, c); });
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; return im;
  }
  const white = mat('glaze', 0xffffff, { roughness: .3 }), black = mat('glaze', 0x1a1024, { roughness: .2 }), dark = M(0x4a1526), tongue = M(0xff6f7d);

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
    const g = group(pos), ir = group([0, 0, 0], ball(r * .61, M(new THREE.Color(iris).multiplyScalar(.35), { plain: true, roughness: .2 }), [0, 0, -r * .025]), ball(r * .56, M(iris, { plain: true, roughness: .2, emissive: iris, emissiveIntensity: .18 }), [0, 0, r * .055])), pu = ball(r * .4, black), hiM = M(0xffffff, { plain: true, emissive: 0xffffff, emissiveIntensity: .8 }), hi = group([0, 0, 0], ball(r * .15, hiM), ball(r * .075, hiM, [r * .26, -r * .34, -r * .02]));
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
  function tumbo() { // gentle giant who looks like a mossy hill: shaggy fur, wooden antlers, a sprout and mushrooms growing on him
    const skin = M(0x2f9e8f), deep = M(0x1f6f73), pale = M(0xbfeccb), wood = M(0x8a5a3c), leaf = M(0x9be04a), lid = M(0x2a8c84), nail = M(0x35506b), cap = M(0xff5d73), stalk = M(0xfff1dc);
    const pear = [[0, .42], [.95, .46], [1.62, .85], [1.85, 1.5], [1.72, 2.2], [1.42, 2.8], [1.0, 3.2], [0, 3.35]].map(p => new THREE.Vector2(...p));
    const body = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pear).getPoints(48).map(p => (p.x = Math.max(0, p.x), p)), 64), skin); skin.side = THREE.DoubleSide;
    const belly = ball(1, pale, [0, 1.6, .98], [1.16, 1.06, .92]);
    const hd = group([0, 3.6, 0]), eyes = [-1, 1].map(s => eye(.31, 0xe08a1e, lid, [s * .47, .3, 1.02]));
    const mo = mouthPart(.5, black, [0, -.5, 1.5]), brows = [-1, 1].map(s => brow(.34, .1, deep, [s * .5, .8, 1.12]));
    const skull = ball(1.24, skin, [0, 0, 0], [1.12, .94, 1]), muzzle = ball(.8, pale, [0, -.34, .8], [1.22, .72, .86]);
    const shroom = (p, k, z = 0) => { const g = group(p, cyl(.09, .32, stalk, [0, .12, 0]), mesh(new THREE.SphereGeometry(.26, 24, 12, 0, 6.2832, 0, Math.PI / 2), cap, [0, .24, 0], [1, .85, 1]), ...[[0, .47, 0], [.15, .38, .1], [-.13, .4, .1]].map(q => ball(.05, stalk, q))); g.scale.setScalar(k); g.rotation.z = z; return g; };
    const antler = (s) => { const g = group([s * .72, .92, -.05], capsule(.09, .55, wood, [0, .3, 0]), capsule(.065, .3, wood, [s * .16, .5, 0], [0, 0, -s * .9]), capsule(.055, .2, wood, [-s * .1, .66, 0], [0, 0, s * .7])); g.rotation.z = -s * .5; return g; };
    const sprout = group([0, 1.12, .12], capsule(.04, .34, leaf, [0, .16, 0]), ball(.24, leaf, [-.24, .42, 0], [1, .3, .6]), ball(.24, leaf, [.24, .46, 0], [1, .3, .6])); sprout.children[1].rotation.z = -.5; sprout.children[2].rotation.z = .5;
    hd.add(skull, muzzle, ball(.27, M(0x5b2a4e, { plain: true, roughness: .25 }), [0, -.06, 1.47], [1.35, .82, .8]), mo, ...eyes, ...brows, antler(-1), antler(1), sprout, shroom([-.42, 1.02, .3], .8, .25), shroom([.5, .98, -.3], 1.05, -.3),  ...[-1, 1].map(s => ball(.3, skin, [s * 1.45, .12, -.1], [1.1, .5, .6])));
    const eyeHoles = eyes.map(e => ball(.4, skin, e.position.toArray())), moss = [0x2f9e8f, 0x37b09b, 0x278a83, 0x45b596, 0x58c29a];
    hd.add(fur(skull, 1500, .26, { colors: moss, avoid: [muzzle, ...eyeHoles], salt: 3 }));
    const arms = [-1, 1].map(s => { const u = capsule(.36, 1.0, skin, [0, -.65, 0]); return limb(s, [s * 1.24, 2.65, .1], u, fur(u, 420, .24, { colors: moss, salt: 11 + s }), ball(.44, deep, [0, -1.42, .04], [1, .9, 1])); });
    const legs = [-1, 1].map(s => { const u = capsule(.55, .2, skin, [0, -.35, 0]); return limb(s, [s * .84, 1.0, 0], u, fur(u, 260, .24, { colors: moss, salt: 21 + s }), ball(.66, deep, [0, -.7, .3], [1, .46, 1.3]), ...[-.34, 0, .34].map(x => ball(.17, nail, [x, -.74, 1.08 - Math.abs(x) * .4]))); });
    return { parts: [body, fur(body, 3000, .3, { colors: moss, avoid: [belly], salt: 1 }), belly, hd, ...arms, ...legs, shroom([-1.15, 2.85, -.35], 1.2, .6), shroom([1.0, 3.0, -.5], .9, -.5)], head: hd, eyes, brows, mouth: mo, arms, legs, rest: 18, headY: 3.6,
      sig(s) { const p = Math.max(...sigAt('tumbo').map(a => pulse(s, a, .38))); belly.scale.set(1.16 * (1 + .14 * p), 1.06 * (1 - .06 * p), .92 * (1 + .22 * p)); return s < 0 ? null : { squash: 1 - .12 * p, arms: s < sigAt('tumbo')[2] ? [[38 - 20 * p, 62], [38 - 20 * p, 62]] : [[95, 15], [95, 15]], dy: .55 * pulse(s, sigAt('tumbo')[2], .34), shake: 1.6 * p, open: .9 * p, mood: 'happy' }; } };
  }
  function zinka() { // tiny purple speedster with electric yellow spikes and orange sneakers
    const coat = M(0x7b45e8), light = M(0xe6d4ff), spike = M(0xffd21f, { emissive: 0xffb300, emissiveIntensity: .12 }), shoe = M(0xff5a36), lid = M(0x6a2fdc);
    const hd = group([0, 1.12, 0]), eyes = [-1, 1].map(s => eye(.23, 0x18a86b, lid, [s * .235, .06, .44]));
    const mo = mouthPart(.2, black, [0, -.27, .53]), brows = [-1, 1].map(s => brow(.17, .035, spike, [s * .25, .38, .47])), spikes = [];
    for (let r = 0; r < 4; r++) for (let i = -1; i <= 1; i++) { const a = (8 + r * 40) * D, b = i * 34 * D, d = new THREE.Vector3(Math.sin(b), Math.cos(a) * Math.cos(b), -Math.sin(a) * Math.cos(b)).normalize();
      const h = .52 - .05 * r - .08 * Math.abs(i), c = cone(.13, h, spike, d.clone().multiplyScalar(.52 + h * .32).toArray(), [0, 0, 0], 4); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); c.userData.h = c.position.clone(); spikes.push(c); }
    hd.add(ball(.58, coat, [0, 0, 0], [1.08, .96, .95]), ball(.4, light, [0, -.14, .26], [1.12, .82, .8]), ball(.07, black, [0, -.08, .62], [1.3, .9, 1]), mo, ...eyes, ...brows, ...spikes,
      ...[-1, 1].map(s => ball(.17, coat, [s * .5, .42, .02], [.8, 1.2, .5])));
    hd.add(fur(hd.children[0], 1100, .13, { avoid: [hd.children[1], ...eyes.map(e => ball(.29, coat, e.position.toArray()))], salt: 5 }), ...[-1, 1].map(s => ball(.075, M(0xff8fc0), [s * .37, -.16, .47], [1, .7, .4])));
    const arms = [-1, 1].map(s => limb(s, [s * .3, .7, .02], capsule(.075, .22, coat, [0, -.17, 0]), ball(.12, light, [0, -.36, 0])));
    const legs = [-1, 1].map(s => limb(s, [s * .16, .34, 0], capsule(.08, .12, coat, [0, -.1, 0]), ball(.16, shoe, [0, -.25, .08], [.9, .56, 1.45]), ball(.15, white, [0, -.3, .08], [.95, .25, 1.5])));
    const trunk = ball(.36, coat, [0, .56, 0], [1, 1.1, .92]), chest = ball(.27, light, [0, .53, .14], [.95, 1.05, .8]);
    const bolt = [cone(.1, .4, spike, [0, .5, -.42], [-1.9, 0, 0], 4), cone(.08, .34, spike, [0, .68, -.66], [-.5, 0, 0], 4)];
    return { parts: [trunk, chest, fur(trunk, 380, .11, { avoid: [chest], salt: 8 }), hd, ...arms, ...legs, ...bolt], head: hd, eyes, brows, mouth: mo, arms, legs, rest: 28, headY: 1.15,
      sig(s, t) { const on = s < 0 ? 0 : s < sigAt('zinka')[2] ? .35 : 1 - ramp(s, sigAt('zinka')[2] + .5, sigAt('zinka')[2] + 1); spike.emissiveIntensity = .12 + 1.5 * on * (.6 + .4 * Math.sin(t * 70));
        spikes.forEach((c, i) => { c.scale.setScalar(1 + .4 * on); c.position.copy(c.userData.h).multiplyScalar(1 + .12 * on); });
        return s < 0 ? null : { dy: s < sigAt('zinka')[2] ? .1 * Math.abs(Math.sin(s * 24)) : .5 * pulse(s, sigAt('zinka')[2], .4), squash: s < sigAt('zinka')[2] ? .94 : 1.08, legs: s < sigAt('zinka')[2] ? [1, -1].map(k => [0, 62 * k * Math.sin(s * 24)]) : null, arms: s < sigAt('zinka')[2] ? [1, -1].map(k => [24, 30 - 62 * k * Math.sin(s * 24)]) : [[138, 14], [138, 14]], shake: .5 * on, mood: 'happy' }; } };
  }
  function klonk() { // well-meaning toaster robot: every idea pops up as toast (and is usually bad)
    const shell = mat('glaze', 0xf2643d), panel = M(0xf7d9b0, { roughness: .42, plain: true }), metal = mat('metal', 0xc4cedd), slot = M(0x2a1c22), crust = M(0xb9702f), crumb = M(0xf7cf8b), bulb = M(0xfff2a8, { emissive: 0xffdd33, emissiveIntensity: .15 }), lid = M(0xe0532f), blue = M(0x2c6fe0);
    const hd = group([0, 1.55, 0]), eyes = [-1, 1].map(s => eye(.29, 0x2c9be8, lid, [s * .38, .2, .78])), mo = mouthPart(.34, black, [0, -.32, .8]), brows = [-1, 1].map(s => brow(.26, .05, slot, [s * .4, .6, .82]));
    const toast = group([0, .5, 0], rbox(.95, .85, .16, .08, crust), rbox(.8, .7, .24, .07, crumb)), lever = group([1.06, .3, 0], rbox(.28, .13, .34, .06, slot, [.1, 0, 0])), light = ball(.13, bulb, [-.62, 1.32, 0]);
    hd.add(rbox(1.9, 1.5, 1.3, .3, shell), rbox(1.6, 1.16, .2, .09, panel, [0, 0, .64]), rbox(1.25, .1, .34, .04, slot, [0, .75, 0]), rbox(.06, .8, .16, .03, slot, [.95, 0, 0]), cyl(.035, .55, metal, [-.62, 1.0, 0]), toast, lever, light, mo, ...eyes, ...brows, ...[-1, 1].map(s => ball(.1, blue, [s * .66, -.38, .74], [1, 1, .4])));
    const arms = [-1, 1].map(s => limb(s, [s * .98, 1.45, 0], ball(.17, metal), cyl(.085, .7, metal, [0, -.36, 0]), ball(.23, blue, [0, -.8, 0]), ball(.1, blue, [-s * .18, -.74, .1])));
    const legs = [-1, 1].map(s => limb(s, [s * .5, .82, 0], cyl(.1, .6, metal, [0, -.35, 0]), rbox(.5, .26, .74, .12, blue, [0, -.69, .1])));
    return { parts: [hd, ...arms, ...legs], head: hd, eyes, brows, mouth: mo, arms, legs, rest: 14, headY: 1.75,
      sig(s, t, o) { const a = sigAt('klonk')[2], up = o.toast ?? (s < 0 ? 0 : s < a ? -.12 : ease.outBack(clamp((s - a) / .22)) * (1 - ramp(s, a + .8, a + 1.1)));
        toast.position.y = .27 + .75 * up; toast.rotation.z = up > .2 ? .12 * Math.sin(t * 9) : 0; lever.position.y = .3 - (s >= 0 && s < a ? .5 * ramp(s, 0, .15) : 0); bulb.emissiveIntensity = s >= a ? 1.6 : .15;
        return s < 0 ? null : { dy: .8 * pulse(s, a, .42), squash: s < a ? .93 : 1.06, headYaw: s < a ? (s < sigAt('klonk')[1] ? -20 : 20) : 0, arms: s < sigAt('klonk')[1] ? [[88, 0], [14, 0]] : s < a ? [[14, 0], [88, 0]] : [[165, 6], [165, 6]], shake: .6 * pulse(s, a, .3), mood: s < a ? 'happy' : 'surprised' }; } };
  }
  function gerda() { // very tall, very unimpressed pink bird with pearls, a tiny hat and an elastic neck
    const pink = M(0xff78ae), hot = M(0xe84a8a), beakM = M(0xffa51f), pearl = M(0xffffff, { roughness: .15 }), shadow = M(0x37c6c0), navy = M(0x2b2f77);
    const L0 = 1.35, hd = group([0, 3.75, .34]), neck = mesh(bevel(.17, .24, 1, 24), pink), pearls = Array.from({ length: 10 }, (_, i) => ball(.085, pearl, [Math.cos(i / 10 * 6.283) * .27, 2.36 + .05 * Math.sin(i / 10 * 6.283), .3 + Math.sin(i / 10 * 6.283) * .25]));
    const eyes = [-1, 1].map(s => eye(.21, 0x2b2f77, shadow, [s * .2, .14, .28])), brows = [-1, 1].map(s => brow(.15, .03, hot, [s * .22, .42, .3]));
    const top = ball(.24, beakM, [0, 0, 0], [.95, .5, 1.75]), low = group([0, -.16, .34], ball(.2, M(0xe88510), [0, -.03, .22], [.9, .34, 1.5])), beak = group([0, -.08, .6], top);
    hd.add(ball(.42, pink, [0, 0, 0], [1, 1.02, .98]), beak, low, ...eyes, ...brows, cyl(.3, .05, navy, [.06, .42, -.06], [0, 0, -.18]), cyl(.18, .26, navy, [.09, .55, -.06], [0, 0, -.18]), ball(.09, M(0xffd23f), [.26, .5, .08]));
    const arms = [-1, 1].map(s => limb(s, [s * .72, 2.1, 0], ball(.42, hot, [0, -.42, -.04], [.36, 1.15, .85]), ball(.26, pink, [s * .06, -.75, -.1], [.34, 1, .8])));
    const legs = [-1, 1].map(s => limb(s, [s * .3, 1.25, 0], cyl(.055, 1.2, beakM, [0, -.6, 0]), ball(.09, beakM, [0, -.55, 0]), ball(.26, beakM, [0, -1.19, .12], [.95, .22, 1.35])));
    const tail = [-.5, -.25, 0, .25, .5].map((x, i) => ball(.5, i % 2 ? hot : pink, [x, 2.25 - Math.abs(x) * .4, -1.05], [.3, 1, .2])); tail.forEach((f, i) => { f.rotation.set(-.6, 0, (2 - i) * .3); });
    const trunk = ball(.86, pink, [0, 1.78, 0], [.92, .84, 1.12]);
    return { parts: [trunk, fur(trunk, 900, .22, { colors: [0xff78ae, 0xff92bd, 0xf7619d, 0xffa9c9], salt: 4 }), neck, hd, ...pearls, ...arms, ...legs, ...tail], head: hd, eyes, brows, arms, legs, rest: 8, headY: 3.75, defaultMood: 'deadpan',
      mouth: { set(o) { low.rotation.x = .55 * o; beak.rotation.x = -.16 * o; } },
      sig(s, t, o) { const a = sigAt('gerda')[2], ext = (o.neck ?? 0) + (s < 0 ? 0 : s < a ? 1.3 * ramp(s, .1, a) : 1.3 * (1 - ramp(s, a + .35, a + .8)));
        const len = L0 + ext; neck.scale.y = len; neck.position.set(0, 2.25 + len / 2 - .1, .33); hd.position.y = 3.75 + ext; neck.scale.x = neck.scale.z = 1 / Math.sqrt(1 + ext * .35);
        return s < 0 ? null : { headYaw: s >= a ? 34 * Math.sin((s - a) * 17) * (1 - ramp(s, a + .4, a + .85)) : 0, arms: s < a ? [[12, 0], [62, 60 + 34 * Math.sin(s * 15)]] : [[42, -10], [42, -10]], mood: s < a ? 'smug' : 'deadpan', shake: .4 * pulse(s, a, .3) }; } };
  }

  function santa() { // guest star: as round as a bauble, red felt, a beard like whipped cream. Has no signature sound
    const red = M(0xd8323f), fluff = M(0xfffaf2, { roughness: 1 }), skin = M(0xf6c3a2), lid = M(0xeab08c), beardM = M(0xffffff, { roughness: 1 }), boot = M(0x5c3a63, { roughness: .35 }), belt = M(0x3a2436), gold = M(0xffd23f, { roughness: .35 }), glove = M(0x2f9e6b), nose = M(0xf08a7a);
    const body = ball(1, red, [0, 1.75, 0], [1.42, 1.32, 1.2]), hem = mesh(new THREE.TorusGeometry(1.12, .2, 14, 48), fluff, [0, .98, 0], [1, .88, 1], [Math.PI / 2, 0, 0]), strap = mesh(new THREE.CylinderGeometry(1.45, 1.44, .3, 48, 1, true), belt, [0, 1.62, 0], [1, 1, .85]);
    const hd = group([0, 3.12, .1]), eyes = [-1, 1].map(q => eye(.23, 0x3a7bd0, lid, [q * .27, .2, .62])), mo = mouthPart(.26, black, [0, -.3, .98]), brows = [-1, 1].map(q => brow(.22, .075, fluff, [q * .3, .56, .66]));
    const curls = []; for (let i = 0; i < 26; i++) { const a = (i / 25 - .5) * 3.5, k = i % 2; curls.push({ p: [Math.sin(a) * (.74 - .12 * k), -.38 - .34 * Math.cos(a) - .22 * k, .1 + .52 * Math.cos(a)], s: [.27, .27, .24], c: k ? 0xf4f0ff : 0xffffff }); }
    for (let i = 0; i < 9; i++) curls.push({ p: [(i % 3 - 1) * .3, -.78 - .2 * Math.floor(i / 3), .5 - .06 * Math.floor(i / 3)], s: [.3 - .05 * Math.floor(i / 3), .28, .26], c: i % 2 ? 0xffffff : 0xf4f0ff });
    const bw = [M(0xffffff, { roughness: 1 }), M(0xf4f0ff, { roughness: 1 })], beard = group([0, 0, 0], ...curls.map((c, i) => ball(.3, bw[c.c === 0xffffff ? 0 : 1], c.p, c.s.map(q => q / .3)))), tache = [-1, 1].map(q => { const m = ball(.2, beardM, [q * .2, -.12, .9], [1.35, .62, .7]); m.rotation.z = -q * .3; return m; });
    const hat = group([0, .62, -.04], mesh(new THREE.TorusGeometry(.66, .17, 14, 40), fluff, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), ...[[0, .12, .64], [.08, .4, .54], [.24, .66, .42], [.48, .82, .3]].map(([x, y, r]) => ball(r, red, [x, y, 0], [1, .8, 1])), ball(.2, fluff, [.78, .7, .05]));
    hd.add(ball(.78, skin), beard, ...tache, ball(.17, nose, [0, .02, .82]), mo, ...eyes, ...brows, hat, ...[-1, 1].map(q => ball(.12, nose, [q * .48, -.03, .62], [1, .7, .5])));
    const arms = [-1, 1].map(q => limb(q, [q * 1.08, 2.35, .05], capsule(.3, .62, red, [0, -.42, 0]), mesh(new THREE.TorusGeometry(.25, .12, 12, 24), fluff, [0, -.86, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), ball(.29, glove, [0, -1.1, .03])));
    const legs = [-1, 1].map(q => limb(q, [q * .5, 1.0, 0], capsule(.32, .3, red, [0, -.3, 0]), cyl(.34, .3, boot, [0, -.62, 0]), mesh(new THREE.TorusGeometry(.33, .11, 12, 28), fluff, [0, -.46, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), ball(.36, boot, [0, -.82, .16], [.95, .5, 1.4])));
    return { parts: [body, hem, strap, rbox(.52, .44, .12, .06, gold, [0, 1.62, 1.22]), rbox(.3, .22, .14, .04, belt, [0, 1.62, 1.29]), ...[2.1, 2.5].map(y => ball(.1, gold, [0, y, y > 2.3 ? .98 : 1.16])), hd, ...arms, ...legs], head: hd, eyes, brows, mouth: mo, arms, legs, rest: 22, headY: 3.1, sig: () => null };
  }

  // ------------------------------------------------------------ shared rig
  const tale = tales({ THREE, T, kit, D, M, mat, bevel, smooth, warp, lathe, tube, mesh, ball, capsule, cone, cyl, rbox, group, fur, eye, mouthPart, brow, limb, black, white, sigAt, pulse,
    inst: (...a) => inst(...a), noShadow: (m) => noShadow(m), ground: (...a) => ground(...a), stream: (...a) => stream(...a), star: (o) => props.star(o), rboxGeo: (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r), sph: new THREE.SphereGeometry(1, 20, 14), dot: new THREE.SphereGeometry(1, 10, 7) });
  const build = { tumbo, zinka, klonk, gerda, santa, ...tale.build }, cast = {}, state = {};
  let shake = 0;
  for (const who of wanted) { if (!build[who]) throw new Error(`unknown character "${who}" - available: ${Object.keys(build).join(', ')}`);
    const r = build[who](), outer = new THREE.Group(), inner = new THREE.Group();
    inner.add(...r.parts); outer.add(inner); outer.visible = false; scene.add(outer);
    /**
     * pose(t, o) once per frame for every character on screen (one that is not posed is hidden).
     * o: pos [x,y,z], face (deg, 0 = camera, 90 = right), scale, mood, look [x,y] (-1..1), arms [[out,fwd] left,right] or 'up'|'hips'|'wave'|'reach'|'flap',
     *    walk (phase, e.g. distance*2), hop (height), squash (1 = normal, <1 flat, >1 tall), lean, roll (deg), headYaw, headTilt, eyes (size, 1 = normal), still, legs [[out,fwd] left,right] (negative out = crossed); klonk: toast; gerda: neck. santa is a guest: call santa.pose too, never required
     */
    const pose = (t, o = {}) => {
      const seed = who.length * 1.7 + who.charCodeAt(0), s = sigTime(who, t), sg = r.sig(s, t, o) || {}, talk = talking(who, t);
      const m = MOODS[sg.mood ?? o.mood ?? r.defaultMood ?? 'happy'] ?? (() => { throw new Error(`unknown mood "${o.mood}"`); })();
      const pos = o.pos ?? [0, 0, 0], sc = o.scale ?? 1, w = o.walk, br = o.still ? 0 : Math.sin(t * 2.6 + seed), open = Math.max(mouth(who, t), sg.open ?? 0, talk ? 0 : m.open ?? 0);
      outer.visible = true; outer.position.set(pos[0] + (sg.dx ?? 0) * sc, pos[1] + ((o.hop ?? 0) + (sg.dy ?? 0) + (w == null ? 0 : Math.abs(Math.sin(w)) * .09 * r.headY / 2)) * sc, pos[2]);
      outer.rotation.set(0, (o.face ?? 0) * D, 0); outer.scale.setScalar(sc);
      const q = (o.squash ?? 1) * (sg.squash ?? 1) * (1 + .012 * br + (talk ? .03 * open : 0)); inner.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
      inner.rotation.set((o.lean ?? 0) * D, 0, ((o.roll ?? 0) + (w == null ? 0 : 5 * Math.sin(w))) * D);
      r.head.rotation.set((-(o.headTilt ?? 0) - (sg.headTilt ?? 0) - (talk ? 6 * open : 0)) * D, ((o.headYaw ?? 0) + (sg.headYaw ?? 0)) * D, (talk ? 4 * Math.sin(t * 5 + seed) : 1.5 * br) * D);
      const bk = (t + seed * .37) % 3.1, blink = o.still ? 0 : bk < .16 ? Math.sin(bk / .16 * Math.PI) : 0;
      r.eyes.forEach(e => e.set(o.look ?? [0, 0], Math.max(m.lid, blink), (m.eye ?? 1) * (o.eyes ?? 1)));
      r.brows.forEach((b, i) => { const k = i ? 1 : -1; b.rotation.z = (90 - k * m.brow) * D; b.position.y = b.userData.y * (1 + .16 * m.up); });
      r.mouth.set(open, m.smile);
      const A = { up: [[160, 8], [160, 8]], hips: [[42, -10], [42, -10]], wave: [[r.rest, 0], [150 + 18 * Math.sin(t * 11), 10]], reach: [[14, 85], [14, 85]], flap: [[90 + 55 * Math.sin(t * 24), 0], [90 + 55 * Math.sin(t * 24), 0]] };
      if (typeof o.arms === 'string' && !A[o.arms]) throw new Error(`unknown arms "${o.arms}" - use ${Object.keys(A).join(', ')} or [[out,fwd],[out,fwd]]`);
      const ar = sg.arms ?? (typeof o.arms === 'string' ? A[o.arms] : o.arms) ?? [0, 1].map(i => [r.rest + 2 * br + (talk ? 16 * open : 0), w == null ? (talk ? 22 * open : 0) : 34 * Math.sin(w + i * Math.PI)]);
      r.arms.forEach((a, i) => a.set(...ar[i])); r.legs.forEach((l, i) => o.legs ? l.set(...o.legs[i]) : sg.legs ? l.set(...sg.legs[i]) : l.set(0, w == null ? 0 : 36 * Math.sin(w + (1 - i) * Math.PI)));
      shake = Math.max(shake, (sg.shake ?? 0) * Math.min(2, sc));
      state[who] = { pos, sc, w: (CAST[who].size[0] + (s < 0 ? 0 : { klonk: 1.5, tumbo: 1.6, zinka: .5, gerda: .8 }[who] ?? CAST[who].grow?.[0] ?? 0)) * sc, h: (CAST[who].size[1] + (who === 'gerda' ? (o.neck ?? 0) + (s >= 0 ? 1.3 : 0) : s >= 0 ? ({ klonk: 1.5, zinka: 1.3, tumbo: .7 }[who] ?? CAST[who].grow?.[1] ?? 0) : 0)) * sc };
      return cast[who];
    };
    cast[who] = { who, rig: r, group: outer, pose, height: CAST[who].size[1], sigTime: (t) => sigTime(who, t) };
  }

  // ------------------------------------------------------------ camera: frames characters in any aspect
  const FOV = 32, tanV = Math.tan(FOV / 2 * D), tanH = tanV * W / H;
  function frameShot(s) {
    const who = s.who ? [].concat(s.who) : null, box = who
      ? who.map(w => { const c = state[w]; if (!c) throw new Error(`shot frames "${w}", but it is not posed at this time`); const cut = s.size === 'close' ? ({ klonk: .3, zinka: .2 }[w] ?? CAST[w].cut ?? .52) : 0; return [c.pos[0] - c.w / 2, c.pos[0] + c.w / 2, c.pos[1] + c.h * cut, c.pos[1] + c.h, c.pos[2]]; })
      : [[s.at[0] - (s.width ?? 6) / 2, s.at[0] + (s.width ?? 6) / 2, s.at[1], s.at[1] + (s.height ?? 4), s.at[2]]];
    if (s.headroom) box.forEach(b => { b[3] += (orient === 'landscape' ? .34 : .5) * (b[3] - b[2]); });
    const lo = (i) => Math.min(...box.map(b => b[i])), hi = (i) => Math.max(...box.map(b => b[i]));
    const w = hi(1) - lo(0), h = hi(3) - lo(2), m = { wide: 1.55, mid: 1.16, close: 1.12 }[s.size ?? 'mid'], low = orient === 'landscape' ? .2 : .06; // room for captions below
    const d = Math.max(h * (1 + low) / 2 / tanV, w / 2 / tanH) * m * (s.zoom ?? 1) + Math.max(...box.map(b => b[1] - b[0])) * .3, a = (s.angle ?? 0) * D, e = (s.tilt ?? 6) * D;
    const target = [(lo(0) + hi(1)) / 2, lo(2) + h * (.5 - low / 2), (lo(4) + hi(4)) / 2];
    const pos = [target[0] + d * Math.sin(a) * Math.cos(e), Math.max(s.floor ?? .35, target[1] + d * Math.sin(e)), target[2] + d * Math.cos(a) * Math.cos(e)];
    return { pos, target, fov: FOV, k: { landscape: 1, portrait: 1, square: 1 }, focus: { point: s.focus ?? target, range: s.range ?? (who ? 1.5 + (hi(4) - lo(4)) / 2 : 2.4), dof: s.dof ?? 1 } };
  }
  /** shots(t, [{ t, who|at, size: wide|mid|close, angle, tilt, zoom, push, move, floor }]) - floor = lowest camera height (.35; lower it in a landscape below y 0) - a hard cut at each t, or a glide of `move` seconds */
  function shots(t, list) {
    let i = 0; while (i + 1 < list.length && list[i + 1].t <= t) i++;
    const one = (k) => { const s = list[k], end = list[k + 1]?.t ?? T.duration, c = frameShot({ headroom: popList.some(q => q.a < end - .1 && q.b > s.t + .5), ...s }),  p = 1 - (s.push ?? .06) * clamp((t - s.t) / Math.max(.5, end - s.t)); c.pos = c.pos.map((v, j) => c.target[j] + (v - c.target[j]) * p); return c; };
    const cur = one(i), mv = list[i].move; if (!mv || !i || t > list[i].t + mv) return cur;
    const prev = one(i - 1), k = ramp(t, list[i].t, list[i].t + mv); return { ...cur, pos: kit.lerp3(prev.pos, cur.pos, k), target: kit.lerp3(prev.target, cur.target, k) };
  }

  // ------------------------------------------------------------ pop words
  const cx = document.createElement('canvas').getContext('2d'), popPx = Math.min(W, H) / 100 * (orient === 'landscape' ? 11.5 : 13); // = .pop font size in player.css
  const textWidth = (s) => { cx.font = `700 ${popPx}px Fredoka`; return cx.measureText(s).width + popPx * .3; };
  const popList = T.beats.flatMap((b, n) => {
    const txt = b.signature ? CAST[b.who].signature.pop : b.pop; if (!txt) return [];
    const words = b.signature ? txt.replace(/\.\.\./g, '').split(/[\s-]+/).reduce((a, w) => (a.length && a.at(-1).length < 3 && b.who === 'gerda' ? (a[a.length - 1] += '-' + w, a) : (a.push(w), a)), []) : txt.split('|');
    const at = b.signature ? sigAt(b.who) : words.map((_, i) => { const q = b.popAt?.[i]; return q == null ? i * Math.min(.35, (b.end - b.start) / words.length) : typeof q === 'string' ? parseFloat(q) * (b.end - b.start) : q; }); // "popAt": [seconds or "0.6x"] per word
    const land = orient === 'landscape';
    return words.map((text, i) => { // one huge word at a time, as wide as the frame allows (measured in the pop font)
      const start = b.start + (at[i] ?? i * .4), end = i + 1 < words.length ? b.start + at[i + 1] : Math.min(b.end + .45, T.beats[n + 1] && T.beats[n + 1].who !== b.who ? Math.max(b.end, T.beats[n + 1].start) : Infinity); // gone before somebody else speaks
      return { text, a: start, b: end, color: POP_COLORS[i % 4], rot: [-4, 3, -3, 4][i % 4], x: .5, y: land ? .14 : .165, size: Math.min(land ? 1.4 : 2.3, (land ? .8 : .9) * W / textWidth(text)) }; });
  });
  popList.forEach(p => { p.b = Math.min(p.b, ...popList.filter(q => q.a > p.a + .1).map(q => q.a)); }); // a new word replaces the old one, never on top of it
  /** last call of update(t): adds shake + pop words and hides characters that were not posed */
  function frame(t, out) {
    for (const w of Object.keys(cast)) if (!state[w]) cast[w].group.visible = false; else delete state[w];
    scene.fog = allSets.find(s => s.group.visible)?.fog ?? null; // haze follows the visible set
    if (scene.fog && out.camera?.pos && out.camera.target) { const f = scene.fog, b = f.base ??= [f.near, f.far], x = Math.max(0, Math.hypot(...out.camera.pos.map((v, i) => v - out.camera.target[i])) - 14); f.near = b[0] + x; f.far = b[1] + x; } // a camera far away (wide shots in 9:16) must not fog the characters
    const sh = Math.max(shake, out.shake ?? 0); shake = 0;
    return { ...out, look: { ...(snowy && look === LOOKS.day ? LOOKS.snowday : look), ...out.look }, shake: sh, pops: [...popList.filter(p => t >= p.a && t < p.b).map(p => ({ ...p, p: ease.outBack(clamp((t - p.a) / .2)) * (t > p.b - .12 && !popList.some(q => q !== p && Math.abs(q.a - p.b) < .01) ? (p.b - t) / .12 : 1) })), ...(out.pops ?? [])] };
  }

  // ------------------------------------------------------------ light
  /** light('day'|'sunset'|'night'|'show', extent) -> { dim(k) }: bright and candy-coloured; extent = half-size of the shadowed area (raise it for a giant Tumbo) */
  let look = LOOKS.day;
  function light(time = 'day', extent = 22) {
    const [sunK, hemiK, sun, sky] = { day: [2.9, 2.0, 0xfff2da, 0xe8f4ff], sunset: [2.6, 1.9, 0xffc890, 0xe0d0ff], night: [1.5, 1.7, 0xbccbff, 0xa9b4ff], show: [2.8, 1.8, 0xffffff, 0xd8ccff] }[time];
    const l = kit.lights({ extent, shadowSize: 1536, sun: [9, 17, 15], intensity: sunK }); l.dir.color.set(sun); l.hemi.color.set(sky); l.hemi.groundColor.set(0xb59f94); l.hemi.intensity = hemiK * .84;
    const back = new THREE.DirectionalLight({ day: 0xffc7e6, sunset: 0xff8fb0, night: 0x7fa0ff, show: 0xc78bff }[time], time === 'night' ? 1.6 : 1.9); back.position.set(-12, 9, -14); scene.add(back); // glow from behind, separates figures from the background
    look = LOOKS[time]; envLevel = { night: .42, show: .8 }[time] ?? 1; shiny.forEach(([m, k]) => { m.envMapIntensity = m.userData.envK = k * envLevel; }); felt.rimColor.value.set({ day: 0xffe7cf, sunset: 0xffb98a, night: 0x9fb8ff, show: 0xe0b8ff }[time]);
    const base = [l.dir, l.hemi, back].map(q => [q, q.intensity]); l.dim = (k) => base.forEach(([q, v]) => { q.intensity = v * k; }); return l; // dim(0..1) every frame: power cut
  }

  // ------------------------------------------------------------ sets
  function inst(geo, list, o = {}) { // list: {p, s, r, c}
    const m = new THREE.InstancedMesh(geo, o.isMaterial ? o : M(0xffffff, o), list.length), d = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((e, i) => { d.position.set(...e.p); d.scale.set(...(e.s ?? [1, 1, 1])); d.rotation.set(...(e.r ?? [0, 0, 0])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(e.c ?? 0xffffff)); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
  function noShadow(m) { m.castShadow = false; return m; } // small background parts: receive, don't cast (faster)
  const unit = new THREE.BoxGeometry(1, 1, 1), sph = new THREE.SphereGeometry(1, 20, 14), dot = new THREE.SphereGeometry(1, 10, 7);
  const clouds = (n, y, z, spread) => inst(sph, Array.from({ length: n * 3 }, (_, i) => { const k = Math.floor(i / 3), j = i % 3, s = 2.6 + 2 * rand(k, 3); return { p: [(rand(k, 1) - .5) * spread + (j - 1) * s * 1.2, y + rand(k, 2) * 9 - (j === 1 ? 0 : s * .25), z - rand(k, 5) * 14], s: [s * (j === 1 ? 1.3 : .9), s * (j === 1 ? .8 : .55), s * .7] }; }), { emissive: 0xffffff, emissiveIntensity: .25 });
  const trees = (pts) => group([0, 0, 0], inst(new THREE.CylinderGeometry(.16, .22, 1, 10), pts.map(([x, z, s]) => ({ p: [x, .8 * s, z], s: [s, 1.6 * s, s], c: 0x8a5a35 }))), inst(sph, pts.flatMap(([x, z, s], i) => [{ p: [x, 2.3 * s, z], s: [1.15 * s, 1.2 * s, 1.15 * s], c: [0x55b84a, 0x6cc94f, 0x3fa65a][i % 3] }, { p: [x + .5 * s, 3.1 * s, z + .1], s: [.75 * s, .75 * s, .75 * s], c: 0x7ad65a }])));
  const ground = (color, r = 160) => { const m = mesh(new THREE.RingGeometry(0, r, 48, 32), M(color, { roughness: .95 }), [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]); m.castShadow = false; return m; };
  const SETS = {
    /** Wobbleton square: cobbled plaza, crooked mushroom / acorn / dome houses on terraced hills, lantern strings. Characters act around z = 0.
     *  time: day | sunset | night; winter: snow + a big Christmas tree (lit at night). set.lights(0..1) switches windows, lanterns and tree off and on. Call set.update(t) (balloons, smoke, snow) */
    town({ time = 'day', winter = false } = {}) { snowy ||= winter && time === 'day';
      const lamps = [], lamp = (m, k) => { const q = m.material ?? m; lamps.push([q, k ?? q.emissiveIntensity, q.color.clone()]); return m; }, night = time === 'night', haze = { day: 0xd9ecf5, sunset: 0xffc9a3, night: 0x3b3f86 }[time], ink = night ? .62 : 1, C = (c) => new THREE.Color(c).multiplyScalar(ink);
      const lawn = winter ? C(0xf3f7ff) : C(0x7fc79a), g = group([0, 0, 0], ground(lawn));
      // plaza: rings of cobbles
      const plaza = mesh(bevel(9.6, 9.8, .1, 72), M(C(winter ? 0xcfd6ea : 0xc79a86)), [0, .0, 0]), cob = [];
      for (let k = 1; k < 13; k++) { const R = k * .75, n = Math.round(R * 6.283 / .86); for (let i = 0; i < n; i++) { const a = (i + rand(k, 2)) / n * 6.283; cob.push({ p: [Math.cos(a) * R, .045, Math.sin(a) * R], s: [.34, .05, .39], r: [0, -a, 0], c: C([0xe9c4a4, 0xdfb096, 0xf2d3b4, 0xd6a49a, 0xe6bfb6][Math.floor(rand(i, k + 40) * 5)]).multiplyScalar(winter ? 1.06 : 1) }); } }
      const cobbles = inst(new THREE.SphereGeometry(1, 26, 10), cob); cobbles.castShadow = false; g.add(plaza, cobbles);
      // terraces behind
      const terr = [[-24, -26, 15], [2, -33, 19], [27, -27, 15], [-46, -44, 24], [44, -46, 25], [0, -66, 34]];
      g.add(inst(new THREE.SphereGeometry(1, 48, 32), terr.map(([x, z, r], i) => ({ p: [x, -r * .45, z], s: [r * 1.35, r, r], c: winter ? C([0xffffff, 0xeaf1ff, 0xdfe8fb][i % 3]) : C([0x69b893, 0x86cda0, 0x5aa893][i % 3]) }))));
      const top = (x, z) => Math.max(0, ...terr.map(([a, b, r]) => { const q = 1 - ((x - a) / (r * 1.35)) ** 2 - ((z - b) / r) ** 2; return q > 0 ? r * Math.sqrt(q) - r * .45 : 0; }));
      // houses: pot-bellied walls + one of three roofs, all a bit crooked
      const L = (pts, n = 22) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(14), n);
      const wallG = L([[.72, -.6], [.86, .1], [.95, .4], [.88, .8], [.7, 1.05]]);
      const roofG = [L([[1.42, .02], [1.3, .3], [.95, .72], [.45, .98], [.001, 1.05]]), L([[1.12, .0], [1.02, .25], [.62, .75], [.34, 1.25], [.12, 1.85], [.001, 2.0]]), L([[1.0, .0], [1.12, .28], [1.0, .75], [.55, 1.15], [.1, 1.32], [.001, 1.5]])];
      const walls = [], roofs = [[], [], []], dots = [], win = [], frames = [], doors = [], chim = [], spots = [];
      const put = (x, z, k, sc) => { const y = top(x, z), rz = (rand(k, 1) - .5) * .16, h = sc * (1.35 + .5 * rand(k, 2)), w = sc * (1.35 + .3 * rand(k, 3)), kind = Math.floor(rand(k, 4) * 3), turn = Math.atan2(-x, 14 - z) * .8;
        const at = (lx, ly, lz) => { const v = new THREE.Vector3(lx, ly, lz).applyEuler(new THREE.Euler(0, turn, rz)); return [x + v.x, y + v.y, z + v.z]; };
        walls.push({ p: [x, y, z], s: [w, h * 1.6, w], r: [0, turn, rz], c: C([0xffe3c2, 0xf9c9b6, 0xd9d0f7, 0xc7ead9, 0xffd6da, 0xf7ecc9][Math.floor(rand(k, 5) * 6)]) });
        roofs[kind].push({ p: at(0, h * 1.6 * 1.0, 0), s: [w * .98, w * .92, w * .98], r: [0, turn, rz * 1.6], c: winter && kind ? C(0xfbfdff) : C([[0xe4556b, 0xb765c9, 0xf0824f], [0x3d8f9c, 0x7b62c4, 0xd9608c], [0xf2a93c, 0x4aa58c, 0xe06a7a]][kind][Math.floor(rand(k, 6) * 3)]) });
        if (!kind) for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .35 + .55 * rand(i, k), e = Math.sqrt(Math.max(0, 1 - q * q)); dots.push({ p: at(Math.sin(a) * q * 1.3 * w, h * 1.6 + w * .92 * (.06 + e * .98), Math.cos(a) * q * 1.3 * w), s: [.17 * w, .09 * w, .17 * w], c: C(0xfff6e6) }); }
        const face = w * .93; for (const [lx, ly, rr] of [[-.42, 1.02, .24], [.4, 1.1, .2]]) { const lz = Math.sqrt(1 - lx * lx * .95) * face; win.push({ p: at(lx * w, ly * h, lz), s: [rr * w, rr * w * 1.1, .1 * w], r: [0, turn + lx * .9, rz], c: night || time === 'sunset' ? 0xffd97a : rand(k, 8) < .4 ? 0xffe9a8 : 0x8fd3e8 }); frames.push({ p: at(lx * w, ly * h, lz - .03), s: [rr * w * 1.3, rr * w * 1.42, .08 * w], r: [0, turn + lx * .9, rz], c: C(0x9c6b5a) }); }
        doors.push({ p: at(0, .28 * h, face * .98), s: [.27 * w, .55 * h, .1 * w], r: [0, turn, rz], c: C([0x7d4a68, 0x3f7f88, 0xb85c4a][Math.floor(rand(k, 7) * 3)]) });
        if (rand(k, 9) < .55) { const c = at(.55 * w, h * 1.6 + w * .75, -.2 * w); chim.push({ p: c, s: [.14 * w, .8 * w, .14 * w], c: C(0xc98a78) }); spots.push([c[0], c[1] + .45 * w, c[2]]); } };
      [[-15.5, -8.5, 1.6], [-10.2, -11.2, 1.75], [-4.6, -13.2, 1.6], [1.2, -14, 1.85], [6.9, -12.8, 1.55], [12.2, -10.6, 1.8], [17.4, -7.6, 1.6], [-21, -5, 1.7], [23, -4, 1.7]].forEach(([x, z, q], i) => put(x, z, i + 1, q));
      for (let i = 0; i < 34; i++) { const a = (i * 2.399) % 2.5 - 1.25, R = 22 + 26 * rand(i, 31); put(Math.sin(a) * R * 1.15, -Math.cos(a) * R + 2, i + 60, 1.35 + .5 * rand(i, 32)); }
      const glow = { emissive: 0xffb347, emissiveIntensity: night ? .75 : time === 'sunset' ? .45 : .06 };
      g.add(inst(wallG, walls), ...roofs.map((l, i) => inst(roofG[i], l, { side: THREE.DoubleSide })), noShadow(inst(dot, dots)), noShadow(inst(sph, frames)), lamp(noShadow(inst(sph, win, glow))), noShadow(inst(sph, doors)), inst(new THREE.CylinderGeometry(1, 1.15, 1, 12), chim));
      // lanterns on curly posts + a bunting of bulbs between them
      const posts = [-13.5, -7.9, 7.9, 13.5].map((x, i) => [x, -6.2 + Math.abs(x) * .18]), bulbs = []; posts.forEach(([x, z]) => g.add(cyl(.09, 4.2, M(C(0x5b4a78)), [x, 2.1, z]), lamp(ball(.36, M(0xffe6a0, { plain: true, emissive: 0xffb640, emissiveIntensity: night ? 3.2 : .35 }), [x, 4.4, z], [1, 1.15, 1])), cone(.42, .35, M(C(0x5b4a78)), [x, 4.92, z])));
      for (let k = 0; k < 3; k++) { const [a, b] = [posts[k], posts[k + 1]], n = k === 1 ? 26 : 10; for (let i = 1; i < n; i++) { const u = i / n; bulbs.push({ p: [lerp(a[0], b[0], u), 4.3 - (k === 1 ? 5.2 : 3) * .35 * 4 * u * (1 - u) * .8, lerp(a[1], b[1], u) - (k === 1 ? 1.2 : 0) * 4 * u * (1 - u)], s: [.12, .15, .12], c: [0xff7f9d, 0xffd45e, 0x7fe0d0, 0xb79bff][i % 4] }); } }
      if (!winter) g.add(inst(dot, bulbs, { emissive: 0xffffff, emissiveIntensity: night ? .5 : .08 }));
      // round bushes and curly trees
      const bush = []; for (let i = 0; i < 40; i++) { const x = (rand(i, 21) - .5) * 44, z = -7.6 - 3.5 * rand(i, 22) + Math.abs(x) * .16, q = .35 + .45 * rand(i, 23); if (Math.abs(x) > 3) bush.push({ p: [x, q * .5, z], s: [q * 1.2, q, q], c: winter ? C(0xf2f6ff) : C([0x3f9f7f, 0x5cb87c, 0xf08bb0, 0x8f7bd8][Math.floor(rand(i, 24) * 4)]) }); } g.add(noShadow(inst(sph, bush)));
      const tr = [[-12.6, -7.6, 1.2], [9.9, -8.2, 1.1], [19.5, -9, 1.5], [-18.6, -9.6, 1.5]];
      g.add(inst(new THREE.CylinderGeometry(.14, .26, 1, 10), tr.map(([x, z, q]) => ({ p: [x, 1.1 * q, z], s: [q, 2.2 * q, q], r: [0, 0, .08], c: C(0x9a6a5a) }))), inst(sph, tr.flatMap(([x, z, q], i) => [0, 1, 2, 3, 4].map(j => ({ p: [x + Math.cos(j * 1.6) * .55 * q * (j ? 1 : 0), (2.7 + (j === 4 ? .7 : .12 * j)) * q, z + Math.sin(j * 1.6) * .5 * q * (j ? 1 : 0)], s: [.85 * q, .75 * q, .85 * q], c: winter ? C(j % 2 ? 0xffffff : 0xdcebff) : C([[0xff9db8, 0xffb7c9], [0x4fb58c, 0x74cc9a], [0xf6b25a, 0xffcf7d], [0x8d7ee0, 0xa99cf0]][i][j % 2]) })))));
      // two hot-air balloons, chimney smoke, soft clouds
      const loons = [[-17, 17, -34, 0xf2667f], [15, 21, -44, 0x6d78dd]].map(([x, y, z, c]) => { const b = group([x, y, z], ball(2.6, M(C(c)), [0, 0, 0], [1, 1.12, 1]), mesh(new THREE.TorusGeometry(2.58, .2, 10, 40), M(C(0xffe7b8)), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), cone(1.25, 1.6, M(C(0xffe7b8)), [0, -2.85, 0], [Math.PI, 0, 0]), rbox(.9, .7, .9, .15, M(C(0x9a6a4c)), [0, -4.1, 0])); g.add(b); return [b, y]; });
      const puffs = kit.particles(spots.length * 4, { radius: .3, material: M(C(0xffffff), { plain: true, transparent: true, opacity: .55, depthWrite: false }) }); g.add(puffs);
      if (!night) g.add(clouds(6, 26, -58, 120));
      let snowfall = () => {};
      if (winter) {
        const T4 = [[3.1, 2.9, 1.9], [2.5, 2.7, 3.6], [1.85, 2.4, 5.2], [1.2, 2.1, 6.7]], pine = L([[1, -.5], [.93, -.42], [.55, -.05], [.22, .32], [.001, .5]], 32), tree = group([0, 0, -7.6], cyl(.42, 1.2, M(0x8a5a46), [0, .5, 0]), inst(pine, T4.map(([r, h, y], i) => ({ p: [0, y, 0], s: [r, h, r], c: [0x1f8f78, 0x269a7c, 0x2fa682, 0x3bb38a][i] })), { side: THREE.DoubleSide }), inst(pine, T4.map(([r, h, y]) => ({ p: [0, y + h * .26, 0], s: [r * .5, h * .5, r * .5], c: 0xffffff })), { side: THREE.DoubleSide }));
        const star = props.star(); star.position.set(0, 8.35, 0); if (night) star.traverse(o => { if (o.material) { o.material.emissiveIntensity = .9; lamp(o); } }); tree.add(star, (night ? lamp : (m) => m)(inst(sph, Array.from({ length: night ? 90 : 44 }, (_, i) => { const l = T4[i % 4], a = i * 2.4, k = .55 + .42 * rand(i, 2); return { p: [Math.cos(a) * l[0] * k, l[2] - l[1] * (.5 - .55 * (1 - k) * 1.2), Math.sin(a) * l[0] * k], s: [.18, .18, .18], c: [0xff5d73, 0xffcf4a, 0x6fd0e8, 0xc58bff][i % 4] }; }), night ? { emissive: 0xffb050, emissiveIntensity: .75 } : { emissive: 0xffffff, emissiveIntensity: .1 })));
        const snow = kit.particles(420, { radius: .06, material: M(0xffffff, { plain: true, emissive: 0xffffff, emissiveIntensity: .5 }) }); g.add(tree, snow);
        snowfall = (t) => { snow.begin(); for (let i = 0; i < 420; i++) { const y = 14 * (1 - kit.fract(t * (.07 + .05 * rand(i, 3)) + rand(i, 1))); snow.push((rand(i, 2) - .5) * 34 + Math.sin(t + i) * .4, y, 7 - 24 * rand(i, 4), .6 + rand(i, 5)); } snow.end(); star.rotation.y = t; };
      }
      const update = (t) => { loons.forEach(([b, y], i) => { b.position.y = y + Math.sin(t * .5 + i * 2) * .7; b.rotation.y = t * .15; }); puffs.begin(); spots.forEach(([x, y, z], i) => { for (let j = 0; j < 4; j++) { const u = kit.fract(t * .22 + j / 4 + rand(i, 1)); puffs.push(x + u * .9 + .15 * Math.sin(t + i + j), y + u * 2.4, z, (.4 + 1.3 * u) * (1 - ramp(u, .7, 1))); } }); puffs.end(); snowfall(t); };
      return { group: g, update, lights: (k) => lamps.forEach(([m, v, c]) => { m.emissiveIntensity = v * k; m.color.copy(c).multiplyScalar(.22 + .78 * Math.min(1, k)); }), fog: new THREE.Fog(haze, 26, 105), sky: { day: ['#6fb7ea', '#ffeedd'], sunset: ['#6b5bd0', '#ffc9a3'], night: ['#17184a', '#5a52a8'] }[time] };
    },
    /** soft hills, flowers and trees */
    meadow() {
      const g = group([0, 0, 0], ground(0x86d655), inst(sph, [[-26, -34, 17], [4, -44, 22], [33, -36, 16], [-52, -52, 24], [60, -56, 26]].map(([x, z, s], i) => ({ p: [x, -s * .42, z], s: [s * 1.3, s, s], c: [0x6cc44a, 0x5bb548, 0x79cf52][i % 3] })), { roughness: .95 }));
      const fl = Array.from({ length: 110 }, (_, i) => [(rand(i, 1) - .5) * 46, -14 + rand(i, 2) * 17]).filter(([x, z]) => z < -2.6 || Math.abs(x) > 7);
      g.add(inst(sph, fl.flatMap(([x, z], i) => [{ p: [x, .28, z], s: [.2, .1, .2], c: [0xff7eb6, 0xffffff, 0xffd23f, 0x9a7bff][i % 4] }, { p: [x, .36, z], s: [.08, .07, .08], c: 0xffb01f }])), inst(new THREE.CylinderGeometry(.03, .03, .3, 5), fl.map(([x, z]) => ({ p: [x, .14, z], c: 0x3f9a3a }))),
        trees([[-9, -9, 1.3], [10, -10, 1.5], [-17, -15, 1.7], [18, -14, 1.4], [3, -19, 1.6], [-5, -22, 1.8]]), clouds(8, 20, -60, 130));
      return { group: g, fog: new THREE.Fog(0xe6f4ea, 30, 110), sky: ['#6fb7ea', '#fff0dc'] };
    },
    /** big snowy sledding hill: plateau on the left (x < -12, y 8), slope down to y 0 at x > 8. set.height(x) = ground level for characters and things that roll */
    hill() {
      const height = (x) => { const u = clamp((x + 12) / 20); return 8 * (1 - u * u * (3 - 2 * u)); };
      const y = (x, z) => height(x) - Math.max(0, z - 3.5) * .16 + (z < -5 ? (-z - 5) * .05 + 1.1 * Math.sin(x * .21 + z * .3) * ramp(-z, 5, 14) : 0);
      const geo = new THREE.PlaneGeometry(150, 80, 150, 80); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -22); const P = geo.attributes.position;
      for (let i = 0; i < P.count; i++) P.setY(i, y(P.getX(i), P.getZ(i))); geo.computeVertexNormals();
      const land = mesh(geo, M(0xf4f8ff, { roughness: .95 })), pines = [], trunks = [], caps = [];
      for (let i = 0; i < 46; i++) { const x = (rand(i, 51) - .5) * 84, z = -6.5 - 30 * rand(i, 52) ** 1.4, q = .8 + .9 * rand(i, 53), b = y(x, z); trunks.push({ p: [x, b + .3 * q, z], s: [.2 * q, .9 * q, .2 * q], c: 0x8a5a46 });
        [[1.35, 1.5, 1.2], [1.05, 1.35, 2.1], [.7, 1.2, 2.95]].forEach(([r, h, u], j) => { pines.push({ p: [x, b + u * q, z], s: [r * q, h * q, r * q], c: [0x2a8f86, 0x36a18f, 0x47b39a][j] }); caps.push({ p: [x, b + (u + h * .27) * q, z], s: [r * .52 * q, h * .5 * q, r * .52 * q], c: 0xffffff }); }); }
      const con = new THREE.ConeGeometry(1, 1, 18), far = inst(sph, [[-50, -62, 30], [-8, -70, 26], [34, -60, 28], [72, -66, 34]].map(([x, z, r], i) => ({ p: [x, -r * .3, z], s: [r * 1.4, r, r], c: [0xdfe9fb, 0xeaf1ff][i % 2] })));
      const snow = kit.particles(300, { radius: .06, material: M(0xffffff, { plain: true, emissive: 0xffffff, emissiveIntensity: .5 }) });
      const g = group([0, 0, 0], land, inst(new THREE.CylinderGeometry(1, 1.2, 1, 10), trunks), inst(con, pines), noShadow(inst(con, caps)), noShadow(far), clouds(6, 30, -64, 130), snow);
      return { group: g, height, fog: new THREE.Fog(0xdcebf8, 30, 115), sky: ['#7dbdec', '#fff0e4'], update(t) { snow.begin(); for (let i = 0; i < 300; i++) snow.push((rand(i, 2) - .5) * 44 + Math.sin(t + i) * .4, 18 * (1 - kit.fract(t * (.06 + .05 * rand(i, 3)) + rand(i, 1))), 6 - 24 * rand(i, 4), .6 + rand(i, 5)); snow.end(); } };
    },
    /** Wobbleton living room at Christmas: round wall, brick fireplace (opening centre x -5.6, front z -4.2), tall tree (x .6, z -5.2), three little cupboards with doors (x 6.6, 10.2, 13.8, front z -4.1).
     *  room.doors[i].open(0..1) (2 = the bathroom with a heart), room.update(t) (snow outside, twinkling tree), room.lights(0..1), room.tree (wobble its rotation). Act x -8..6, z -2.5..3 */
    livingroom() {
      const wood = M(0xb9744f), dk = M(0x7d4a3c), cream = M(0xfff1dc), g = group([0, 0, 0], ground(0xa9684a, 60)), planks = [];
      for (let i = 0; i < 26; i++) for (let j = 0; j < 5; j++) planks.push({ p: [-26 + j * 12.4 + (i % 2) * 6 - 2, .012 + .004 * ((i + j) % 3), -9 + i * 1.02], c: [0xc98a5e, 0xc07f55, 0xd29668, 0xb97850][Math.floor(rand(i, j + 3) * 4)] });
      const floor = inst(new RoundedBoxGeometry(12.3, .03, .985, 2, .013), planks, M(0xffffff, { roughness: .62 })); floor.castShadow = false;
      const arc = (R, h, y, c, o = {}) => { const m = mesh(new THREE.CylinderGeometry(R, R, h, 96, 1, true, Math.PI / 2, Math.PI), M(c, { side: THREE.DoubleSide, roughness: .95, ...o }), [0, y, 1], [24, 1, 9]); m.castShadow = false; return m; };
      g.add(floor, arc(1, 17, 8.5, 0xf4bf8f), arc(.995, 2.6, 1.3, 0x9a4f63), arc(.99, .22, 2.7, 0xfff1dc), arc(.99, .3, .15, 0x6f3a4d));
      const wz = (x) => 1 - 9 * Math.sqrt(1 - (x / 24) ** 2), dotsW = []; for (let i = 0; i < 26; i++) for (let j = 0; j < 7; j++) { const x = -20 + i * 1.6 + (j % 2) * .8; dotsW.push({ p: [x, 3.8 + j * 1.5, wz(x) + .1], s: [.13, .2, .04], r: [0, 0, j % 2 ? .5 : -.5], c: 0xf9d3a8 }); } g.add(noShadow(inst(dot, dotsW)));
      const rug = [[4.9, 0xe4556b], [4.4, 0xfff1dc], [4.0, 0x3d8f9c], [2.4, 0xffd27a], [2.0, 0xe4556b]].map(([r, c], i) => { const m = mesh(bevel(r, r, .05, 72), M(c, { roughness: 1 }), [0, .045 + i * .012, .7], [1.45, 1, .72]); m.castShadow = false; return m; }); g.add(...rug);
      // fireplace: a hollow brick chimney, so somebody can come down it
      const brick = [], bx = (w, h, x, y, z) => rbox(w, h, .3, .05, M(0xb65a4c), [x, y, z]); for (let r = 0; r < 24; r++) for (let i = 0; i < 6; i++) { const x = -2.35 + i * .94 + (r % 2) * .3 - .15, y = .3 + r * .56; if (Math.abs(x) + .42 > 2.62 || (y < 3.7 && Math.abs(x) < 2.1)) continue; brick.push({ p: [x, y, .2], c: [0xd0705c, 0xc4604f, 0xdb8068, 0xb95848][Math.floor(rand(i, r + 9) * 4)] }); }
      const fire = group([-5.6, 0, -4.4], bx(5.3, 10, 0, 8.6, 0), bx(.75, 3.7, -2.34, 1.8, .05), bx(.75, 3.7, 2.34, 1.8, .05), inst(new RoundedBoxGeometry(.84, .46, .14, 3, .05), brick), ...[-2.5, 2.5].map(x => rbox(.3, 13.6, 2.6, .06, M(0x8f4238), [x, 6.8, -1.45])), rbox(4.7, 13, .2, .06, M(0x9a6a64, { emissive: 0xff8a50, emissiveIntensity: .12 }), [0, 6.5, -2.7]), rbox(4.6, .12, 2.5, .05, M(0x6a4048), [0, .1, -1.3]), rbox(6.3, .42, 1.5, .14, wood, [0, 4.05, .35]),
        ...[-.5, .1, .55].map((x, i) => { const m = capsule(.2, 1.5, dk, [x * .7, .36 + (i === 1 ? .3 : 0), -1.4 + .2 * i], [0, .4 * (i - 1), Math.PI / 2]); return m; }));
      const stock = (x, c, k) => { const q = M(c), m = group([x, 3.75, .95], cyl(.24, .8, q, [0, -.42, 0]), ball(.25, q, [.03, -.84, .02]), capsule(.2, .26, q, [.22, -.88, .02], [0, 0, 1.45]), cyl(.29, .22, cream, [0, -.06, 0])); m.scale.set(k, k, k); return m; };
      [[-2.8, 0x2f9e8f, 1.3], [-2.1, 0x7b45e8, .75], [2.0, 0xf2643d, .95], [2.7, 0xff78ae, 1.05]].forEach(q => fire.add(stock(...q))); fire.add(...[-2.5, 2.4].map((x, i) => group([x, 4.26, .3], cyl(.16, .8, cream, [0, .4, 0]), ball(.12, M(0xffd27a, { plain: true, emissive: 0xffa030, emissiveIntensity: 3.5 }), [0, .94, 0], [.8, 1.5, .8]))));
      // tree
      const lamps = [], lit = (m) => { const q = m.material; lamps.push([q, q.emissiveIntensity, q.color.clone()]); return m; }, tree = group([.6, 0, -5.2], cyl(.35, 1.2, dk, [0, .7, 0]), mesh(bevel(.85, .65, .8, 28), M(0xe4556b), [0, .4, 0])), LV = [[2.7, 2.5, 2.1], [2.2, 2.3, 3.7], [1.7, 2.1, 5.2], [1.15, 1.9, 6.6]], bau = [], bulbs = [];
      LV.forEach(([r, h, y], i) => { const c = mesh(new THREE.ConeGeometry(r, h, 40), M([0x237a58, 0x2b8a62, 0x34996c, 0x3da878][i]), [0, y, 0]); tree.add(c, fur(c, 700 - i * 120, .42, { colors: [0x237a58, 0x2f9468, 0x3da878, 0x1f6d50], salt: 41 + i }));
        for (let j = 0; j < 9 - i; j++) { const a = j / (9 - i) * 6.283 + i, R = r * .93; bau.push({ p: [Math.sin(a) * R, y - h * .46, Math.cos(a) * R], s: [.24, .24, .24], c: [0xe4405a, 0xffd23f, 0x6f8fff, 0xff8fc0][(i + j) % 4] }); }
        for (let j = 0; j < 14 - 2 * i; j++) { const a = j / (14 - 2 * i) * 6.283 + i * .7, q = .35 + .45 * rand(j, i + 77), R = r * q; bulbs.push({ p: [Math.sin(a) * (R + .16), y + h * (.5 - q), Math.cos(a) * (R + .16)], s: [.1, .13, .1], c: [0xffe08a, 0xff9fb8, 0x9fe8ff, 0xc9ff9f][j % 4] }); } });
      const topStar = prop('star'); topStar.position.set(0, 7.95, 0); topStar.scale.setScalar(1.25); topStar.children[0].material.emissiveIntensity = 1.0; lit(topStar.children[0]); tree.add(inst(sph, bau, mat('glaze', 0xffffff, { roughness: .28 })), lit(noShadow(inst(dot, bulbs, { emissive: 0xffc070, emissiveIntensity: 2.6 }))), topStar); g.add(fire, tree);
      // window with snow behind the glass
      const pane = M(0x1b2358, { plain: true, emissive: 0x2a3a90, emissiveIntensity: .7 }), win = group([-11.6, 5.2, wz(-11.6) + .35], ball(1, pane, [0, 0, 0], [1.75, 1.75, .06]), mesh(new THREE.TorusGeometry(1.8, .2, 14, 56), wood), rbox(.16, 3.5, .16, .06, wood, [0, 0, .08]), rbox(3.4, .16, .28, .06, wood, [0, 0, .08]), rbox(4.2, .3, .9, .1, cream, [0, -2.0, .2])); win.rotation.y = .3; g.add(win);
      const flakes = kit.particles(26, { radius: .06, material: M(0xffffff, { plain: true, emissive: 0xffffff, emissiveIntensity: .7 }) }); win.add(flakes);
      // pictures and a paper garland
      [[4.2, 6.9, 0x6fd0e8], [8.4, 7.6, 0xffd27a], [12.2, 7.2, 0xc58bff]].forEach(([x, y, c], i) => { const f = group([x, y, wz(x) + .22], rbox(1.7, 1.5, .16, .07, wood), rbox(1.4, 1.2, .16, .04, M(c), [0, 0, .06]), ball(.3, M([0x2f9e8f, 0xff78ae, 0xf2643d][i]), [0, -.14, .16], [1, 1, .25])); f.rotation.z = (i - 1) * .06; g.add(f); });
      const flags = []; for (let i = 0; i < 60; i++) { const x = -17 + i * .6, u = (i % 12) / 12; flags.push({ p: [x, 10.2 - 1.1 * Math.sin(Math.PI * u), wz(x) + .35], s: [.2, .27, .06], c: [0xe4405a, 0xffd23f, 0x2fa37c, 0xfff1dc][i % 4] }); } g.add(noShadow(inst(sph, flags)));
      // cupboards with doors
      const doors = [[6.6, 0x4f8fc0], [10.2, 0x8a62c4], [13.8, 0x3f9e7c]].map(([x, c], i) => { const P = M(c), ins = M(i === 2 ? 0xd8f3f5 : 0x4a3344), G = mat('gold'), hinge = group([-1.32, 0, .08], rbox(2.6, 4.7, .16, .07, P, [1.32, 2.45, 0]), ...[1.35, 3.5].map(y => rbox(1.9, 1.7, .14, .06, M(new THREE.Color(c).multiplyScalar(1.18)), [1.32, y, .05])), ball(.14, G, [2.35, 2.35, .2]));
        if (i === 2) hinge.add(...[-1, 1].map(q => ball(.24, M(0xff5d7c), [1.32 + q * .17, 3.6, .15], [1, 1, .3])), (() => { const m = mesh(new THREE.ConeGeometry(.39, .55, 24), M(0xff5d7c), [1.32, 3.27, .15], [1, 1, .22], [Math.PI, 0, 0]); return m; })()); else hinge.add(ball(.3, M(0xfff1dc), [1.32, 3.5, .14], [1, 1, .25]));
        const box = group([x, 0, -4.2], rbox(.3, 5.2, 2.0, .08, wood, [-1.55, 2.6, -.95]), rbox(.3, 5.2, 2.0, .08, wood, [1.55, 2.6, -.95]), rbox(3.5, .4, 2.3, .14, wood, [0, 5.25, -.9]), rbox(2.8, 5, .14, .04, ins, [0, 2.5, -1.75]), rbox(2.7, .1, 1.7, .03, ins, [0, .1, -.9]), hinge);
        if (i === 2) { const w = mat('glaze', 0xffffff), bowl = group([0, .1, -1.0], ball(.5, w, [0, .72, .1], [1, .62, 1.15]), cyl(.26, .6, w, [0, .3, 0]), rbox(1.0, .9, .4, .12, w, [0, 1.4, -.4]), mesh(new THREE.TorusGeometry(.42, .1, 12, 36), M(0xffb0c8), [0, 1.0, .12], [1, 1.15, 1], [Math.PI / 2, 0, 0])); box.add(bowl); }
        g.add(box); return { group: box, open: (k) => { hinge.rotation.y = -1.95 * k; } }; });
      return { group: g, doors, tree, fire, /** morning(true): daylight behind the window */ morning: (on) => { pane.color.set(on ? 0x8fd4f5 : 0x1b2358); pane.emissive.set(on ? 0x7cc8f0 : 0x2a3a90); }, fog: new THREE.Fog(0xf0b890, 40, 120), sky: ['#5a2f45', '#8a4a50'], lights: (k) => lamps.forEach(([m, v, c]) => { m.emissiveIntensity = v * k; m.color.copy(c).multiplyScalar(.35 + .65 * Math.min(1, k)); }),
        update(t) { flakes.begin(); for (let i = 0; i < 26; i++) { const y = 1.6 - 3.2 * kit.fract(t * (.1 + .08 * rand(i, 3)) + rand(i, 1)), w = Math.sqrt(Math.max(0, 1.6 ** 2 - y * y)); flakes.push((rand(i, 2) * 2 - 1) * w, y, .1, .6 + rand(i, 5)); } flakes.end(); } };
    },
    /** round show stage with a bobbing blob crowd: contests, races, talent shows. Call set.update(t, excitement 0..1) */
    arena() {
      const g = group([0, 0, 0], ground(0x3a3270), mesh(bevel(11, 11.4, .3, 64), M(0xffb648), [0, -.13, 0]), mesh(new THREE.TorusGeometry(9.6, .09, 8, 80), M(0xffffff), [0, .04, 0], [1, 1, .5], [Math.PI / 2, 0, 0]));
      const seats = [], fans = [], cols = [0xff6fa8, 0x5ed0ff, 0xffd84d, 0x8de36a, 0xb48cff, 0xff9a55];
      for (let r = 0; r < 7; r++) { const R = 14.5 + r * 2.1, n = 26 + r * 3; for (let i = 0; i < n; i++) { const a = (-100 + 200 * i / (n - 1)) * D, p = [Math.sin(a) * R, r * 1.25, -Math.cos(a) * R]; seats.push({ p: [p[0], p[1] - .3, p[2]], s: [2.4, 1.3, 2.1], r: [0, -a, 0], c: r % 2 ? 0x57479f : 0x65529f }); fans.push([p, cols[Math.floor(rand(i, r + 7) * 6)], a]); } }
      const fm = inst(sph, fans.flatMap(([p, c, a]) => [{ p, s: [.62, .8, .55], c }, { p: [p[0] - Math.sin(a) * .5 - Math.cos(a) * .2, p[1] + .3, p[2] + Math.cos(a) * .5 - Math.sin(a) * .2], s: [.11, .15, .11], c: 0x15121f }, { p: [p[0] - Math.sin(a) * .5 + Math.cos(a) * .2, p[1] + .3, p[2] + Math.cos(a) * .5 + Math.sin(a) * .2], s: [.11, .15, .11], c: 0x15121f }]));
      g.add(noShadow(inst(unit, seats)), fm); const base = fm.instanceMatrix.array.slice();
      return { group: g, fog: new THREE.Fog(0x4a3790, 34, 90), sky: ['#1b1550', '#6a49b0'], update(t, ex = .3) { for (let i = 0; i < fans.length; i++) { const dy = Math.abs(Math.sin(t * (4 + 3 * ex) + rand(i, 9) * 6)) * (.15 + .75 * ex); for (let j = 0; j < 3; j++) fm.instanceMatrix.array[(i * 3 + j) * 16 + 13] = base[(i * 3 + j) * 16 + 13] + dy; } fm.instanceMatrix.needsUpdate = true; } };
    },
  };
  /** set(name, options) -> { group, sky, update? }; several per episode are fine: s.group.visible = condition */
  const allSets = [];
  const set = (name, o) => { if (!SETS[name]) throw new Error(`unknown set "${name}" - available: ${Object.keys(SETS).join(', ')}`); const s = SETS[name](o); s.group.position.y = -.01; scene.add(s.group); allSets.push(s); return s; };

  // ------------------------------------------------------------ props (origin on the ground unless noted)
  const props = {
    ball: ({ r = .6, color = 0xff7a2f } = {}) => { const g = group([0, 0, 0], ball(r, M(color))), ln = M(0x2a1c22); [[0, 0, 0], [0, Math.PI / 2, 0], [Math.PI / 2, 0, 0]].forEach(q => g.add(mesh(new THREE.TorusGeometry(r, r * .035, 8, 48), ln, [0, 0, 0], [1, 1, 1], q))); return g; }, // origin = centre
    button: ({ color = 0xff2f3f } = {}) => { const cap = mesh(bevel(.62, .68, .4, 36), M(color, { roughness: .3 }), [0, .62, 0]), g = group([0, 0, 0], rbox(1.9, .5, 1.9, .14, M(0xffd23f), [0, .25, 0]), cap); g.press = (k) => { cap.position.y = .62 - .24 * k; }; return g; },
    crate: ({ s = 1.4, color = 0xd79a55 } = {}) => group([0, 0, 0], rbox(s, s, s, .08, M(color), [0, s / 2, 0]), ...[-1, 1].flatMap(k => [rbox(s * 1.05, s * .16, s * 1.05, .04, M(0xa86d33), [0, s / 2 + k * s * .4, 0])])),
    cake: ({ s = 1 } = {}) => { const g = group([0, 0, 0], ...[[1.2, .7, .35, 0xff9ccf], [.85, .6, 1.0, 0xfff0d6], [.5, .5, 1.55, 0xb7a0ff]].map(([r, h, y, c]) => mesh(bevel(r, r, h, 36), M(c), [0, y, 0])), ball(.2, M(0xff2f4f), [0, 1.97, 0])); g.scale.setScalar(s); return g; },
    balloon: ({ color = 0xff4f7f } = {}) => group([0, 0, 0], ball(.6, M(color, { roughness: .2 }), [0, 0, 0], [1, 1.18, 1]), cone(.1, .14, M(color), [0, -.76, 0]), cyl(.012, 1.6, white, [0, -1.6, 0])), // origin = balloon
    sign: ({ color = 0xffd23f } = {}) => group([0, 0, 0], cyl(.07, 1.6, M(0x8a5a35), [0, .8, 0]), rbox(1.8, .95, .14, .07, M(color), [0, 1.85, 0])),
    star: ({ color = 0xffd23f } = {}) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 36 * D, r = i % 2 ? .27 : .6; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return group([0, 0, 0], mesh(new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }), M(color, { emissive: 0xffa000, emissiveIntensity: .25 }), [0, 0, -.07])); }, // origin = centre
  };
  const snowM = () => M(0xf6faff, { roughness: .9 }), coal = () => M(0x2a2233, { roughness: .4, plain: true }), carrot = (l = .5) => { const c = cone(.1, l, M(0xff8a2b), [0, 0, l / 2], [Math.PI / 2, 0, 0], 14); return group([0, 0, 0], c); };
  const twig = (s) => { const w = M(0x7a4f38), g = group([0, 0, 0], capsule(.04, .8, w, [0, .4, 0]), capsule(.028, .22, w, [.09, .74, 0], [0, 0, -.8]), capsule(.028, .2, w, [-.08, .66, 0], [0, 0, .8])); g.rotation.z = -s * 1.05; return g; };
  Object.assign(props, {
    /** snowman, 3.4 tall at scale 1. g.melt(0..1) sinks into a puddle with hat and carrot left on top; g.face({ open, blink, look }) makes it come alive */
    snowman: ({ scarf = 0xe4556b, hat = 0x3d4a8f, scale = 1 } = {}) => {
      const sn = snowM(), co = coal(), balls = [[.95, .78], [.7, 1.88], [.52, 2.74]].map(([r, y]) => ball(r, sn, [0, y, 0]));
      const eyes = [-1, 1].map(s => ball(.075, co, [s * .19, .12, .47])), nose = carrot(), hole = ball(.13, co, [0, -.22, .44], [1, .8, .4]), smile = [-2, -1, 0, 1, 2].map(i => ball(.035, co, [i * .095, -.24 + i * i * .022, .47 - Math.abs(i) * .02]));
      nose.position.set(0, -.02, .46); const face = group([0, 2.74, 0], ...eyes, nose, hole, ...smile);
      const hatM = M(hat), hatG = group([.06, 3.16, 0], cyl(.5, .07, hatM), cyl(.32, .5, hatM, [0, .27, 0]), cyl(.335, .12, M(scarf), [0, .1, 0])); hatG.rotation.z = -.14;
      const sc = M(scarf), sca = group([0, 2.36, 0], mesh(new THREE.TorusGeometry(.45, .13, 12, 36), sc, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), rbox(.24, .7, .1, .05, sc, [.24, -.36, .56], [-.2, 0, .12]));
      const but = [1.62, 1.92, 2.18].map(y => ball(.07, co, [0, y, Math.sqrt(Math.max(.01, .5 - (y - 1.88) ** 2))])), arms = [-1, 1].map(s => { const a = twig(s); a.position.set(s * .58, 2.0, 0); return a; });
      const pud = mesh(bevel(1, 1.04, .06, 48), M(0xa9dcf5, { roughness: .15, plain: true }), [0, .13, 0]); pud.castShadow = false;
      const g = group([0, 0, 0], ...balls, face, hatG, sca, ...but, ...arms, pud); g.scale.setScalar(scale);
      g.melt = (k) => { const f = 1 - k, Y = (y) => .16 + (y - .16) * f ** 1.15;
        balls.forEach((b, i) => { b.visible = k < .97; b.scale.set((1 + (i ? .15 : .55) * k), Math.max(.05, f * (1 - .15 * k)), (1 + (i ? .15 : .55) * k)); b.position.y = Y([.78, 1.88, 2.74][i]); });
        face.position.set(0, Y(2.74), .25 * k); hatG.position.set(.06 + .3 * k, Y(3.16), 0); hatG.rotation.z = -.14 - .22 * k; sca.position.y = Y(2.36); sca.scale.setScalar(1 + .25 * k); sca.children[1].visible = k < .6;
        but.forEach((b, i) => { b.visible = k < .5; b.position.y = Y([1.62, 1.92, 2.18][i]); }); smile.forEach(b => { b.visible = k < .55 && !hole.visible; }); eyes.forEach((e, i) => { e.position.y = .12 - .1 * k * (i ? 1 : .4); });
        arms.forEach((a, i) => { a.position.y = Y(2.0); a.rotation.z = (i ? -1 : 1) * lerp(1.05, 1.5, k); }); pud.visible = k > .08; const pr = .7 + 1.0 * k; pud.scale.set(pr, 1, pr * .85); };
      g.face = ({ open = 0, blink = 0, look = [0, 0] } = {}) => { hole.visible = open > .08; hole.scale.set(.8 + .5 * open, .3 + 1.2 * open, .4); smile.forEach(b => { b.visible = !hole.visible; }); eyes.forEach((e, i) => { e.position.x = (i ? 1 : -1) * .19 + look[0] * .06; e.position.y = .12 + look[1] * .05; e.scale.set(1.25, 1.25 * (1 - .9 * blink), 1); }); };
      g.face(); g.melt(0); return g; },
    /** a snow copy of Klonk, 2.6 tall. g.slide(0..1): the head slips off sideways and lands on the ground */
    snowklonk: () => {
      const sn = snowM(), co = coal(), blue = M(0x2c6fe0), nose = carrot(.4); nose.position.set(0, .06, .62);
      const hd = group([0, 1.72, 0], rbox(1.75, 1.35, 1.2, .3, sn), ...[-1, 1].map(s => ball(.13, co, [s * .36, .24, .58])), nose, ...[-2, -1, 0, 1, 2].map(i => ball(.05, co, [i * .15, -.32 + i * i * .035, .59])), capsule(.035, .4, M(0x7a4f38), [-.55, .85, 0]), ball(.12, M(0xe4556b), [-.55, 1.15, 0]), rbox(1.1, .07, .3, .03, co, [0, .67, 0]));
      const arms = [-1, 1].map(s => { const a = twig(s); a.position.set(s * .72, .75, 0); return a; }), g = group([0, 0, 0], mesh(new THREE.SphereGeometry(1, 40, 26), sn, [0, .55, 0], [1.05, .62, .85]), ball(.09, blue, [0, .62, .84]), ball(.09, blue, [0, .85, .74]), hd, ...arms);
      g.slide = (k) => { const a = ramp(k, 0, .55, 'in'), b = ramp(k, .5, 1, 'in'); hd.position.set(.75 * a + 1.05 * b, 1.72 - .12 * a - .92 * b, .1 * b); hd.rotation.z = -.28 * a - .35 * b; }; g.head = hd; return g; },
    /** lumpy snowball with twigs in it so you can see it roll; origin = centre, radius 1 (set .scale, and .rotation.z = -distance / radius) */
    snowball: () => { const sn = snowM(), g = group([0, 0, 0], ball(.97, sn)); for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + .5) / 26, a = i * 2.4, q = Math.sqrt(1 - y * y), r = .3 + .1 * rand(i, 61); g.add(ball(r, sn, [Math.cos(a) * q * .7, y * .7, Math.sin(a) * q * .7])); }
      const w = M(0x7a4f38), lf = M(0x47b39a); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = .8 - i * .26, q = Math.sqrt(1 - y * y), c = capsule(.03, .3, i % 2 ? w : lf, [Math.cos(a) * q, y, Math.sin(a) * q]); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q).normalize()); g.add(c); } return g; },
    /** striped knitted sock, opening up, toe towards +x, sole on y = 0. g.shape({ h: leg height, r: leg radius, rz: depth ratio, foot, rf: foot radius, puff 0..1 }) every frame:
     *  limp, sack: true = wide tub for the whole cast, blown up like a balloon (rotation.z = PI: opening down, origin = the heel end), a car (rotation.z = PI / 2) or a sack for everybody */
    sock: ({ a = 0xe4405a, b = 0xfff3e0, c = 0x2fa37c } = {}) => {
      const NL = 24, NA = 8, NF = 14, N = NL + NA + NF, V = 48, n = N * 2 * (V + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [], geo = new THREE.BufferGeometry(), C = [a, b, c].map(q => new THREE.Color(q));
      for (let i = 0; i < N; i++) { const q = i < 4 ? C[1] : i >= NL && i < NL + NA ? C[2] : i >= N - 5 ? C[2] : C[(i >> 1) % 2 ? 1 : 0]; for (let e = 0; e < 2; e++) for (let j = 0; j <= V; j++) { const k = (i * 2 + e) * (V + 1) + j; q.toArray(col, k * 3); if (!e && j < V) { const d = k + V + 1; idx.push(k, k + 1, d, k + 1, d + 1, d); } } }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
      const m = mesh(geo, M(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .95 })), g = group([0, 0, 0], m); m.frustumCulled = false;
      g.shape = ({ h = 4.2, r = 1.25, rz = 1, foot = 2.6, rf = .95, puff = 0, sack = false } = {}) => {
        const q = Math.max(.35, r * .5), top = rf + q, line = (u) => { if (sack) { // straight tub down to the ground, the foot comes out of its side
            if (u <= NL) { const y = h * (1 - u / NL), c = .9, d = Math.max(0, c - y); return [0, y, 1, 0, (r - c + Math.sqrt(c * c - d * d)) * (u <= 4 ? 1.05 : 1 + .02 * Math.sin(u * 1.9))]; }
            if (u <= NL + NA) return [r - 1.6, rf, 0, 1, rf * (u - NL) / NA]; }
          // u in rings -> centre x, y, normal x, y, radius
          if (u <= NL) { const v = u / NL, cuff = u <= 4 ? 1.09 : 1; return [0, lerp(Math.max(h, top + .1), top, v), 1, 0, r * cuff * (1 + .55 * puff * Math.sin(Math.PI * v) + (1 - puff) * .035 * Math.sin(u * 1.9) * (u > 4 ? 1 : 0))]; }
          if (u <= NL + NA) { const v = (u - NL) / NA, w = Math.PI * (1 + v / 2); return [q + q * Math.cos(w), top + q * Math.sin(w), Math.cos(w) * -1, Math.sin(w) * -1, lerp(r, rf, v)]; }
          const v = (u - NL - NA) / NF, e = Math.max(0, (v - .62) / .38); return [sack ? lerp(r - 1.6, foot, v) : lerp(q, Math.max(foot, q + .4), v), rf, 0, 1, rf * (1 + .3 * puff * Math.sin(Math.PI * v)) * Math.sqrt(Math.max(0, 1 - e * e))]; };
        for (let i = 0; i < N; i++) for (let e = 0; e < 2; e++) { const [x, y, nx, ny, R] = line(i + e + (e === 0 && i === 4 ? .001 : 0)); for (let j = 0; j <= V; j++) { const w = j / V * 6.28319, co = Math.cos(w), si = Math.sin(w), k = ((i * 2 + e) * (V + 1) + j) * 3, z = i < NL ? rz : lerp(rz, 1, Math.min(1, (i + e - NL) / NA));
          pos[k] = x + nx * co * R; pos[k + 1] = y + ny * co * R; pos[k + 2] = si * R * z; const tip = i >= N - 4 ? (i + e - N + 5) / 5 : 0, l = Math.hypot(1, tip); nor[k] = (nx * co + tip) / l; nor[k + 1] = ny * co / l; nor[k + 2] = si / l; } }
        for (const w of ['position', 'normal']) geo.attributes[w].needsUpdate = true; };
      g.shape(); return g; },
    /** wrapped present with ribbon and bow, w wide and h tall */
    gift: ({ w = 2, h = 2, color = 0x7b62c4, ribbon = 0xffd23f } = {}) => { const R = M(ribbon, { roughness: .5 }), P = M(color), lid = group([0, h, 0], rbox(w + .24, h * .16, w + .24, .08, P), rbox(w * .2 + .08, h * .16 + .08, w + .42, .04, R), rbox(w + .42, h * .16 + .16, w * .2 + .08, .04, R), ...[-1, 1].map(s => mesh(new THREE.TorusGeometry(w * .15, w * .05, 12, 28), R, [s * w * .15, h * .19, 0], [1.25, .8, 1.5], [0, .3 * s, s * .5])), ball(w * .08, R, [0, h * .15, 0]));
      const dots = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) dots.push({ p: [(i - 2) * w * .21, h * (.14 + j * .22), w / 2 + .01], s: [w * .035, w * .035, .02], c: 0xffffff }); const g = group([0, 0, 0], rbox(w, h, w, .14, P, [0, h / 2, 0]), rbox(w * .2, h - .08, w + .1, .04, R, [0, h / 2, 0]), rbox(w + .1, h - .16, w * .2, .04, R, [0, h / 2, 0]), inst(sph, dots.filter(d => Math.abs(d.p[0]) > w * .12)), lid); g.lid = lid; return g; },
    /** the leg of someone very, very big: bare mossy foot with toes, sole on y = 0, leg goes up out of the picture */
    bigfoot: () => { const skin = M(0x2f9e8f), deep = M(0x1f6f73), nail = M(0x35506b), leg = mesh(new THREE.CylinderGeometry(2.3, 1.9, 17, 40, 8), skin, [0, 10, 0]), foot = ball(1, deep, [0, 1.15, 1.1], [2.35, 1.35, 3.1]); return group([0, 0, 0], leg, fur(leg, 2600, .75, { colors: [0x2f9e8f, 0x37b09b, 0x278a83, 0x45b596, 0x58c29a], salt: 31 }), foot, ...[-1.5, -.75, 0, .75, 1.5].map(x => ball(.62, deep, [x, .62, 3.75 - Math.abs(x) * .42])), ...[-1.5, -.75, 0, .75, 1.5].map(x => ball(.3, nail, [x, .85, 4.2 - Math.abs(x) * .42], [1, .7, .6]))); },
    /** mug of cocoa, 1 tall at scale 1. m.fill(0..1) */
    mug: ({ color = 0xe4556b } = {}) => { const P = M(color, { roughness: .4, side: THREE.DoubleSide }), co = mesh(bevel(.4, .4, .05, 32), M(0x6b3a24), [0, .8, 0]), mm = [[-.12, .1], [.14, -.05], [0, -.18]].map(([x, z]) => ball(.1, M(0xffffff), [x, .86, z], [1, .7, 1])), top = group([0, 0, 0], co, ...mm), g = group([0, 0, 0], mesh(new THREE.CylinderGeometry(.46, .4, .95, 36, 1, true), P, [0, .5, 0]), mesh(bevel(.4, .38, .1, 36), P, [0, .07, 0]), mesh(new THREE.TorusGeometry(.24, .07, 12, 28), P, [.52, .5, 0]), ...[-1, 0, 1].map(i => ball(.09, M(0xffffff), [i * .24, .5, .4], [1, 1, .4])), top); g.fill = (k) => { top.position.y = -.7 * (1 - k); }; return g; },
    /** Zinka's home-made waterfall: a stack of bowls, 3.6 tall. g.flow(t, 0..1) */
    waterfall: () => { const P = [0xffd23f, 0xff8fc0, 0x8f7bff], W = M(0x7fd6ff, { roughness: .1, emissive: 0x3aa0ff, emissiveIntensity: .25 }), g = group([0, 0, 0], cyl(.22, 3.2, M(0xb9744f), [0, 1.6, 0])), drops = kit.particles(170, { geometry: new THREE.SphereGeometry(1, 10, 7), material: W });
      [[1.5, .5], [1.05, 1.7], [.62, 2.8]].forEach(([r, y], i) => g.add(mesh(new THREE.SphereGeometry(r, 36, 14, 0, 6.2832, Math.PI / 2, Math.PI / 2), M(P[i], { side: THREE.DoubleSide }), [0, y + .35, 0], [1, .5, 1]), mesh(bevel(r * .93, r * .93, .06, 36), W, [0, y + .3, 0]))); g.add(drops);
      g.flow = (t, k) => { drops.begin(); if (k > 0) for (let i = 0; i < 170; i++) { const u = kit.fract(t * 1.3 + rand(i, 5)), a = i * 2.4; let p; if (i % 3 === 0) p = [Math.cos(a) * .7 * u, 3.1 + 2.6 * u * (1.35 - 1.5 * u), Math.sin(a) * .7 * u]; else { const q = i % 3 === 1 ? [.6, 2.95, 1.0, 1.95] : [1.02, 1.9, 1.45, .75]; p = [Math.cos(a) * lerp(q[0], q[2], u), lerp(q[1], q[3], u * u), Math.sin(a) * lerp(q[0], q[2], u)]; } drops.push(...p, (.07 + .06 * rand(i, 8)) * k); } drops.end(); }; return g; },
    /** mop and bucket for falling out of cupboards; mop: origin at the handle's foot, 3.4 long */
    mop: ({ color = 0xffd23f } = {}) => group([0, 0, 0], cyl(.07, 3, M(0xb9744f), [0, 1.5, 0]), ...Array.from({ length: 9 }, (_, i) => capsule(.09, .55, M(i % 2 ? 0xffffff : color), [Math.cos(i * .7) * .2, 3.15, Math.sin(i * .7) * .2], [Math.sin(i * .7) * .5, 0, -Math.cos(i * .7) * .5]))),
    bucket: ({ color = 0x4f9fd0 } = {}) => { const P = M(color, { side: THREE.DoubleSide, roughness: .4 }); return group([0, 0, 0], mesh(new THREE.CylinderGeometry(.62, .46, .9, 32, 1, true), P, [0, .45, 0]), mesh(bevel(.46, .46, .05, 32), P, [0, .04, 0]), mesh(new THREE.TorusGeometry(.62, .05, 10, 36), P, [0, .9, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), mesh(new THREE.TorusGeometry(.62, .035, 8, 32, Math.PI), M(0xd8dde8), [0, .86, 0], [1, .9, 1], [.5, 0, 0])); },
    /** reindeer standing front-on, 4 tall. r.set({ look, blink, cross 0..1, bob }) */
    reindeer: ({ coat = 0xa8693f, scarf = 0xe4405a, nose = 0x3a2430 } = {}) => { const F = M(coat), pale = M(0xf0d3b0), an = M(0xd9a066), hoof = M(0x4a2f35), body = ball(1, F, [0, 1.75, -.3], [.88, .86, 1.3]), hd = group([0, 3.0, .75]), eyes = [-1, 1].map(q => eye(.24, 0x6b4020, M(new THREE.Color(coat).multiplyScalar(.9)), [q * .27, .2, .42]));
      const horn = (q) => { const m = group([q * .3, .5, -.1], capsule(.07, .7, an, [0, .35, 0]), capsule(.055, .35, an, [q * .18, .45, 0], [0, 0, -q * .9]), capsule(.05, .3, an, [-q * .12, .72, 0], [0, 0, q * .7])); m.rotation.z = -q * .45; return m; };
      hd.add(ball(.56, F, [0, .1, 0], [1, 1, .95]), ball(.42, pale, [0, -.2, .42], [1, .76, .95]), ball(.16, M(nose, { roughness: .2 }), [0, -.06, .82], [1.25, .9, .8]), ...eyes, horn(-1), horn(1), ...[-1, 1].map(q => { const m = ball(.26, F, [q * .66, .22, -.08], [1.25, .5, .5]); m.rotation.z = q * .3; return m; }), mesh(new THREE.TorusGeometry(.13, .03, 8, 20, Math.PI), hoof, [0, -.44, .74], [1, 1, 1]));
      const legs = [[-.42, .5], [.42, .5], [-.5, -1.1], [.5, -1.1]].map(([x, z]) => group([x, 1.35, z], capsule(.15, .85, F, [0, -.55, 0]), ball(.2, hoof, [0, -1.18, .04], [1, .75, 1.1]))), neck = capsule(.36, .8, F, [0, 2.45, .35], [.45, 0, 0]);
      const g = group([0, 0, 0], body, fur(body, 420, .2, { salt: 51 }), ball(.5, pale, [0, 1.75, .72], [1, 1.1, .5]), neck, mesh(new THREE.TorusGeometry(.42, .15, 12, 32), M(scarf), [0, 2.35, .42], [1, 1, 1], [1.2, 0, 0]), hd, ...legs); g.set = ({ look = [0, 0], blink = 0, cross = 0, bob = 0 } = {}) => { eyes.forEach(e => e.set(look, Math.max(.12, blink), 1.1)); legs[0].rotation.z = .55 * cross; legs[1].rotation.z = -.55 * cross; legs[1].position.z = .5 + .3 * cross; hd.position.y = 3.0 + bob * .12; body.position.y = 1.75 + bob * .06; hd.rotation.z = bob * .08; }; g.set(); return g; },
    /** wicker basket trap, open downwards: origin = centre of its rim on the floor, 2.6 tall, radius 2.1 */
    basket: () => { const A = M(0xc98a4a, { side: THREE.DoubleSide }), rings = []; for (let i = 0; i < 6; i++) rings.push(mesh(new THREE.TorusGeometry(2.12 - i * .1, .15, 10, 56), M(i % 2 ? 0xe0a860 : 0xb9743a), [0, .12 + i * .42, 0], [1, 1, 1], [Math.PI / 2, 0, 0])); return group([0, 0, 0], mesh(new THREE.CylinderGeometry(1.6, 2.08, 2.4, 56, 1, true), A, [0, 1.25, 0]), mesh(bevel(1.62, 1.62, .14, 48), A, [0, 2.45, 0]), ...rings, mesh(new THREE.TorusGeometry(.4, .1, 10, 28), M(0xe4405a), [0, 2.75, 0])); },
    /** gingerbread cookie with icing and chocolate buttons, radius 1, standing on its edge facing the camera (lay it down with rotation.x) */
    cookie: () => { const g = group([0, 1, 0], mesh(bevel(1, .96, .26, 48), M(0xd9964f), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0])), n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.add(ball(.1, M(0xffffff), [Math.cos(a) * .82, Math.sin(a) * .82, .14], [1, 1, .6])); } [[-.3, .3], [.35, .25], [0, -.1], [-.42, -.3], [.4, -.38], [.05, .6]].forEach(([x, y], i) => g.add(ball(.13, M([0x6b3a24, 0xe4405a, 0x6b3a24, 0x2fa37c, 0x6b3a24, 0xffd23f][i]), [x, y, .15], [1, 1, .5]))); return group([0, 0, 0], g); },
    /** ball-shaped net of fairy lights big enough for the whole cast (radius 1: scale it, e.g. 4), with a rope up. n.glow(t, 0..1) */
    lightnet: () => { const wire = M(0x2f6b4f), bulbs = [], g = group([0, 0, 0]); for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(1, .011, 6, 72), wire, [0, 0, 0], [1, 1, 1], [0, i * Math.PI / 6, 0])); [-.66, -.25, .25, .66].forEach(y => g.add(mesh(new THREE.TorusGeometry(Math.sqrt(1 - y * y), .011, 6, 72), wire, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])));
      for (let i = 0; i < 12; i++) for (const y of [-.66, -.25, .25, .66]) { const a = i * Math.PI / 6 + (y > 0 ? 0 : .0), r = Math.sqrt(1 - y * y); bulbs.push({ p: [Math.sin(a) * r, y, Math.cos(a) * r], s: [.034, .044, .034], c: [0xffe08a, 0xff7f98, 0x7fdcff, 0xb6ff8a][(i + Math.round(y * 4) + 8) % 4] }); }
      const b = inst(dot, bulbs, { emissive: 0xffb060, emissiveIntensity: .6 }); b.castShadow = false; g.add(b, cyl(.016, 4, wire, [0, 3, 0]), ball(.07, M(0xe4405a), [0, 1.02, 0])); g.glow = (t, k) => { b.material.emissiveIntensity = 2.4 * k * (.75 + .25 * Math.sin(t * 6)); }; return g; },
    /** golden picture frame, opening w x h, origin = centre: put it in front of a real scene */
    frame: ({ w = 9, h = 6, t = .5 } = {}) => { const G = M(0xffc93c, { roughness: .35 }); return group([0, 0, 0], ...[-1, 1].flatMap(q => [rbox(w + 2 * t, t, .3, .1, G, [0, q * (h + t) / 2, 0]), rbox(t, h, .26, .1, G, [q * (w + t) / 2, 0, 0])]), ...[-1, 1].flatMap(a => [-1, 1].map(b => ball(t * .55, M(0xe4405a), [a * (w + t) / 2, b * (h + t) / 2, .12], [1, 1, .5])))); },
    /** heap of snow, about 5 wide and 2.4 tall */
    snowpile: () => { const sn = snowM(); return group([0, 0, 0], ...[[0, 0, 0, 2.1, 2.2], [-1.5, 0, .3, 1.5, 1.4], [1.6, 0, .2, 1.4, 1.5], [.4, 0, 1.0, 1.6, 1.3], [-.7, 0, -.8, 1.6, 1.6]].map(([x, y, z, r, h]) => ball(1, sn, [x, y, z], [r, h, r]))); },
    /** glass ball with a snowy village inside, 2.6 tall. .shake(t, k): snow whirls */
    snowglobe: () => { const fl = kit.particles(60, { radius: .035, material: M(0xffffff, { plain: true, emissive: 0xffffff, emissiveIntensity: .6 }) }), g = group([0, 0, 0], lathe([[0, 0], [1.02, 0], [1.08, .12], [.95, .34], [.86, .5], [0, .5]], mat('glaze', 0xc8324a)), mesh(new THREE.TorusGeometry(.9, .05, 12, 48), mat('gold'), [0, .5, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), mesh(smooth(new THREE.SphereGeometry(.84, 10, 6, 0, 6.2832, 0, 1.5708), 1), snowM(), [0, .5, 0], [1, .34, 1]),
      group([.18, .72, 0], rbox(.42, .4, .4, .05, M(0xffd9a0), [0, .16, 0]), cone(.4, .4, M(0xd8405a), [0, .54, 0]), ball(.07, mat('glow', 0xffb040), [0, .18, .2], [1, 1, .4])), group([-.36, .7, .12], cone(.24, .5, M(0x2b8a62), [0, .3, 0]), cone(.17, .36, M(0x3da878), [0, .55, 0])), fl);
      const dome = ball(1.02, mat('glass'), [0, 1.42, 0]); dome.castShadow = false; g.add(dome); g.shake = (t, k = 1) => { fl.begin(); for (let i = 0; i < 60; i++) { const u = kit.fract(t * (.12 + .1 * rand(i, 3)) * (1 + 2 * k) + rand(i, 1)), y = 2.2 - 1.45 * u, R = Math.sqrt(Math.max(0, .84 - (y - 1.42) ** 2)), a = rand(i, 2) * 6.283 + t * 2.4 * k; fl.push(Math.cos(a) * R * rand(i, 4), y, Math.sin(a) * R * rand(i, 4), .6 + rand(i, 5)); } fl.end(); }; g.shake(0, 0); return g; },
    /** lantern with a glowing heart behind glass, 1.9 tall. .glow(0..1) */
    lantern: ({ color = 0xffa040 } = {}) => { const m = mat('gold', 0xe0a040), f = mat('glow', color, { k: 4 }), gl = lathe([[.42, .24], [.56, .6], [.52, 1.1], [.36, 1.3]], mat('glass', 0xfff0d8, { thickness: .06, side: THREE.DoubleSide })); gl.castShadow = false; const g = group([0, 0, 0], mesh(bevel(.55, .62, .24, 40), m, [0, .12, 0]), ball(.2, f, [0, .62, 0], [.8, 1.5, .8]), gl, lathe([[.02, 1.72], [.12, 1.62], [.42, 1.4], [.46, 1.3], [0, 1.28]], m), mesh(new THREE.TorusGeometry(.16, .035, 10, 32), m, [0, 1.82, 0])); g.glow = (k) => { f.emissiveIntensity = 4 * k; }; return g; },
    /** jar of sweets, 1.7 tall */
    jar: ({ lid = 0x2f9e8f } = {}) => { const gl = lathe([[0, .02], [.6, .02], [.7, .12], [.7, 1.1], [.52, 1.3], [.52, 1.4]], mat('glass', undefined, { thickness: .12 })); gl.castShadow = false; return group([0, 0, 0], ...Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = .48 * Math.sqrt(rand(i, 2)); return ball(.13, mat('gummy', [0xff5d73, 0xffd23f, 0x6fd0e8, 0xc58bff, 0x8fe06a][i % 5]), [Math.cos(a) * r, .2 + .7 * i / 34, Math.sin(a) * r], [1.1, .8, 1]); }), gl, mesh(bevel(.58, .58, .24, 40), mat('glaze', lid), [0, 1.5, 0])); },
    toast: () => group([0, 0, 0], rbox(.95, .85, .16, .08, M(0xb9702f)), rbox(.8, .7, .24, .07, M(0xf7cf8b))), // origin = centre; the same slice that pops out of Klonk
  });
  Object.assign(SETS, tale.sets); Object.assign(props, tale.props);
  /** soft cloud of snow or dust that swells and vanishes: p.at(t, t0, [x,y,z], size) every frame */
  const poof = (n = 26, { color = 0xffffff, life = 1.1, salt = 0 } = {}) => { const m = kit.particles(n, { geometry: new THREE.SphereGeometry(1, 18, 12), material: M(color, { emissive: color, emissiveIntensity: .16 }) }); scene.add(m);
    m.at = (t, t0, p, size = 1) => { const u = (t - t0) / life; m.begin(); if (u >= 0 && u < 1) for (let i = 0; i < n; i++) { const a = i * 2.4, q = rand(i, salt + 71), o = 1 - (1 - u) ** 3, k = (.26 + .36 * q) * Math.min(1, u * 9) * (1 - ramp(u, .35, 1)); m.push(p[0] + Math.cos(a) * size * (.4 + 2.1 * q) * o, Math.max(.2, p[1] + size * ((rand(i, salt + 72) - .3) * 2.4 * o + .5 * u)), p[2] + Math.sin(a) * size * (.4 + 1.5 * q) * o, k * size); } m.end(); };
    return m; };
  const prop = (name, o) => { if (!props[name]) throw new Error(`unknown prop "${name}" - available: ${Object.keys(props).join(', ')}`); const g = props[name](o); scene.add(g); return g; };
  /** burst of confetti / sparks / crumbs: b.at(t, t0, [x,y,z]) every frame */
  const burst = (n = 60, { colors = [0xff6fb5, 0xffd23f, 0x6fe0ff, 0x9dff7a], power = 7, size = .14, life = 2.2, salt = 0 } = {}) => {
    const m = inst(unit, Array.from({ length: n }, (_, i) => ({ p: [0, -99, 0], c: colors[i % colors.length] }))), d = new THREE.Object3D(); scene.add(m);
    m.at = (t, t0, p) => { const s = t - t0; m.visible = s >= 0 && s < life; if (!m.visible) return; for (let i = 0; i < n; i++) { const a = rand(i, salt) * 6.283, v = power * (.35 + .65 * rand(i, salt + 1)), up = power * (.5 + .8 * rand(i, salt + 2)); d.position.set(p[0] + Math.cos(a) * v * s * .6, Math.max(.05, p[1] + up * s - 6.5 * s * s), p[2] + Math.sin(a) * v * s * .6); d.rotation.set(s * 7 + i, s * 5, i); d.scale.set(size, size * .7, size * .25).multiplyScalar(1 - ramp(s, life - .5, life)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; };
    return m; };

  /** small lamp that really lights things around it (no shadow). Make at most 3 per scene, at build time; animate with l.set(k, pos?) and never toggle .visible */
  const lamp = (color = 0xffb060, { power = 30, reach = 9, pos = [0, 2, 0] } = {}) => { const l = new THREE.PointLight(color, power, reach, 1.6); l.position.set(...pos); scene.add(l); l.set = (k, p) => { l.intensity = power * k; if (p) l.position.set(...p); return l; }; return l; };
  /** continuous particle stream. s.at(t, { from, to, pos, k }) every frame: from/to = when it blows (default always), k = strength 0..1 */
  const FX = {
    sparks: { n: 70, life: .9, v: [0, 4.5, 0], spread: 4, g: -11, size: .055, colors: [0xffd27a, 0xffa030, 0xfff3c8], glow: 5, stretch: 3 }, embers: { n: 50, life: 3.2, v: [0, 1.3, 0], spread: .7, g: .2, wind: .5, size: .05, colors: [0xff8a30, 0xffc060], glow: 5 },
    magic: { n: 80, life: 1.8, v: [0, .9, 0], spread: 1.3, g: -.3, wind: .6, size: .07, colors: [0xffe98a, 0x8fe8ff, 0xff9fe0], glow: 4, twinkle: 1 }, dust: { n: 60, life: 9, v: [0, .05, 0], spread: .12, g: 0, wind: .5, size: .022, area: [9, 5, 5], colors: [0xfff0d0], glow: 1.6 },
    snow: { n: 260, life: 7, v: [0, -1.5, 0], spread: .3, g: 0, wind: .7, size: .07, area: [16, 1, 9], colors: [0xffffff], glow: .35 }, smoke: { n: 34, life: 2.6, v: [0, 1.5, 0], spread: .35, g: .2, wind: .35, size: .34, grow: 2.4, colors: [0xf4eef0, 0xdcd4de] },
    steam: { n: 26, life: 1.7, v: [0, 1.2, 0], spread: .22, g: 0, wind: .3, size: .15, grow: 2.2, colors: [0xffffff] }, bubbles: { n: 28, life: 3.4, v: [0, 1.0, 0], spread: .6, g: 0, wind: .5, size: .17, colors: [0xffffff], material: () => mat('glass', 0xe8f6ff, { thickness: .02, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1 }) },
    fountain: { n: 160, life: 1.3, v: [0, 7, 0], spread: 1.6, g: -11, size: .08, colors: [0x9fe4ff, 0xe2f8ff], glow: .5, stretch: 1.6 }, petals: { n: 70, life: 6, v: [.5, -1.0, 0], spread: .4, g: 0, wind: .9, size: .11, flat: 1, area: [14, 1, 7], colors: [0xffb3cf, 0xffd9e6] },
  };
  const stream = (kind, o = {}) => { if (!FX[kind]) throw new Error(`unknown stream "${kind}" - available: ${Object.keys(FX).join(', ')}`);
    const c = { spread: 1, g: 0, wind: 0, grow: 0, area: [.12, .06, .12], salt: 0, stretch: 1, ...FX[kind], ...o }, n = c.n, d = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), col = new THREE.Color();
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), c.material?.() ?? (c.glow ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : M(0xffffff, { emissive: 0xffffff, emissiveIntensity: .12 })), n); m.frustumCulled = false; m.castShadow = false;
    for (let i = 0; i < n; i++) m.setColorAt(i, col.set(c.colors[i % c.colors.length]).multiplyScalar(c.glow ? Math.max(.6, c.glow) : 1)); scene.add(m);
    m.at = (t, { from = -1e3, to = 1e9, pos = [0, 0, 0], k = 1, size = 1 } = {}) => { m.visible = t > from && t < to + c.life; if (!m.visible) return m; const r = (i, q) => rand(i, c.salt + q);
      for (let i = 0; i < n; i++) { const ph = t / c.life + r(i, 1), cyc = Math.floor(ph), u = ph - cyc, s = u * c.life, born = t - s, j = i + cyc * 131, a = r(j, 2) * 6.283, sp = c.spread * Math.sqrt(r(j, 3));
        if (born < from || born > to || r(i, 9) > k) { d.position.set(0, -99, 0); d.scale.setScalar(.0001); d.quaternion.identity(); d.updateMatrix(); m.setMatrixAt(i, d.matrix); continue; }
        const vx = c.v[0] + Math.cos(a) * sp, vy = c.v[1] * (.7 + .6 * r(j, 4)), vz = c.v[2] + Math.sin(a) * sp, w = c.wind;
        d.position.set(pos[0] + (r(j, 5) - .5) * 2 * c.area[0] + vx * s + w * Math.sin(s * 1.7 + j) * u, Math.max(c.size * .5, pos[1] + (r(j, 6) - .5) * 2 * c.area[1] + vy * s + c.g * s * s / 2 + w * .3 * Math.sin(s * 2.3 + j)), pos[2] + (r(j, 7) - .5) * 2 * c.area[2] + vz * s + w * Math.cos(s * 1.3 + j * 2) * u);
        const z = c.size * size * (.6 + .8 * r(j, 8)) * (1 + c.grow * u) * Math.min(1, u * 9) * (1 - ramp(u, .7, 1)) * (c.twinkle ? .55 + .45 * Math.sin(t * 11 + i * 2) : 1); d.scale.set(z, z * c.stretch, z * (c.flat ? .15 : 1)); v.set(vx, vy + c.g * s, vz).normalize(); if (c.stretch > 1) d.quaternion.setFromUnitVectors(up, v); else d.rotation.set(s * 2 + i, i, s * 1.5); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
      m.instanceMatrix.needsUpdate = true; return m; };
    return m; };

  // ------------------------------------------------------------ motion helpers
  /** arc from a to b between t0 and t1 -> { pos, u, squash } (anticipation + landing squash) */
  const jump = (t, t0, t1, a, b, h = 2) => { const u = clamp((t - t0) / (t1 - t0)), p = kit.lerp3(a, b, u); p[1] += 4 * h * u * (1 - u);
    const sq = t < t0 ? 1 - .22 * ramp(t, t0 - .25, t0) : t < t1 ? 1 + .16 * Math.sin(Math.PI * u) : 1 - .26 * pulse(t, t1, .3); return { pos: p, u, squash: sq }; };
  /** walk along x/z from a to b -> { pos, walk, face }; walk is undefined when standing. stride = step length for that character */
  const walk = (t, t0, t1, a, b, { stride = 1, end = 0 } = {}) => { const u = clamp((t - t0) / (t1 - t0)), dx = b[0] - a[0], dz = b[2] - a[2], on = t > t0 && t < t1; return { pos: kit.lerp3(a, b, u), walk: on ? Math.hypot(dx, dz) * u / stride * Math.PI : undefined, face: on ? Math.atan2(dx, dz) / D : end }; };

  return { cast, light, lamp, set, prop, burst, poof, stream, mat, bevel, smooth, warp, lathe, tube, shots, frame, mouth, talking, sigTime, jump, walk, pulse, M, mesh, ball, capsule, cone, cyl, rbox, group, inst, CAST };
}
