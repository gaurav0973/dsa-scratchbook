import * as THREE from "three";

/**
 * Draws the *turning* leaves of the book in WebGL, on a transparent canvas laid
 * exactly over the HTML book. Resting pages stay real HTML (sharp + clickable);
 * only while a page moves does it become a bendy, lit, shadow-casting 3D sheet.
 *
 * World units = CSS pixels. The camera reproduces the CSS `perspective` of the
 * scene, so a flat leaf at z=0 lands on the exact pixels of the HTML page.
 */

export interface Layout {
  vw: number;
  vh: number;
  W: number; // page width
  H: number; // page height
  cx: number; // stage centre (= spine when the book is open), viewport px
  cy: number;
}

type Mode = "auto" | "manual";

interface Leaf {
  leaf: number;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  base: Float32Array; // (s, y) per vertex
  t: number; // 0 = lying on the right, 1 = lying on the left
  mode: Mode;
  stiff: boolean;
  // auto
  from: number;
  to: number;
  start: number;
  delay: number;
  dur: number;
  ease: (p: number) => number;
  onDone?: () => void;
  landed: boolean;
  // manual
  target: number;
  grabY: number; // 0 bottom … 1 top
  dir: 1 | -1;
  // smoothed shape params
  curl: number;
  twist: number;
}

const SEG_X = 44;
const SEG_Y = 14;

const vert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;

const frag = /* glsl */ `
  uniform sampler2D uFront;
  uniform sampler2D uBack;
  uniform float uHasFront;
  uniform float uHasBack;
  uniform vec3 uPaper;
  uniform vec3 uLight;
  uniform float uLift;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ln = length(vNormal);
    vec3 n = ln > 1e-5 ? vNormal / ln : vec3(0.0, 0.0, 1.0);
    vec4 c;
    if (gl_FrontFacing) {
      c = uHasFront > 0.5 ? texture2D(uFront, vUv) : vec4(uPaper, 1.0);
    } else {
      n = -n;
      c = uHasBack > 0.5 ? texture2D(uBack, vec2(1.0 - vUv.x, vUv.y)) : vec4(uPaper, 1.0);
    }
    if (c.a < 0.5) discard;
    vec3 L = normalize(uLight);
    float ndl = max(dot(n, L), 0.0);
    float shade = 0.58 + 0.42 * ndl / L.z;            // == 1.0 when lying flat
    vec3 V = normalize(-vViewPos);
    vec3 Hh = normalize(L + V);
    float spec = pow(max(dot(n, Hh), 0.0), 36.0) * 0.10 * uLift;
    float edge = smoothstep(0.0, 0.08, vUv.x);       // a touch of fold darkening near the spine
    shade *= mix(1.0 - 0.18 * uLift, 1.0, edge);
    gl_FragColor = vec4(c.rgb * min(shade, 1.08) + spec, 1.0);
    #include <colorspace_fragment>
  }
`;

const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
const easePage = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(p, 0.92));

export class FlipEngine {
  renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 50000);
  private book = new THREE.Group(); // at stage centre, tilted like the CSS stage
  private spine = new THREE.Group(); // follows the CSS open/close slide
  private light = new THREE.DirectionalLight(0xffffff, 1);
  private shadowPlane: THREE.Mesh;
  private leaves = new Map<number, Leaf>();
  private layout: Layout | null = null;
  private raf = 0;
  private last = 0;
  private tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  private paper = new THREE.Color("#fbf6ec");
  private stageEl: HTMLElement | null = null;
  private moverEl: HTMLElement | null = null;
  private sceneEl: HTMLElement | null = null;
  ok = true;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene.add(this.book);
    this.book.add(this.spine);

    this.light.castShadow = true;
    this.light.shadow.mapSize.set(2048, 2048);
    this.light.shadow.bias = -0.0004;
    this.light.shadow.radius = 6;
    this.spine.add(this.light);
    this.spine.add(this.light.target);

    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShadowMaterial({ opacity: 0.26, depthWrite: false, transparent: true }),
    );
    this.shadowPlane.receiveShadow = true;
    this.spine.add(this.shadowPlane);
  }

  attach(els: { stage: HTMLElement; mover: HTMLElement; scene: HTMLElement }) {
    this.stageEl = els.stage;
    this.moverEl = els.mover;
    this.sceneEl = els.scene;
  }

  get maxAnisotropy() {
    return this.renderer.capabilities.getMaxAnisotropy();
  }

  setLayout(l: Layout) {
    this.layout = l;
    const d = l.W * 4;
    this.renderer.setSize(l.vw, l.vh, false);
    this.camera.fov = (2 * Math.atan(l.vh / 2 / d) * 180) / Math.PI;
    this.camera.aspect = l.vw / l.vh;
    this.camera.position.set(0, 0, d);
    this.camera.near = d * 0.05;
    this.camera.far = d * 4;
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    if (this.sceneEl) this.sceneEl.style.perspective = `${d}px`;

    this.book.position.set(l.cx - l.vw / 2, l.vh / 2 - l.cy, 0);

    this.shadowPlane.scale.set(l.W * 3, l.H * 1.6, 1);
    this.light.position.set(-l.W * 0.45, l.H * 0.55, l.W * 2.4);
    this.light.target.position.set(0, 0, 0);
    const cam = this.light.shadow.camera;
    cam.left = -l.W * 1.8;
    cam.right = l.W * 1.8;
    cam.top = l.H;
    cam.bottom = -l.H;
    cam.near = 1;
    cam.far = l.W * 6;
    cam.updateProjectionMatrix();

    // rebuild geometry for the new size
    this.leaves.forEach((lf) => {
      lf.mesh.geometry.dispose();
      const { geo, base } = this.makeGeometry();
      lf.mesh.geometry = geo;
      lf.base = base;
    });
    this.kick();
  }

  /** mouse-follow tilt in degrees; applied to the CSS stage and the 3D book in the same frame */
  setTilt(x: number, y: number) {
    this.tilt.tx = x;
    this.tilt.ty = y;
    this.kick();
  }

  private makeGeometry() {
    const l = this.layout!;
    const geo = new THREE.PlaneGeometry(l.W, l.H, SEG_X, SEG_Y);
    const pos = geo.attributes.position;
    const base = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      base[i * 2] = pos.getX(i) + l.W / 2; // distance from spine
      base[i * 2 + 1] = pos.getY(i);
    }
    (geo.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    return { geo, base };
  }

  has(leaf: number) {
    return this.leaves.has(leaf);
  }
  busy() {
    return this.leaves.size > 0;
  }

  begin(leaf: number, opts: { t: number; stiff?: boolean; front: THREE.Texture | null; back: THREE.Texture | null }) {
    if (!this.layout) return;
    this.remove(leaf);
    const { geo, base } = this.makeGeometry();
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      side: THREE.DoubleSide,
      uniforms: {
        uFront: { value: opts.front },
        uBack: { value: opts.back },
        uHasFront: { value: opts.front ? 1 : 0 },
        uHasBack: { value: opts.back ? 1 : 0 },
        uPaper: { value: this.paper },
        uLight: { value: new THREE.Vector3(-0.32, 0.42, 1) },
        uLift: { value: 0 },
      },
    });
    mat.shadowSide = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    this.spine.add(mesh);
    const lf: Leaf = {
      leaf,
      mesh,
      base,
      t: opts.t,
      mode: "manual",
      stiff: !!opts.stiff,
      from: opts.t,
      to: opts.t,
      start: 0,
      delay: 0,
      dur: 1,
      ease: easeInOut,
      landed: false,
      target: opts.t,
      grabY: 0.25,
      dir: opts.t < 0.5 ? 1 : -1,
      curl: 0,
      twist: 0,
    };
    this.leaves.set(leaf, lf);
    this.shape(lf);
    this.renderNow();
  }

  setTextures(leaf: number, front?: THREE.Texture | null, back?: THREE.Texture | null) {
    const lf = this.leaves.get(leaf);
    if (!lf) return;
    const u = lf.mesh.material.uniforms;
    if (front) {
      u.uFront.value = front;
      u.uHasFront.value = 1;
    }
    if (back) {
      u.uBack.value = back;
      u.uHasBack.value = 1;
    }
    this.kick();
  }

  /** follow the pointer (or hover-peek) */
  manual(leaf: number, target: number, grabY: number) {
    const lf = this.leaves.get(leaf);
    if (!lf) return;
    lf.mode = "manual";
    lf.landed = false;
    lf.target = Math.min(1, Math.max(0, target));
    lf.grabY = grabY;
    this.kick();
  }

  animate(leaf: number, to: number, o: { delay?: number; dur?: number; release?: boolean; onDone?: () => void }) {
    const lf = this.leaves.get(leaf);
    if (!lf) return;
    lf.mode = "auto";
    lf.from = lf.t;
    lf.to = to;
    lf.dir = to > lf.t ? 1 : -1;
    lf.start = performance.now();
    lf.delay = o.delay ?? 0;
    const dist = Math.abs(to - lf.t);
    lf.dur = o.dur ?? (o.release ? 260 + 650 * dist : (lf.stiff ? 1250 : 1050) * Math.max(0.35, dist));
    lf.ease = o.release ? easeOut : lf.stiff ? easeInOut : easePage;
    lf.onDone = o.onDone;
    lf.landed = false;
    this.kick();
  }

  remove(leaf: number) {
    const lf = this.leaves.get(leaf);
    if (!lf) return;
    this.spine.remove(lf.mesh);
    lf.mesh.geometry.dispose();
    lf.mesh.material.dispose();
    this.leaves.delete(leaf);
    this.kick();
  }

  clear() {
    [...this.leaves.keys()].forEach((k) => this.remove(k));
    this.renderNow();
  }

  kick() {
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    let active = false;

    // tilt (smoothed) — written to CSS and to the 3D group together
    const k = 1 - Math.exp(-dt * 7);
    this.tilt.x += (this.tilt.tx - this.tilt.x) * k;
    this.tilt.y += (this.tilt.ty - this.tilt.y) * k;
    if (Math.abs(this.tilt.tx - this.tilt.x) > 0.01 || Math.abs(this.tilt.ty - this.tilt.y) > 0.01) active = true;
    if (this.stageEl) this.stageEl.style.transform = `rotateX(${this.tilt.x.toFixed(3)}deg) rotateY(${this.tilt.y.toFixed(3)}deg)`;
    this.book.rotation.set((-this.tilt.x * Math.PI) / 180, (this.tilt.y * Math.PI) / 180, 0, "XYZ");

    // follow the CSS open/close slide of the book
    if (this.moverEl) {
      const tr = getComputedStyle(this.moverEl).transform;
      let x = 0;
      try {
        x = tr && tr !== "none" ? new DOMMatrixReadOnly(tr).m41 : 0;
      } catch {}
      if (Math.abs(this.spine.position.x - x) > 0.01) {
        this.spine.position.x = x;
        if (this.leaves.size) active = true;
      }
    }

    const doneCbs: (() => void)[] = [];
    this.leaves.forEach((lf) => {
      const sm = 1 - Math.exp(-dt * 9);
      let pAuto = 1;
      if (lf.mode === "auto" && !lf.landed) {
        const el = now - lf.start - lf.delay;
        pAuto = Math.min(1, Math.max(0, el / lf.dur));
        lf.t = lf.from + (lf.to - lf.from) * lf.ease(pAuto);
        if (pAuto >= 1) {
          lf.t = lf.to;
          lf.landed = true;
          if (lf.onDone) doneCbs.push(lf.onDone);
        } else active = true;
      } else if (lf.mode === "manual") {
        const d = lf.target - lf.t;
        lf.dir = d > 0.0005 ? 1 : d < -0.0005 ? -1 : lf.dir;
        lf.t += d * (1 - Math.exp(-dt * 16));
        active = true;
      }

      // shape targets
      const lift = Math.sin(Math.PI * lf.t);
      const K = lf.stiff ? 0.12 : 1.15;
      let curlT: number;
      let twistT: number;
      if (lf.mode === "manual") {
        curlT = lf.dir * K * 0.85 * lift;
        twistT = lf.stiff ? 0 : lf.dir * 1.1 * (0.5 - lf.grabY);
      } else {
        const p = Math.abs(lf.to - lf.from) > 0 ? Math.abs(lf.t - lf.from) / Math.abs(lf.to - lf.from) : 1;
        curlT = lf.dir * K * lift * (1 - 1.65 * p);
        twistT = lf.stiff ? 0 : lf.dir * 0.4 * (1 - p * 0.6);
      }
      if (lf.landed) {
        curlT = 0;
        twistT = 0;
      }
      lf.curl += (curlT - lf.curl) * sm;
      lf.twist += (twistT - lf.twist) * sm;
      if (lf.landed && (Math.abs(lf.curl) > 0.002 || Math.abs(lf.twist) > 0.002)) active = true;
      if (lf.landed && lift < 0.001) {
        lf.curl = 0;
        lf.twist = 0;
      }
      this.shape(lf);
    });

    this.renderer.render(this.scene, this.camera);
    doneCbs.forEach((f) => f());
    if (active) this.kick();
  };

  private shape(lf: Leaf) {
    const l = this.layout!;
    const pos = lf.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const lift = Math.sin(Math.PI * lf.t);
    const c = lf.curl / l.W; // bend per px
    const order = lf.t > 0.5 ? lf.leaf : 1000 - lf.leaf;
    const zLift = 0.6 + order * 0.002 + lift * 2;
    for (let i = 0; i < pos.count; i++) {
      const s = lf.base[i * 2];
      const y = lf.base[i * 2 + 1];
      const yN = y / l.H + 0.5;
      let a = Math.PI * lf.t + lf.twist * (0.5 - yN) * lift;
      a = Math.min(Math.PI, Math.max(0, a));
      let x: number;
      let z: number;
      if (Math.abs(c) < 1e-6) {
        x = s * Math.cos(a);
        z = s * Math.sin(a);
      } else {
        // integrate a circular arc that starts at angle a and bends by c per px
        let tip = a + c * s;
        if (tip > Math.PI) tip = Math.PI;
        if (tip < 0) tip = 0;
        const cc = s > 0 ? (tip - a) / s : c;
        if (Math.abs(cc) < 1e-6) {
          x = s * Math.cos(a);
          z = s * Math.sin(a);
        } else {
          x = (Math.sin(a + cc * s) - Math.sin(a)) / cc;
          z = (Math.cos(a) - Math.cos(a + cc * s)) / cc;
        }
      }
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z + zLift;
    }
    pos.needsUpdate = true;
    lf.mesh.geometry.computeVertexNormals();
    lf.mesh.material.uniforms.uLift.value = lift;
  }

  renderNow() {
    if (this.layout) this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.clear();
    this.renderer.dispose();
  }
}
