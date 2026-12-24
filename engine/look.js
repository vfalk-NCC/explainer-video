// The toon look: soft shadows, then every frame goes HDR scene -> depth of field -> bloom -> filmic tone mapping -> colour grade.
// Runs on the CPU renderer in the cloud session, so every pass is small. Pure function of the frame: no history between frames.
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** Contact-hardening shadows: crisp where things touch the ground, soft further away. Call before any material is compiled. */
export function softShadows(THREE) {
  const key = 'shadowmap_pars_fragment', src = THREE.ShaderChunk[key], a = src.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = src.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');
  if (a < 0 || b < 0) throw new Error('softShadows: three.js changed its shadow shader');
  const disk = (n, turn) => Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + .5) / n), an = i * 2.399963 + turn; return `vec2(${(Math.cos(an) * r).toFixed(4)}, ${(Math.sin(an) * r).toFixed(4)})`; }); // unrolled with constants: twice as fast on the CPU
  THREE.ShaderChunk[key] = src.slice(0, a).replace('float getShadow(', `float softTap(sampler2D m, vec2 size, vec2 uv, float z) { vec2 q = uv * size - .5, f = fract(q), px = 1. / size, u = (floor(q) + .5) * px;
      return mix(mix(texture2DCompare(m, u, z), texture2DCompare(m, u + vec2(px.x, 0.), z), f.x), mix(texture2DCompare(m, u + vec2(0., px.y), z), texture2DCompare(m, u + px, z), f.x), f.y); }
    float getShadow(`) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 px = 1. / shadowMapSize, uv = shadowCoord.xy; float z = shadowCoord.z;
    #ifdef FUR_SHADOW // thousands of overlapping tufts: the fur itself hides the edge
      shadow = softTap(shadowMap, shadowMapSize, uv, z);
    #else
      float zB = 0., nB = 0., d;
      ${disk(7, 0).map(q => `d = unpackRGBAToDepth(texture2D(shadowMap, uv + ${q} * 9. * px)); if (d < z) { zB += d; nB += 1.; }`).join('\n      ')}
      if (nB > .5) { // nothing in the way: fully lit, no more work
        vec2 k = clamp((z - zB / nB) * 170., 1.1, 9.) * px; shadow = 0.;
        ${disk(11, .7).map(q => `shadow += softTap(shadowMap, shadowMapSize, uv + ${q} * k, z);`).join('\n        ')}
        shadow /= 11.;
      }
    #endif
    ` + src.slice(b);
}

/** Colour grade per time of day. lift/gain = tint of shadows/highlights, dof and bloom = strength (0 = off), aperture 1 = normal lens. */
export const LOOKS = {
  day: { exposure: 1.03, bloom: .5, threshold: 1.25, dof: 1, saturation: 1.06, contrast: 1.05, lift: [.004, .008, .022], gain: [1.02, 1.0, .97], vignette: .16 },
  snowday: { exposure: .8, bloom: .3, threshold: 1.3, dof: 1, saturation: 1.2, contrast: 1.2, lift: [0, .003, .02], gain: [1.0, 1.0, 1.02], vignette: .16 }, // white ground in full sun: keep the snow just below white
  sunset: { exposure: 1.02, bloom: .6, threshold: 1.2, dof: 1, saturation: 1.05, contrast: 1.07, lift: [.012, .004, .026], gain: [1.03, 1.0, .95], vignette: .22 },
  night: { exposure: .9, bloom: .9, threshold: 1.0, dof: 1, saturation: 1.12, contrast: 1.14, lift: [.004, .008, .036], gain: [.98, 1.0, 1.05], vignette: .28 },
  show: { exposure: 1.02, bloom: .8, threshold: 1.1, dof: 1, saturation: 1.1, contrast: 1.08, lift: [.012, 0, .03], gain: [1.02, .99, 1.03], vignette: .3 },
};

export function createLook(THREE, renderer) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()), w = size.x, h = size.y, HF = THREE.HalfFloatType;
  const rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), { type: HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
  const main = rt(w, h, { depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
  const blur = rt(w / 2, h / 2), down = Array.from({ length: 6 }, (_, i) => rt(w / 2 ** (i + 1), h / 2 ** (i + 1))), up = down.slice(0, -1).map(r => rt(r.width, r.height));
  const pass = (uniforms, frag) => { const m = new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vUv;\n' + frag }), q = new FullScreenQuad(m); q.u = m.uniforms; q.to = (target) => { renderer.setRenderTarget(target); q.render(renderer); }; return q; };
  const COC = `uniform sampler2D tDepth; uniform float near, far, focus, range, aperture;
    float viewZ(vec2 p){ float d = texture2D(tDepth, p).x; return near * far / (far - d * (far - near)); }
    /* signed blur radius as a share of the frame height: + behind the focus, - in front */
    float coc(vec2 p){ float z = viewZ(p), e = z - focus, k = max(0., abs(e) - range) / z * .034 * aperture; return e > 0. ? min(k, .012) : -min(k * .6, .008); }\n`;
  const lens = { tDepth: main.depthTexture, near: 1, far: 100, focus: 10, range: 2, aperture: 1 };
  const dof = pass({ tCol: main.texture, aspect: w / h, ...lens }, COC + `uniform sampler2D tCol; uniform float aspect;
    void main(){ float c0 = abs(coc(vUv)); vec4 sum = texture2D(tCol, vUv); float n = 1.; if (aperture <= 0.) { gl_FragColor = sum; return; }
      for (int i = 0; i < 30; i ++) { float r = sqrt((float(i) + .5) / 30.) * .012, a = float(i) * 2.399963; vec2 p = vUv + vec2(cos(a) / aspect, sin(a)) * r; float ci = coc(p), k = smoothstep(r - .002, r + .001, ci > 0. ? min(ci, max(c0, .0015)) : -ci); /* a sharp figure never smears into the blur behind it */
        sum += min(texture2D(tCol, p), vec4(8.)) * k; n += k; }
      gl_FragColor = sum / n; }`);
  const first = pass({ tCol: main.texture, tBlur: blur.texture, threshold: 1.2, exposure: 1, texel: new THREE.Vector2(1 / w, 1 / h), ...lens }, COC + `uniform sampler2D tCol, tBlur; uniform float threshold, exposure; uniform vec2 texel;
    void main(){ vec3 s = vec3(0.); for (int i = 0; i < 4; i ++) { vec2 o = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.) * texel; vec3 c = min(texture2D(tCol, vUv + o).rgb, vec3(12.)) * exposure; float l = max(c.r, max(c.g, c.b)), k = clamp(l - threshold + .3, 0., .6); k = max(l - threshold, k * k / 1.2) / max(l, .001); s += c * k / (1. + .25 * l); } gl_FragColor = vec4(s * .25, 1.); }`);
  const shrink = pass({ tCol: null, texel: new THREE.Vector2() }, `uniform sampler2D tCol; uniform vec2 texel; void main(){ vec4 s = texture2D(tCol, vUv) * 4.; s += texture2D(tCol, vUv + texel * vec2(1.,1.)) + texture2D(tCol, vUv + texel * vec2(-1.,1.)) + texture2D(tCol, vUv + texel * vec2(1.,-1.)) + texture2D(tCol, vUv + texel * vec2(-1.,-1.)); gl_FragColor = s / 8.; }`);
  const grow = pass({ tCol: null, tAdd: null, texel: new THREE.Vector2() }, `uniform sampler2D tCol, tAdd; uniform vec2 texel; void main(){ vec4 s = vec4(0.); for (int i = 0; i < 9; i ++) { vec2 o = vec2(float(i / 3) - 1., float(i - i / 3 * 3) - 1.); s += texture2D(tCol, vUv + o * texel) * (o.x == 0. ? 2. : 1.) * (o.y == 0. ? 2. : 1.); } gl_FragColor = s / 16. * .85 + texture2D(tAdd, vUv); }`);
  const last = pass({ tCol: main.texture, tBlur: blur.texture, tBloom: up[0].texture, sky0: new THREE.Vector3(), sky1: new THREE.Vector3(), exposure: 1, bloom: .5, saturation: 1, contrast: 1, vignette: .2, lift: new THREE.Vector3(), gain: new THREE.Vector3(1, 1, 1), tint: new THREE.Vector3(1, 1, 1), aspect: w / h, ...lens }, COC + `
    uniform sampler2D tCol, tBlur, tBloom; uniform vec3 sky0, sky1, lift, gain, tint; uniform float exposure, bloom, saturation, contrast, vignette, aspect;
    vec3 aces(vec3 v){ v = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * v, 0., 1.); }
    void main(){ vec4 c = texture2D(tCol, vUv); if (aperture > 0.) c = mix(c, texture2D(tBlur, vUv), smoothstep(.0008, .0028, abs(coc(vUv))));
      vec3 g = texture2D(tBloom, vUv).rgb * bloom * .3, col = aces((max(c.rgb, 0.) * exposure + g) * 1.05 / .6); /* same filmic curve as before, but with highlights that glow */
      col = mix(col * 12.92, 1.055 * pow(max(col, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, col));
      col += mix(sky1, sky0, vUv.y) * (1. - clamp(c.a, 0., 1.));
      col = lift * (1. - col) + col * gain * tint; float l = dot(col, vec3(.2126, .7152, .0722)); col = mix(vec3(l), col, saturation);
      col = mix(col, col * col * (3. - 2. * col), (contrast - 1.) * 2.);
      vec2 q = (vUv - .5) * vec2(min(aspect, 1.3), min(1. / aspect, 1.3)); col *= 1. - vignette * smoothstep(.16, .75, dot(q, q) * 1.9);
      col += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; /* no banding in skies and walls */
      gl_FragColor = vec4(clamp(col, 0., 1.), 1.); }`);
  // glass looks through to the sky: the sky is only drawn into the picture that glass refracts
  const skyM = new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, on: { value: 0 }, res: { value: h } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying float y; void main(){ y = position.y * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: 'uniform vec3 a, b; uniform float on; varying float y; void main(){ gl_FragColor = vec4(mix(b, a, y), 1.) * on; }' });
  const dome = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyM); dome.frustumCulled = false; dome.renderOrder = -1e6; dome.name = 'sky'; dome.userData.sky = true;
  dome.onBeforeRender = () => { skyM.uniforms.on.value = renderer.getRenderTarget() === main ? 0 : 1; skyM.uniformsNeedUpdate = true; };
  const V = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  return {
    /** look: LOOKS entry with overrides; focus: { point: [x,y,z], range } */
    render(scene, camera, look, sky, focus) {
      if (dome.parent !== scene) scene.add(dome);
      sky = sky ?? ['#9cc9ec', '#e9f1f4']; skyM.uniforms.a.value.set(sky[0]); skyM.uniforms.b.value.set(sky[1]);
      sky.forEach((c, i) => { C.set(c).convertLinearToSRGB(); last.u['sky' + i].value.set(C.r, C.g, C.b); });
      renderer.setRenderTarget(main); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera);
      const fz = focus ? P.fromArray(focus.point).sub(camera.position).dot(camera.getWorldDirection(V)) : 10, ap = focus ? (look.dof ?? 0) * (focus.dof ?? 1) : 0;
      for (const q of [dof, first, last]) Object.entries({ near: camera.near, far: camera.far, focus: fz, range: focus?.range ?? 2, aperture: ap }).forEach(([k, v]) => { q.u[k].value = v; });
      if (ap > 0) dof.to(blur);
      const exposure = look.exposure ?? 1;
      if (look.bloom > 0) { first.u.threshold.value = look.threshold ?? 1.2; first.u.exposure.value = exposure; first.to(down[0]);
        for (let i = 1; i < down.length; i++) { shrink.u.tCol.value = down[i - 1].texture; shrink.u.texel.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); shrink.to(down[i]); }
        for (let i = down.length - 2, src = down.at(-1); i >= 0; src = up[i], i--) { grow.u.tCol.value = src.texture; grow.u.tAdd.value = down[i].texture; grow.u.texel.value.set(1 / src.width, 1 / src.height); grow.to(up[i]); } }
      for (const k of ['saturation', 'contrast', 'vignette']) last.u[k].value = look[k] ?? (k === 'vignette' ? 0 : 1);
      last.u.exposure.value = exposure; last.u.bloom.value = look.bloom ?? 0; last.u.lift.value.fromArray(look.lift ?? [0, 0, 0]); last.u.gain.value.fromArray(look.gain ?? [1, 1, 1]); last.u.tint.value.fromArray(look.tint ?? [1, 1, 1]);
      last.to(null);
    },
  };
}
