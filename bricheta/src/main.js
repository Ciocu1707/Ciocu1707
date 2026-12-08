// Pix cu clic — How It's Built · Exploded Teardown (Lemo-Opuscar). render(t) draws one frame; everything is a function of t.
// World: millimetres, pen axis on Y, tip at y = 0. The pen is a MODEL built from published refill dimensions (FACTS.md).
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, ss, eo, track } from '/core/lib.js';
import { DUR, T, LBL, CUES, CAM } from './timeline.js';

const W = innerWidth, H = innerHeight;
const Q = new URLSearchParams(location.search);
const SSAA = +(Q.get('ssaa') || 2);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, 2, 4000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: 2.5, aoThickness: 2.5, aoScale: 1.4, aoAmt: .55 });
post.bloom.strength = .35; post.bloom.radius = .45; post.bloom.threshold = 1.5;
post.vig.uniforms.amt.value = .34; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.warm.value = .1;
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
scene.environmentIntensity = .42; scene.environmentRotation = new THREE.Euler(0, 1.2, 0);
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff1e2', 1.7);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -120, right: 120, top: 200, bottom: -60, near: 20, far: 900 });
key.shadow.bias = -.0004; key.shadow.normalBias = .08; key.shadow.radius = 4;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#dfe9ff', 5, 70, 260); scene.add(rim);
const top = new THREE.RectAreaLight('#ffffff', .5, 200, 200); scene.add(top);
scene.add(new THREE.HemisphereLight('#c9d3e0', '#1a1712', .18));

// ---------- materials ----------
const M = {
  barrel: new THREE.MeshPhysicalMaterial({ color: '#e7e3da', roughness: .6, sheen: .25, sheenRoughness: .8, sheenColor: '#ffffff', transparent: true }),
  nose: new THREE.MeshPhysicalMaterial({ color: '#2f5d8c', roughness: .55, sheen: .2, sheenRoughness: .8, transparent: true }),
  rib: new THREE.MeshPhysicalMaterial({ color: '#cfcac0', roughness: .6, transparent: true }),
  button: new THREE.MeshPhysicalMaterial({ color: '#2f5d8c', roughness: .5, clearcoat: .2 }),
  rotor: new THREE.MeshPhysicalMaterial({ color: '#3a3c41', roughness: .55, clearcoat: .1 }),
  lug: new THREE.MeshPhysicalMaterial({ color: '#ff6b3d', roughness: .5 }),
  steel: new THREE.MeshStandardMaterial({ color: '#cdd0d4', roughness: .28, metalness: 1 }),
  clip: new THREE.MeshStandardMaterial({ color: '#d7d9dc', roughness: .2, metalness: 1, transparent: true }),
  brass: new THREE.MeshStandardMaterial({ color: '#c8a15a', roughness: .3, metalness: 1 }),
  ball: new THREE.MeshStandardMaterial({ color: '#5d6066', roughness: .18, metalness: 1, emissive: '#fff3dc', emissiveIntensity: 0 }),
  inkTube: new THREE.MeshPhysicalMaterial({ color: '#c3c6cb', roughness: .35, metalness: .9 }),
  spring: new THREE.MeshStandardMaterial({ color: '#d4d7db', roughness: .22, metalness: 1 }),
};
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const lathe = (pts, mat, seg = 64) => sh(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat));

// ---------- the pen (model) ----------
const pen = new THREE.Group(); scene.add(pen);
const G = { nose: new THREE.Group(), barrel: new THREE.Group(), refill: new THREE.Group(), spring: new THREE.Group(), rotor: new THREE.Group(), button: new THREE.Group() };
for (const g of Object.values(G)) pen.add(g);

// nose cone 0..52 (blue grip), hollow, seat for the spring at y = 10
G.nose.add(lathe([[1.05, 0], [2.3, 0], [4.6, 16], [5.0, 22], [5.0, 52], [4.2, 52], [4.2, 22], [2.6, 10.6], [2.3, 10], [1.4, 4], [1.05, 0]], M.nose));
// upper barrel 52..128 (white), hollow, with a clip and four inner ribs (cam track)
G.barrel.add(lathe([[5.0, 52], [5.0, 126.5], [4.7, 128], [4.2, 128], [4.2, 52], [5.0, 52]], M.barrel));
{
  const ribG = new THREE.BoxGeometry(1.2, 19, 1.3); ribG.translate(0, 105 + 9.5, 0);
  for (let i = 0; i < 4; i++) { const r = sh(new THREE.Mesh(ribG, M.rib)); const a = i * Math.PI / 2; r.position.set(3.65 * Math.sin(a), 0, 3.65 * Math.cos(a)); r.rotation.y = a; G.barrel.add(r); }
  // clip: a bent strip on the barrel
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.6, 0); s.lineTo(1.6, 38); s.quadraticCurveTo(1.6, 41, -1, 41); s.lineTo(-1, 39.6); s.quadraticCurveTo(.4, 39.6, .4, 37.5); s.lineTo(.4, 1); s.lineTo(0, 1);
  const cg = new THREE.ExtrudeGeometry(s, { depth: 3.2, bevelEnabled: true, bevelThickness: .25, bevelSize: .25, bevelSegments: 2 });
  cg.translate(0, 0, -1.6);
  const clip = sh(new THREE.Mesh(cg, M.clip)); clip.position.set(5.2, 86, 0); G.barrel.add(clip);
}
// refill: ISO 12757-2 G2 — 98.1 mm long, Ø 5.8 mm body, 23.2 mm front section (FACTS.md). Local y 0 = ball centre.
const RL = 98.1, RF = 23.2;
{
  const ball = sh(new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 16), M.ball)); G.refill.add(ball);
  G.refill.add(lathe([[.42, .25], [.6, .45], [1.0, 2.6], [1.275, 3.6], [1.275, 3.61], [0, 3.61]], M.brass, 40));
  G.refill.add(lathe([[1.275, 3.6], [1.275, RF], [2.9, RF + .6], [2.9, RL - .6], [2.5, RL], [0, RL]], M.inkTube, 48));
}
const REFILL_Y = 1.5;   // ball centre when retracted, nose tip at 0
// spring: coil around the front section, between the nose seat (y 10) and the refill shoulder
const SPRING_FREE = RF + REFILL_Y - 10;   // 14.7 mm in the retracted pen
function springGeo(len) {
  const turns = 9, R = 1.85, pts = [];
  for (let i = 0; i <= turns * 48; i++) { const a = i / 48 * Math.PI * 2, u = i / (turns * 48); pts.push(new THREE.Vector3(R * Math.cos(a), u * len, R * Math.sin(a))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 48, .2, 8, false);
}
let springMesh = sh(new THREE.Mesh(springGeo(SPRING_FREE), M.spring)); G.spring.add(springMesh);
let springLen = SPRING_FREE;
function setSpring(len) {
  if (Math.abs(len - springLen) < .01) return;
  springMesh.geometry.dispose(); springMesh.geometry = springGeo(len); springLen = len;
}
// rotor (cam): body 100..108 when retracted, four orange lugs near its top, a crown of 8 teeth on top
const ROTOR_Y = 100;
{
  G.rotor.add(lathe([[0, 0], [2.6, 0], [3.0, .5], [3.0, 7.2], [0, 7.2]], M.rotor, 48));
  const tooth = new THREE.ConeGeometry(.95, 1.2, 3); tooth.translate(0, 7.2 + .6, 0);
  for (let i = 0; i < 8; i++) { const m = sh(new THREE.Mesh(tooth, M.rotor)); const a = i * Math.PI / 4; m.position.set(2.1 * Math.sin(a), 0, 2.1 * Math.cos(a)); m.rotation.y = a; G.rotor.add(m); }
  const lugG = new THREE.BoxGeometry(1.0, 3.0, 1.4); lugG.translate(0, 5.5, 0);
  for (let i = 0; i < 4; i++) { const m = sh(new THREE.Mesh(lugG, M.lug)); const a = i * Math.PI / 2 + Math.PI / 4; m.position.set(3.45 * Math.sin(a), 0, 3.45 * Math.cos(a)); m.rotation.y = a; G.rotor.add(m); }
}
// plunger / button: 108..136, top sticks out of the barrel (128)
const BUTTON_Y = 108.6;
{
  G.button.add(lathe([[0, 0], [2.95, 0], [2.95, 19.4], [3.3, 19.6], [3.3, 25.8], [2.9, 27.2], [0, 27.4]], M.button, 48));
  const tooth = new THREE.ConeGeometry(.9, 1.1, 3); tooth.rotateX(Math.PI); tooth.translate(0, -.45, 0);
  for (let i = 0; i < 8; i++) { const m = sh(new THREE.Mesh(tooth, M.button)); const a = i * Math.PI / 4 + Math.PI / 8; m.position.set(2.0 * Math.sin(a), 0, 2.0 * Math.cos(a)); m.rotation.y = a; G.button.add(m); }
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ color: '#000', opacity: .3 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -44; floor.receiveShadow = true; scene.add(floor);

// ---------- motion ----------
// shells: [x offset, opacity]; barrel leaves first, nose 0.2 s later
const shellTrack = d => track([
  [0, [0, 1]], [T.shellsOut + d, [0, 1]], [T.shellsOut + d + .85, [-26, 1]],
  [T.collapse + d, [-26, 1]], [T.collapse + d + .75, [0, .13]],
  [T.reopen + d, [0, .13]], [T.reopen + d + .7, [-26, 1]],
  [T.shellsIn - .55 + d * .5, [-26, 1]], [T.shellsIn + d * .5, [0, 1]], [DUR, [0, 1]],
]);
const barrelS = shellTrack(0), noseS = shellTrack(.2);
// internal spread: offset along the axis (mm) × factor
const OFF = { button: 24, rotor: 13, spring: -30 };
const spreadTrack = (d, land) => track([
  [0, [0]], [T.spreadOut + d, [0]], [T.spreadOut + d + .8, [1]],
  [T.collapse, [1]], [T.collapse + .6, [0]],
  [T.reopen + d * .5, [0]], [T.reopen + .75 + d * .5, [1]],
  [land - .45, [1]], [land, [0]], [DUR, [0]],
]);
const SP = { button: spreadTrack(0, T.landPlastic), rotor: spreadTrack(.18, T.landPlastic), spring: spreadTrack(.36, T.landSpring) };
// mechanism: [plunger down, rotor/refill down, rotor angle°]
const mech = track([
  [0, [0, 0, 0]], [T.press0, [0, 0, 0]], [T.click0, [4, 4, 22.5]], [T.rel0, [4, 4, 22.5]], [T.rel0 + .2, [3, 3, 45]],
  [T.spreadOut, [3, 3, 45]], [T.spreadOut + .75, [0, 0, 90]],
  [T.press1, [0, 0, 90]], [T.click1, [4, 4, 112.5]], [T.rel1, [4, 4, 112.5]], [T.rel1 + .3, [3, 3, 135]],
  [T.press2, [3, 3, 135]], [T.click2, [4, 4, 157.5]], [T.rel2, [4, 4, 157.5]], [T.rel2 + .3, [0, 0, 180]],
  [T.press3, [0, 0, 180]], [T.click3, [4, 4, 202.5]], [T.rel3, [4, 4, 202.5]], [T.rel3 + .2, [3, 3, 225]], [DUR, [3, 3, 225]],
]);
// a millimetre of float while apart, never during the macro stops
const floatAmt = t => clamp(seg(t, 8.4, 9.2) * (1 - seg(t, 14.6, 15.4)));
const fl = (ph, t) => .9 * Math.sin(t * 2.2 + ph) * floatAmt(t);

const state = {};
function pose(t) {
  const [bx, bo] = barrelS(t), [nx, no] = noseS(t);
  const [pd, rd, ang] = mech(t);
  const sb = SP.button(t)[0], sr = SP.rotor(t)[0], ss_ = SP.spring(t)[0];
  G.barrel.position.set(bx, fl(0, t), 0); G.nose.position.set(nx, fl(1.3, t), 0);
  for (const [g, o] of [[G.barrel, bo], [G.nose, no]]) g.traverse(m => { if (m.isMesh) { m.material.opacity = o; m.material.depthWrite = o > .9; m.castShadow = o > .5; } });
  M.rib.opacity = bo > .99 ? 1 : Math.max(.6, bo); M.rib.depthWrite = bo > .9;
  const refY = REFILL_Y - rd;
  G.refill.position.set(0, refY + fl(2.1, t), 0);
  G.rotor.position.set(0, ROTOR_Y - rd + OFF.rotor * sr + fl(2.9, t), 0); G.rotor.rotation.y = ang * Math.PI / 180;
  G.button.position.set(0, BUTTON_Y - pd + OFF.button * sb + fl(3.7, t), 0);
  // spring: seated on the nose (y 10) up to the refill shoulder when assembled; free length when apart
  const shoulder = refY + RF, seated = shoulder - 10;
  setSpring(seated + (SPRING_FREE - seated) * ss_);
  G.spring.position.set(0, 10 + OFF.spring * ss_ - (refY - REFILL_Y) * 0 + fl(4.4, t), 0);
  M.ball.emissiveIntensity = 6 * Math.sin(Math.PI * seg(t, T.glint - .05, T.glint + .55)) ** 2;
  Object.assign(state, { bx, nx, bo, refY, rd, pd, ang, sb, sr, ss_ });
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
  post.dof.focus = dist; post.dof.aper = 900; post.dof.maxCoc = 12;
  const A = Math.atan2(ex - tx, ez - tz), la = A - .9;
  key.position.set(-260 * Math.cos(la), 360, 260 * Math.sin(la) + 120); key.target.position.set(0, 60, 0);
  rim.position.set(200 * Math.sin(A + 2.7), 110, 200 * Math.cos(A + 2.7)); rim.lookAt(0, 70, 0);
  top.position.set(0, 330, 0); top.lookAt(0, 60, 0);
}

// ---------- overlay ----------
const cv = document.getElementById('ov'); cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px';
const g = cv.getContext('2d');
const SANS = '"Inter", sans-serif', MONO = '"JBMono", monospace';
const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', ACC = '#ff6b3d', LINE = 'rgba(241,239,233,.75)';
let texts = [];
const v3 = new THREE.Vector3();
const proj = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
const fade = (t, a, d = .3) => ss(seg(t, a, a + d));
function label(t, o) {
  const { t0, t1, a, lx, idx, name, spec, id, align = 'left' } = o; const ly = clamp(o.ly, 170, H - 600);
  const dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .18, .32), out = 1 - fade(t, t1 - .3, .3);
  if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dir = align === 'left' ? 1 : -1, ex = lx - dir * 30;
  g.globalAlpha = out; g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 4, 0, 7); g.fill();
  g.strokeStyle = 'rgba(241,239,233,.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay, 4 + 7 * dl, 0, 7); g.stroke();
  const s1 = Math.hypot(ex - ax, ly - ay), s2 = Math.abs(lx - dir * 12 - ex), len = (s1 + s2) * dl;
  g.strokeStyle = LINE; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ax, ay);
  if (len <= s1) g.lineTo(ax + (ex - ax) * len / s1, ay + (ly - ay) * len / s1); else { g.lineTo(ex, ly); g.lineTo(ex + dir * (len - s1), ly); }
  g.stroke();
  if (tx <= 0) return;
  g.globalAlpha = out * tx; const dx = (1 - tx) * 10 * dir; g.textAlign = align;
  const nx = align === 'left' ? lx + (idx ? 40 : 0) : lx;
  if (idx) { g.fillStyle = ACC; g.font = `500 20px ${MONO}`; g.fillText(idx, lx + dx, ly - 7); }
  g.fillStyle = INK; g.font = `500 36px ${SANS}`; g.fillText(name, nx + dx, ly + 5);
  let w = g.measureText(name).width;
  if (spec) { g.fillStyle = DIM; g.font = `400 21px ${MONO}`; g.fillText(spec, nx + dx, ly + 36); w = Math.max(w, g.measureText(spec).width); }
  g.textAlign = 'left';
  if (tx > .99 && out > .99) { const x0 = align === 'left' ? lx : lx - w - 4, x1 = align === 'left' ? nx + w + 4 : lx; texts.push({ id, text: name + (spec ? ' ' + spec : ''), x0: Math.max(0, x0), y0: ly - 32, x1: Math.min(W, x1), y1: ly + (spec ? 44 : 14) }); }
}
function dimension(t, o) {
  const { t0, t1, A, B, ext = [], text, id, sub } = o;
  const k = eo(seg(t, t0, t0 + .55)), out = 1 - fade(t, t1 - .3, .3);
  if (k <= 0 || out <= 0) return;
  const a = proj(...A), b = proj(...B), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  g.globalAlpha = out; g.strokeStyle = ACC; g.lineWidth = 1.8;
  for (const [p, q] of ext) { const p1 = proj(...p), q1 = proj(...q); g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p1[0] + (q1[0] - p1[0]) * k, p1[1] + (q1[1] - p1[1]) * k); g.stroke(); }
  g.beginPath(); g.moveTo(mx + (a[0] - mx) * k, my + (a[1] - my) * k); g.lineTo(mx + (b[0] - mx) * k, my + (b[1] - my) * k); g.stroke();
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const p of [a, b]) { g.save(); g.translate(p[0], p[1]); g.rotate(ang - Math.PI / 4); g.beginPath(); g.moveTo(-8 * k, 0); g.lineTo(8 * k, 0); g.stroke(); g.restore(); }
  const tA = fade(t, t0 + .35, .3); if (tA <= 0) return;
  let ra = ang; if (ra > Math.PI / 2) ra -= Math.PI; if (ra < -Math.PI / 2) ra += Math.PI;
  const vert = Math.abs(ra) > 1.05;
  g.font = `500 28px ${MONO}`; const w0 = g.measureText(text).width;
  g.save(); if (vert) { g.translate(mx - w0 / 2 - 26, my + 20); } else { g.translate(mx, my); g.rotate(ra); } g.globalAlpha = out * tA; g.textAlign = 'center';
  g.font = `500 28px ${MONO}`; const w = g.measureText(text).width;
  g.fillStyle = 'rgba(14,15,17,.75)'; g.fillRect(-w / 2 - 10, -44, w + 20, 38);
  g.fillStyle = INK; g.fillText(text, 0, -15);
  let ws = 0; if (sub) { g.font = `400 21px ${SANS}`; g.fillStyle = DIM; g.fillText(sub, 0, -54); ws = g.measureText(sub).width; }
  g.restore(); g.textAlign = 'left';
  if (tA > .99 && out > .99) { const hw = Math.max(w, ws) / 2 + 30, cx = vert ? mx - w0 / 2 - 26 : mx; texts.push({ id, text: (sub ? sub + ' ' : '') + text, x0: Math.max(0, cx - hw), y0: my - 80, x1: Math.min(W, cx + hw), y1: my + 40 }); }
}
function wrap(text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const s = cur ? cur + ' ' + w : w; if (g.measureText(s).width > maxW && cur) { lines.push(cur); cur = w; } else cur = s; }
  lines.push(cur); return lines;
}
const SUBFONT = `600 46px ${SANS}`;
function drawOverlay(t) {
  texts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const S = state, LX = 600;   // label column clear of the Shorts buttons on the right
  // 1 · the parts, right-hand column
  if (t > LBL.column[0] - .05 && t < LBL.column[1] + .1) {
    const items = [
      { id: 'button', name: 'Buton', a: [0, BUTTON_Y + OFF.button * S.sb + 26, 0] },
      { id: 'rotor', name: 'Camă rotativă', a: [3.0, ROTOR_Y + OFF.rotor * S.sr + 4, 0] },
      { id: 'barrel', name: 'Corp', a: [S.bx + 5, 108, 0] },
      { id: 'refill', name: 'Rezervă', spec: 'G2 · ISO 12757-2', a: [2.9, S.refY + 60, 0] },
      { id: 'spring', name: 'Arc', a: [2.0, 10 + OFF.spring * S.ss_ + springLen / 2, 0] },
      { id: 'nose', name: 'Vârf (con)', a: [S.nx + 4.6, 16, 0] },
    ];
    items.forEach(o => o.p = proj(...o.a)); items.sort((a, b) => a.p[1] - b.p[1]);
    const pts = items.map(o => o.p), ys = pts.map(p => p[1]);
    for (let it = 0; it < 6; it++) for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] < 96) { const m = (ys[i] + ys[i - 1]) / 2; ys[i - 1] = m - 48; ys[i] = m + 48; }
    items.forEach((o, i) => (pts[i][1] > 40 && pts[i][1] < H - 560) && label(t, { id: o.id, t0: LBL.column[0] + i * .16, t1: LBL.column[1], a: pts[i], lx: LX, ly: ys[i], idx: String(i + 1).padStart(2, '0'), name: o.name, spec: o.spec }));
  }
  // 2 · the refill, measured
  const ry0 = S.refY - .5, ry1 = S.refY + RL;
  if (t > LBL.dimL[0] - .05 && t < LBL.dimL[1] + .1) {
    const X = -9;
    dimension(t, { id: 'dimL', t0: LBL.dimL[0], t1: LBL.dimL[1], A: [X, ry0, 0], B: [X, ry1, 0], ext: [[[-1, ry0, 0], [X - 3, ry0, 0]], [[-2.5, ry1, 0], [X - 3, ry1, 0]]], text: '98,1 mm' });
    const yD = S.refY + 70;
    dimension(t, { id: 'dimD', t0: LBL.dimD[0], t1: LBL.dimD[1], A: [-2.9, yD, 0], B: [2.9, yD, 0], text: 'Ø 5,8 mm' });
  }
  // 3 · the mechanism
  const lugW = () => { const v = new THREE.Vector3(); G.rotor.children.filter(c => c.material === M.lug)[0].localToWorld(v.set(0, 5.5, 0)); return v; };
  if (t > LBL.cam[0] - .05 && t < LBL.button[1] + .1) {
    const a = proj(...lugW().toArray());
    label(t, { id: 'cam', t0: LBL.cam[0], t1: LBL.cam[1], a, lx: LX, ly: a[1] + 120, name: 'Camă', spec: 'se rotește la fiecare clic' });
    const b = proj(0, G.button.position.y + 27.4, 0);
    label(t, { id: 'btn', t0: LBL.button[0], t1: LBL.button[1], a: b, lx: LX, ly: b[1] - 90, name: 'Buton' });
  }
  if (t > LBL.catch1[0] - .05 && t < LBL.catch1[1] + .1 && t < T.dive + .2) {
    const a = proj(...lugW().toArray());
    label(t, { id: 'catch', t0: LBL.catch1[0], t1: Math.min(LBL.catch1[1], T.dive + .2), a, lx: LX, ly: a[1] + 150, name: 'Prinsă sub nervură' });
  }
  if (t > LBL.tip[0] - .05 && t < LBL.tip[1] + .1) {
    const a = proj(0, S.refY - .5, 0);
    label(t, { id: 'ball', t0: LBL.tip[0], t1: LBL.tip[1], a, lx: LX, ly: a[1] - 260, name: 'Bila' });
  }
  // 4 · closed: the refill's length drawn on the pen
  if (t > LBL.dimEnd[0] - .05 && t < LBL.dimEnd[1] + .1) {
    const X = 12;
    dimension(t, { id: 'dimEnd', t0: LBL.dimEnd[0], t1: LBL.dimEnd[1], A: [X, ry0, 0], B: [X, ry1, 0], ext: [[[5.5, ry0, 0], [X + 3, ry0, 0]], [[5.5, ry1, 0], [X + 3, ry1, 0]]], text: '98,1 mm', sub: 'rezerva, în interior' });
  }
  // 5 · model note and title
  if (t > LBL.model[0] && t < LBL.model[1]) {
    const a = Math.min(fade(t, LBL.model[0], .4), 1 - fade(t, LBL.model[1] - .4, .4));
    g.globalAlpha = a; g.font = `500 22px ${MONO}`; g.fillStyle = DIM; g.fillText('MODEL · DIMENSIUNI PUBLICATE', 64, 120);
    if (a > .99) texts.push({ id: 'model', text: 'MODEL · DIMENSIUNI PUBLICATE', x0: 64, y0: 96, x1: 64 + g.measureText('MODEL · DIMENSIUNI PUBLICATE').width, y1: 128 });
  }
  if (t > LBL.title[0]) {
    const k0 = LBL.title[0];
    g.globalAlpha = fade(t, k0, .5); g.fillStyle = ACC; g.fillRect(64, 150, 56 * eo(seg(t, k0, k0 + .6)), 5);
    const items = [{ id: 'tT', font: `600 76px ${SANS}`, col: INK, text: 'Pixul cu clic', y: 250, d: .1 }, { id: 'tS', font: `500 22px ${MONO}`, col: DIM, text: "HOW IT'S BUILT · MODEL", y: 300, d: .3 }];
    for (const it of items) { const a = fade(t, k0 + it.d, .45); if (a <= 0) continue; g.globalAlpha = a; g.font = it.font; g.fillStyle = it.col; g.fillText(it.text, 64, it.y + (1 - a) * 10); if (a > .99) texts.push({ id: it.id, text: it.text, x0: 64, y0: it.y - 70, x1: 64 + g.measureText(it.text).width, y1: it.y + 12 }); }
  }
  // 6 · subtitles, bottom strip
  if (!Q.has('nosub')) for (const c of CUES) {
    if (t < c.t0 || t > c.t1) continue;
    const k = Math.min(fade(t, c.t0, .12), 1 - fade(t, c.t1 - .12, .12));
    g.globalAlpha = k; g.textAlign = 'center'; g.font = SUBFONT; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 16; g.fillStyle = INK;
    const lines = wrap(c.text, W - 280);   // Shorts safe area: clear of the right-hand buttons
    lines.forEach((l, i) => g.fillText(l, W / 2, H - 520 - (lines.length - 1 - i) * 58));
    g.shadowBlur = 0; g.textAlign = 'left';
  }
  g.globalAlpha = 1;
}

// ---------- events for the mixer ----------
const EV = [];
EV.push({ t: T.click0, type: 'click' }, { t: T.rel0 + .15, type: 'release' });
EV.push({ t: T.shellsOut, type: 'whoosh', pan: -.3 }, { t: T.shellsOut + .2, type: 'whoosh', pan: -.4 });
EV.push({ t: T.spreadOut, type: 'lift', pan: 0 }, { t: T.spreadOut + .18, type: 'lift', pan: 0 }, { t: T.spreadOut + .36, type: 'lift', pan: 0 });
for (let i = 0; i < 6; i++) EV.push({ t: +(LBL.column[0] + i * .16).toFixed(3), type: 'tick' });
EV.push({ t: LBL.dimL[0], type: 'pen' }, { t: LBL.dimD[0], type: 'pen' }, { t: LBL.cam[0], type: 'tick' }, { t: LBL.button[0], type: 'tick' });
EV.push({ t: T.collapse, type: 'whooshIn' }, { t: T.collapse + .6, type: 'settle' });
EV.push({ t: T.press1, type: 'pressStart' }, { t: T.click1, type: 'click' }, { t: T.rel1 + .28, type: 'catch' });
EV.push({ t: T.dive, type: 'dive' }, { t: LBL.tip[0], type: 'tick' });
EV.push({ t: T.press2, type: 'pressStart' }, { t: T.click2, type: 'click' }, { t: T.rel2, type: 'spring' }, { t: T.rel2 + .28, type: 'clack' });
EV.push({ t: T.reopen, type: 'whoosh', pan: 0 });
EV.push({ t: T.landPlastic, type: 'landPlastic' }, { t: T.landSpring, type: 'landSpring' }, { t: T.glint, type: 'glint' }, { t: T.shellsIn, type: 'thud' });
EV.push({ t: LBL.dimEnd[0], type: 'pen' }, { t: T.click3, type: 'click' }, { t: T.rel3 + .15, type: 'release' });
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;

window.render = t => { pose(t); setCamera(t); post.composer.render(); drawOverlay(t); };
window.TEXTS = () => texts;
await document.fonts.load(`600 46px Inter`); await document.fonts.load(`500 22px JBMono`); await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
