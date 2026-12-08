// Lacătul — How It's Built · Exploded Teardown (Lemo-Opuscar). render(t) draws one frame; everything is a function of t.
// World: millimetres, Y up, base of the padlock at y = 0, front face (keyway) towards +z. A schematic MODEL of a pin tumbler
// padlock (FACTS.md): no dimension is claimed on screen; the mechanism follows the cited description.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, ss, eo, track } from '/core/lib.js';
import { DUR, T, LBL, CAM, LINE, cueTimes } from './timeline.js';

const W = innerWidth, H = innerHeight;
const Q = new URLSearchParams(location.search);
const SSAA = +(Q.get('ssaa') || 2);
const CUE = cueTimes();

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .85;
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


// ---------- materials ----------
const M = {
  body: new THREE.MeshPhysicalMaterial({ color: '#3a3e45', roughness: .42, metalness: .55, clearcoat: .3, transparent: true }),
  plug: new THREE.MeshStandardMaterial({ color: '#d4ad5c', roughness: .28, metalness: 1, transparent: true }),
  slot: new THREE.MeshBasicMaterial({ color: '#0a0a0b' }),
  shackle: new THREE.MeshStandardMaterial({ color: '#d6d9dd', roughness: .2, metalness: 1, transparent: true }),
  keyPin: new THREE.MeshStandardMaterial({ color: '#c27a4e', roughness: .3, metalness: 1, emissive: '#ff6b3d', emissiveIntensity: 0 }),
  keyPinBad: new THREE.MeshStandardMaterial({ color: '#c27a4e', roughness: .3, metalness: 1, emissive: '#ff6b3d', emissiveIntensity: 0 }),
  driver: new THREE.MeshStandardMaterial({ color: '#cfd3d8', roughness: .25, metalness: 1, emissive: '#ff6b3d', emissiveIntensity: 0 }),
  spring: new THREE.MeshStandardMaterial({ color: '#d4d7db', roughness: .22, metalness: 1 }),
  keyGood: new THREE.MeshStandardMaterial({ color: '#b8923f', roughness: .36, metalness: 1 }),
  keyBad: new THREE.MeshStandardMaterial({ color: '#c3c7cc', roughness: .24, metalness: 1 }),
};
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const lathe = (pts, mat, seg = 32) => sh(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat));
function prism(w, d, r, h, y0, mat, bev = .8) {
  const s = new THREE.Shape(), x = w / 2 - r - bev, z = d / 2 - r - bev;
  s.absarc(x, z, r, 0, Math.PI / 2); s.absarc(-x, z, r, Math.PI / 2, Math.PI); s.absarc(-x, -z, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -z, r, 1.5 * Math.PI, 2 * Math.PI);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 16 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + bev, 0);
  return sh(new THREE.Mesh(g, mat));
}

// ---------- the padlock (schematic model) ----------
// plug axis along z (keyway on the front face, z+), pins vertical above it, springs above the pins
const PY = 14, PR = 6, SHEAR = PY + PR, ZP = [8, 4, 0, -4, -8], KP = [4.0, 6.0, 3.0, 7.0, 5.0], DRV = 5.5, CEIL = 31, REST = -2.5, TIP_IN = -10, PIN_R = 1.25;
const CUT_GOOD = KP.map(k => 6 - k);                 // the right key lifts every key pin's top to the shear line
const CUT_BAD = CUT_GOOD.map((c, i) => i === 3 ? 1.6 : c);   // the wrong key: one cut differs
const lock = new THREE.Group(); scene.add(lock);
const body = prism(40, 24, 4, 38, 0, M.body); body.renderOrder = 3; lock.add(body);
const plugG = new THREE.Group(); plugG.position.set(0, PY, 0); lock.add(plugG);
{
  const pg = new THREE.CylinderGeometry(PR, PR, 23.3, 48); pg.rotateX(Math.PI / 2); pg.translate(0, 0, .55);
  const plug = sh(new THREE.Mesh(pg, M.plug)); plug.renderOrder = 2; plugG.add(plug);
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 8.5), M.slot); slot.position.set(0, -.3, 12.22); plugG.add(slot);
}
// shackle: a steel U, long leg left
const shackle = new THREE.Group(); lock.add(shackle);
{
  const pts = [];
  for (let y = 24; y <= 52; y += 2) pts.push(new THREE.Vector3(-13, y, 0));
  for (let k = 1; k < 24; k++) { const a = Math.PI - k / 24 * Math.PI; pts.push(new THREE.Vector3(13 * Math.cos(a), 52 + 13 * Math.sin(a), 0)); }
  for (let y = 52; y >= 30; y -= 2) pts.push(new THREE.Vector3(13, y, 0));
  shackle.add(sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 3.1, 20, false), M.shackle)));
}
// pins: key pins ride in the plug (they turn with it), drivers and springs stay in the body
const keyPins = [], drivers = [], springs = [];
ZP.forEach((z, i) => {
  const k = lathe([[0, 0], [.55, .05], [1.0, .35], [PIN_R, .9], [PIN_R, KP[i]], [0, KP[i]]], i === 3 ? M.keyPinBad : M.keyPin, 24);
  k.position.z = z; plugG.add(k); keyPins.push(k);
  const d = lathe([[0, 0], [PIN_R, 0], [PIN_R, DRV], [0, DRV]], M.driver, 24); d.position.z = z; lock.add(d); drivers.push(d);
  const s = sh(new THREE.Mesh(springGeo(5), M.spring)); s.position.z = z; s.userData.len = 5; lock.add(s); springs.push(s);
});
function springGeo(len) {
  const turns = 7, R = 1.0, pts = [];
  for (let i = 0; i <= turns * 24; i++) { const a = i / 24 * Math.PI * 2, u = i / (turns * 24); pts.push(new THREE.Vector3(R * Math.cos(a), u * len, R * Math.sin(a))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, .16, 6, false);
}
const setSpring = (s, len) => { if (Math.abs(len - s.userData.len) < .02) return; s.geometry.dispose(); s.geometry = springGeo(len); s.userData.len = len; };
// keys: blade along z (tip at local z 0, bow toward +z), cut edge on top; u = distance from the tip
const U = ZP.map(z => z - TIP_IN);   // 18, 14, 10, 6, 2
function profile(cuts) {
  const ord = U.map((u, i) => [u, cuts[i]]).sort((a, b) => a[0] - b[0]), p = [[0, -2.2]];
  ord.forEach(([u, c], k) => { if (k) { const [u0, c0] = ord[k - 1]; p.push([(u0 + u) / 2, Math.min(3.9, Math.max(c0, c) + 1.4)]); } p.push([u - .45, c], [u + .45, c]); });
  p.push([21, 3.9], [27, 3.9]);
  return u => { if (u <= 0) return -2.2; for (let k = 1; k < p.length; k++) if (u <= p[k][0]) { const [a, ea] = p[k - 1], [b, eb] = p[k]; return ea + (eb - ea) * (u - a) / (b - a); } return 3.9; };
}
const PROF = { good: profile(CUT_GOOD), bad: profile(CUT_BAD) };
function makeKey(prof, mat) {
  const G = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(0, -4); s.lineTo(27, -4); s.lineTo(27, 3.9);
  for (let u = 27; u >= 0; u -= .2) s.lineTo(u, prof(u));
  s.lineTo(0, -4);
  const bg = new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: false }); bg.rotateY(-Math.PI / 2); bg.translate(.9, 0, 0);
  G.add(sh(new THREE.Mesh(bg, mat)));
  const b = new THREE.Shape(); b.absellipse(0, 0, 9, 10.5, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0, 5, 2.4, 0, Math.PI * 2, true); b.holes.push(h);
  const bw = new THREE.ExtrudeGeometry(b, { depth: 2.4, bevelEnabled: true, bevelThickness: .4, bevelSize: .4, bevelSegments: 2, curveSegments: 32 });
  bw.rotateY(-Math.PI / 2); bw.translate(1.2, 1.2, 0); const bm = sh(new THREE.Mesh(bw, mat)); bm.position.z = 27 + 9.5 - 1; G.add(bm);
  // shoulder
  const sg = new THREE.BoxGeometry(1.8, 9.4, 1.6); const shd = sh(new THREE.Mesh(sg, mat)); shd.position.set(0, 0, 26.8); G.add(shd);
  plugG.add(G); return G;
}
const KEY = { good: makeKey(PROF.good, M.keyGood), bad: makeKey(PROF.bad, M.keyBad) };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ color: '#000', opacity: .3 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -22; floor.receiveShadow = true; scene.add(floor);

// ---------- motion ----------
// insertion: 1 = fully in (tip at TIP_IN); 0 = tip at the face; negative = further out
const insGood = track([[0, [-.3]], [T.in0, [-.02]], [T.in0 + 1.1, [1]], [T.out0, [1]], [T.out0 + .6, [-.6]], [T.in1 - .7, [-.6]], [T.in1, [0]], [T.in1 + 2.8, [1]], [T.out1, [1]], [T.out1 + .55, [-.6]], [T.in3 - .7, [-.6]], [T.in3, [0]], [T.in3 + .9, [1]], [DUR, [1]]]);
const insBad = track([[0, [-.6]], [T.in2 - .5, [-.6]], [T.in2, [0]], [T.in2 + 1.6, [1]], [T.out2, [1]], [T.out2 + .5, [-.6]], [DUR, [-.6]]]);
const visGood = t => t < T.out0 + .6 || (t > T.in1 - .7 && t < T.out1 + .55) || t > T.hero - .1;
const visBad = t => t > T.in2 - .5 && t < T.out2 + .5;
const plugA = track([[0, [0]], [T.turn0, [0]], [T.turn0 + .45, [90]], [T.back0, [90]], [T.back0 + .4, [0]], [T.turn1, [0]], [T.turn1 + .55, [90]], [T.back1, [90]], [T.back1 + .4, [0]], [T.turn3, [0]], [T.turn3 + .45, [90]], [DUR, [90]]]);
const wob = (t, a) => 5 * Math.sin(Math.PI * seg(t, a, a + .22));
const lift = track([[0, [0]], [T.pop0, [0]], [T.pop0 + .14, [8]], [T.shut0 - .12, [8]], [T.shut0 + .1, [0]], [T.pop3, [0]], [T.pop3 + .14, [8]], [DUR, [8]]]);
const shellO = track([[0, [1]], [T.ghost, [1]], [T.ghost + .75, [0]], [T.shells, [0]], [T.shells + .6, [1]], [DUR, [1]]]);
const spreadK = t => ss(seg(t, T.spread, T.spread + .6)) * (1 - ss(seg(t, T.unspread, T.unspread + .5)));
const heroK = t => ss(seg(t, T.hero, T.hero + .9)) * (1 - ss(seg(t, T.heroBack, T.heroBack + .7)));
const HERO = { pos: [-22, 76, 20], ry: Math.PI / 2 };   // plug frame: in front of the lock, flat to the camera, tip left

const state = { pins: [] };
function keyUnder(i, t) {   // the key edge height under pin i (plug frame), or REST
  for (const k of ['good', 'bad']) {
    if (!(k === 'good' ? visGood(t) : visBad(t))) continue;
    const ins = (k === 'good' ? insGood : insBad)(t)[0];
    if (k === 'good' && heroK(t) > .001) continue;
    const tip = TIP_IN + (1 - ins) * 34, u = ZP[i] - tip;
    if (u >= 0 && u <= 27) return Math.max(REST, PROF[k](u));
  }
  return REST;
}
function pose(t) {
  const so = shellO(t)[0], sp = spreadK(t), hk = heroK(t);
  M.body.opacity = .1 + .9 * so; M.body.depthWrite = so > .9; body.castShadow = so > .5;
  M.plug.opacity = .3 + .7 * so; M.plug.depthWrite = so > .9;
  M.shackle.opacity = so; M.shackle.depthWrite = so > .9; shackle.visible = so > .01;
  const ang = plugA(t)[0] + wob(t, T.try1) + wob(t, T.try2) + wob(t, T.try3) + wob(t, T.try4);
  plugG.rotation.z = -ang * Math.PI / 180;
  shackle.position.y = lift(t)[0];
  for (const k of ['good', 'bad']) {
    const G = KEY[k], ins = (k === 'good' ? insGood : insBad)(t)[0];
    G.visible = k === 'good' ? visGood(t) : visBad(t);
    const tip = TIP_IN + (1 - ins) * 34;
    if (k === 'good' && hk > 0) {
      const w = .12 * Math.sin(t * 1.1);
      G.position.set(HERO.pos[0] * hk, HERO.pos[1] * hk, tip + (HERO.pos[2] - tip) * hk);
      G.rotation.set(0, (HERO.ry + w) * hk, 0);
    } else { G.position.set(0, 0, tip); G.rotation.set(0, 0, 0); }
  }
  state.pins = ZP.map((z, i) => {
    const b = keyUnder(i, t), kTop = b + KP[i];
    keyPins[i].position.y = b;
    const turned = Math.abs(ang) > 2;
    const dBot = turned ? Math.max(SHEAR, PY + kTop) + 1.5 * sp : PY + kTop + 1.5 * sp;
    drivers[i].position.y = dBot;
    const sBot = dBot + DRV + 1.5 * sp, sTop = CEIL + 3 * sp;
    springs[i].position.y = sBot; setSpring(springs[i], Math.max(1.5, sTop - sBot));
    return { b, kTop: PY + kTop, dBot, sBot, sTop };
  });
  M.driver.emissiveIntensity = .55 * Math.sin(Math.PI * seg(t, LBL.shear[0], LBL.shear[1])) ** 2;
  M.keyPinBad.emissiveIntensity = .8 * Math.sin(Math.PI * seg(t, LBL.wrong[0] - .3, LBL.wrong[1] + .2)) ** 2;
  Object.assign(state, { so, sp, hk, ang });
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
function shearLine(t, t0, t1, solid) {
  const k = eo(seg(t, t0, t0 + .5)), out = 1 - fade(t, t1 - .3, .3); if (k <= 0 || out <= 0) return;
  const a = proj(0, SHEAR, 12.5), b = proj(0, SHEAR, -11.5), e = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  g.globalAlpha = out; g.strokeStyle = ACC; g.lineWidth = solid ? 4 : 3; g.setLineDash(solid ? [] : [14, 10]);
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.stroke(); g.setLineDash([]);
}
function card(t, t0, t1, y, big, small, id) {
  const a = Math.min(fade(t, t0, .45), 1 - fade(t, t1 - .35, .35)); if (a <= 0) return;
  g.globalAlpha = a; g.fillStyle = ACC; g.fillRect(64, y - 74, 44 * eo(seg(t, t0, t0 + .5)), 4);
  g.fillStyle = INK; g.font = `600 64px ${SANS}`; g.fillText(big, 64, y + (1 - a) * 8);
  g.fillStyle = DIM; g.font = `500 22px ${MONO}`; g.fillText(small, 64, y + 42);
  if (a > .99) texts.push({ id, text: big + ' ' + small, x0: 64, y0: y - 60, x1: 64 + Math.max(g.measureText(small).width, 400), y1: y + 50 });
}
function drawOverlay(t) {
  texts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const S = state, P = S.pins;
  const mid = (i, a, b) => proj(0, (a + b) / 2, ZP[i]);
  // 1 · cylinder and pins
  if (t > LBL.plug[0] - .05 && t < LBL.pins[1] + .1) {
    const a = proj(0, PY - PR + .5, -6);
    label(t, { id: 'plug', t0: LBL.plug[0], t1: LBL.plug[1], a, lx: LX, ly: a[1] + 90, name: 'Cilindru', spec: 'se rotește cu cheia' });
    const b = mid(4, P[4].dBot, P[4].dBot + DRV);
    label(t, { id: 'pins', t0: LBL.pins[0], t1: LBL.pins[1], a: b, lx: LX, ly: b[1] - 200, name: '5 perechi de știfturi' });
  }
  if (t > LBL.keyPins[0] - .05 && t < LBL.keyPins[1] + .1) {
    const a = mid(3, P[3].kTop - KP[3], P[3].kTop);
    label(t, { id: 'kp', t0: LBL.keyPins[0], t1: LBL.keyPins[1], a, lx: LX, ly: a[1] + 170, name: 'Știfturi de jos', spec: 'lungimi diferite' });
    const b = mid(4, P[4].dBot, P[4].dBot + DRV);
    label(t, { id: 'drv', t0: LBL.drivers[0], t1: LBL.drivers[1], a: b, lx: LX, ly: b[1] - 120, name: 'Știfturi de sus' });
    const c = mid(4, P[4].sBot, P[4].sTop);
    label(t, { id: 'spr', t0: LBL.springs[0], t1: LBL.springs[1], a: c, lx: LX, ly: c[1] - 260, name: 'Arcuri', spec: 'apasă în jos' });
  }
  // 2 · the shear line: blocked, aligned, blocked by one pin
  if (t > LBL.shear[0] - .05 && t < LBL.shear[1] + .1) {
    shearLine(t, LBL.shear[0], LBL.shear[1], false);
    const a = proj(0, SHEAR, -11.5);
    label(t, { id: 'shear', t0: LBL.shear[0] + .3, t1: LBL.shear[1], a, lx: LX, ly: a[1] + 260, name: 'Linia de separație', spec: 'știfturile de sus o blochează' });
  }
  if (t > LBL.aligned[0] - .05 && t < LBL.aligned[1] + .1) {
    shearLine(t, LBL.aligned[0], LBL.aligned[1], true);
    const a = proj(0, SHEAR, -11.5);
    label(t, { id: 'aligned', t0: LBL.aligned[0] + .3, t1: LBL.aligned[1], a, lx: LX, ly: a[1] + 260, name: 'Toate pe linie' });
  }
  if (t > LBL.wrong[0] - .05 && t < LBL.wrong[1] + .1) {
    shearLine(t, LBL.wrong[0], LBL.wrong[1], false);
    const a = proj(0, SHEAR + .8, ZP[3]);
    label(t, { id: 'wrong', t0: LBL.wrong[0] + .2, t1: LBL.wrong[1], a, lx: LX, ly: a[1] - 220, name: 'În cale', spec: 'o singură tăietură diferită' });
  }
  // 3 · history cards, and the key's cuts
  card(t, LBL.egypt[0], LBL.egypt[1], 330, '≈ 2000 î.Hr.', 'EGIPT · PRINCIPIUL, POSIBIL', 'egypt');
  card(t, LBL.yale[0], LBL.yale[1], 520, '1861', 'LINUS YALE JR. · CHEIA PLATĂ CU ZIMȚI', 'yale');
  if (t > LBL.cuts[0] - .05 && t < LBL.cuts[1] + .1) {
    const v = new THREE.Vector3(0, PROF.good(U[2]), U[2]); KEY.good.localToWorld(v);
    const a = proj(v.x, v.y, v.z);
    label(t, { id: 'cuts', t0: LBL.cuts[0], t1: LBL.cuts[1], a, lx: LX, ly: a[1] + 200, name: 'Zimți', spec: 'câte unul pentru fiecare știft' });
  }
  // 4 · model note and title
  if (t > LBL.model[0] && t < LBL.model[1]) {
    const a = Math.min(fade(t, LBL.model[0], .4), 1 - fade(t, LBL.model[1] - .4, .4)), s = 'MODEL SCHEMATIC';
    g.globalAlpha = a; g.font = `500 22px ${MONO}`; g.fillStyle = DIM; g.fillText(s, 64, 120);
    if (a > .99) texts.push({ id: 'model', text: s, x0: 64, y0: 96, x1: 64 + g.measureText(s).width, y1: 128 });
  }
  if (t > LBL.title[0]) {
    const k0 = LBL.title[0];
    g.globalAlpha = fade(t, k0, .5); g.fillStyle = ACC; g.fillRect(64, 150, 56 * eo(seg(t, k0, k0 + .6)), 5);
    const items = [{ id: 'tT', font: `600 76px ${SANS}`, col: INK, text: 'Lacătul', y: 250, d: .1 }, { id: 'tS', font: `500 22px ${MONO}`, col: DIM, text: "HOW IT'S BUILT · MODEL", y: 300, d: .3 }];
    for (const it of items) { const a = fade(t, k0 + it.d, .45); if (a <= 0) continue; g.globalAlpha = a; g.font = it.font; g.fillStyle = it.col; g.fillText(it.text, 64, it.y + (1 - a) * 10); if (a > .99) texts.push({ id: it.id, text: it.text, x0: 64, y0: it.y - 70, x1: 64 + g.measureText(it.text).width, y1: it.y + 12 }); }
  }
  // 5 · subtitles, raised clear of the Shorts interface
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
// a tick each time a pin is dropped by the key's cuts (a local maximum of its height), sampled at 240 Hz
{
  const prev = ZP.map(() => [REST, REST]);
  for (let t = 0; t < DUR; t += 1 / 240) {
    ZP.forEach((z, i) => { const b = keyUnder(i, t), [p2, p1] = prev[i]; if (p1 > p2 + 1e-4 && p1 > b + 1e-4 && p1 > REST + .5) EV.push({ t: +t.toFixed(3), type: 'pin', pan: (i - 2) * .15 }); prev[i] = [p1, b]; });
  }
}
EV.push({ t: T.in0, type: 'keyIn' }, { t: T.in1, type: 'keyIn' }, { t: T.in2, type: 'keyIn' }, { t: T.in3, type: 'keyIn' });
EV.push({ t: T.turn0, type: 'turn' }, { t: T.pop0, type: 'pop' }, { t: T.back0, type: 'turnBack' }, { t: T.shut0, type: 'shut' });
EV.push({ t: T.ghost, type: 'glass' }, { t: T.ghost + .2, type: 'whoosh', pan: .2 });
for (const k of ['plug', 'pins', 'keyPins', 'drivers', 'springs', 'aligned', 'cuts']) EV.push({ t: LBL[k][0], type: 'tick' });
EV.push({ t: T.spread, type: 'lift' }, { t: T.unspread, type: 'settle' });
EV.push({ t: LBL.shear[0], type: 'pen' }, { t: T.try1, type: 'block' }, { t: T.try2, type: 'block' });
EV.push({ t: T.turn1, type: 'turn' }, { t: T.back1, type: 'turnBack' });
EV.push({ t: LBL.wrong[0], type: 'pen' }, { t: T.try3, type: 'block' }, { t: T.try4, type: 'block' });
EV.push({ t: T.shells, type: 'whooshIn' }, { t: LBL.egypt[0], type: 'card' }, { t: LBL.yale[0], type: 'card' });
EV.push({ t: T.turn3, type: 'turn' }, { t: T.pop3, type: 'pop' }, { t: LBL.title[0], type: 'tick' });
LINE.forEach((t, i) => EV.push({ t, type: 'line', i }));
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR; window.LINE = LINE; window.CUES = CUE;

window.render = t => { pose(t); setCamera(t); post.composer.render(); drawOverlay(t); };
window.TEXTS = () => texts;
await document.fonts.load(`600 46px Inter`); await document.fonts.load(`500 22px JBMono`); await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
