// Scene-building kit. Everything here is deterministic: state is a pure function of time t.
export function createKit(THREE, ctx) {
  const { scene, renderer } = ctx;

  // ------------------------------------------------------------ math & timing
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const ease = {
    linear: (x) => x,
    in: (x) => x * x * x,
    out: (x) => 1 - Math.pow(1 - x, 3),
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    outBack: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    outBounce: (x) => {
      const n = 7.5625, d = 2.75;
      if (x < 1 / d) return n * x * x;
      if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
      if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
      return n * (x -= 2.625 / d) * x + 0.984375;
    },
  };
  /** 0 before a, 1 after b, eased in between. */
  const ramp = (t, a, b, e = 'inOut') => (b <= a ? (t >= a ? 1 : 0) : (typeof e === 'function' ? e : ease[e])(clamp((t - a) / (b - a))));
  /** 0 -> 1 (fade in at a) -> 0 (fade out at b). */
  const window_ = (t, a, b, fin = 0.4, fout = 0.4) => Math.min(ramp(t, a, a + fin), 1 - ramp(t, b - fout, b));
  /** deterministic pseudo random in [0,1) */
  const rand = (i, salt = 0) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };
  const fract = (x) => x - Math.floor(x);

  /** Camera keyframes: [{t, pos, target, fov, move}] - reaches key i at time t, travelling `move` seconds. */
  function camKeys(t, keys) {
    let cur = keys[0];
    let res = { pos: cur.pos, target: cur.target, fov: cur.fov ?? 38, k: cur.k };
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i], mv = k.move ?? 1.6;
      const a = ramp(t, k.t - mv, k.t, k.ease ?? 'inOut');
      if (a <= 0) break;
      res = { pos: lerp3(res.pos, k.pos, a), target: lerp3(res.target, k.target, a), fov: lerp(res.fov, k.fov ?? 38, a), k: k.k ?? res.k };
    }
    return res;
  }
  /** Interpolate keyframes [[u, [values...]], ...] at u with smooth easing between keys (for machine cycles, poses). */
  function keys(u, ks) {
    if (u <= ks[0][0]) return ks[0][1].slice();
    for (let i = 1; i < ks.length; i++) if (u <= ks[i][0]) { const k = ease.inOut(clamp((u - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))); return ks[i - 1][1].map((a, j) => lerp(a, ks[i][1][j], k)); }
    return ks.at(-1)[1].slice();
  }
  /** Repeating work cycles: which cycle (i) and how far into it (u) at time t; i = -1 before start, done after the last. */
  function cycles(t, start, period, count) { const x = (t - start) / period; if (x < 0) return { i: -1, u: 0, done: false }; if (x >= count) return { i: count - 1, u: 1, done: true }; return { i: Math.floor(x), u: x - Math.floor(x), done: false }; }
  /** Mark an object as solid for the motion check; `mayEnter` lists solids it is allowed to penetrate (e.g. a bucket into 'ground'). */
  const solid = (obj, name, mayEnter = []) => { obj.userData.solid = name; obj.userData.mayEnter = mayEnter; return obj; };

  /** Slow drift so held shots never look frozen. */
  const drift = (cam, t, amt = 0.35, speed = 0.12) => ({ ...cam, pos: [cam.pos[0] + Math.sin(t * speed) * amt * 3, cam.pos[1] + Math.sin(t * speed * 0.7) * amt, cam.pos[2] + Math.cos(t * speed) * amt * 2] });

  // ------------------------------------------------------------ look
  const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

  const reflective = new Set(); let envTex = null;
  /** Mark a material as reflective: it gets the sky environment map once lights() has run (or immediately after). */
  const reflect = (m, k = 0.6) => { m.userData.envK = k; reflective.add(m); if (envTex) { m.envMap = envTex; m.envMapIntensity = k; } return m; };

  /** Shared clock for animated materials (water). The runtime sets it every frame, before update(t). */
  const time = { value: 0 };

  // ---- procedural textures: seeded, tileable, generated once per kind (no image files, fully deterministic)
  const texCache = {};
  function lattice(seed, n) { let s = seed * 16807 % 2147483647 || 7; const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = (s = s * 16807 % 2147483647) / 2147483647; return g; }
  function vnoise(seed, n) {
    const g = lattice(seed, n);
    return (x, y) => { // x, y in lattice units, wraps every n -> tileable
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const at = (i, j) => g[((j % n + n) % n) * n + ((i % n + n) % n)];
      return lerp(lerp(at(xi, yi), at(xi + 1, yi), sx), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), sx), sy);
    };
  }
  function fbm(seed, base, oct) { const ns = Array.from({ length: oct }, (_, o) => vnoise(seed + o * 31, base << o)); return (u, v) => { let s = 0, a = 0.5, w = 0; ns.forEach((f, o) => { s += f(u * (base << o), v * (base << o)) * a; w += a; a *= 0.5; }); return s / w; }; }
  function voronoi(seed, n) { // returns F2 - F1 (0 on cracks between cells)
    const g = lattice(seed, n * n * 2);
    return (u, v) => { const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = xi + i, cy = yi + j, k = (((cy % n + n) % n) * n + ((cx % n + n) % n)) * 2;
        const d = Math.hypot(cx + g[k] - x, cy + g[k + 1] - y); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
      return f2 - f1; };
  }
  const SURFACES = { // value per texel: [r, g, b] multipliers around 0.9 (1.0 = untouched base colour)
    concrete: () => { const a = fbm(11, 4, 4), b = vnoise(12, 96); return (u, v) => { const n = a(u, v), p = b(u * 96, v * 96) > 0.93 ? 0.72 : 1; const k = (0.8 + 0.2 * n) * p; return [k, k, k * 0.99]; }; },
    soil: () => { const a = fbm(21, 6, 4), b = vnoise(22, 128); return (u, v) => { const n = a(u, v), gr = b(u * 128, v * 128); const k = 0.7 + 0.22 * n + 0.12 * gr; return [k, k * 0.97, k * 0.92]; }; },
    gravel: () => { const c = voronoi(31, 24), a = fbm(32, 8, 3); return (u, v) => { const e = Math.min(1, c(u, v) * 5), n = a(u, v); const k = (0.62 + 0.3 * e) * (0.85 + 0.15 * n); return [k, k * 0.98, k * 0.95]; }; },
    rock: () => { const c = voronoi(41, 5), c2 = voronoi(43, 13), a = fbm(42, 4, 5), w = fbm(44, 3, 3);
      return (u, v) => { const wu = u + 0.08 * (w(u, v) - 0.5), wv = v + 0.08 * (w(v, u) - 0.5); const e = Math.min(1, c(wu, wv) * 12), e2 = Math.min(1, c2(wu, wv) * 9), n = a(u, v);
        const k = (0.8 + 0.2 * e) * (0.88 + 0.12 * e2) * (0.62 + 0.42 * n); return [k, k, k * 1.01]; }; },
    grass: () => { const a = fbm(51, 8, 4), b = vnoise(52, 160); return (u, v) => { const n = a(u, v), s = b(u * 160, v * 40); const k = 0.68 + 0.18 * n + 0.14 * s; return [k * 0.97, k, k * 0.9]; }; },
    paint: () => { const a = fbm(61, 8, 3); return (u, v) => { const k = 0.92 + 0.08 * a(u, v); return [k, k, k]; }; },
  };
  function surfaceTexture(kind, size = 256) {
    if (texCache[kind]) return texCache[kind];
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d'), img = ctx.createImageData(size, size), f = SURFACES[kind]();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [r, g, b] = f(x / size, y / size), i = (y * size + x) * 4;
      img.data[i] = clamp(r) * 255; img.data[i + 1] = clamp(g) * 255; img.data[i + 2] = clamp(b) * 255; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 1;
    return (texCache[kind] = t);
  }

  // world-space (triplanar) mapping: works on boxes, profiles and instanced parts without UVs, no stretching
  const TRI_V = `varying vec3 vTriPos; varying vec3 vTriNrm;`;
  const TRI_WORLD = `
    vec4 triW = vec4(transformed, 1.0); vec3 triN = objectNormal;
    #ifdef USE_INSTANCING
      triW = instanceMatrix * triW; triN = mat3(instanceMatrix) * triN;
    #endif
    triW = modelMatrix * triW; vTriPos = triW.xyz; vTriNrm = normalize(mat3(modelMatrix) * triN);`;
  const TRI_PERTURB = `
    vec3 triPerturb(vec3 p, vec3 n, vec2 dH, float fd) {
      vec3 sx = normalize(dFdx(p)), sy = normalize(dFdy(p)), r1 = cross(sy, n), r2 = cross(n, sx);
      float det = dot(sx, r1) * fd; return normalize(abs(det) * n - sign(det) * (dH.x * r1 + dH.y * r2));
    }`;
  const triVertex = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + TRI_V)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + TRI_WORLD);
  };

  /** Textured surface: base colour x procedural detail, mapped in world space, with matching bump and roughness variation. */
  function surface(color, kind, { scale = 0.35, bump = 1.2, roughness = 0.9, metalness = 0, flatShading = false, ...rest } = {}) {
    const m = M({ color, roughness, metalness, flatShading, ...rest });
    const tex = surfaceTexture(kind);
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { triTex: { value: tex }, triScale: { value: scale }, triBump: { value: bump } });
      triVertex(sh);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + TRI_V + '\nuniform sampler2D triTex; uniform float triScale; uniform float triBump;\n' + TRI_PERTURB)
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 triA = abs(vTriNrm); // one sample along the dominant axis: our surfaces are planar, so no blend is needed
          vec2 triUv = triA.x > triA.y && triA.x > triA.z ? vTriPos.zy : (triA.y > triA.z ? vTriPos.xz : vTriPos.xy);
          vec3 triTx = texture2D(triTex, triUv * triScale).rgb;
          diffuseColor.rgb *= triTx * 1.12;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (1.3 - 0.4 * triTx.g), 0.04, 1.0);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float triH = dot(triTx, vec3(0.333));
          normal = triPerturb(-vViewPosition, normal, vec2(dFdx(triH), dFdy(triH)) * triBump, faceDirection);`);
    };
    m.customProgramCacheKey = () => 'surface-' + kind;
    return m;
  }

  /**
   * Water: rolling waves and sun glints on top, light caustics and depth colour on the cut faces.
   * `top`/`bottom` = world heights used for the depth gradient on the cut face. Animated by kit.time (deterministic).
   */
  function water({ color = 0x2f86c8, deep = 0x0b3557, opacity = 0.88, top = 5, bottom = -1, waves = 1 } = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.06, metalness: 0, transparent: true, opacity, depthWrite: false });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uTime: time, uDeep: { value: new THREE.Color(deep) }, uTop: { value: top }, uBottom: { value: bottom }, uWaves: { value: waves } });
      triVertex(sh);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          ${TRI_V}
          uniform float uTime, uTop, uBottom, uWaves; uniform vec3 uDeep;
          float caustic(vec2 p, float t) { float c = 0.0;
            for (int i = 0; i < 3; i++) { p += vec2(sin(p.y * 1.7 + t * 0.9), cos(p.x * 1.4 - t * 0.7)) * 0.55; c += abs(sin(p.x * 2.1) + sin(p.y * 2.3)); }
            return pow(max(0.0, 1.0 - c / 3.4), 3.0); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 wN = normalize(vTriNrm); float isTop = smoothstep(0.6, 0.9, wN.y);
          float depthK = smoothstep(uBottom, uTop, vTriPos.y);
          diffuseColor.rgb = mix(mix(uDeep, diffuseColor.rgb, depthK), diffuseColor.rgb, isTop);
          float cK = (1.0 - isTop) * smoothstep(uTop - 3.0, uTop, vTriPos.y);
          if (cK > 0.01) diffuseColor.rgb += cK * caustic(vTriPos.xy * 2.6 + vec2(0.0, vTriPos.z), uTime) * 0.16; // only on the cut face, near the surface`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 q = vTriPos.xz; float t = uTime;
            float a1 = q.x * 1.1 + q.y * 0.6 + t * 1.2, a2 = q.x * -0.5 + q.y * 1.7 - t * 1.0, a3 = q.x * 2.9 - q.y * 1.3 + t * 2.1, a4 = q.x * 1.9 + q.y * 3.4 - t * 2.6;
            float dx = 0.06 * 1.1 * cos(a1) - 0.05 * 0.5 * cos(a2) + 0.025 * 2.9 * cos(a3) + 0.015 * 1.9 * cos(a4);
            float dz = 0.06 * 0.6 * cos(a1) + 0.05 * 1.7 * cos(a2) - 0.025 * 1.3 * cos(a3) + 0.015 * 3.4 * cos(a4);
            vec3 wn = normalize(vec3(-dx * uWaves, 1.0, -dz * uWaves));
            normal = normalize(mix(normal, normalize((viewMatrix * vec4(wn, 0.0)).xyz), isTop)); }`);
    };
    m.customProgramCacheKey = () => 'water';
    return reflect(m, 0.9);
  }

  const mat = {
    concrete: surface(0xcdc8bc, 'concrete', { roughness: 0.9 }),
    concreteLight: surface(0xe6e1d5, 'concrete', { roughness: 0.8, bump: 0.8 }),
    steel: reflect(M({ color: 0x5d6873, roughness: 0.35, metalness: 0.75 }), 0.8),
    mud: surface(0x80603f, 'soil', { scale: 0.5 }),
    mudDark: surface(0x45301f, 'soil', { scale: 0.5 }),
    bedrock: surface(0x777c83, 'rock', { scale: 0.22, bump: 2.2, roughness: 0.95 }),
    grass: surface(0x6f9a4a, 'grass', { scale: 0.6 }),
    gravel: surface(0xa69a84, 'gravel', { scale: 0.45, bump: 1.6 }),
    rock: surface(0x8b8378, 'rock', { scale: 0.3, bump: 1.8, flatShading: true }),
    paint: (color, o = {}) => M({ color, roughness: 0.42, ...o }), // glossy paint lit by the sun; no env map (it doubles shading cost on big machines)
    glass: reflect(new THREE.MeshStandardMaterial({ color: 0x9cc3e4, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }), 1),
    rubber: M({ color: 0x24272b, roughness: 0.9 }),
    water: water(),
    foam: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.9 }),
    accent: M({ color: 0xffd23f, emissive: 0x332600 }),
    danger: M({ color: 0xe0453a, emissive: 0x330a06 }),
  };

  /** Sky-coloured environment light: gives steel, glass, paint and water real reflections. Cheap: baked once. */
  function skyEnvironment({ top = 0x8fc3ea, horizon = 0xf1f5f6, ground = 0x6b5a48, sun = [8, 14, 10] } = {}) {
    const s = new THREE.Scene();
    const lin = (h) => new THREE.Color(h);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: lin(top) }, hor: { value: lin(horizon) }, gnd: { value: lin(ground) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top, hor, gnd; varying vec3 vP; void main(){ float y = normalize(vP).y; vec3 c = y > 0.0 ? mix(hor, top, pow(y, 0.55)) : mix(hor, gnd, pow(-y, 0.35)); gl_FragColor = vec4(c, 1.0); }',
    }));
    const disc = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 13, 11.5) }));
    disc.position.set(...sun).normalize().multiplyScalar(8.5);
    s.add(dome, disc);
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.03).texture; pm.dispose();
    return tex;
  }

  function lights({ sun = [8, 14, 10], intensity = 2.6, shadowSize = 2048, extent = 18, env = true } = {}) {
    const hemi = new THREE.HemisphereLight(0xdfefff, 0x5a4a3a, 1.15);
    const dir = new THREE.DirectionalLight(0xfff3e0, intensity);
    dir.position.set(...sun);
    dir.castShadow = true;
    dir.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(dir.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: 80 });
    // Bias scaled to the shadow-map texel size: too little and faces self-shadow in fine stripes ("shadow acne")
    // that shimmer as the camera drifts - most visible where two parts meet.
    const texel = (2 * extent) / shadowSize;
    dir.shadow.bias = -0.0005;
    dir.shadow.normalBias = 2.5 * texel;
    dir.shadow.radius = 3;
    scene.add(hemi, dir);
    if (env) { // reflections only on what really reflects (steel, glass, paint, water): sky lighting on every surface costs ~40 % render time
      const tex = skyEnvironment({ sun });
      reflective.forEach(m => { m.envMap = tex; m.envMapIntensity = m.userData.envK ?? 0.6; m.needsUpdate = true; });
      envTex = tex;
    }
    return { hemi, dir };
  }

  // ------------------------------------------------------------ geometry helpers
  /**
   * A 2D cross-section (x right, y up) extruded along z from z0 to z1.
   * Call .set(points) every frame - geometry is only rebuilt when the shape changes.
   */
  function profile(material, z0, z1, { cast = true, receive = true } = {}) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    let key = '';
    mesh.set = (pts) => {
      const k = pts.map(p => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(';');
      if (k === key) return mesh;
      key = k;
      mesh.userData.profile = pts; // used by the runtime's z-fighting check
      const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
      const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, steps: 1 });
      g.translate(0, 0, z0);
      g.computeVertexNormals();
      mesh.geometry.dispose();
      mesh.geometry = g;
      return mesh;
    };
    return mesh;
  }

  function box(w, h, d, material, pos = [0, 0, 0]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(...pos); m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  /** Arrow made of a cylinder and a cone. set(from, dir, length, visibility) */
  function arrow(color = 0xe0453a, radius = 0.12) {
    const g = new THREE.Group();
    const m = M({ color, emissive: color, emissiveIntensity: 0.25 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), m);
    const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.6, radius * 5, 16), m);
    g.add(shaft, head);
    const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    g.set = (from, dir, len, vis = 1) => {
      g.visible = vis > 0.01 && len > 0.01;
      if (!g.visible) return g;
      const L = len * vis, hl = Math.min(radius * 5, L * 0.6);
      d.set(...dir).normalize();
      g.position.set(...from);
      g.quaternion.setFromUnitVectors(up, d);
      shaft.scale.set(1, Math.max(0.001, L - hl), 1);
      shaft.position.y = (L - hl) / 2;
      head.position.y = L - hl / 2;
      head.scale.setScalar(Math.min(1, L / (radius * 6)) || 0.001);
      return g;
    };
    return g;
  }

  /** Instanced particles. begin() -> push(x,y,z,scale) ... -> end() */
  function particles(count, { radius = 0.08, material = mat.water, geometry, cast = false } = {}) {
    const geo = geometry ?? new THREE.IcosahedronGeometry(radius, 1);
    const mesh = new THREE.InstancedMesh(geo, material, count);
    mesh.castShadow = cast; mesh.frustumCulled = false;
    const dummy = new THREE.Object3D();
    let n = 0;
    mesh.begin = () => { n = 0; return mesh; };
    mesh.push = (x, y, z, s = 1, rx = 0, ry = 0) => {
      if (n >= count || s <= 0.001) return;
      dummy.position.set(x, y, z); dummy.scale.setScalar(s); dummy.rotation.set(rx, ry, 0);
      dummy.updateMatrix(); mesh.setMatrixAt(n++, dummy.matrix);
    };
    mesh.end = () => { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; return mesh; };
    return mesh;
  }

  /** Simple smooth 2D noise-ish wobble for organic motion. */
  const wobble = (x, t, f = 1) => Math.sin(x * 1.7 * f + t * 2.1) * 0.5 + Math.sin(x * 3.1 * f - t * 1.3) * 0.3 + Math.sin(x * 5.3 * f + t * 3.7) * 0.2;

  // ------------------------------------------------------------ 2D detail (SVG) helpers
  /** Wrap SVG content in a standard 1000x700 drawing with the house style. */
  const svg = (body, vb = '0 0 1000 700') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" font-family="Inter, sans-serif">${body}</svg>`;
  /** stroke reveal: returns attributes for a path of approx length L drawn to fraction p */
  const draw = (p, L = 2000) => `stroke-dasharray="${L}" stroke-dashoffset="${(1 - clamp(p)) * L}"`;
  const fade = (p) => `opacity="${clamp(p).toFixed(3)}"`;

  // ------------------------------------------------------------ model library
  // Detailed low-poly assets shared by all videos. Each returns a THREE.Group standing on y = 0, with named joints
  // where something moves. Details sit >= 3 cm proud of what they are mounted on (no z-fighting).
  function makeModels() {
    const part = (geo, m, pos = [0, 0, 0], rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...pos); o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; return o; };
    const bx = (w, h, d, m, pos, rot) => part(new THREE.BoxGeometry(w, h, d), m, pos, rot);
    const cyl = (r1, r2, h, m, pos, rot, seg = 16) => part(new THREE.CylinderGeometry(r1, r2, h, seg), m, pos, rot);
    const Z = [Math.PI / 2, 0, 0], X = [0, 0, Math.PI / 2];
    const rod = (a, b, r, m) => { // cylinder between two points (local space)
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
      const o = cyl(r, r, L, m, [0, 0, 0], [0, 0, 0], 10); o.position.copy(A).add(B).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return o; };
    const steel = mat.steel, rubber = mat.rubber;

    /** Excavator facing -x. Joints: house (slew, rotation.y), boom / stick / bucket (rotation.z). */
    function excavator({ color = 0xf2b928 } = {}) {
      const paint = mat.paint(color), dark = mat.paint(0x2c3036, { roughness: 0.6 });
      const g = new THREE.Group();
      for (const z of [0.6, -0.6]) { // tracks: belt with rounded ends, road wheels, sprocket, grousers on top
        const tr = new THREE.Group(); tr.position.z = z;
        tr.add(bx(1.9, 0.5, 0.42, rubber, [0, 0.25, 0]), cyl(0.25, 0.25, 0.42, rubber, [0.95, 0.25, 0], Z, 20), cyl(0.25, 0.25, 0.42, rubber, [-0.95, 0.25, 0], Z, 20));
        for (let i = 0; i < 5; i++) tr.add(cyl(0.11, 0.11, 0.48, steel, [-0.72 + i * 0.36, 0.17, 0], Z, 14));
        tr.add(cyl(0.17, 0.17, 0.48, steel, [0.95, 0.25, 0], Z, 14), cyl(0.15, 0.15, 0.48, steel, [-0.95, 0.25, 0], Z, 14));
        for (let i = 0; i < 11; i++) tr.add(bx(0.07, 0.05, 0.42, rubber, [-0.9 + i * 0.18, 0.525, 0]));
        g.add(tr);
      }
      g.add(bx(1.3, 0.28, 0.75, dark, [0, 0.42, 0]), cyl(0.5, 0.5, 0.1, steel, [0, 0.6, 0], [0, 0, 0], 24));
      const house = new THREE.Group(); house.position.y = 0.55; g.add(house);
      house.add(bx(1.9, 0.8, 1.5, paint, [0.3, 0.5, 0]));
      house.add(bx(0.5, 0.72, 1.56, dark, [1.05, 0.5, 0]));                       // counterweight
      for (let i = 0; i < 4; i++) house.add(bx(0.62, 0.04, 0.06, dark, [0.55, 0.92, -0.45 + i * 0.3]));   // engine grille
      house.add(rod([0.95, 0.9, 0.5], [0.95, 1.25, 0.5], 0.04, dark));               // exhaust
      const cab = new THREE.Group(); cab.position.set(-0.3, 0.9, 0.37); house.add(cab);
      cab.add(bx(0.8, 0.88, 0.72, paint, [0, 0.44, 0]), bx(0.86, 0.06, 0.78, dark, [0, 0.91, 0]));
      cab.add(bx(0.04, 0.56, 0.6, mat.glass, [-0.43, 0.5, 0]), bx(0.62, 0.52, 0.04, mat.glass, [0, 0.5, 0.39]), bx(0.62, 0.52, 0.04, mat.glass, [0, 0.5, -0.39]));
      house.add(rod([-0.7, 0.9, 0.75], [0.6, 0.9, 0.75], 0.025, steel), rod([0.6, 0.9, 0.75], [0.6, 0.55, 0.75], 0.025, steel)); // handrail
      const boom = new THREE.Group(); boom.position.set(-0.6, 0.8, -0.25); house.add(boom);
      boom.add(bx(2.8, 0.34, 0.3, paint, [-1.4, 0, 0]), bx(1.2, 0.2, 0.36, paint, [-0.66, 0.18, 0]));
      boom.add(cyl(0.13, 0.13, 0.42, steel, [0, 0, 0], Z, 14), cyl(0.12, 0.12, 0.42, steel, [-2.8, 0, 0], Z, 14));
      boom.add(rod([-0.15, -0.38, 0.2], [-1.5, -0.2, 0.2], 0.06, steel), rod([-0.15, -0.38, -0.2], [-1.5, -0.2, -0.2], 0.06, steel)); // lift cylinders
      const stick = new THREE.Group(); stick.position.set(-2.8, 0, 0); boom.add(stick);
      stick.add(bx(0.26, 1.55, 0.26, paint, [0, -0.7, 0]), rod([0.24, 0.35, 0], [0.24, -0.9, 0], 0.055, steel));
      const nose = new THREE.Group(); nose.name = 'stick nose'; nose.add(bx(0.26, 0.5, 0.26, paint, [0, -1.725, 0])); stick.add(nose); // goes into the material when digging
      const bucket = new THREE.Group(); bucket.position.set(0, -1.95, 0); stick.add(bucket);
      const shape = new THREE.Shape([[0.1, 0.05], [-0.42, 0], [-0.58, -0.3], [-0.42, -0.52], [0.02, -0.5], [0.12, -0.18]].map(p => new THREE.Vector2(...p)));
      const bg = new THREE.ExtrudeGeometry(shape, { depth: 0.66, bevelEnabled: false }); bg.translate(0, 0, -0.33);
      bucket.add(part(bg, dark), cyl(0.1, 0.1, 0.72, steel, [0, 0, 0], Z, 12));
      for (let i = 0; i < 4; i++) bucket.add(part(new THREE.ConeGeometry(0.05, 0.16, 8), steel, [0.03, -0.58, -0.24 + i * 0.16], [0, 0, 0.3]));
      // load carried in the bucket (scene sets the material and amount 0..1)
      const load = part(new THREE.DodecahedronGeometry(0.3, 1), mat.mud, [-0.22, -0.24, 0]); load.scale.set(1, 0.7, 1); load.visible = false; bucket.add(load);
      const TIP = [0.03, -0.62], P0 = [-0.6, 0.8], L1 = 2.8, L2 = 1.95, v = new THREE.Vector3();
      /**
       * Put the bucket's tooth tip at a world point, with the bucket at world pitch `pitch` (0 = teeth straight down,
       * negative = teeth reaching forward (open), positive = curled (closed)). Solves slew + boom + stick (2-link IK, elbow up).
       * Returns false if the point is out of reach (pose clamps to full extension) - the motion check reports such frames.
       */
      g.aim = (world, pitch = 0) => {
        g.updateMatrixWorld(true);
        v.set(...world); g.worldToLocal(v); v.y -= house.position.y;
        const r = Math.hypot(v.x, v.z), psi = Math.atan2(v.z, -v.x);
        const c = Math.cos(pitch), s = Math.sin(pitch);
        const bx = -r - (TIP[0] * c - TIP[1] * s), by = v.y - (TIP[0] * s + TIP[1] * c); // bucket pin target
        const dx = bx - P0[0], dy = by - P0[1], D0 = Math.hypot(dx, dy);
        const D = clamp(D0, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3), b = Math.atan2(dy, dx);
        const gam = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
        const phi1 = Math.sin(b + gam) > Math.sin(b - gam) ? b + gam : b - gam;      // elbow (boom end) up
        const ex = P0[0] + L1 * Math.cos(phi1), ey = P0[1] + L1 * Math.sin(phi1);
        const phi2 = Math.atan2(P0[1] + D * Math.sin(b) - ey, P0[0] + D * Math.cos(b) - ex);
        const a1 = phi1 - Math.PI, a2 = phi2 - a1 + Math.PI / 2;
        house.rotation.y = psi; boom.rotation.z = a1; stick.rotation.z = a2; bucket.rotation.z = pitch - a1 - a2;
        g.reachOK = D0 <= L1 + L2 - 1e-3;
        return g.reachOK;
      };
      /** Show `k` (0..1) of a full bucket of `material`. */
      g.setLoad = (k, material) => { load.visible = k > 0.02; load.scale.set(1, 0.7, 1).multiplyScalar(Math.max(0.001, Math.cbrt(k))); if (material) load.material = material; };
      house.name = 'house'; boom.name = 'boom'; stick.name = 'stick'; bucket.name = 'bucket';
      /** The bucket and the stick nose may enter what is being dug (motion check); nothing else may. */
      g.digsInto = (...names) => { bucket.userData.mayEnter = names; nose.userData.mayEnter = names; return g; };
      Object.assign(g, { house, boom, stick, bucket });
      return g;
    }

    /** Dump truck facing +x. setLoad(layers) fills the body: [[material, k], ...] stacked from the floor (k = share of a full body). */
    function truck({ color = 0xe8e9eb, cabColor = 0x12325c } = {}) {
      const g = new THREE.Group(), body = mat.paint(color, { roughness: 0.5 }), cab = mat.paint(cabColor), dark = mat.paint(0x2c3036, { roughness: 0.6 });
      g.add(bx(4.6, 0.3, 1.0, dark, [0, 0.62, 0]));                                          // chassis
      for (const x of [-1.5, -0.5, 1.65]) for (const z of [-0.78, 0.78]) {
        const w = new THREE.Group(); w.position.set(x, 0.42, z);
        w.add(cyl(0.42, 0.42, 0.34, rubber, [0, 0, 0], Z, 20), cyl(0.24, 0.24, 0.38, steel, [0, 0, 0], Z, 14)); g.add(w);
      }
      const c = new THREE.Group(); c.position.set(1.85, 0.77, 0); g.add(c);                  // cab
      c.add(bx(0.95, 1.25, 1.84, cab, [0, 0.62, 0]), bx(0.05, 0.55, 1.6, mat.glass, [0.5, 0.88, 0]));
      for (const z of [-0.94, 0.94]) c.add(bx(0.6, 0.5, 0.05, mat.glass, [-0.02, 0.9, z]));
      c.add(bx(0.35, 0.3, 1.9, dark, [0.56, 0.12, 0]));                                      // bumper
      const tip = new THREE.Group(); tip.position.set(-2.2, 0.77, 0); g.add(tip);             // dump body, hinged at the rear
      const L = 3.2, W = 1.9, H = 0.95, t = 0.08, cx = L / 2;
      tip.add(bx(L, t, W, body, [cx, t / 2, 0]), bx(L, H, t, body, [cx, H / 2 + t, W / 2 - t / 2]), bx(L, H, t, body, [cx, H / 2 + t, -W / 2 + t / 2]));
      tip.add(bx(t, H, W - 2 * t - 0.04, body, [L - t / 2, H / 2 + t, 0]), bx(t, H * 0.8, W - 2 * t - 0.04, body, [t / 2, H * 0.4 + t, 0]));
      tip.add(bx(0.5, 0.06, W + 0.08, body, [L + 0.2, H + 0.08, 0]));                        // cab guard
      const inner = { x0: t + 0.02, x1: L - t - 0.02, w: W - 2 * t - 0.04, y0: t };
      const fills = [];
      g.setLoad = (layers) => {
        let y = inner.y0;
        layers.forEach(([m, k], i) => {
          if (!fills[i]) { fills[i] = { box: part(new THREE.BoxGeometry(1, 1, 1), m), dome: part(new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m) }; tip.add(fills[i].box, fills[i].dome); }
          const f = fills[i], h = Math.max(0, k) * (H - 0.08), last = i === layers.length - 1;
          f.box.visible = h > 0.01; f.box.material = m; f.box.scale.set(inner.x1 - inner.x0, Math.max(h, 0.001), inner.w);
          f.box.position.set((inner.x0 + inner.x1) / 2, y + h / 2, 0);
          y += h;
          f.dome.visible = last && y > inner.y0 + 0.05; f.dome.material = m;
          f.dome.scale.set((inner.x1 - inner.x0) * 0.92, Math.min(0.5, (y - inner.y0) * 0.6), inner.w * 0.9); f.dome.position.set((inner.x0 + inner.x1) / 2, y - 0.001, 0);
        });
        fills.slice(layers.length).forEach(f => { f.box.visible = f.dome.visible = false; });
      };
      /** world point just above the middle of the body, for the excavator to dump into */
      g.dumpPoint = (above = 1.2) => tip.localToWorld(new THREE.Vector3(L / 2, H + above, 0)).toArray();
      Object.assign(g, { tip });
      return g;
    }

    /** Site worker, ~1.5 m. vest colour; `wave` 0..1 raises the right arm. */
    function person({ vest = 0xff7a1a, trousers = 0x2a3a55, skin = 0xe0b48f } = {}) {
      const g = new THREE.Group(), v = mat.paint(vest, { roughness: 0.7 }), tr = M({ color: trousers, roughness: 0.85 }), sk = M({ color: skin, roughness: 0.7 });
      const legs = [-0.1, 0.1].map(x => { const l = new THREE.Group(); l.position.set(x, 0.66, 0);
        l.add(bx(0.15, 0.56, 0.17, tr, [0, -0.28, 0]), bx(0.17, 0.1, 0.26, rubber, [0, -0.61, 0.03])); g.add(l); return l; });
      g.add(bx(0.44, 0.58, 0.26, v, [0, 0.93, 0]));
      for (const y of [0.78, 0.98]) g.add(bx(0.5, 0.05, 0.32, M({ color: 0xe8eef0, roughness: 0.3, metalness: 0.4 }), [0, y, 0]));
      const armL = new THREE.Group(); armL.position.set(-0.29, 1.17, 0); armL.add(bx(0.13, 0.52, 0.15, v, [0, -0.25, 0]), bx(0.11, 0.1, 0.12, sk, [0, -0.57, 0])); g.add(armL);
      const armR = new THREE.Group(); armR.position.set(0.29, 1.17, 0); armR.add(bx(0.13, 0.52, 0.15, v, [0, -0.25, 0]), bx(0.11, 0.1, 0.12, sk, [0, -0.57, 0])); g.add(armR);
      g.add(cyl(0.06, 0.07, 0.08, sk, [0, 1.26, 0]), part(new THREE.SphereGeometry(0.15, 20, 14), sk, [0, 1.4, 0]));
      g.add(part(new THREE.SphereGeometry(0.17, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat.paint(0xf6f6f2), [0, 1.44, 0]), cyl(0.2, 0.2, 0.025, mat.paint(0xf6f6f2), [0, 1.445, 0.02], [0, 0, 0], 20));
      g.wave = (k) => { armR.rotation.z = -2.6 * k; armR.rotation.x = 0.2 * k; };
      /** Walk cycle: phase in radians (advance by distance / 0.55 so feet don't slide), k = 0..1 blend. Faces +z. */
      g.walk = (phase, k = 1) => { const a = Math.sin(phase) * 0.55 * k; legs[0].rotation.x = a; legs[1].rotation.x = -a; armL.rotation.x = -a * 0.8; if (armR.rotation.z === 0) armR.rotation.x = a * 0.8; };
      return g;
    }

    /** Tree with clustered, flat-shaded crown. seed varies shape and tone. */
    function tree({ seed = 1, height = 1.6, color = 0x5f9e4f } = {}) {
      const g = new THREE.Group(), leaf = M({ color, roughness: 0.9, flatShading: true }), leaf2 = M({ color: new THREE.Color(color).multiplyScalar(0.8), roughness: 0.9, flatShading: true });
      g.add(cyl(0.05, 0.09, height * 0.55, M({ color: 0x6b4a32, roughness: 1 }), [0, height * 0.27, 0], [0, 0, 0], 8));
      for (let i = 0; i < 4; i++) {
        const r = height * (0.24 + 0.1 * rand(seed + i, 3)), a = rand(seed + i, 4) * 6.28, d = i ? height * 0.16 : 0;
        g.add(part(new THREE.IcosahedronGeometry(r, 1), i % 2 ? leaf2 : leaf, [Math.cos(a) * d, height * (0.62 + 0.14 * rand(seed + i, 5)) + (i ? 0 : 0.12 * height), Math.sin(a) * d]));
      }
      return g;
    }

    /** Traffic cone with reflective band. */
    function cone() {
      const g = new THREE.Group(), o = M({ color: 0xff5a14, roughness: 0.55 });
      g.add(bx(0.36, 0.06, 0.36, mat.paint(0x2c3036), [0, 0, 0]), cyl(0.025, 0.14, 0.52, o, [0, 0.29, 0], [0, 0, 0], 20));
      g.add(cyl(0.077, 0.1, 0.11, M({ color: 0xf2f4f5, roughness: 0.3, metalness: 0.3 }), [0, 0.3, 0], [0, 0, 0], 20));
      return g;
    }

    /** Tower crane: lattice mast, jib with trolley and hook. Joints: jib (rotation.y); setHook(len) lowers the hook. */
    function crane({ height = 11, jibLength = 10, color = 0xf2b928 } = {}) {
      const g = new THREE.Group(), y = mat.paint(color, { roughness: 0.5 }), dark = mat.paint(0x2c3036, { roughness: 0.6 }), w = 0.5;
      const segs = Math.round(height);
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(bx(0.07, height, 0.07, y, [x * w / 2, height / 2, z * w / 2]));
      for (let i = 0; i < segs; i++) {
        const y0 = i * height / segs, hy = height / segs, L = Math.hypot(w, hy), a = Math.atan2(hy, w) * (i % 2 ? 1 : -1);
        g.add(bx(L, 0.04, 0.04, y, [0, y0 + hy / 2, w / 2], [0, 0, a]), bx(L, 0.04, 0.04, y, [0, y0 + hy / 2, -w / 2], [0, 0, -a]));
        g.add(bx(0.04, 0.04, L, y, [w / 2, y0 + hy / 2, 0], [a, 0, 0]), bx(0.04, 0.04, L, y, [-w / 2, y0 + hy / 2, 0], [-a, 0, 0]));
      }
      g.add(bx(1.4, 0.3, 1.4, M({ color: 0xbdb6a8, roughness: 0.95 }), [0, 0.11, 0]));
      const jib = new THREE.Group(); jib.position.y = height; g.add(jib);
      jib.add(bx(0.8, 0.5, 0.8, y, [0, 0.25, 0]), bx(0.75, 0.7, 0.6, dark, [0.1, 0.85, 0.62]), bx(0.05, 0.42, 0.48, mat.glass, [-0.3, 0.88, 0.62]));
      jib.add(bx(0.12, 1.4, 0.12, y, [0, 1.2, 0]));                                    // apex
      for (const z of [-0.2, 0.2]) jib.add(bx(jibLength, 0.06, 0.06, y, [jibLength / 2, 0.5, z]));
      jib.add(bx(jibLength, 0.06, 0.06, y, [jibLength / 2, 0.85, 0]));
      for (let i = 0; i < jibLength * 2; i++) { const x = i * 0.5 + 0.25; jib.add(bx(0.04, 0.42, 0.04, y, [x, 0.67, 0.1], [0.45, 0, (i % 2 ? 1 : -1) * 0.6])); }
      jib.add(rod([0, 1.9, 0], [jibLength * 0.65, 0.88, 0], 0.02, steel), rod([0, 1.9, 0], [-3, 0.6, 0], 0.02, steel));
      jib.add(bx(3.2, 0.1, 0.5, y, [-1.8, 0.5, 0]), bx(0.9, 0.8, 0.7, M({ color: 0xa8a294, roughness: 0.95 }), [-2.8, 0.1, 0]));  // counter-jib + weights
      const trolley = bx(0.4, 0.14, 0.5, dark, [jibLength * 0.55, 0.4, 0]); jib.add(trolley);
      const cable = cyl(0.015, 0.015, 1, steel, [0, 0, 0], [0, 0, 0], 6); jib.add(cable);
      const block = new THREE.Group(); block.add(bx(0.22, 0.3, 0.16, mat.paint(0xe0453a)), part(new THREE.TorusGeometry(0.08, 0.025, 6, 12, Math.PI * 1.4), steel, [0, -0.22, 0], [0, 0, 2.4])); jib.add(block);
      g.setHook = (len) => { const x = trolley.position.x; cable.position.set(x, 0.33 - len / 2, 0); cable.scale.y = len; block.position.set(x, 0.33 - len - 0.15, 0); };
      g.setHook(4);
      Object.assign(g, { jib, trolley });
      return g;
    }

    /** Site cabin with windows, door and roof edge; `stripe` colour band. */
    function cabin({ w = 2.5, h = 1.25, d = 1.4, stripe = 0x12325c } = {}) {
      const g = new THREE.Group(), wall = mat.paint(0xf3f4f6, { roughness: 0.6 }), s = mat.paint(stripe);
      g.add(bx(w, h, d, wall, [0, h / 2, 0]), bx(w + 0.06, 0.16, d + 0.06, s, [0, h * 0.74, 0]), bx(w + 0.08, 0.06, d + 0.08, mat.paint(0x9aa1a8), [0, h + 0.03, 0]));
      for (const x of [-w * 0.28, w * 0.1]) g.add(bx(0.5, 0.36, 0.04, mat.glass, [x, h * 0.5, d / 2 + 0.03]));
      g.add(bx(0.42, 0.8, 0.04, mat.paint(0x6c7680), [w * 0.36, 0.4, d / 2 + 0.03]));
      return g;
    }

    /**
     * Underground loader (LHD: load-haul-dump) facing +x, ~5.2 m long, 2 m high: low rear engine frame, side cab,
     * articulated front frame with boom and bucket. Joints: front (articulation, rotation.y), boom / bucket (rotation.z).
     * setLoad(k) fills the bucket (0..1). bucketTip() = world point at the bucket lip.
     */
    function loader({ color = 0xf2b630 } = {}) {
      const g = new THREE.Group(), paint = mat.paint(color), dark = mat.paint(0x2c3036, { roughness: 0.6 }), grey = mat.paint(0x59616a, { roughness: 0.5 });
      const wheel = (x, z, parent) => { const w = new THREE.Group(); w.position.set(x, 0.55, z);
        w.add(cyl(0.55, 0.55, 0.42, rubber, [0, 0, 0], Z, 22), cyl(0.3, 0.3, 0.46, steel, [0, 0, 0], Z, 14), cyl(0.12, 0.12, 0.5, dark, [0, 0, 0], Z, 10));
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; w.add(bx(0.08, 0.06, 0.44, dark, [Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0], [0, 0, a])); }
        parent.add(w); return w; };
      // rear frame: engine hood, radiator grille, counterweight, cab on the left side
      g.add(bx(2.3, 0.55, 1.6, paint, [-1.45, 0.95, 0]), bx(1.7, 0.45, 1.4, paint, [-1.7, 1.45, 0]));
      g.add(bx(0.2, 0.7, 1.5, dark, [-2.66, 1.1, 0]), bx(0.06, 0.5, 1.2, grey, [-2.79, 1.15, 0]));
      for (let i = 0; i < 5; i++) g.add(bx(0.04, 0.42, 0.06, dark, [-2.84, 1.15, -0.5 + i * 0.25]));
      g.add(cyl(0.07, 0.07, 0.5, dark, [-1.2, 1.9, 0.45]));                                     // exhaust
      const cab = new THREE.Group(); cab.position.set(-0.55, 1.26, -0.62); g.add(cab);
      cab.add(bx(0.9, 0.85, 0.62, paint, [0, 0.42, 0]), bx(1.0, 0.08, 0.72, dark, [0, 0.88, 0]));
      cab.add(bx(0.04, 0.5, 0.5, mat.glass, [0.47, 0.5, 0]), bx(0.6, 0.45, 0.04, mat.glass, [0, 0.5, -0.33]));
      for (const z of [-0.88, 0.88]) for (const x of [-1.6]) g.add(bx(0.95, 0.14, 0.2, dark, [x, 0.95, z]));  // fenders
      wheel(-1.6, -0.78, g); wheel(-1.6, 0.78, g);
      // articulation hinge
      g.add(cyl(0.16, 0.16, 0.5, steel, [0, 0.9, 0], [0, 0, 0], 12));
      const front = new THREE.Group(); g.add(front);
      front.add(bx(1.6, 0.45, 1.3, paint, [0.9, 0.85, 0]), bx(0.35, 0.8, 1.5, paint, [0.22, 1.13, 0]));
      for (const z of [-0.88, 0.88]) front.add(bx(0.95, 0.14, 0.2, dark, [1.05, 0.95, z]));
      wheel(1.05, -0.78, front); wheel(1.05, 0.78, front);
      // lights on the front frame
      for (const z of [-0.5, 0.5]) front.add(bx(0.06, 0.14, 0.2, mat.paint(0xfff2c0, { emissive: 0xfff2c0, emissiveIntensity: 0.6 }), [0.45, 1.5, z]));
      const boom = new THREE.Group(); boom.position.set(0.45, 1.35, 0); front.add(boom);
      for (const z of [-0.55, 0.55]) boom.add(bx(1.75, 0.22, 0.16, paint, [0.85, 0, z]));
      boom.add(bx(0.18, 0.14, 1.06, paint, [0.95, 0, 0]));
      for (const z of [-0.3, 0.3]) front.add(rod([0.5, 0.75, z], [1.3, 1.25, z], 0.07, steel)); // lift cylinders
      const bucket = new THREE.Group(); bucket.position.set(1.75, 0, 0); boom.add(bucket);
      const bw = 1.82, bt = 0.06;
      bucket.add(bx(0.98, bt, bw, grey, [0.46, -0.6, 0]), bx(bt, 0.72, bw, grey, [-0.06, -0.21, 0]), bx(0.5, bt, bw - 0.1, grey, [0.2, 0.2, 0], [0, 0, -0.5]));
      for (const z of [-bw / 2 - 0.035, bw / 2 + 0.035]) bucket.add(bx(1.11, 0.7, bt, grey, [0.435, -0.25, z]));
      bucket.add(bx(0.1, 0.12, bw - 0.08, steel, [1.0, -0.6, 0]));                               // cutting edge
      const heap = part(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat.gravel, [0.42, -0.57, 0]); bucket.add(heap);
      g.setLoad = (k) => { heap.visible = k > 0.02; heap.scale.set(1.7 * Math.min(1, k + 0.3), Math.max(0.01, 1.0 * k), 3.4 * Math.min(1, k + 0.3) * 0.5); };
      g.setLoad(0);
      g.bucketTip = () => bucket.localToWorld(new THREE.Vector3(0.95, -0.6, 0)).toArray();
      Object.assign(g, { front, boom, bucket });
      return g;
    }

    /**
     * Mobile (truck) crane facing +x, ~6.4 m carrier. Joints: house (slew, rotation.y), boom (luffing, rotation.z).
     * setBoom(angle, length) luffs and telescopes (length 4..14), setOutriggers(k) extends the four pads (0..1),
     * setHook(len) pays out the hook below the boom tip, tip() = world point of the boom head.
     */
    function mobileCrane({ color = 0xf2b928 } = {}) {
      const g = new THREE.Group(), paint = mat.paint(color), dark = mat.paint(0x2c3036, { roughness: 0.6 }), grey = mat.paint(0x59616a, { roughness: 0.5 });
      g.add(bx(6.4, 0.5, 2.2, dark, [0, 0.95, 0]), bx(6.0, 0.3, 2.3, paint, [0, 1.3, 0]));
      for (const x of [-2.3, -1.1, 1.3, 2.5]) for (const z of [-0.95, 0.95]) {
        const w = new THREE.Group(); w.position.set(x, 0.55, z);
        w.add(cyl(0.55, 0.55, 0.42, rubber, [0, 0, 0], Z, 20), cyl(0.3, 0.3, 0.46, steel, [0, 0, 0], Z, 12)); g.add(w);
      }
      const cab = new THREE.Group(); cab.position.set(3.05, 1.45, 0.55); g.add(cab);
      cab.add(bx(1.0, 1.0, 1.0, paint, [0, 0.5, 0]), bx(0.05, 0.5, 0.8, mat.glass, [0.52, 0.62, 0]));
      const outs = [];
      for (const x of [-2.6, 2.0]) for (const z of [-1, 1]) {
        const o = new THREE.Group(); o.position.set(x, 1.0, z * 1.0); g.add(o);
        const beam = bx(0.3, 0.26, 1.0, grey, [0, 0, z * 0.5]); o.add(beam);
        const leg = new THREE.Group(); o.add(leg);
        leg.add(bx(0.2, 0.9, 0.2, grey, [0, -0.45, 0]), bx(0.6, 0.06, 0.6, dark, [0, -0.93, 0]));
        outs.push({ o, beam, leg, z });
      }
      g.setOutriggers = (k) => outs.forEach(({ beam, leg, z }) => { const r = 0.5 + 1.3 * k; beam.scale.z = r / 0.5 + 0.0001; beam.position.z = z * r / 2; leg.position.z = z * r; leg.position.y = 0.06 * (1 - k); });
      g.setOutriggers(0);
      const house = new THREE.Group(); house.position.set(-0.6, 1.45, 0); g.add(house);
      house.add(cyl(0.9, 0.9, 0.25, grey, [0, 0.12, 0], [0, 0, 0], 20));
      house.add(bx(2.6, 0.9, 1.8, paint, [-0.4, 0.7, 0]), bx(1.0, 0.9, 1.9, dark, [-1.5, 0.75, 0]));            // body + counterweight
      house.add(bx(0.9, 0.9, 0.7, paint, [0.6, 0.75, -0.75]), bx(0.05, 0.45, 0.55, mat.glass, [1.06, 0.85, -0.75]));
      const boom = new THREE.Group(); boom.position.set(0.3, 1.2, 0.2); house.add(boom);
      const secs = [0, 1, 2].map(i => { const w = 0.62 - i * 0.12; const b = bx(4.4, w, w, i % 2 ? mat.paint(0xe0a820) : paint, [2.2, 0, 0]); boom.add(b); return b; });
      const head = new THREE.Group(); boom.add(head); head.add(cyl(0.22, 0.22, 0.5, grey, [0, 0, 0], Z, 12));
      house.add(rod([0.5, 0.4, 0.2], [1.6, 1.25, 0.2], 0.12, steel));                                          // luffing cylinder
      const line = cyl(0.025, 0.025, 1, mat.paint(0x1f2328), [0, 0, 0], [0, 0, 0], 6); g.add(line);
      const block = new THREE.Group(); g.add(block); block.add(bx(0.32, 0.4, 0.22, mat.paint(0xe0453a), [0, 0, 0]), part(new THREE.TorusGeometry(0.11, 0.03, 6, 12, Math.PI * 1.4), steel, [0, -0.3, 0], [0, 0, 2.4]));
      let hookLen = 3;
      g.tip = () => head.localToWorld(new THREE.Vector3(0, -0.2, 0));
      const place = () => {
        g.updateMatrixWorld(true);
        const t = g.worldToLocal(g.tip());
        line.position.set(t.x, t.y - hookLen / 2, t.z); line.scale.y = hookLen; block.position.set(t.x, t.y - hookLen - 0.2, t.z);
      };
      g.setBoom = (angle, len = 8) => {
        boom.rotation.z = angle; const L = Math.max(4.4, len);
        secs.forEach((b, i) => { b.position.x = 2.2 + i * (L - 4.4) / 2; });
        head.position.x = L; place();
      };
      g.setHook = (len) => { hookLen = Math.max(0.3, len); place(); };
      g.setBoom(0.9, 8);
      Object.assign(g, { house, boom });
      return g;
    }

    /**
     * Piling / drilling rig facing -x: tracked carrier, house with cab and counterweight, a leader (mast) at the front
     * with a sliding drive head (vibrator / rotary head). Joints: house (slew, rotation.y), mast (tilt about its foot,
     * rotation.z: 0 = vertical, +angle leans the top towards -x), head (slides along the mast).
     * setHead(s) puts the head s units up the mast (0..mastLength); headPoint() = world point under the head (where a
     * pile top or drill rod is gripped); mastDir() = world unit vector from the head down the mast (drilling direction).
     */
    function pileRig({ color = 0xf2b928, mastLength = 9, mastY = 0.35, mastZ = 0 } = {}) {
      const g = new THREE.Group(), paint = mat.paint(color), dark = mat.paint(0x2c3036, { roughness: 0.6 }), grey = mat.paint(0x59616a, { roughness: 0.5 });
      for (const z of [0.62, -0.62]) { // tracks
        const tr = new THREE.Group(); tr.position.z = z;
        tr.add(bx(2.2, 0.5, 0.44, rubber, [0, 0.25, 0]), cyl(0.25, 0.25, 0.44, rubber, [1.1, 0.25, 0], Z, 20), cyl(0.25, 0.25, 0.44, rubber, [-1.1, 0.25, 0], Z, 20));
        for (let i = 0; i < 6; i++) tr.add(cyl(0.1, 0.1, 0.5, steel, [-0.85 + i * 0.34, 0.17, 0], Z, 12));
        for (let i = 0; i < 12; i++) tr.add(bx(0.07, 0.05, 0.44, rubber, [-1.0 + i * 0.18, 0.525, 0]));
        g.add(tr);
      }
      g.add(bx(1.5, 0.28, 0.78, dark, [0, 0.42, 0]));
      const house = new THREE.Group(); house.position.y = 0.56; g.add(house);
      house.add(bx(2.1, 0.85, 1.5, paint, [0.35, 0.5, 0]), bx(0.45, 0.8, 1.56, dark, [1.45, 0.5, 0]));        // body + counterweight
      for (let i = 0; i < 4; i++) house.add(bx(0.6, 0.04, 0.06, dark, [0.75, 0.95, -0.45 + i * 0.3]));     // grille
      const cab = new THREE.Group(); cab.position.set(-0.35, 0.93, 0.42); house.add(cab);
      cab.add(bx(0.75, 0.85, 0.62, paint, [0, 0.42, 0]), bx(0.81, 0.06, 0.68, dark, [0, 0.88, 0]));
      cab.add(bx(0.04, 0.5, 0.5, mat.glass, [-0.4, 0.5, 0]), bx(0.56, 0.46, 0.04, mat.glass, [0, 0.5, 0.34]));
      house.add(rod([0.9, 0.93, -0.4], [0.9, 1.35, -0.4], 0.04, dark));                                         // exhaust
      // kinematics: two rams from the house to the mast, a mast foot bracket at the front
      if (mastY < 0.6) house.add(bx(0.5, 0.35, 0.9, grey, [-0.85, 0.35, 0]));                                 // mast foot bracket
      else house.add(bx(0.3, mastY + 0.1, 0.3, grey, [-1.0, (mastY + 0.1) / 2, mastZ]));                     // raised feed-beam post (anchor drilling)
      const mast = new THREE.Group(); mast.position.set(-1.15, mastY, mastZ); house.add(mast);
      const L = mastLength;
      mast.add(bx(0.34, L, 0.42, paint, [0, L / 2, 0]));                                                       // leader box
      mast.add(bx(0.06, L - 0.4, 0.1, grey, [-0.2, L / 2, 0]));                                                 // guide rail (3 cm+ proud)
      for (let i = 1; i < L; i += 1.2) mast.add(bx(0.4, 0.05, 0.48, dark, [0, i, 0]));                        // stiffener bands
      mast.add(bx(0.5, 0.35, 0.5, dark, [0, L + 0.17, 0]), cyl(0.12, 0.12, 0.56, steel, [0, L + 0.25, 0], Z, 12)); // top sheave
      const ram = rod([0.6, 0.8, 0], [0.05, 2.6, 0], 0.07, steel); house.add(ram);
      const head = new THREE.Group(); mast.add(head);
      head.add(bx(0.5, 0.7, 0.56, mat.paint(0xe0453a), [-0.38, 0, 0]), bx(0.36, 0.2, 0.36, dark, [-0.38, -0.45, 0]));
      head.add(cyl(0.09, 0.09, 0.3, steel, [-0.38, 0.5, 0], [0, 0, 0], 10));
      g.setHead = (s) => { head.position.y = clamp(s, 0.05, L - 0.4); };
      g.setTilt = (a) => { mast.rotation.z = a; ram.visible = Math.abs(a) < 0.25; };
      g.headPoint = () => { g.updateMatrixWorld(true); return head.localToWorld(new THREE.Vector3(-0.45, -0.56, 0)).toArray(); };
      g.mastDir = () => { g.updateMatrixWorld(true); const d = new THREE.Vector3(0, -1, 0).applyQuaternion(mast.getWorldQuaternion(new THREE.Quaternion())); return d.toArray(); };
      g.setHead(L - 1); g.setTilt(0);
      house.name = 'house'; mast.name = 'mast'; head.name = 'head';
      Object.assign(g, { house, mast, head, mastLength: L });
      return g;
    }

    /** Family car (estate), ~4.6 m long, faces +x. Wheels are named `wheels` (spin with setWheels(distance)). */
    function car({ color = 0x2f6fb3 } = {}) {
      const g = new THREE.Group(), body = reflect(mat.paint(color, { roughness: 0.35, metalness: 0.3 })), dark = mat.paint(0x22262b, { roughness: 0.6 });
      const chrome = mat.paint(0xc9ced3, { roughness: 0.25, metalness: 0.8 });
      g.add(bx(4.5, 0.55, 1.76, body, [0, 0.6, 0]));                                        // lower body
      g.add(bx(4.56, 0.16, 1.84, dark, [0, 0.36, 0]));                                       // sills / bumper line
      g.add(bx(0.22, 0.35, 1.7, dark, [2.24, 0.425, 0]), bx(0.22, 0.35, 1.7, dark, [-2.24, 0.425, 0])); // bumpers
      g.add(bx(1.3, 0.1, 1.66, body, [1.55, 0.92, 0]));                                     // bonnet top
      const roofG = new THREE.Group(); g.add(roofG);
      roofG.add(bx(2.4, 0.06, 1.5, body, [-0.55, 1.42, 0]));                                // roof
      roofG.add(bx(0.06, 0.5, 1.5, mat.glass, [0.83, 1.15, 0], [0, 0, 0.55]));               // windscreen
      roofG.add(bx(0.06, 0.48, 1.5, mat.glass, [-1.78, 1.15, 0], [0, 0, -0.25]));            // rear window
      for (const z of [-0.77, 0.77]) {
        roofG.add(bx(2.3, 0.42, 0.04, mat.glass, [-0.5, 1.13, z]));                         // side windows
        roofG.add(bx(0.08, 0.46, 0.1, body, [-0.15, 1.13, z]), bx(0.08, 0.46, 0.1, body, [-1.25, 1.13, z])); // pillars
        g.add(bx(0.18, 0.08, 0.14, dark, [0.65, 1.0, z * 1.25]));                          // mirrors
        g.add(bx(0.3, 0.035, 0.06, chrome, [0.25, 0.72, z * 1.15]), bx(0.3, 0.035, 0.06, chrome, [-0.85, 0.72, z * 1.15])); // handles
        g.add(bx(0.05, 0.12, 0.34, mat.paint(0xfff6d8, { emissive: 0x806a30 }), [2.26, 0.7, z * 0.85]));   // headlights
        g.add(bx(0.05, 0.12, 0.3, mat.paint(0xc0281f, { emissive: 0x501010 }), [-2.26, 0.72, z * 0.86])); // tail lights
      }
      g.add(bx(0.04, 0.16, 0.7, dark, [2.27, 0.55, 0]));                                    // grille
      g.add(bx(0.03, 0.1, 0.4, mat.paint(0xf2f2f2), [-2.37, 0.5, 0]));                       // number plate
      const wheels = [];
      for (const x of [1.4, -1.35]) for (const z of [-0.8, 0.8]) {
        const w = new THREE.Group(); w.position.set(x, 0.33, z);
        w.add(cyl(0.33, 0.33, 0.22, rubber, [0, 0, 0], Z, 22), cyl(0.2, 0.2, 0.24, chrome, [0, 0, 0], Z, 12));
        g.add(w); wheels.push(w);
      }
      g.setWheels = (dist) => wheels.forEach(w => { w.rotation.z = -dist / 0.33; });
      Object.assign(g, { wheels });
      return g;
    }

    return { excavator, truck, person, tree, cone, crane, cabin, loader, mobileCrane, pileRig, car };
  }

  return { THREE, scene, renderer, time, keys, cycles, solid, reflect, surface, water, surfaceTexture, models: makeModels(), clamp, lerp, lerp3, ease, ramp, window: window_, rand, fract, camKeys, drift, mat, M, lights, profile, box, arrow, particles, wobble, svg, draw, fade };
}
