// Ceasul mecanic — How It's Built · Exploded Teardown (Lemo-Opuscar). render(t) draws one frame; everything is a function of t.
// World units: the watch is drawn about 4× real size (case Ø ≈ 168). Dial faces +z, 12 o'clock is +y. A schematic MODEL of a
// lever-escapement movement (FACTS.md): mainspring in its barrel → center, third, fourth wheels → escape wheel ↔ anchor ↔ balance.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, ss, eo, eio, track, mulberry } from '/core/lib.js';
import { DUR, T, LBL, CAM, LINE, BEAT, cueTimes } from './timeline.js';

const W = innerWidth, H = innerHeight;
const Q = new URLSearchParams(location.search);
const SSAA = +(Q.get('ssaa') || 2);
const CUE = cueTimes();

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, 5, 6000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: 3, aoThickness: 3, aoScale: 1.3, aoAmt: .45 });
post.bloom.strength = .55; post.bloom.radius = .5; post.bloom.threshold = 1.4;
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
scene.environmentIntensity = .7; scene.environmentRotation = new THREE.Euler(0, 1.2, 0);
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff1e2', 1.7);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 20, far: 1400 });
key.shadow.bias = -.0004; key.shadow.normalBias = .1; key.shadow.radius = 4;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#dfe9ff', 2, 120, 300); scene.add(rim);
const top = new THREE.RectAreaLight('#ffffff', .5, 240, 240); scene.add(top);
scene.add(new THREE.HemisphereLight('#c9d3e0', '#1a1712', .2));

// ---------- materials ----------
const M = {
  brass: new THREE.MeshStandardMaterial({ color: '#d9b45f', roughness: .28, metalness: 1 }),
  plate: new THREE.MeshStandardMaterial({ color: '#6f747b', roughness: .5, metalness: 1 }),
  steel: new THREE.MeshStandardMaterial({ color: '#d5d9de', roughness: .2, metalness: 1 }),
  escape: new THREE.MeshStandardMaterial({ color: '#c3c8ce', roughness: .22, metalness: 1, emissive: '#ff6b3d', emissiveIntensity: 0 }),
  anchor: new THREE.MeshStandardMaterial({ color: '#e4e8ee', roughness: .25, metalness: 1, emissive: '#ff6b3d', emissiveIntensity: 0 }),
  balance: new THREE.MeshStandardMaterial({ color: '#e6c475', roughness: .22, metalness: 1, emissive: '#ffb347', emissiveIntensity: 0 }),
  hair: new THREE.MeshStandardMaterial({ color: '#2f55a8', roughness: .25, metalness: 1 }),
  spring: new THREE.MeshStandardMaterial({ color: '#cfd5dc', roughness: .18, metalness: 1 }),
  jewel: new THREE.MeshPhysicalMaterial({ color: '#c3122c', roughness: .08, metalness: 0, clearcoat: 1, emissive: '#ff2244', emissiveIntensity: 0 }),
  case: new THREE.MeshStandardMaterial({ color: '#d3d7dc', roughness: .16, metalness: 1 }),
  strap: new THREE.MeshStandardMaterial({ color: '#5a3824', roughness: .7, metalness: 0 }),
  dial: new THREE.MeshStandardMaterial({ color: '#efebe2', roughness: .45, metalness: 0, transparent: true }),
  ink: new THREE.MeshStandardMaterial({ color: '#23262c', roughness: .35, metalness: .3, transparent: true }),
  hand: new THREE.MeshStandardMaterial({ color: '#1f2a48', roughness: .2, metalness: 1, transparent: true }),
  secHand: new THREE.MeshStandardMaterial({ color: '#d84a2b', roughness: .3, metalness: .4, transparent: true }),
  crystal: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .02, metalness: 0, clearcoat: 1, transparent: true, opacity: .1, depthWrite: false }),
};
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const ext = (shape, d, mat, z0 = 0, bev = .3) => { const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.05, d - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 24 }); g.translate(0, 0, z0 + bev); return sh(new THREE.Mesh(g, mat)); };
const cylZ = (r, len, mat, z0, n = 32) => { const g = new THREE.CylinderGeometry(r, r, len, n); g.rotateX(Math.PI / 2); g.translate(0, 0, z0 + len / 2); return sh(new THREE.Mesh(g, mat)); };
// a toothed wheel: n teeth on radius R (tooth depth d), spoked with `spokes` windows (0 = solid), axle hole
function gearShape(R, n, d, spokes = 0, hub = 0, rim = 0, club = false) {
  const s = new THREE.Shape(), r0 = R - d;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, p = Math.PI * 2 / n;
    const pts = club ? [[r0, 0], [R, .55], [R, .7], [r0, .78]] : [[r0, 0], [R, .2], [R, .42], [r0, .62]];
    pts.forEach(([r, f], k) => { const x = r * Math.cos(a + f * p), y = r * Math.sin(a + f * p); if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y); });
  }
  s.closePath();
  if (spokes) {
    const ri = hub, ro = r0 - rim, sw = .16 * (ro - ri) / ro + 6 / (ro * spokes);
    for (let k = 0; k < spokes; k++) {
      const a0 = k / spokes * Math.PI * 2 + sw, a1 = (k + 1) / spokes * Math.PI * 2 - sw, h = new THREE.Path();
      h.absarc(0, 0, ro, a0, a1, false); h.absarc(0, 0, ri, a1, a0, true); h.closePath(); s.holes.push(h);
    }
  }
  const ax = new THREE.Path(); ax.absarc(0, 0, .9, 0, Math.PI * 2, true); s.holes.push(ax);
  return s;
}
const ringShape = (ro, ri) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(h); return s; };

const watch = new THREE.Group(); scene.add(watch);
const PLATE_Z = -16;
// main plate, with a recess look: a disc and a lower ring
watch.add(ext(ringShape(72, 0.01), 3, M.plate, PLATE_Z - 3, .4));
// case: a steel ring, bezel, crown, lugs, strap stubs
watch.add(sh(new THREE.Mesh((() => { const g = new THREE.LatheGeometry([[74, -24], [84, -22], [86, -14], [86, 0], [84, 5], [78, 8], [74, 8]].map(([r, z]) => new THREE.Vector2(r, z)), 96); g.rotateX(Math.PI / 2); return g; })(), M.case)));
const crown = new THREE.Group(); crown.position.set(92, 0, -8); watch.add(crown);
{
  const s = gearShape(9, 28, 1.1); const g = new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: true, bevelThickness: .6, bevelSize: .5, bevelSegments: 2 }); g.translate(0, 0, -4); g.rotateY(Math.PI / 2); g.translate(2, 0, 0);
  crown.add(sh(new THREE.Mesh(g, M.case))); const st = cylZ(3, 10, M.case, -5); st.rotation.y = Math.PI / 2; st.position.x = -5; crown.add(st);
}
for (const sy of [1, -1]) for (const sx of [1, -1]) { const l = sh(new THREE.Mesh(new THREE.CapsuleGeometry(6, 22, 6, 16), M.case)); l.position.set(sx * 34, sy * 86, -10); l.rotation.x = sy * .25; watch.add(l); }
for (const sy of [1, -1]) { const s = sh(new THREE.Mesh(new THREE.BoxGeometry(58, 90, 6), M.strap)); s.position.set(0, sy * 128, -12); s.rotation.x = sy * .35; watch.add(s); }

// ---------- the movement (schematic) ----------
// axis → {pos, wheel R/teeth/z, pinion r/z}; the meshing distances are R(driver) + r(driven pinion)
const AX = {
  barrel: { p: [-30, 26], R: 33.6, n: 96, z: -12 },
  center: { p: [0, 0], R: 14, n: 64, z: -6.5, pr: 6, pz: -12 },
  third: { p: [16, -10.25], R: 16, n: 70, z: -9.5, pr: 5, pz: -6.5 },
  fourth: { p: [2, -26], R: 15.7, n: 64, z: -6.5, pr: 5, pz: -9.5 },
  escape: { p: [20, -34], R: 10, n: 15, z: -9.5, pr: 4, pz: -6.5 },
};
const W_ = {};
for (const [k, a] of Object.entries(AX)) {
  const G = new THREE.Group(); G.position.set(a.p[0], a.p[1], 0); watch.add(G); W_[k] = G;
  if (k === 'barrel') continue;
  const club = k === 'escape';
  const wheel = ext(gearShape(a.R, a.n, club ? 2.4 : 1.1, club ? 4 : 5, club ? 2.2 : 3.2, club ? 1.2 : 1.6, club), 1.2, club ? M.escape : M.brass, a.z, .15);
  G.add(wheel);
  G.add(ext(gearShape(a.pr, 10, 1.1), 3, M.steel, a.pz - 1, .15));
  G.add(cylZ(1, Math.abs(PLATE_Z - 0) - 1, M.steel, PLATE_Z));
}
// barrel: a toothed drum, open to the front so the spring shows
{
  const G = W_.barrel, a = AX.barrel;
  G.add(ext(gearShape(a.R, a.n, 1.2), 2.2, M.brass, a.z - 1.1, .2));
  G.add(ext(ringShape(31, 29), 9, M.brass, -14.5, .2));
  G.add(ext(ringShape(31, 3), 1.2, M.brass, -14.5, .1));
  G.add(cylZ(3.4, 12, M.steel, PLATE_Z + 1));
}
const springG = new THREE.Group(); springG.position.set(AX.barrel.p[0], AX.barrel.p[1], -9.5); watch.add(springG);
const springCache = new Map();
function springGeo(w) {   // w: 0 relaxed (coils against the drum wall) … 1 wound tight (coils around the arbor)
  const q = Math.round(w * 40) / 40; if (springCache.has(q)) return springCache.get(q);
  const N = 9, r0 = 4.2, r1 = 28.4, pts = [], steps = N * 64;
  const k = 3.2 - 2.6 * q;                           // radial distribution exponent
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, r = r0 + (r1 - r0) * (q > .5 ? Math.pow(u, k) : 1 - Math.pow(1 - u, 1 / k));
    const a = u * N * Math.PI * 2; pts.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0));
  }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, .55, 6, false); g.scale(1, 1, 5);
  springCache.set(q, g); return g;
}
const springM = sh(new THREE.Mesh(springGeo(.6), M.spring)); springG.add(springM);

// escapement: anchor (pallet lever) between the escape wheel and the balance
const E = new THREE.Vector2(...AX.escape.p), BAL = new THREE.Vector2(52, -20), P = E.clone().lerp(BAL, .4);
const anchor = new THREE.Group(); anchor.position.set(P.x, P.y, 0); watch.add(anchor);
{
  const toE = E.clone().sub(P), dE = toE.length(), base = Math.atan2(toE.y, toE.x);
  const bar = (x0, y0, x1, y1, w, z, mat) => { const L = Math.hypot(x1 - x0, y1 - y0), m = sh(new THREE.Mesh(new THREE.BoxGeometry(L, w, 1.2), mat)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); m.rotation.z = Math.atan2(y1 - y0, x1 - x0); return m; };
  for (const s of [1, -1]) {   // two arms reaching the escape wheel rim, a ruby pallet at each tip
    const tx = toE.x + 10.2 * Math.cos(base + Math.PI + s * .95), ty = toE.y + 10.2 * Math.sin(base + Math.PI + s * .95);
    anchor.add(bar(0, 0, tx, ty, 3, -7.6, M.anchor));
    const pal = sh(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 1.6), M.jewel)); pal.position.set(tx, ty, -8.6); pal.rotation.z = Math.atan2(ty, tx); anchor.add(pal);
  }
  const toB = BAL.clone().sub(P).normalize();
  const LF = BAL.distanceTo(P) - 5;
  anchor.add(bar(0, 0, toB.x * LF, toB.y * LF, 2.6, -7.6, M.anchor));
  for (const s of [1, -1]) anchor.add(bar(toB.x * LF, toB.y * LF, toB.x * (LF + 2.6) - toB.y * s * 1.6, toB.y * (LF + 2.6) + toB.x * s * 1.6, 1.2, -7.6, M.anchor));
  anchor.add(ext(ringShape(2.4, 1), 1.4, M.anchor, -8.2, .1));
  anchor.add(cylZ(1.1, 15, M.steel, PLATE_Z));
}
// balance wheel with its hairspring and impulse pin
const balance = new THREE.Group(); balance.position.set(BAL.x, BAL.y, 0); watch.add(balance);
{
  const s = ringShape(16, 14); balance.add(ext(s, 2, M.balance, -4.5, .3));
  for (const k of [0, 1]) { const b = sh(new THREE.Mesh(new THREE.BoxGeometry(28.5, 1.6, 1.2), M.balance)); b.rotation.z = k * Math.PI / 2 + .3; b.position.z = -3.6; balance.add(b); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, sc = sh(new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, 2.6, 10), M.balance)); sc.rotation.z = a; sc.position.set(16.6 * Math.cos(a), 16.6 * Math.sin(a), -3.5); sc.rotateZ(Math.PI / 2); balance.add(sc); }
  const pin = cylZ(.55, 4, M.jewel, -10.5); pin.position.set(-3, 0, 0); balance.add(pin);
  balance.add(ext(ringShape(4, 1), 1, M.steel, -9.8, .1));
  balance.add(cylZ(.9, 14, M.steel, PLATE_Z));
}
const hair = (() => {   // the hairspring stays on the balance axis, it breathes as the balance swings
  const pts = [], N = 8; for (let i = 0; i <= N * 48; i++) { const u = i / (N * 48), r = 1.6 + 9.5 * u, a = u * N * Math.PI * 2; pts.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0)); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 48, .22, 5, false); g.scale(1, 1, 3);
  const m = sh(new THREE.Mesh(g, M.hair)); m.position.set(BAL.x, BAL.y, -1.6); watch.add(m); return m;
})();
// jewels: a ruby on every pivot, on the dial side
const JEWELS = [];
for (const [k, a] of Object.entries(AX)) { const j = cylZ(k === 'barrel' ? 0 : 2.1, .8, M.jewel, 0.2); if (k === 'barrel') continue; j.position.set(a.p[0], a.p[1], 0); watch.add(j); JEWELS.push(j); }
for (const p of [P, BAL]) { const j = cylZ(2.1, .8, M.jewel, .4); j.position.set(p.x, p.y, 0); watch.add(j); JEWELS.push(j); }

// ---------- dial, hands, crystal (they lift away and come back) ----------
const front = new THREE.Group(); watch.add(front);
{
  const s = ringShape(73, .01); const h = new THREE.Path(); h.absarc(AX.fourth.p[0], AX.fourth.p[1], .9, 0, Math.PI * 2, true); s.holes.push(h);
  front.add(ext(s, 1.4, M.dial, 2, .2));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, big = i % 3 === 0, m = sh(new THREE.Mesh(new THREE.BoxGeometry(big ? 3.4 : 2.2, big ? 12 : 8, .8), M.ink)); m.position.set(Math.sin(a) * 60, Math.cos(a) * 60, 3.6); m.rotation.z = -a; if (i === 6) continue; front.add(m); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; if (i % 5 === 0) continue; const m = new THREE.Mesh(new THREE.BoxGeometry(.6, 3, .5), M.ink); m.position.set(Math.sin(a) * 66, Math.cos(a) * 66, 3.5); m.rotation.z = -a; front.add(m); }
  const sub = new THREE.Mesh(new THREE.RingGeometry(12.5, 13.2, 64), M.ink); sub.position.set(AX.fourth.p[0], AX.fourth.p[1], 3.45); front.add(sub);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = new THREE.Mesh(new THREE.BoxGeometry(.6, 2.4, .4), M.ink); m.position.set(AX.fourth.p[0] + Math.sin(a) * 11, AX.fourth.p[1] + Math.cos(a) * 11, 3.5); m.rotation.z = -a; front.add(m); }
}
function handShape(L, w0, w1, tail) { const s = new THREE.Shape(); s.moveTo(-w0 / 2, -tail); s.lineTo(w0 / 2, -tail); s.lineTo(w1 / 2, L * .82); s.lineTo(0, L); s.lineTo(-w1 / 2, L * .82); s.closePath(); return s; }
const hHour = ext(handShape(40, 4.4, 3.2, 8), .9, M.hand, 4.6, .1), hMin = ext(handShape(60, 3.4, 2.4, 10), .9, M.hand, 5.8, .1);
const hSec = ext(handShape(11.5, 1, .7, 3.5), .6, M.secHand, 4.4, .05); hSec.position.set(AX.fourth.p[0], AX.fourth.p[1], 0);
const cap = cylZ(2.4, 1.2, M.hand, 6.6); front.add(hHour, hMin, hSec, cap);
const crystal = new THREE.Mesh(new THREE.CircleGeometry(76, 96), M.crystal); crystal.position.z = 8.5; front.add(crystal);
const FRONT_MATS = [M.dial, M.ink, M.hand, M.secHand];

// ---------- motion ----------
// beats: slowed down (one every BEAT s, aligned on the spoken tic and tac), then up to 8 a second
const RATE_FAST = 8, b0 = (T.fast0 - T.tic) / BEAT;
function beats(t) {   // beat count (balance passes the centre at every integer)
  if (t <= T.fast0) return (t - T.tic) / BEAT;
  const r0 = 1 / BEAT, d = T.fast1 - T.fast0, u = Math.min(t, T.fast1) - T.fast0;
  let b = b0 + r0 * u + (RATE_FAST - r0) * (u * u * u / (d * d) - u * u * u * u / (2 * d * d * d));   // smooth ramp of the rate
  if (t > T.fast1) b += RATE_FAST * (t - T.fast1);
  return b;
}
const BSTART = Math.floor(beats(T.swing0)) + 1;
const ampK = t => ss(seg(t, T.swing0, T.swing0 + 1.6));
// escape wheel angle: free running before the anchor drops in, then one step per beat
const FREE = (() => {   // integrate the free-run speed (rad/s) on a fine grid
  const dt = 1 / 240, n = Math.ceil(DUR / dt) + 2, a = new Float32Array(n); let s = 0;
  const rate = t => t < T.open0 ? 1.68 : t < T.unwind0 ? 0 : t < T.free0 ? 7 * ss(seg(t, T.unwind0, T.free0)) : t < T.stop ? 7 + 26 * ss(seg(t, T.free0, T.stop - .2)) : 0;
  for (let i = 0; i < n; i++) { a[i] = s; s += rate(i * dt) * dt; }
  return t => { const x = clamp(t, 0, DUR) * 240, i = Math.floor(x), f = x - i; return a[i] + (a[i + 1] - a[i]) * f; };
})();
const STEP = Math.PI * 2 / 30;
function escapeAngle(t) {
  let a = FREE(t);
  if (t > T.swing0) { const b = beats(t), n = Math.floor(b), f = b - n; if (n >= BSTART) a += STEP * (n - BSTART + ss(clamp(f / .14))); }
  return a;
}
const anchorSide = t => { if (t < T.swing0) return 1; const b = beats(t), n = Math.floor(b), f = b - n; if (n < BSTART) return 1; return Math.cos(Math.PI * (n - BSTART + ss(clamp(f / .14)))); };
// hands: their own clock (seconds hand on the fourth wheel), a time-lapse at the end
const handClock = t => {   // seconds elapsed on the watch; from T.lapse0 a time-lapse (seconds hand up to 3 turns a second)
  let s = 10 * 3600 + 8 * 60 + 36 + Math.min(t, T.open0);
  if (t > T.lapse0) { const u = t - T.lapse0; s += 180 * (u < 1.2 ? u * u / 2.4 : .6 + (u - 1.2)); }
  return s;
};
const frontK = t => 1 - ss(seg(t, T.open0, T.open1)) * (1 - ss(seg(t, T.close0, T.close1)));
const windK = t => .6 + .4 * ss(seg(t, T.wind0, T.wind1)) - .3 * ss(seg(t, T.unwind0, T.free0 + 1.5)) - .06 * ss(seg(t, T.swing0, DUR));

const state = {};
function pose(t) {
  const fk = frontK(t), lift = 1 - fk;
  front.position.z = 70 * eo(lift); front.position.y = 10 * lift;
  for (const m of FRONT_MATS) { m.opacity = fk; m.depthWrite = fk > .95; }
  M.crystal.opacity = .1 * fk; front.visible = fk > .01;
  // train
  const aE = escapeAngle(t), rE = AX.escape, rF = AX.fourth, rT = AX.third, rC = AX.center, rB = AX.barrel;
  const a4 = -aE * rE.pr / rF.R, a3 = -a4 * rF.pr / rT.R, aC = -a3 * rT.pr / rC.R, aB = -aC * rC.pr / rB.R;
  W_.escape.rotation.z = aE; W_.fourth.rotation.z = a4; W_.third.rotation.z = a3; W_.center.rotation.z = aC; W_.barrel.rotation.z = aB;
  // spring: the arbor winds it, the barrel lets it go
  const w = windK(t); springM.geometry = springGeo(w);
  springG.rotation.z = aB + 9 * (w - .6) + (t > T.wind0 && t < T.wind1 + .2 ? 0 : 0);
  crown.rotation.x = -14 * ss(seg(t, T.wind0, T.wind1));
  // balance, hairspring, anchor
  const b = beats(t), A = 2.7 * ampK(t), ang = t > T.swing0 ? A * Math.sin(Math.PI * b) : 0;
  balance.rotation.z = ang; hair.rotation.z = ang * .5; hair.scale.setScalar(1 + .04 * Math.sin(ang));
  anchor.rotation.z = t > T.unwind0 && t < T.stop ? .38 : 8 * anchorSide(t) * Math.PI / 180;   // out of the way while the train runs free
  // highlights
  const flash = (a, d = .5) => Math.exp(-Math.max(0, t - a) / d) * (t >= a ? 1 : 0);
  M.anchor.emissiveIntensity = 1.4 * flash(T.stop, .35);
  M.escape.emissiveIntensity = .18 * Math.sin(Math.PI * seg(t, LBL.escape[0], LBL.escape[1])) ** 2;
  M.anchor.emissiveIntensity = Math.max(M.anchor.emissiveIntensity, .25 * Math.sin(Math.PI * seg(t, LBL.anchor[0], LBL.anchor[1])) ** 2);
  M.balance.emissiveIntensity = .25 * Math.sin(Math.PI * seg(t, LBL.balance[0], LBL.balance[1])) ** 2;
  M.jewel.emissiveIntensity = 1.2 * Math.sin(Math.PI * seg(t, T.jewel, T.jewel + 3.8)) ** 2;
  // hands
  const s = handClock(t);
  hSec.rotation.z = -(s % 60) / 60 * Math.PI * 2; hMin.rotation.z = -(s % 3600) / 3600 * Math.PI * 2; hHour.rotation.z = -(s % 43200) / 43200 * Math.PI * 2;
  watch.rotation.set(0, 0, 0);
  Object.assign(state, { fk, b, ang, aE });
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
  post.dof.focus = dist; post.dof.aper = 500; post.dof.maxCoc = 10;
  const A = Math.atan2(ex - tx, ez - tz), la = A - .9;
  key.position.set(tx - 420 * Math.cos(la), ty + 560, tz + 420 * Math.sin(la) + 160); key.target.position.set(tx, ty, tz);
  rim.position.set(tx + 320 * Math.sin(A + 2.7), ty + 120, tz + 320 * Math.cos(A + 2.7)); rim.lookAt(tx, ty, tz);
  top.position.set(tx, ty + 420, tz); top.lookAt(tx, ty, tz);
}

// ---------- overlay ----------
const cv = document.getElementById('ov'); cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px';
const g = cv.getContext('2d');
const SANS = '"Inter", sans-serif', MONO = '"JBMono", monospace';
const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', ACC = '#ff6b3d', LINE_C = 'rgba(241,239,233,.75)';
let texts = [];
const v3 = new THREE.Vector3();
const proj = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
const pw = (obj, x, y, z) => { v3.set(x, y, z); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
const fade = (t, a, d = .3) => ss(seg(t, a, a + d));
function otext(str, x, y, col, ow) {   // text with a thin black outline, readable on white parts too
  g.lineJoin = 'round'; g.miterLimit = 2; g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = ow; g.strokeText(str, x, y); g.fillStyle = col; g.fillText(str, x, y);
}
function label(t, o) {
  const { t0, t1, a, lx, idx, name, spec, id, align = 'left', dotCol = INK } = o; const ly = clamp(o.ly, 170, H - 700);
  const dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .18, .32), out = 1 - fade(t, t1 - .3, .3);
  if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dir = align === 'left' ? 1 : -1, ex = lx - dir * 30;
  g.globalAlpha = out; g.fillStyle = dotCol; g.beginPath(); g.arc(ax, ay, 4.5, 0, 7); g.fill();
  g.strokeStyle = 'rgba(241,239,233,.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay, 4 + 7 * dl, 0, 7); g.stroke();
  const s1 = Math.hypot(ex - ax, ly - ay), s2 = Math.abs(lx - dir * 12 - ex), len = (s1 + s2) * dl;
  g.strokeStyle = LINE_C; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ax, ay);
  if (len <= s1) g.lineTo(ax + (ex - ax) * len / s1, ay + (ly - ay) * len / s1); else { g.lineTo(ex, ly); g.lineTo(ex + dir * (len - s1), ly); }
  g.stroke();
  if (tx <= 0) return;
  g.globalAlpha = out * tx; const dx = (1 - tx) * 10 * dir; g.textAlign = align;
  const nx = align === 'left' ? lx + (idx ? 52 : 0) : lx;
  if (idx) { g.font = `600 24px ${MONO}`; otext(idx, lx + dx, ly - 9, ACC, 4); }
  g.font = `500 46px ${SANS}`; otext(name, nx + dx, ly + 7, INK, 5);
  let w = g.measureText(name).width;
  if (spec) { g.font = `500 27px ${MONO}`; otext(spec, nx + dx, ly + 46, 'rgba(241,239,233,.85)', 4); w = Math.max(w, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) { const x0 = align === 'left' ? lx : lx - w - 4, x1 = align === 'left' ? nx + w + 4 : lx; texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 32, x1: Math.min(W, x1), y1: ly + (spec ? 54 : 16) }); }
}
function arrow(t, t0, t1, a, b) {   // a screen arrow a → b that grows in
  const k = eo(seg(t, t0, t0 + .45)), out = 1 - fade(t, t1 - .3, .3); if (k <= 0 || out <= 0) return;
  const e = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], an = Math.atan2(e[1] - a[1], e[0] - a[0]);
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
const SUBFONT = `600 52px ${SANS}`, LX = 590;   // label column clear of the Shorts buttons on the right
function card(t, t0, t1, y, big, small, id) {
  const a = Math.min(fade(t, t0, .45), 1 - fade(t, t1 - .35, .35)); if (a <= 0) return;
  g.globalAlpha = a; g.fillStyle = ACC; g.fillRect(64, y - 74, 44 * eo(seg(t, t0, t0 + .5)), 4);
  g.font = `600 76px ${SANS}`; otext(big, 64, y + (1 - a) * 8, INK, 6);
  g.font = `500 27px ${MONO}`; otext(small, 64, y + 48, 'rgba(241,239,233,.85)', 4);
  if (a > .99) texts.push({ id, text: big + ' ' + small, x0: 64, y0: y - 60, x1: 64 + Math.max(g.measureText(small).width, 300), y1: y + 50 });
}
function drawOverlay(t) {
  texts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const S = state, at = (k, dx = 0, dy = 0, z = 0) => proj(AX[k].p[0] + dx, AX[k].p[1] + dy, z);
  // 0 · no battery
  card(t, LBL.battery[0], LBL.battery[1], 330, '0 baterii', 'NUMAI MECANISM', 'battery');
  // 1 · spring and barrel
  if (t > LBL.spring[0] - .05 && t < LBL.barrel[1] + .1) {
    const a = at('barrel', 14, -2, -7);
    label(t, { id: 'spring', t0: LBL.spring[0], t1: LBL.spring[1], a, lx: LX, ly: a[1] - 140, name: 'Arc', spec: 'oțel, în spirală' });
    const b = at('barrel', -22, -22, -9);
    label(t, { id: 'barrel', t0: LBL.barrel[0], t1: LBL.barrel[1], a: b, lx: LX, ly: b[1] + 230, name: 'Butoi', spec: 'ține arcul strâns' });
  }
  if (t > LBL.train[0] - .05 && t < LBL.train[1] + .1) {
    const a = at('third', 10, 6, -8.5);
    label(t, { id: 'train', t0: LBL.train[0], t1: LBL.train[1], a, lx: LX, ly: a[1] - 200, name: 'Roți dințate', spec: 'duc forța arcului mai departe' });
  }
  // 2 · balance, anchor, escape wheel
  if (t > LBL.balance[0] - .05 && t < LBL.balance[1] + .1) {
    const a = proj(BAL.x + 11, BAL.y + 11, -3.5);
    label(t, { id: 'bal', t0: LBL.balance[0], t1: LBL.balance[1], a, lx: LX, ly: a[1] - 220, name: 'Balansier', spec: 'se leagănă înainte și înapoi' });
  }
  if (t > LBL.anchor[0] - .05 && t < LBL.escape[1] + .1) {
    const AL = P.clone().lerp(BAL, .3), a = proj(AL.x, AL.y, -7.6);
    label(t, { id: 'anchor', t0: LBL.anchor[0], t1: LBL.anchor[1], a, lx: LX, ly: a[1] - 260, name: 'Ancoră', spec: 'eliberează câte un pas' });
    const b = at('escape', -6, -6, -9);
    label(t, { id: 'esc', t0: LBL.escape[0], t1: LBL.escape[1], a: b, lx: LX, ly: b[1] + 260, name: 'Roată de evacuare' });
  }
  for (const [w, t0] of [['TIC', T.tic], ['TAC', T.tac]]) {
    const k = Math.min(fade(t, t0 - .04, .08), 1 - fade(t, t0 + .5, .3)); if (k <= 0) continue;
    const a = proj(P.x - 6, P.y + 16, -9);
    g.globalAlpha = k; g.font = `700 ${96 + 14 * (1 - fade(t, t0 - .04, .25))}px ${SANS}`; g.textAlign = 'center';
    otext(w, a[0] + (w === 'TIC' ? -70 : 70), a[1] - 40, ACC, 7); g.textAlign = 'left';
  }
  if (t > T.swing0 + .3 && t < T.fast0 + .2) {
    const k = Math.min(fade(t, T.swing0 + .3, .4), 1 - fade(t, T.fast0 - .2, .4));
    g.globalAlpha = k; g.font = `500 26px ${MONO}`; otext('ÎNCETINIT', 64, 166, ACC, 4);
  }
  // 3 · beats per second, jewels
  card(t, LBL.beats[0], LBL.beats[1], 330, '8 bătăi / s', '28.800 PE ORĂ · 4 Hz', 'beats');
  if (t > LBL.jewels[0] - .05 && t < LBL.jewels[1] + .1) {
    const k = Math.min(fade(t, LBL.jewels[0], .4), 1 - fade(t, LBL.jewels[1] - .3, .3));
    g.globalAlpha = k; g.strokeStyle = ACC; g.lineWidth = 2.5;
    for (const j of JEWELS) { const p = proj(j.position.x, j.position.y, 1); g.beginPath(); g.arc(p[0], p[1], 14 + 3 * Math.sin(t * 5), 0, 7); g.stroke(); }
    const a = at('center', 0, 0, 1);
    label(t, { id: 'jewel', t0: LBL.jewels[0] + .2, t1: LBL.jewels[1], a, lx: LX, ly: a[1] - 260, name: 'Rubine sintetice', spec: 'lagăre cu frecare mică' });
  }
  // 4 · hands
  if (t > LBL.sec[0] - .05 && t < LBL.title[0] + .1) {
    const tip = (m, L, cx = 0, cy = 0) => { const a = m.rotation.z; return proj(cx - Math.sin(a) * L, cy + Math.cos(a) * L, 7); };
    const a = tip(hSec, 8, AX.fourth.p[0], AX.fourth.p[1]);
    label(t, { id: 'sec', t0: LBL.sec[0], t1: LBL.sec[1], a, lx: LX, ly: 1080, name: 'Secunde' });
    const b = tip(hMin, 44);
    label(t, { id: 'min', t0: LBL.min[0], t1: LBL.min[1], a: b, lx: LX, ly: 300, name: 'Minute' });
    const c = tip(hHour, 28);
    label(t, { id: 'hour', t0: LBL.hour[0], t1: LBL.hour[1], a: c, lx: LX, ly: 420, name: 'Ore' });
  }
  // 5 · model note and title
  if (t > LBL.model[0] && t < LBL.model[1]) {
    const a = Math.min(fade(t, LBL.model[0], .4), 1 - fade(t, LBL.model[1] - .4, .4)), s = 'MODEL SCHEMATIC';
    g.globalAlpha = a; g.font = `500 26px ${MONO}`; otext(s, 64, 120, DIM, 4);
    if (a > .99) texts.push({ id: 'model', text: s, x0: 64, y0: 96, x1: 64 + g.measureText(s).width, y1: 128 });
  }
  if (t > LBL.title[0]) {
    const k0 = LBL.title[0];
    g.globalAlpha = fade(t, k0, .5); g.fillStyle = ACC; g.fillRect(64, 150, 56 * eo(seg(t, k0, k0 + .6)), 5);
    const items = [{ id: 'tT', font: `600 76px ${SANS}`, col: INK, text: 'Ceasul mecanic', y: 250, d: .1 }, { id: 'tS', font: `500 26px ${MONO}`, col: DIM, text: "HOW IT'S BUILT · MODEL", y: 304, d: .3 }];
    for (const it of items) { const a = fade(t, k0 + it.d, .45); if (a <= 0) continue; g.globalAlpha = a; g.font = it.font; otext(it.text, 64, it.y + (1 - a) * 10, it.col, 5); if (a > .99) texts.push({ id: it.id, text: it.text, x0: 64, y0: it.y - 70, x1: 64 + g.measureText(it.text).width, y1: it.y + 12 }); }
  }
  // 6 · subtitles, raised clear of the Shorts interface
  if (!Q.has('nosub')) for (const c of CUE) {
    if (t < c.t0 || t > c.t1) continue;
    const k = Math.min(fade(t, c.t0, .12), 1 - fade(t, c.t1 - .12, .12));
    g.globalAlpha = k; g.textAlign = 'center'; g.font = SUBFONT;
    const lines = wrap(c.text, W - 280);
    lines.forEach((l, i) => otext(l, W / 2, H - 520 - (lines.length - 1 - i) * 64, INK, 6));
    g.textAlign = 'left';
  }
  g.globalAlpha = 1;
}

// ---------- events for the mixer ----------
const EV = [];
for (let k = BSTART; ; k++) {   // one tick per beat, from the first swing; from 8/s they are the running watch
  const tk = (() => { let lo = T.swing0, hi = DUR; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (beats(m) < k) lo = m; else hi = m; } return hi; })();
  if (tk >= DUR - .05 || k > 2000) break;
  EV.push({ t: +tk.toFixed(3), type: tk < T.fast0 ? 'beatSlow' : 'beat', pan: k % 2 ? .12 : -.12 });
}
for (let tk = .25; tk < T.open0; tk += .125) EV.push({ t: +tk.toFixed(3), type: 'beatOpen' });
EV.push({ t: T.open0, type: 'glass' }, { t: T.open0 + .1, type: 'whoosh', pan: .2 });
EV.push({ t: T.wind0, type: 'ratchet', d: T.wind1 - T.wind0 });
EV.push({ t: T.unwind0, type: 'spring' }, { t: T.unwind0 + .4, type: 'freewheel', d: T.stop - T.unwind0 - .4 }, { t: T.stop, type: 'stop' });
for (const k of ['spring', 'barrel', 'train', 'balance', 'anchor', 'escape', 'jewels', 'sec', 'min', 'hour']) EV.push({ t: LBL[k][0], type: 'tick' });
EV.push({ t: LBL.battery[0], type: 'card' }, { t: LBL.beats[0], type: 'card' }, { t: T.jewel, type: 'glint' });
EV.push({ t: T.lapse0, type: 'lapse', d: LBL.title[0] - T.lapse0 }, { t: T.close0, type: 'whooshIn' }, { t: T.close1, type: 'glass' }, { t: LBL.title[0], type: 'title' });
LINE.forEach((t, i) => EV.push({ t, type: 'line', i }));
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR; window.LINE = LINE; window.CUES = CUE;

window.render = t => { pose(t); setCamera(t); post.composer.render(); drawOverlay(t); };
window.TEXTS = () => texts;
await document.fonts.load(`600 46px Inter`); await document.fonts.load(`500 22px JBMono`); await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
