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
  /** Slow drift so held shots never look frozen. */
  const drift = (cam, t, amt = 0.35, speed = 0.12) => ({ ...cam, pos: [cam.pos[0] + Math.sin(t * speed) * amt * 3, cam.pos[1] + Math.sin(t * speed * 0.7) * amt, cam.pos[2] + Math.cos(t * speed) * amt * 2] });

  // ------------------------------------------------------------ look
  const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  const mat = {
    concrete: M({ color: 0xc9c4b8, roughness: 0.9 }),
    concreteLight: M({ color: 0xe4dfd2, roughness: 0.75 }),
    steel: M({ color: 0x55606b, roughness: 0.45, metalness: 0.6 }),
    mud: M({ color: 0x7a5a3c }),
    mudDark: M({ color: 0x3e2a1a }),
    bedrock: M({ color: 0x6f747a, roughness: 0.95 }),
    grass: M({ color: 0x6f9a4a }),
    rock: M({ color: 0x8b8378, flatShading: true }),
    water: new THREE.MeshStandardMaterial({ color: 0x2f7fc4, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.8, depthWrite: false }),
    foam: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.9 }),
    accent: M({ color: 0xffd23f, emissive: 0x332600 }),
    danger: M({ color: 0xe0453a, emissive: 0x330a06 }),
  };

  function lights({ sun = [8, 14, 10], intensity = 2.6, shadowSize = 2048, extent = 18 } = {}) {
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
    scene.add(hemi, dir);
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

  return { THREE, scene, renderer, clamp, lerp, lerp3, ease, ramp, window: window_, rand, fract, camKeys, drift, mat, M, lights, profile, box, arrow, particles, wobble, svg, draw, fade };
}
