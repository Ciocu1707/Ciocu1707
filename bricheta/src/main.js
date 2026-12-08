// Bricheta — How It's Built · Exploded Teardown (Lemo-Opuscar). render(t) draws one frame; everything is a function of t.
// World: millimetres, Y up, base of the lighter at y = 0, broad face towards +z. The lighter is a schematic MODEL (FACTS.md):
// no dimension of it is claimed on screen; only the sourced facts are (butane boils at −1…1 °C, sparks up to 3,315 °C).
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, ss, eo, track, mulberry, vnoise } from '/core/lib.js';
import { DUR, T, LBL, CAM, LINE, cueTimes } from './timeline.js';

const W = innerWidth, H = innerHeight;
const Q = new URLSearchParams(location.search);
const SSAA = +(Q.get('ssaa') || 2);
const CUE = cueTimes();

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, 2, 4000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: 1.6, aoThickness: 1.6, aoScale: 1.3, aoAmt: .5 });
post.bloom.strength = .5; post.bloom.radius = .5; post.bloom.threshold = 1.4;
post.vig.uniforms.amt.value = .36; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.warm.value = .1;
{
  const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d');
  const gr = g.createRadialGradient(250, 400, 30, 270, 470, 820);
  gr.addColorStop(0, '#36383c'); gr.addColorStop(.45, '#232528'); gr.addColorStop(1, '#0d0e10');
  g.fillStyle = gr; g.fillRect(0, 0, 540, 960);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx;
}
const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
scene.environmentIntensity = .45; scene.environmentRotation = new THREE.Euler(0, 1.2, 0);
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff1e2', 1.7);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -110, right: 110, top: 190, bottom: -50, near: 20, far: 900 });
key.shadow.bias = -.0004; key.shadow.normalBias = .06; key.shadow.radius = 4;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#dfe9ff', 5, 70, 220); scene.add(rim);
const top = new THREE.RectAreaLight('#ffffff', .5, 160, 160); scene.add(top);
scene.add(new THREE.HemisphereLight('#c9d3e0', '#1a1712', .18));
const flameLight = new THREE.PointLight('#ffae5c', 0, 260, 2); scene.add(flameLight);

// ---------- materials ----------
const M = {
  body: new THREE.MeshPhysicalMaterial({ color: '#3f8f86', roughness: .18, clearcoat: .6, clearcoatRoughness: .2, transparent: true, opacity: .5, depthWrite: false }),
  liquid: new THREE.MeshPhysicalMaterial({ color: '#a9dcea', roughness: .08, transparent: true, opacity: .5, depthWrite: false, emissive: '#7fd3ff', emissiveIntensity: 0 }),
  cap: new THREE.MeshPhysicalMaterial({ color: '#2b2d31', roughness: .5, clearcoat: .15, transparent: true }),
  wick: new THREE.MeshStandardMaterial({ color: '#e6e1d4', roughness: .95 }),
  tube: new THREE.MeshStandardMaterial({ color: '#c9ccd1', roughness: .3, metalness: 1, transparent: true, opacity: .4, depthWrite: false }),
  brass: new THREE.MeshStandardMaterial({ color: '#c8a15a', roughness: .3, metalness: 1 }),
  hole: new THREE.MeshBasicMaterial({ color: '#0b0b0c' }),
  hood: new THREE.MeshStandardMaterial({ color: '#e2e5e9', roughness: .34, metalness: .85, transparent: true, side: THREE.DoubleSide }),
  striker: new THREE.MeshStandardMaterial({ color: '#b9bdc3', roughness: .3, metalness: 1 }),
  thumb: new THREE.MeshStandardMaterial({ color: '#6c7077', roughness: .4, metalness: 1 }),
  flint: new THREE.MeshStandardMaterial({ color: '#56585d', roughness: .75, metalness: .6, emissive: '#ff6b3d', emissiveIntensity: 0 }),
  spring: new THREE.MeshStandardMaterial({ color: '#d4d7db', roughness: .22, metalness: 1 }),
  lever: new THREE.MeshPhysicalMaterial({ color: '#25272b', roughness: .45, clearcoat: .2 }),
};
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const lathe = (pts, mat, seg = 48) => sh(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat));
const box = (w, h, d, mat, x, y, z) => { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); return m; };
// a rounded-rectangle prism standing on y0, w along x, d along z
function prism(w, d, r, h, y0, mat, bev = .5) {
  const s = new THREE.Shape(), x = w / 2 - r - bev, z = d / 2 - r - bev;
  s.absarc(x, z, r, 0, Math.PI / 2); s.absarc(-x, z, r, Math.PI / 2, Math.PI); s.absarc(-x, -z, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -z, r, 1.5 * Math.PI, 2 * Math.PI);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 16 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + bev, 0);
  return sh(new THREE.Mesh(g, mat));
}
// a toothed disc in the XY plane, thickness along z
function gear(n, rOut, rIn, th, mat) {
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, a1 = (i + .5) / n * Math.PI * 2;
    const p = [[rIn, a0], [rOut, a0 + .1 / n * Math.PI * 2], [rOut, a1], [rIn, a1 + .1 / n * Math.PI * 2]];
    p.forEach(([r, a], k) => (i === 0 && k === 0) ? s.moveTo(r * Math.cos(a), r * Math.sin(a)) : s.lineTo(r * Math.cos(a), r * Math.sin(a)));
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2);
  return sh(new THREE.Mesh(g, mat));
}

// ---------- the lighter (schematic model) ----------
const X_WHEEL = -7, Y_WHEEL = 67.5, X_NOZ = 6, PIV = [2, 62.8];
const lighter = new THREE.Group(); scene.add(lighter);
const G = {}; for (const k of ['body', 'hood', 'wheel', 'nozzle', 'lever', 'flint', 'spring']) { G[k] = new THREE.Group(); lighter.add(G[k]); }
// reservoir: translucent body 0..58, liquid butane inside, a wick to the valve, the flint tube; the dark cap 58..62
const bodyMesh = prism(25, 11, 4.2, 58, 0, M.body); bodyMesh.renderOrder = 3; bodyMesh.castShadow = false; G.body.add(bodyMesh);
const LIQ_TOP = 38;
const liq = prism(23.2, 9.2, 3.4, LIQ_TOP - 1, 1, M.liquid, .3); liq.renderOrder = 2; liq.castShadow = false; G.body.add(liq);
G.body.add(lathe([[0, 1.5], [.9, 1.5], [.9, 58], [0, 58]], M.wick, 16)); G.body.children.at(-1).position.x = X_NOZ;
G.body.add(prism(25, 11, 4.2, 4, 58, M.cap, .6));
{ const t = lathe([[1.6, 46], [2.2, 46], [2.2, 62.2], [1.6, 62.2], [1.6, 46]], M.tube, 32); t.position.x = X_WHEEL; t.renderOrder = 1; t.castShadow = false; G.body.add(t); }
{ const v = lathe([[0, 57], [2.3, 57], [2.3, 62.3], [1.5, 62.3], [1.5, 62.4], [0, 62.4]], M.brass, 32); v.position.x = X_NOZ; G.body.add(v); }
// hood (windshield): thin steel walls around the top
{
  const y0 = 58.3, h = 9.8, yc = y0 + h / 2;
  for (const z of [-5.7, 5.7]) G.hood.add(box(22.6, h, .35, M.hood, 0, yc, z));
  for (const x of [-11.3, 11.3]) G.hood.add(box(.35, h, 11.4, M.hood, x, yc, 0));
}
// spark wheel: a knurled steel striker between two ridged thumb discs, on an axle along z
{
  G.wheel.add(gear(36, 3.4, 3.05, 3.0, M.striker));
  for (const z of [-2.35, 2.35]) { const d = gear(22, 4.5, 4.15, 1.5, M.thumb); d.position.z = z; G.wheel.add(d); }
  const ax = lathe([[0, -4.4], [.7, -4.4], [.7, 4.4], [0, 4.4]], M.striker, 16); ax.rotation.x = Math.PI / 2; G.wheel.add(ax);
}
// nozzle (burner): collar + stem that the lever lifts; a dark hole on top
{
  G.nozzle.add(lathe([[0, 63.2], [2.0, 63.2], [2.0, 64.2], [1.3, 64.3], [1.3, 69.0], [1.0, 69.3], [0, 69.3]], M.brass, 32));
  const hl = new THREE.Mesh(new THREE.CircleGeometry(.5, 16), M.hole); hl.rotation.x = -Math.PI / 2; hl.position.y = 69.32; G.nozzle.add(hl);
  G.nozzle.position.x = X_NOZ;
}
// lever (fork): pivots at PIV; the thumb pad is next to the wheel, the fork sits under the nozzle collar
{
  const L = new THREE.Group(); L.position.set(PIV[0], PIV[1], 0); G.lever.add(L); G.lever.userData.pivot = L;
  L.add(box(7, 2, 6, M.lever, -1.5, .5, 0));
  for (const z of [-2.3, 2.3]) L.add(box(6, .9, 1.4, M.lever, 4.8, -.05, z));
  for (let i = 0; i < 4; i++) L.add(box(.5, .5, 5.6, M.lever, -4.4 + i * 1.0, 1.7, 0));
}
// flint (ferrocerium rod) and its spring, below the wheel
const FL_LEN = 5.5, FL_TOP = Y_WHEEL - 3.4;
G.flint.add(lathe([[0, -FL_LEN], [1.2, -FL_LEN], [1.2, -.25], [1.0, 0], [0, 0]], M.flint, 24)); G.flint.position.x = X_WHEEL;
const SP_BASE = 47, SP_FREE = 16;
function springGeo(len) {
  const turns = 10, R = 1.0, pts = [];
  for (let i = 0; i <= turns * 32; i++) { const a = i / 32 * Math.PI * 2, u = i / (turns * 32); pts.push(new THREE.Vector3(R * Math.cos(a), u * len, R * Math.sin(a))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 32, .17, 6, false);
}
const springMesh = sh(new THREE.Mesh(springGeo(11), M.spring)); G.spring.add(springMesh); G.spring.position.x = X_WHEEL;
let springLen = 11;
const setSpring = len => { if (Math.abs(len - springLen) < .01) return; springMesh.geometry.dispose(); springMesh.geometry = springGeo(len); springLen = len; };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ color: '#000', opacity: .3 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -20; floor.receiveShadow = true; scene.add(floor);

// ---------- fire: flame, sparks, gas ----------
const flameMat = (core) => new THREE.ShaderMaterial({
  uniforms: { uI: { value: 0 }, uCore: { value: core ? 1 : 0 } },
  vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
    void main(){ vY = position.y; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uI; uniform float uCore; varying float vY; varying vec3 vN; varying vec3 vV;
    void main(){
      float f = abs(dot(normalize(vN), normalize(vV)));
      float a = pow(f, 1.6) * smoothstep(0., .06, vY) * (1. - smoothstep(.55, 1., vY));
      vec3 blue = vec3(.22, .42, 1.) * 1.6, orange = vec3(1., .5, .14) * 3.4, white = vec3(1., .86, .6) * 4.;
      vec3 c = mix(blue, orange, smoothstep(.1, .32, vY));
      c = mix(c, white, pow(f, 5.) * smoothstep(.15, .3, vY) * (1. - smoothstep(.45, .75, vY)));
      if (uCore > .5) { c = blue * 1.4; a = pow(f, 2.) * (1. - smoothstep(.4, 1., vY)); }
      gl_FragColor = vec4(c * a * uI, 1.);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const flame = new THREE.Group(); lighter.add(flame);
{
  const prof = (h, r) => { const p = []; for (let i = 0; i <= 24; i++) { const u = i / 24; p.push(new THREE.Vector2(r * Math.sin(Math.PI * Math.pow(u, .62)) * (1 - .25 * u), u)); } return p; };
  const outer = new THREE.Mesh(new THREE.LatheGeometry(prof(1, 1), 40), flameMat(false)); outer.scale.set(4.2, 26, 4.2); flame.add(outer);
  const core = new THREE.Mesh(new THREE.LatheGeometry(prof(1, 1), 32), flameMat(true)); core.scale.set(1.5, 6.5, 1.5); flame.add(core);
  outer.renderOrder = core.renderOrder = 10;
}
const ptsMat = (hot) => new THREE.ShaderMaterial({
  uniforms: { uScale: { value: H / (2 * Math.tan(12 * Math.PI / 180)) } },
  vertexShader: `attribute float aS; attribute vec3 aC; varying vec3 vC;
    void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = max(aS * ${(H * SSAA).toFixed(1)} / (2. * 0.2126 * -mv.z), 0.); vC = aC; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vC; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.; float a = ${hot ? 'pow(max(1. - r, 0.), 1.6)' : 'max(1. - r, 0.) * .6'}; if (a <= 0.) discard; gl_FragColor = vec4(vC * a, 1.); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
function points(n, hot) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, ptsMat(hot)); p.frustumCulled = false; p.renderOrder = 11; scene.add(p); return p;
}
// sparks: bursts in simulated time; [real start, real end, rate (sim s per real s), particles per sim second]
const BURSTS = [[T.strike0, T.strike0 + .24, 1, 520, 1], [T.slowRoll + .1, T.slowEnd - .2, .1, 520, 2], [T.strike1, T.strike1 + .24, 1, 520, 3]];
const SPK = [];
for (const [a, b, rate, dens, seed] of BURSTS) {
  const R = mulberry(seed * 977), span = (b - a) * rate, n = Math.round(span * dens);
  for (let i = 0; i < n; i++) {
    const ang = (12 + 62 * R()) * Math.PI / 180, sp = 70 + 200 * R() ** 1.5, vz = (R() - .5) * 90;
    SPK.push({ a, b, rate, born: R() * span, life: .16 + .34 * R(), v: [sp * Math.cos(ang), sp * Math.sin(ang), vz], s: .35 + .5 * R(), hue: R() });
  }
}
const TRAIL = 4, sparkPts = points(SPK.length * TRAIL, true);
const EMIT = [X_WHEEL + 1.6, FL_TOP + .4, 0];
function sparkPos(p, age, out) {   // drag k, gravity g (mm/s²): x = v (1-e^{-kt})/k
  const k = 7, e = (1 - Math.exp(-k * age)) / k;
  out[0] = EMIT[0] + p.v[0] * e; out[2] = EMIT[2] + p.v[2] * e;
  out[1] = EMIT[1] + p.v[1] * e - 900 * (age - e) / k;
}
function updateSparks(t) {
  const P = sparkPts.geometry.attributes.position.array, S = sparkPts.geometry.attributes.aS.array, C = sparkPts.geometry.attributes.aC.array, o = [0, 0, 0];
  SPK.forEach((p, i) => {
    const sim = (t - p.a) * p.rate, age = sim - p.born;
    for (let j = 0; j < TRAIL; j++) {
      const q = (i * TRAIL + j), aj = age - j * .006;
      if (t < p.a || aj < 0 || aj > p.life) { S[q] = 0; continue; }
      sparkPos(p, aj, o); P.set(o, q * 3);
      const u = aj / p.life, br = (1 - u) ** 1.3 * (1 - j / TRAIL) * 3.2;
      C[q * 3] = br * 1.0; C[q * 3 + 1] = br * (.85 - .55 * u - .1 * p.hue); C[q * 3 + 2] = br * Math.max(0, .55 - u) * .6;
      S[q] = p.s * (1 - .4 * j / TRAIL) * (1 - .4 * u);
    }
  });
  for (const k of ['position', 'aS', 'aC']) sparkPts.geometry.attributes[k].needsUpdate = true;
}
// gas: a faint pale stream from the nozzle while the valve is open (a diagram aid; butane itself is invisible)
const NG = 220, gasPts = points(NG, false), GR = mulberry(41), GAS = Array.from({ length: NG }, () => ({ ph: GR(), sp: 26 + 22 * GR(), dx: (GR() - .5) * 2, dz: (GR() - .5) * 2, s: .3 + .35 * GR() }));
function updateGas(t, amt, top) {
  const P = gasPts.geometry.attributes.position.array, S = gasPts.geometry.attributes.aS.array, C = gasPts.geometry.attributes.aC.array, life = .9;
  GAS.forEach((p, i) => {
    const age = ((t / life + p.ph) % 1) * life, u = age / life, y = age * p.sp;
    P[i * 3] = X_NOZ + p.dx * (.6 + y * .22); P[i * 3 + 1] = top + y; P[i * 3 + 2] = p.dz * (.6 + y * .22);
    const a = amt * Math.sin(Math.PI * u) * .4; C[i * 3] = .7 * a; C[i * 3 + 1] = .82 * a; C[i * 3 + 2] = 1.0 * a; S[i] = p.s * (1 + u * 2.2);
  });
  for (const k of ['position', 'aS', 'aC']) gasPts.geometry.attributes[k].needsUpdate = true;
}

// ---------- motion ----------
// exploded offsets (mm, along y; the hood also leans back), staggered
const OFF = { hood: 46, wheel: 28, nozzle: 20, lever: 12, flint: 10, spring: 5 };
const ORDER = ['hood', 'wheel', 'nozzle', 'lever', 'flint', 'spring'];
const spreadTrack = d => track([[0, [0]], [T.explode + d, [0]], [T.explode + d + .8, [1]], [T.collapse + d * .5, [1]], [T.collapse + .7 + d * .5, [0]], [DUR, [0]]]);
const SP = {}; ORDER.forEach((k, i) => SP[k] = spreadTrack(i * .12));
// shells: hood and body opacity (ghosts inside the mechanism)
const shell = track([[0, [1, 1]], [T.tank, [1, 1]], [T.tank + .6, [1, .55]], [T.collapse, [1, .55]], [T.collapse + .7, [.12, .3]], [T.shellsIn - .5, [.12, .3]], [T.shellsIn, [1, 1]], [DUR, [1, 1]]]);
// wheel angle (°): a fast strike, an idle turn while apart, the slow roll, the second strike
const wheelA = track([[0, [0]], [T.strike0, [0]], [T.strike0 + .28, [210]], [T.explode + .5, [210]], [T.collapse, [260]], [T.slowRoll, [260]], [T.slowEnd, [330]], [T.strike1, [330]], [T.strike1 + .28, [540]], [DUR, [540]]]);
// lever angle (°): pressed with the strike, released, pressed again for the gas
const leverA = track([[0, [0]], [T.press0 - .05, [0]], [T.press0 + .08, [15]], [T.release0, [15]], [T.release0 + .15, [0]], [T.press, [0]], [T.press + .35, [15]], [DUR, [15]]]);
// the flint gap: after the collapse the flint sits a hair low, then the spring pushes it into the wheel
const gapT = t => 1.3 * seg(t, T.collapse + .3, T.collapse + .7) * (1 - eo(seg(t, T.pushArrow, T.pushArrow + .35)));
const flameEnv = t => {
  const on0 = eo(seg(t, T.ignite0, T.ignite0 + .16)) * (1 - seg(t, T.release0 + .02, T.release0 + .16));
  const on1 = eo(seg(t, T.ignite1, T.ignite1 + .2));
  return Math.max(on0, on1);
};
const floatAmt = t => clamp(seg(t, T.explode + 1.0, T.explode + 1.8) * (1 - seg(t, T.collapse - .6, T.collapse)));
const fl = (ph, t) => .8 * Math.sin(t * 2.1 + ph) * floatAmt(t);

const state = {};
function pose(t) {
  const s = {}; for (const k of ORDER) s[k] = SP[k](t)[0];
  const [ho, bo] = shell(t);
  M.hood.opacity = ho; M.hood.depthWrite = ho > .9; G.hood.traverse(m => m.isMesh && (m.castShadow = ho > .5));
  M.body.opacity = .5 * bo; M.cap.opacity = clamp(bo * 1.6); M.cap.depthWrite = bo > .9; M.liquid.opacity = .35 + .3 * (1 - Math.abs(bo - .55) / .45);
  M.liquid.emissiveIntensity = .5 * Math.sin(Math.PI * seg(t, LBL.butane[0] - .2, LBL.butane[1])) ** 2;
  G.hood.position.set(0, OFF.hood * s.hood + fl(0, t), -8 * s.hood);
  G.wheel.position.set(X_WHEEL, Y_WHEEL + OFF.wheel * s.wheel + fl(1.1, t), 0); G.wheel.rotation.z = (wheelA(t)[0] + 14 * t * floatAmt(t)) * Math.PI / 180;
  const la = leverA(t)[0] * Math.PI / 180, lift = 4.5 * Math.sin(la);
  G.lever.position.set(0, OFF.lever * s.lever + fl(2.2, t), 0); G.lever.userData.pivot.rotation.z = la;
  G.nozzle.position.set(X_NOZ, OFF.nozzle * s.nozzle + lift + fl(3.1, t), 0);
  const gap = gapT(t), flintTop = FL_TOP - gap + OFF.flint * s.flint + fl(4.0, t);
  G.flint.position.set(X_WHEEL, flintTop, 0);
  const seated = FL_TOP - gap - FL_LEN - SP_BASE;
  setSpring(seated + (SP_FREE - seated) * s.spring);
  G.spring.position.set(X_WHEEL, SP_BASE + OFF.spring * s.spring + fl(4.8, t), 0);
  M.flint.emissiveIntensity = .9 * Math.sin(Math.PI * seg(t, T.renamed - .2, T.renamed + 1.2)) ** 2;
  // fire
  const fe = flameEnv(t), noz = 69.3 + lift + OFF.nozzle * s.nozzle;
  const fk = 1 + .07 * (vnoise(t * 9) - .5) * 2 + .04 * Math.sin(t * 23.7);
  flame.position.set(X_NOZ + .3 * (vnoise(t * 3 + 7) - .5), noz + .2, 0); flame.visible = fe > .002;
  flame.scale.set((.75 + .25 * fe) * (1 + .03 * Math.sin(t * 17)), fe * fk, .75 + .25 * fe);
  flame.rotation.z = .05 * (vnoise(t * 2.3) - .5);
  flame.children.forEach(m => m.material.uniforms.uI.value = fe);
  flameLight.position.set(X_NOZ, noz + 9, 4); flameLight.intensity = 420 * fe * fk;
  updateSparks(t);
  const gas = (leverA(t)[0] / 15) * (1 - eo(seg(t, T.ignite1, T.ignite1 + .3))) * clamp(seg(t, T.gasOn - .4, T.gasOn + .3));
  gasPts.visible = gas > .002; if (gasPts.visible) updateGas(t, gas, noz);
  Object.assign(state, s, { ho, bo, la, lift, noz, flintTop, fe, gas });
}

// ---------- camera ----------
const camTrack = track(CAM.map(([t, az, el, d, tg, f, s]) => {
  const A = az * Math.PI / 180, E = el * Math.PI / 180;
  return [t, [tg[0] + d * Math.cos(E) * Math.sin(A), tg[1] + d * Math.sin(E), tg[2] + d * Math.cos(E) * Math.cos(A), tg[0], tg[1], tg[2], f, s]];
}));
function setCamera(t) {
  const [ex, ey, ez, tx, ty, tz, fov, shift] = camTrack(t);
  camera.position.set(ex, ey, ez); camera.fov = fov; camera.lookAt(tx, ty, tz);
  camera.setViewOffset(W, H, shift, 0, W, H); camera.updateProjectionMatrix();
  const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
  post.dof.focus = dist; post.dof.aper = 700; post.dof.maxCoc = 10;
  const A = Math.atan2(ex - tx, ez - tz), la = A - .9;
  key.position.set(-260 * Math.cos(la), 360, 260 * Math.sin(la) + 120); key.target.position.set(0, 50, 0);
  rim.position.set(200 * Math.sin(A + 2.7), 100, 200 * Math.cos(A + 2.7)); rim.lookAt(0, 60, 0);
  top.position.set(0, 320, 0); top.lookAt(0, 50, 0);
}

// ---------- overlay ----------
const cv = document.getElementById('ov'); cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px';
const g = cv.getContext('2d');
const SANS = '"Inter", sans-serif', MONO = '"JBMono", monospace';
const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', ACC = '#ff6b3d', LINE_C = 'rgba(241,239,233,.75)';
let texts = [];
const v3 = new THREE.Vector3();
const proj = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
const fade = (t, a, d = .3) => ss(seg(t, a, a + d));
function label(t, o) {
  const { t0, t1, a, lx, idx, name, spec, id, align = 'left', strike = 0 } = o; const ly = clamp(o.ly, 170, H - 700);
  const dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .18, .32), out = 1 - fade(t, t1 - .3, .3);
  if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dir = align === 'left' ? 1 : -1, ex = lx - dir * 30;
  g.globalAlpha = out; g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 4, 0, 7); g.fill();
  g.strokeStyle = 'rgba(241,239,233,.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay, 4 + 7 * dl, 0, 7); g.stroke();
  const s1 = Math.hypot(ex - ax, ly - ay), s2 = Math.abs(lx - dir * 12 - ex), len = (s1 + s2) * dl;
  g.strokeStyle = LINE_C; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ax, ay);
  if (len <= s1) g.lineTo(ax + (ex - ax) * len / s1, ay + (ly - ay) * len / s1); else { g.lineTo(ex, ly); g.lineTo(ex + dir * (len - s1), ly); }
  g.stroke();
  if (tx <= 0) return;
  g.globalAlpha = out * tx; const dx = (1 - tx) * 10 * dir; g.textAlign = align;
  const nx = align === 'left' ? lx + (idx ? 40 : 0) : lx;
  if (idx) { g.fillStyle = ACC; g.font = `500 20px ${MONO}`; g.fillText(idx, lx + dx, ly - 7); }
  g.fillStyle = strike > 0 ? `rgba(241,239,233,${1 - .45 * strike})` : INK; g.font = `500 36px ${SANS}`; g.fillText(name, nx + dx, ly + 5);
  let w = g.measureText(name).width;
  if (strike > 0) { g.strokeStyle = ACC; g.lineWidth = 3.5; g.beginPath(); g.moveTo(nx + dx - 4, ly - 7); g.lineTo(nx + dx - 4 + (w + 8) * strike, ly - 7); g.stroke(); }
  if (spec) { g.fillStyle = DIM; g.font = `400 21px ${MONO}`; g.fillText(spec, nx + dx, ly + 36); w = Math.max(w, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) { const x0 = align === 'left' ? lx : lx - w - 4, x1 = align === 'left' ? nx + w + 4 : lx; texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 32, x1: Math.min(W, x1), y1: ly + (spec ? 44 : 14) }); }
}
function arrow(t, t0, t1, A, B) {   // a 3D arrow drawn on the overlay, grows in
  const k = eo(seg(t, t0, t0 + .45)), out = 1 - fade(t, t1 - .3, .3); if (k <= 0 || out <= 0) return;
  const a = proj(...A), b = proj(...B), e = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], an = Math.atan2(e[1] - a[1], e[0] - a[0]);
  g.globalAlpha = out; g.strokeStyle = ACC; g.fillStyle = ACC; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.stroke();
  g.beginPath(); g.moveTo(e[0] + 8 * Math.cos(an), e[1] + 8 * Math.sin(an)); g.lineTo(e[0] + 22 * Math.cos(an + 2.5), e[1] + 22 * Math.sin(an + 2.5)); g.lineTo(e[0] + 22 * Math.cos(an - 2.5), e[1] + 22 * Math.sin(an - 2.5)); g.fill();
  g.lineCap = 'butt';
}
function wrap(text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const s = cur ? cur + ' ' + w : w; if (g.measureText(s).width > maxW && cur) { lines.push(cur); cur = w; } else cur = s; }
  lines.push(cur); return lines;
}
const SUBFONT = `600 46px ${SANS}`, LX = 600;   // label column clear of the Shorts buttons on the right
function drawOverlay(t) {
  texts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const S = state;
  // 1 · the parts, right-hand column
  if (t > LBL.column[0] - .05 && t < LBL.column[1] + .1) {
    const items = [
      { id: 'hood', name: 'Apărătoare', spec: 'tablă de oțel', a: [11.3, 63 + OFF.hood * S.hood, -8 * S.hood] },
      { id: 'wheel', name: 'Rotiță', a: [X_WHEEL + 3.6, Y_WHEEL + OFF.wheel * S.wheel, 2.5] },
      { id: 'nozzle', name: 'Duză', a: [X_NOZ + 1.3, 67 + OFF.nozzle * S.nozzle, 0] },
      { id: 'lever', name: 'Pârghie', a: [9.5, PIV[1] + OFF.lever * S.lever, 0] },
      { id: 'flint', name: 'Cremene', a: [X_WHEEL + 1.2, S.flintTop - 2.5, 0] },
      { id: 'spring', name: 'Arc', a: [X_WHEEL + 1.0, SP_BASE + OFF.spring * S.spring + springLen / 2, 0] },
      { id: 'body', name: 'Rezervor', spec: 'butan', a: [12.4, 26, 0] },
    ];
    items.forEach(o => o.p = proj(...o.a)); items.sort((a, b) => a.p[1] - b.p[1]);
    const pts = items.map(o => o.p), ys = pts.map(p => p[1]);
    for (let it = 0; it < 8; it++) for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] < 92) { const m = (ys[i] + ys[i - 1]) / 2; ys[i - 1] = m - 46; ys[i] = m + 46; }
    items.forEach((o, i) => (pts[i][1] > 40 && pts[i][1] < H - 640) && label(t, { id: o.id, t0: LBL.column[0] + i * .16, t1: LBL.column[1], a: pts[i], lx: LX, ly: ys[i], idx: String(i + 1).padStart(2, '0'), name: o.name, spec: o.spec }));
  }
  // 2 · the reservoir
  if (t > LBL.butane[0] - .05 && t < LBL.butane[1] + .1) {
    const a = proj(8, 20, 4.6);
    label(t, { id: 'butane', t0: LBL.butane[0], t1: LBL.butane[1], a, lx: LX, ly: a[1] - 40, name: 'Butan lichid', spec: 'sub presiune' });
    const b = proj(6, LIQ_TOP, 4.6);
    label(t, { id: 'boil', t0: LBL.boil[0], t1: LBL.boil[1], a: b, lx: LX, ly: b[1] - 170, name: 'Fierbe la −1…1 °C', spec: 'la presiunea aerului' });
  }
  // 3 · spring → flint → wheel
  if (t > LBL.spring[0] - .05 && t < LBL.flint[1] + .1) {
    const sp = proj(X_WHEEL + 1.0, SP_BASE + springLen * .45, 0), fp = proj(X_WHEEL + 1.2, S.flintTop - 2.2, 0), wp = proj(X_WHEEL + 2.6, Y_WHEEL + 2.4, 2);
    label(t, { id: 'wheel2', t0: LBL.wheel[0], t1: LBL.wheel[1], a: wp, lx: LX, ly: wp[1] - 60, name: 'Rotiță de oțel', spec: 'zimțată' });
    label(t, { id: 'flint2', t0: LBL.flint[0], t1: LBL.flint[1], a: fp, lx: LX, ly: fp[1] + 40, name: 'Cremene', strike: eo(seg(t, T.strike, T.strike + .4)) });
    label(t, { id: 'spring2', t0: LBL.spring[0], t1: LBL.spring[1], a: sp, lx: LX, ly: sp[1] + 130, name: 'Arc' });
    arrow(t, T.pushArrow - .15, LBL.spring[1], [X_WHEEL - 3.6, SP_BASE + 2, 0], [X_WHEEL - 3.6, FL_TOP - 1, 0]);
  }
  if (t > LBL.ferro[0] - .05 && t < LBL.ferro[1] + .1) {
    const fp = proj(X_WHEEL + 1.2, S.flintTop - 3.2, 0);
    label(t, { id: 'ferro', t0: LBL.ferro[0], t1: LBL.ferro[1], a: fp, lx: LX, ly: fp[1] + 170, name: 'Ferroceriu', spec: 'aliaj de ceriu și fier' });
  }
  // 4 · sparks
  if (t > LBL.sparks[0] - .05 && t < LBL.sparks[1] + .1) {
    const a = proj(EMIT[0] + 9, EMIT[1] + 6, 0);
    label(t, { id: 'sparks', t0: LBL.sparks[0], t1: LBL.sparks[1], a, lx: LX, ly: a[1] - 220, name: 'Scântei', spec: 'până la 3.315 °C' });
  }
  // 5 · lever, valve, nozzle
  if (t > LBL.lever[0] - .05 && t < LBL.lever[1] + .1) {
    const lp = proj(-1, PIV[1] + 1.6, 3), vp = proj(X_NOZ + 2.3, 60.5, 0), np = proj(X_NOZ + 1.1, S.noz - .8, 0);
    label(t, { id: 'lever2', t0: LBL.lever[0], t1: LBL.lever[1], a: lp, lx: LX, ly: lp[1] - 70, name: 'Pârghie', spec: 'apăsată' });
    label(t, { id: 'valve', t0: LBL.valve[0], t1: LBL.valve[1], a: vp, lx: LX, ly: vp[1] + 90, name: 'Supapă', spec: 'deschisă' });
    label(t, { id: 'nozzle2', t0: LBL.nozzle[0], t1: LBL.nozzle[1], a: np, lx: LX, ly: np[1] - 140, name: 'Duză', spec: 'iese gazul' });
  }
  if (t > LBL.flame[0] - .05 && t < LBL.flame[1] + .1) {
    const a = proj(X_NOZ + 2.5, S.noz + 12, 0);
    label(t, { id: 'flame', t0: LBL.flame[0], t1: LBL.flame[1], a, lx: LX, ly: a[1] - 60, name: 'Flacără' });
  }
  // 6 · model note and title
  if (t > LBL.model[0] && t < LBL.model[1]) {
    const a = Math.min(fade(t, LBL.model[0], .4), 1 - fade(t, LBL.model[1] - .4, .4)), s = 'MODEL SCHEMATIC';
    g.globalAlpha = a; g.font = `500 22px ${MONO}`; g.fillStyle = DIM; g.fillText(s, 64, 120);
    if (a > .99) texts.push({ id: 'model', text: s, x0: 64, y0: 96, x1: 64 + g.measureText(s).width, y1: 128 });
  }
  if (t > LBL.title[0]) {
    const k0 = LBL.title[0];
    g.globalAlpha = fade(t, k0, .5); g.fillStyle = ACC; g.fillRect(64, 150, 56 * eo(seg(t, k0, k0 + .6)), 5);
    const items = [{ id: 'tT', font: `600 76px ${SANS}`, col: INK, text: 'Bricheta', y: 250, d: .1 }, { id: 'tS', font: `500 22px ${MONO}`, col: DIM, text: "HOW IT'S BUILT · MODEL", y: 300, d: .3 }];
    for (const it of items) { const a = fade(t, k0 + it.d, .45); if (a <= 0) continue; g.globalAlpha = a; g.font = it.font; g.fillStyle = it.col; g.fillText(it.text, 64, it.y + (1 - a) * 10); if (a > .99) texts.push({ id: it.id, text: it.text, x0: 64, y0: it.y - 70, x1: 64 + g.measureText(it.text).width, y1: it.y + 12 }); }
  }
  // 7 · subtitles, raised clear of the Shorts interface
  if (!Q.has('nosub')) for (const c of CUE) {
    if (t < c.t0 || t > c.t1) continue;
    const k = Math.min(fade(t, c.t0, .12), 1 - fade(t, c.t1 - .12, .12));
    g.globalAlpha = k; g.textAlign = 'center'; g.font = SUBFONT; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 16; g.fillStyle = INK;
    const lines = wrap(c.text, W - 280);
    lines.forEach((l, i) => g.fillText(l, W / 2, H - 520 - (lines.length - 1 - i) * 58));
    g.shadowBlur = 0; g.textAlign = 'left';
  }
  g.globalAlpha = 1;
}

// ---------- events for the mixer ----------
const EV = [];
EV.push({ t: T.strike0, type: 'strike' }, { t: T.press0, type: 'lever' }, { t: T.ignite0, type: 'ignite' }, { t: T.ignite0, type: 'flameOn' }, { t: T.release0, type: 'leverUp' }, { t: T.release0 + .02, type: 'flameOff' });
ORDER.forEach((k, i) => EV.push({ t: +(T.explode + i * .12).toFixed(3), type: i === 0 ? 'whoosh' : 'lift', pan: (i % 2 ? .25 : -.25) }));
for (let i = 0; i < 7; i++) EV.push({ t: +(LBL.column[0] + i * .16).toFixed(3), type: 'tick' });
EV.push({ t: T.tank, type: 'glass' }, { t: LBL.butane[0], type: 'tick' }, { t: LBL.boil[0], type: 'tick' });
EV.push({ t: T.collapse, type: 'whooshIn' }, { t: T.collapse + .7, type: 'settle' });
EV.push({ t: LBL.spring[0], type: 'tick' }, { t: LBL.flint[0], type: 'tick' }, { t: LBL.wheel[0], type: 'tick' }, { t: T.pushArrow + .3, type: 'spring' });
EV.push({ t: T.strike, type: 'pen' }, { t: LBL.ferro[0], type: 'tick' });
EV.push({ t: T.slowRoll, type: 'slowStrike', dur: T.slowEnd - T.slowRoll }, { t: LBL.sparks[0], type: 'tick' });
EV.push({ t: T.press, type: 'lever' }, { t: T.gasOn, type: 'gasOn' }, { t: LBL.lever[0], type: 'tick' }, { t: LBL.valve[0], type: 'tick' }, { t: LBL.nozzle[0], type: 'tick' });
EV.push({ t: T.hush, type: 'hush' }, { t: T.strike1, type: 'strike' }, { t: T.ignite1, type: 'ignite' }, { t: T.ignite1, type: 'flameOn' }, { t: T.ignite1, type: 'gasOff' });
EV.push({ t: T.shellsIn, type: 'thud' }, { t: LBL.title[0], type: 'tick' });
LINE.forEach((t, i) => EV.push({ t, type: 'line', i }));
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR; window.LINE = LINE; window.CUES = CUE;

window.render = t => { pose(t); setCamera(t); post.composer.render(); drawOverlay(t); };
window.TEXTS = () => texts;
await document.fonts.load(`600 46px Inter`); await document.fonts.load(`500 22px JBMono`); await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
