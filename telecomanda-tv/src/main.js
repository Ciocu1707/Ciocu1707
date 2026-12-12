// Telecomanda — How It's Built · Exploded Teardown (Lemo-Opuscar). render(t) draws one frame; everything is a function of t.
// World units: millimetres. The remote lies on a table (y up), buttons up, its LED end toward −z, where the TV stands.
// A schematic MODEL of an infrared remote (FACTS.md): rubber keypad with conductive pills → contact pads on the board →
// microcontroller → code → IR LED → the TV's IR sensor.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, ss, eo, eio, track, mulberry } from '/core/lib.js';
import { DUR, T, LBL, CAM, LINE, cueTimes } from './timeline.js';

const W = innerWidth, H = innerHeight;
const Q = new URLSearchParams(location.search);
const SSAA = +(Q.get('ssaa') || 2);
const CUE = cueTimes();

// ---------- renderer / scene: a soft slate studio, warm key, cool rim ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, 5, 8000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: 3, aoThickness: 3, aoScale: 1.2, aoAmt: .4 });
post.bloom.strength = .45; post.bloom.radius = .55; post.bloom.threshold = 1.2;
post.vig.uniforms.amt.value = .3; post.vig.uniforms.contrast.value = .05; post.vig.uniforms.warm.value = .12;
const BG = '#2a3038';
{
  const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d');
  const lin = g.createLinearGradient(0, 0, 0, 960); lin.addColorStop(0, '#3d4552'); lin.addColorStop(1, BG);
  g.fillStyle = lin; g.fillRect(0, 0, 540, 960);
  const gr = g.createRadialGradient(270, 330, 20, 270, 360, 520);
  gr.addColorStop(0, 'rgba(255,214,186,.16)'); gr.addColorStop(1, 'rgba(255,214,186,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 540, 960);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx;
}
scene.fog = new THREE.Fog(BG, 1500, 3600);
const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
scene.environmentIntensity = .55; scene.environmentRotation = new THREE.Euler(0, 1.2, 0);
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#ffe6cf', 1.9);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 20, far: 2400 });
key.shadow.bias = -.0004; key.shadow.normalBias = .15; key.shadow.radius = 6;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#cfe0ff', 3, 160, 300); scene.add(rim);
const top = new THREE.RectAreaLight('#fff4ea', .7, 300, 300); scene.add(top);
scene.add(new THREE.HemisphereLight('#d6deea', '#3a3028', .35));
// the table: a soft spot of light under the remote that falls off into the background
{
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  const gr = g.createRadialGradient(512, 512, 10, 512, 512, 512);
  gr.addColorStop(0, '#6d7684'); gr.addColorStop(.35, '#4a525e'); gr.addColorStop(1, BG);
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshStandardMaterial({ map: tx, roughness: .92, metalness: 0 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, -.05, -300); fl.receiveShadow = true; scene.add(fl);
}

// ---------- materials ----------
const M = {
  shell: new THREE.MeshStandardMaterial({ color: '#3c424b', roughness: .55, metalness: .05 }),
  shellIn: new THREE.MeshStandardMaterial({ color: '#2f343b', roughness: .7, metalness: 0 }),
  window: new THREE.MeshStandardMaterial({ color: '#1c1420', roughness: .15, metalness: 0, emissive: '#c45cff', emissiveIntensity: 0 }),
  sheet: new THREE.MeshStandardMaterial({ color: '#d6d1c8', roughness: .75, metalness: 0, transparent: true }),
  key: new THREE.MeshStandardMaterial({ color: '#ebe6dd', roughness: .7, metalness: 0, transparent: true }),
  power: new THREE.MeshStandardMaterial({ color: '#ff7062', roughness: .6, metalness: 0, transparent: true }),
  nav: new THREE.MeshStandardMaterial({ color: '#aab3c0', roughness: .6, metalness: 0, transparent: true }),
  rocker: new THREE.MeshStandardMaterial({ color: '#cdd2d9', roughness: .65, metalness: 0, transparent: true }),
  pill: new THREE.MeshStandardMaterial({ color: '#17181b', roughness: .45, metalness: .2 }),
  pcb: new THREE.MeshStandardMaterial({ color: '#1d5a49', roughness: .5, metalness: .1 }),
  chip: new THREE.MeshStandardMaterial({ color: '#16181b', roughness: .35, metalness: .2, emissive: '#3fffd2', emissiveIntensity: 0 }),
  pin: new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: .25, metalness: 1 }),
  led: new THREE.MeshPhysicalMaterial({ color: '#5a3d78', roughness: .05, metalness: 0, transmission: .2, clearcoat: 1, emissive: '#d070ff', emissiveIntensity: 0 }),
  batt: new THREE.MeshStandardMaterial({ color: '#2f6fd8', roughness: .35, metalness: .4 }),
  cap: new THREE.MeshStandardMaterial({ color: '#d5d9de', roughness: .25, metalness: 1 }),
  xtal: new THREE.MeshStandardMaterial({ color: '#c9ced4', roughness: .2, metalness: 1 }),
  elco: new THREE.MeshStandardMaterial({ color: '#e0a64a', roughness: .5, metalness: 0 }),
  tv: new THREE.MeshStandardMaterial({ color: '#1c1f24', roughness: .4, metalness: .3 }),
  ir: new THREE.MeshBasicMaterial({ color: '#ff5aa8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
};
const KEYMATS = ['sheet', 'key', 'power', 'nav', 'rocker'];
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
// an outline shape extruded upward (+y) from y0, thickness d; shape coordinates are (x, −z)
const extY = (shape, d, mat, y0 = 0, bev = .4) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.05, d - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 20 });
  g.translate(0, 0, bev); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return sh(new THREE.Mesh(g, mat));
};
const rrect = (x0, z0, x1, z1, r, s = new THREE.Shape()) => {   // rounded rectangle in (x, −z)
  const a = -z1, b = -z0;   // shape y range
  s.moveTo(x0 + r, a); s.lineTo(x1 - r, a); s.quadraticCurveTo(x1, a, x1, a + r); s.lineTo(x1, b - r); s.quadraticCurveTo(x1, b, x1 - r, b);
  s.lineTo(x0 + r, b); s.quadraticCurveTo(x0, b, x0, b - r); s.lineTo(x0, a + r); s.quadraticCurveTo(x0, a, x0 + r, a); return s;
};
const circ = (x, z, r, s = new THREE.Shape()) => { s.absarc(x, -z, r, 0, Math.PI * 2, false); return s; };
const holeOf = (sh0) => { const p = new THREE.Path(); p.setFromPoints(sh0.getPoints(24).reverse()); return p; };
const capsule = (x, z0, z1, w) => rrect(x - w / 2, z0, x + w / 2, z1, w / 2 - .01);

// ---------- the remote ----------
// Layout (x across, z along; the LED end is z = −95). Buttons: power, digits 1–0, navigation ring + OK, two rockers, mute, 4 colour keys.
const BTN = [];
BTN.push({ id: 'power', kind: 'round', x: -13, z: -76, r: 4.4, mat: 'power', icon: 'power' });
BTN.push({ id: 'src', kind: 'round', x: 13, z: -76, r: 4.4, mat: 'rocker', icon: 'src' });
const DIG = [['1', -13, -61], ['2', 0, -61], ['3', 13, -61], ['4', -13, -50], ['5', 0, -50], ['6', 13, -50], ['7', -13, -39], ['8', 0, -39], ['9', 13, -39], ['0', 0, -28]];
for (const [d, x, z] of DIG) BTN.push({ id: 'd' + d, kind: 'round', x, z, r: 4.3, mat: 'key', icon: d });
BTN.push({ id: 'ring', kind: 'ring', x: 0, z: -5, r: 13, ri: 7.6, mat: 'nav' });
BTN.push({ id: 'ok', kind: 'round', x: 0, z: -5, r: 6, mat: 'key', icon: 'OK' });
BTN.push({ id: 'vol', kind: 'caps', x: -14, z0: 14, z1: 34, w: 8.5, mat: 'rocker', icon: '±' });
BTN.push({ id: 'ch', kind: 'caps', x: 14, z0: 14, z1: 34, w: 8.5, mat: 'rocker', icon: '±' });
BTN.push({ id: 'mute', kind: 'round', x: 0, z: 22, r: 3.4, mat: 'rocker' });
for (const [i, col] of ['#ff8a7a', '#79d9a2', '#ffd772', '#78b2ff'].entries()) {
  M['ck' + i] = new THREE.MeshStandardMaterial({ color: col, roughness: .6, metalness: 0, transparent: true }); KEYMATS.push('ck' + i);
  BTN.push({ id: 'ck' + i, kind: 'round', x: -15 + 10 * i, z: 58, r: 3.3, mat: 'ck' + i });
}
const outline = b => b.kind === 'round' ? circ(b.x, b.z, b.r) : b.kind === 'caps' ? capsule(b.x, b.z0, b.z1, b.w) : circ(b.x, b.z, b.r);
const bc = b => b.kind === 'caps' ? [b.x, (b.z0 + b.z1) / 2] : [b.x, b.z];

const remote = new THREE.Group(); scene.add(remote);
const Y = { bot0: 0, pcb0: 9, pcb1: 10.6, key0: 11.6, top0: 12.4, top1: 19.4 };
const SX = 24, SZ0 = -95, SZ1 = 92, SR = 14;
// bottom shell: a tub with a floor
const gBot = new THREE.Group(); remote.add(gBot);
{
  const o = rrect(-SX, SZ0, SX, SZ1, SR); o.holes.push(holeOf(rrect(-SX + 2, SZ0 + 2, SX - 2, SZ1 - 2, SR - 2)));
  gBot.add(extY(o, Y.top0, M.shell, 0, 1));
  gBot.add(extY(rrect(-SX + 1, SZ0 + 1, SX - 1, SZ1 - 1, SR - 1), 2, M.shellIn, 0, 0));
}
// batteries: two AAA cells in the back half
const gBat = new THREE.Group(); remote.add(gBat);
for (const [x, s] of [[-6.2, 1], [6.2, -1]]) {
  const b = new THREE.Group(); b.position.set(x, 7.4, 42); b.rotation.x = Math.PI / 2;
  const body = sh(new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 40, 40), M.batt)); b.add(body);
  for (const e of [1, -1]) { const c = sh(new THREE.Mesh(new THREE.CylinderGeometry(5.15, 5.15, 2.2, 40), M.cap)); c.position.y = e * 21; b.add(c); }
  const nub = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.6, 20), M.cap)); nub.position.y = s * 22.6; b.add(nub);
  gBat.add(b);
}
// the board: drawn pads and traces, the chip, a crystal, a capacitor and the LED at the tip
const PCB = { x0: -21.5, x1: 21.5, z0: -89, z1: 68 };
const CHIP = [0, 41], LEDP = [0, -91];
const gPCB = new THREE.Group(); remote.add(gPCB);
const toC = (x, z, c) => [(x - PCB.x0) / (PCB.x1 - PCB.x0) * c.width, (z - PCB.z0) / (PCB.z1 - PCB.z0) * c.height];
function pcbCanvas(draw) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * (PCB.z1 - PCB.z0) / (PCB.x1 - PCB.x0)); draw(c.getContext('2d'), c); return c; }
const S_ = 512 / (PCB.x1 - PCB.x0);   // canvas px per mm
const ROUTE_A = [[0, -61], [-7.5, -61], [-7.5, 8], [-7.5, 41], [-5, 41]];   // pad 2 → chip
const ROUTE_B = [[5, 41], [8, 41], [8, 4], [19, -8], [19, -84], [3, -84], [0, -88]];   // chip → LED
function path(g, c, pts) { g.beginPath(); pts.forEach(([x, z], i) => { const [u, v] = toC(x, z, c); i ? g.lineTo(u, v) : g.moveTo(u, v); }); }
function padArt(g, c, b, col) {   // interdigitated contact pad: two combs that the pill bridges
  const [x, z] = bc(b), r = b.kind === 'caps' ? 3.6 : Math.min(b.r, 5.2) * .82, [u, v] = toC(x, z, c), R = r * S_;
  g.save(); g.translate(u, v); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(0, 0, R + 4, 0, 7); g.fill();
  g.strokeStyle = col; g.lineWidth = .62 * S_ * .55; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
  const n = 4; for (let i = -n; i <= n; i++) { const yy = i * R / (n + .6), hw = Math.sqrt(Math.max(0, R * R - yy * yy)) * .86; g.beginPath(); if (i % 2) { g.moveTo(-hw, yy); g.lineTo(hw * .55, yy); } else { g.moveTo(-hw * .55, yy); g.lineTo(hw, yy); } g.stroke(); }
  g.restore();
}
const pcbTex = pcbCanvas((g, c) => {
  g.fillStyle = '#1f5f4d'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#2b7a62'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const b of BTN) { if (b.id === 'ring') continue; const [x, z] = bc(b); path(g, c, [[x, z], [x < -1 ? -17 : x > 1 ? 17 : x, z], [x < -1 ? -17 : x > 1 ? 17 : 0, 30], [CHIP[0] + (x < 0 ? -5 : 5), 38]]); g.stroke(); }
  path(g, c, ROUTE_A); g.stroke(); path(g, c, ROUTE_B); g.stroke();
  g.strokeStyle = '#2b7a62'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { path(g, c, [[-20, -80 + i * 10], [-19, -78 + i * 10]]); g.stroke(); }
  for (const b of BTN) if (b.id !== 'ring') padArt(g, c, b, '#e3b75e');
  for (let a = 0; a < 8; a++) { const an = a * Math.PI / 4; padArt(g, c, { kind: 'round', x: 10.3 * Math.cos(an), z: -5 + 10.3 * Math.sin(an), r: 2.6 }, '#e3b75e'); }
  g.fillStyle = '#e8edf0'; g.font = `600 ${2.2 * S_}px sans-serif`; g.textAlign = 'left';
  g.fillText('IR-RC  v1', ...toC(-19, 64, c)); g.fillText('U1', ...toC(-9.5, 47, c)); g.fillText('D1', ...toC(3, -80, c));
});
const glowCanvas = pts => pcbCanvas((g, c) => {
  g.strokeStyle = '#7dffe0'; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#3fffd2'; g.shadowBlur = 18;
  g.lineWidth = 9; path(g, c, pts); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#eafff9'; path(g, c, pts); g.stroke();
});
{
  const board = sh(new THREE.Mesh(new THREE.BoxGeometry(PCB.x1 - PCB.x0, Y.pcb1 - Y.pcb0, PCB.z1 - PCB.z0), M.pcb));
  board.position.set(0, (Y.pcb0 + Y.pcb1) / 2, (PCB.z0 + PCB.z1) / 2); gPCB.add(board);
  const mk = (cv, mat) => { const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; mat.map = tx; const p = new THREE.Mesh(new THREE.PlaneGeometry(PCB.x1 - PCB.x0, PCB.z1 - PCB.z0), mat); p.rotation.x = -Math.PI / 2; p.position.set(0, Y.pcb1 + .02, (PCB.z0 + PCB.z1) / 2); return p; };
  const face = mk(pcbTex, new THREE.MeshStandardMaterial({ roughness: .45, metalness: .15 })); face.receiveShadow = true; gPCB.add(face);
  M.glowA = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  M.glowB = M.glowA.clone();
  const ga = mk(glowCanvas(ROUTE_A), M.glowA); ga.position.y += .03; gPCB.add(ga);
  const gb = mk(glowCanvas(ROUTE_B), M.glowB); gb.position.y += .04; gPCB.add(gb);
  // chip with two rows of pins
  const ch = sh(new THREE.Mesh(new THREE.BoxGeometry(9, 1.6, 9), M.chip)); ch.position.set(CHIP[0], Y.pcb1 + .8, CHIP[1]); gPCB.add(ch);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const p = sh(new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, .7), M.pin)); p.position.set(CHIP[0] + s * 5.1, Y.pcb1 + .25, CHIP[1] - 3.2 + i * 1.6); gPCB.add(p); }
  const xt = sh(new THREE.Mesh(new THREE.CapsuleGeometry(1.6, 5, 6, 16), M.xtal)); xt.rotation.z = Math.PI / 2; xt.position.set(12, Y.pcb1 + 1.7, 52); gPCB.add(xt);
  const el = sh(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 5, 24), M.elco)); el.position.set(-12, Y.pcb1 + 2.5, 52); gPCB.add(el);
  // the IR LED: a dome on two legs, lying along −z at the tip
  const led = new THREE.Group(); led.position.set(LEDP[0], Y.pcb1 + 2.8, LEDP[1]); gPCB.add(led);
  const body = sh(new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 4.2, 28), M.led)); body.rotation.x = Math.PI / 2; led.add(body);
  const dome = sh(new THREE.Mesh(new THREE.SphereGeometry(2.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.led)); dome.rotation.x = -Math.PI / 2; dome.position.z = -2.1; led.add(dome);
  for (const s of [-1, 1]) { const l = sh(new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 6, 8), M.pin)); l.rotation.x = Math.PI / 2; l.position.set(s * 1.2, -1.4, 4.5); led.add(l); }
}
// rubber keypad: a sheet, the buttons standing up through it, a black pill under each button
const gKey = new THREE.Group(); remote.add(gKey);
const keyPiv = new THREE.Group(); gKey.add(keyPiv);    // flips about the remote's long axis
const KH = { sheet: 1.4, top: 8.6 };
const BMESH = {};
function iconTex(icon) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = g.strokeStyle = '#3a3f47'; g.lineWidth = 9; g.lineCap = 'round';
  if (icon === 'power') { g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(64, 68, 30, -Math.PI * .32, Math.PI * 1.32); g.stroke(); g.beginPath(); g.moveTo(64, 26); g.lineTo(64, 64); g.stroke(); }
  else if (icon === 'src') { g.lineWidth = 7; g.strokeRect(36, 42, 56, 40); g.beginPath(); g.moveTo(64, 82); g.lineTo(64, 96); g.stroke(); }
  else if (icon === '±') { g.font = '700 56px sans-serif'; g.textAlign = 'center'; g.fillText('+', 64, 50); g.fillText('–', 64, 112); }
  else { g.font = `700 ${icon.length > 1 ? 44 : 66}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 64, 68); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
{
  const sheet = rrect(-SX + 2.4, SZ0 + 3, SX - 2.4, SZ1 - 3, SR - 3);
  keyPiv.add(extY(sheet, KH.sheet, M.sheet, 0, .3));
  for (const b of BTN) {
    const g = new THREE.Group(); const [x, z] = bc(b); g.position.set(x, 0, z); keyPiv.add(g); BMESH[b.id] = g;
    const mat = M[b.mat];
    if (b.kind === 'round') {
      const top = b.icon ? (() => { const m = mat.clone(); m.map = iconTex(b.icon); return m; })() : mat;
      if (b.icon) KEYMATS.push(top);
      const cyl = sh(new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r * 1.04, KH.top - KH.sheet, 40), [mat, top, mat]));
      cyl.position.y = (KH.top + KH.sheet) / 2; g.add(cyl);
      const crown = sh(new THREE.Mesh(new THREE.SphereGeometry(b.r, 40, 8, 0, Math.PI * 2, 0, .32), top)); crown.scale.y = .5; crown.position.y = KH.top - b.r * Math.cos(.32) * .5; g.add(crown);
    } else if (b.kind === 'caps') {
      g.add(extY(capsule(0, b.z0 - z, b.z1 - z, b.w), KH.top + .6 - KH.sheet, mat, KH.sheet, 1));
      const ic = new THREE.Mesh(new THREE.PlaneGeometry(b.w * .8, b.w * .8), new THREE.MeshBasicMaterial({ map: iconTex('±'), transparent: true, opacity: .8, blending: THREE.MultiplyBlending }));
      ic.rotation.x = -Math.PI / 2; ic.position.y = KH.top + .62; ic.scale.set(1, 2, 1); g.add(ic);
    } else {
      const s = circ(0, 0, b.r); s.holes.push(holeOf(circ(0, 0, b.ri)));
      g.add(extY(s, KH.top - .4 - KH.sheet, mat, KH.sheet, .8));
    }
    // the pill under it (a ring button gets four)
    const pills = b.kind === 'ring' ? [0, 1, 2, 3].map(i => [10.3 * Math.cos(i * Math.PI / 2), 10.3 * Math.sin(i * Math.PI / 2), 2.3]) : [[0, 0, b.kind === 'caps' ? 3 : Math.min(b.r, 5.2) * .75]];
    for (const [px, pz, pr] of pills) {
      const p = sh(new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, .9, 32), M.pill)); p.position.set(px, -.45, pz); g.add(p);
      if (b.kind === 'caps') for (const e of [-6, 6]) { const q = p.clone(); q.position.z = e; g.add(q); }
      if (b.kind === 'caps') p.visible = false;
    }
  }
}
// top shell, with a hole for every button, and the dark IR window at the tip
const gTop = new THREE.Group(); remote.add(gTop);
{
  const o = rrect(-SX, SZ0, SX, SZ1, SR);
  for (const b of BTN) { if (b.id === 'ok') continue; const s = b.kind === 'caps' ? capsule(b.x, b.z0 - .6, b.z1 + .6, b.w + 1.2) : circ(b.x, b.z, b.r + .6); o.holes.push(holeOf(s)); }
  gTop.add(extY(o, Y.top1 - Y.top0, M.shell, Y.top0, 1.6));
  { const c = document.createElement('canvas'); c.width = 256; c.height = 100; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 100);
    const gr = g.createRadialGradient(128, 50, 2, 128, 50, 60); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.25, '#d68cff'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 100);
    M.window.emissiveMap = new THREE.CanvasTexture(c); M.window.emissive.set('#ffffff'); M.window.color.set('#120d16'); }
  const w = sh(new THREE.Mesh(new THREE.BoxGeometry(26, 10, 1.6), M.window)); w.position.set(0, 13.5, SZ0 - 1.5); gTop.add(w);
}

// ---------- the TV at the far end of the table ----------
const TVP = { z: -700, y0: 44, w: 330, h: 190 };
const tv = new THREE.Group(); tv.position.set(0, 0, TVP.z); scene.add(tv);
const SCR = (() => {   // two channels and the static between them
  const mk = draw => { const c = document.createElement('canvas'); c.width = 640; c.height = 368; draw(c.getContext('2d'), c); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  const osd = (g, n) => { g.font = '700 54px sans-serif'; g.textAlign = 'right'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(n, 610, 70); g.fillStyle = '#9dffb0'; g.fillText(n, 610, 70); };
  const ch1 = mk((g) => {
    const s = g.createLinearGradient(0, 0, 0, 368); s.addColorStop(0, '#ff9a6b'); s.addColorStop(.55, '#ffd39a'); s.addColorStop(1, '#f2b98a'); g.fillStyle = s; g.fillRect(0, 0, 640, 368);
    g.fillStyle = '#fff2c9'; g.beginPath(); g.arc(420, 190, 52, 0, 7); g.fill();
    for (const [y, col] of [[250, '#b86a5e'], [290, '#8c4e57'], [330, '#5e3a4f']]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 368); for (let x = 0; x <= 640; x += 20) g.lineTo(x, y + 26 * Math.sin(x / 90 + y)); g.lineTo(640, 368); g.fill(); }
    osd(g, '1');
  });
  const ch2 = mk((g) => {
    const s = g.createLinearGradient(0, 0, 0, 368); s.addColorStop(0, '#7cc8ff'); s.addColorStop(.6, '#cdeeff'); s.addColorStop(.61, '#2b8fd0'); s.addColorStop(1, '#16609c'); g.fillStyle = s; g.fillRect(0, 0, 640, 368);
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(300, 222); g.lineTo(300, 120); g.lineTo(360, 214); g.fill(); g.beginPath(); g.moveTo(296, 222); g.lineTo(296, 140); g.lineTo(250, 214); g.fill();
    g.fillStyle = '#e4574b'; g.beginPath(); g.moveTo(236, 224); g.lineTo(372, 224); g.lineTo(356, 244); g.lineTo(252, 244); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); const y = 262 + i * 12; g.moveTo(40 + i * 37, y); g.lineTo(110 + i * 41, y); g.stroke(); }
    osd(g, '2');
  });
  const stat = mk((g) => { const R = mulberry(7); for (let y = 0; y < 368; y += 4) for (let x = 0; x < 640; x += 4) { const v = 60 + R() * 170 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 4, 4); } });
  return { ch1, ch2, stat };
})();
const screenMat = new THREE.MeshBasicMaterial({ map: SCR.ch1, color: '#dcdcdc' });
{
  const fr = sh(new THREE.Mesh(new THREE.BoxGeometry(TVP.w + 12, TVP.h + 14, 8), M.tv)); fr.position.set(0, TVP.y0 + TVP.h / 2, 0); tv.add(fr);
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(TVP.w, TVP.h), screenMat); sc.position.set(0, TVP.y0 + TVP.h / 2 + 1.5, 4.05); tv.add(sc);
  const neck = sh(new THREE.Mesh(new THREE.BoxGeometry(30, 40, 10), M.tv)); neck.position.set(0, 20, -6); tv.add(neck);
  const foot = sh(new THREE.Mesh(new THREE.BoxGeometry(140, 4, 70), M.tv)); foot.position.set(0, 2, -6); tv.add(foot);
  const rx = new THREE.Mesh(new THREE.BoxGeometry(12, 4, 1), new THREE.MeshStandardMaterial({ color: '#3b1020', roughness: .1, emissive: '#ff3355', emissiveIntensity: .25 })); rx.position.set(TVP.w / 2 - 22, TVP.y0 - 3.5, 4.3); tv.add(rx);
}
const RX = new THREE.Vector3(TVP.w / 2 - 22, TVP.y0 - 3.5, TVP.z + 5);
const tvLight = new THREE.RectAreaLight('#ffd0a8', 0, TVP.w, TVP.h); tvLight.position.set(0, TVP.y0 + TVP.h / 2, TVP.z + 6); tvLight.lookAt(0, TVP.y0 + TVP.h / 2, 0); scene.add(tvLight);

// IR pulses: rings that fly out of the LED (a drawing of light that the eye cannot see)
const RINGS = [];
for (let i = 0; i < 40; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(.78, 1, 48), M.ir.clone()); r.visible = false; scene.add(r); RINGS.push(r); }

// ---------- motion ----------
const ramp = (t, a, b) => eio(seg(t, a, b));
function pressAmt(t) {   // button 2: quick presses, and a long one for the close-up
  let p = 0;
  for (const t0 of [T.press0, T.press2, T.press3, T.press4, T.press5]) p = Math.max(p, Math.min(eo(seg(t, t0, t0 + .08)), 1 - ss(seg(t, t0 + .22, t0 + .38))));
  p = Math.max(p, Math.min(eo(seg(t, T.press1, T.press1 + .25)), 1 - ss(seg(t, T.release1, T.release1 + .3))));
  return p;
}
const flash = (t, t0, d = .5) => t < t0 ? 0 : Math.exp(-(t - t0) / d);
const state = {};
function pose(t) {
  const ex = ramp(t, T.ex0, T.ex1) * (1 - ramp(t, T.as0, T.as1));
  const kdown = ramp(t, T.kdown0, T.kdown1) * (1 - ramp(t, T.kup0, T.kup1));
  const pcbY = 26 * ex, keyY = 62 * ex - (62 - 30) * kdown * ex;
  const lift = ramp(t, T.kup0, T.kup1 + .3) * (1 - ramp(t, T.as0 - .3, T.as1));
  gTop.position.y = (104 + 70 * lift) * ex; gKey.position.y = Y.key0 + keyY + 50 * lift * ex; gPCB.position.y = pcbY; gBat.position.y = 9 * ex; gBot.position.y = 0;
  // the keypad turns over (about its long axis) to show the pills, then back
  const fl = ramp(t, T.flip0, T.flip1) * (1 - ramp(t, T.unflip0, T.unflip1));
  keyPiv.rotation.z = 2.75 * fl; keyPiv.position.y = 0;
  // pressing button 2: it travels down until its pill meets the pads (gap: 1 mm assembled, 4 mm in the close-up)
  const gap = 1 + (keyY - pcbY) * (ex > .5 ? 1 : 0) - (ex > .5 ? 0 : 0);
  const p = pressAmt(t), travel = Math.max(0, (Y.key0 + keyY - .9) - (Y.pcb1 + pcbY)) * p;
  BMESH.d2.position.y = -travel;
  // the keypad turns translucent in the close-up so the pill and pads show through it
  const see = ramp(t, T.kdown0, T.kdown1 + .3) * (1 - ramp(t, T.kup0, T.kup1));
  for (const k of KEYMATS) { const m = typeof k === 'string' ? M[k] : k; m.opacity = 1 - .62 * see; m.depthWrite = see < .05; }
  // the circuit: pads → chip, chip → LED
  const contact = p > .95 && t > T.press1 - .1 && t < T.release1 + .3;
  M.glowA.opacity = Math.max(contact ? ss(seg(t, T.press1 + .2, T.press1 + .6)) : 0, .9 * Math.min(ss(seg(t, T.chip - .2, T.chip + .2)), 1 - ss(seg(t, T.code + .6, T.code + 1.2))));
  M.chip.emissiveIntensity = .6 * Math.min(ss(seg(t, T.chip, T.chip + .3)), 1 - ss(seg(t, T.led0 + .4, T.led0 + 1))) + .4 * flash(t, T.chip, .4);
  M.glowB.opacity = Math.min(ss(seg(t, T.code, T.code + .9)), 1 - ss(seg(t, T.led1 - .4, T.led1)));
  // the LED: invisible to the eye, glowing through the phone camera, flickering for the 38 kHz part
  const camOn = t > T.cam0 && t < T.cam1;
  const burst = (Math.sin(t * 2 * Math.PI * 2.2) > -.2 ? 1 : .25) * (.75 + .25 * Math.sin(t * 2 * Math.PI * 17));
  const glow = camOn ? Math.min(1, (t - T.cam0) / .15) * burst * (1 - ss(seg(t, T.cam1 - .4, T.cam1))) : 0;
  M.led.emissiveIntensity = 3.5 * glow + (t > T.led0 && t < T.led1 ? .4 : 0); M.window.emissiveIntensity = 4 * glow;
  // TV: the channel changes after the code is read
  const k = t - T.chan; screenMat.map = k < 0 ? SCR.ch1 : k < .14 ? SCR.stat : SCR.ch2;
  tvLight.intensity = ramp(t, T.tv0, T.tv1) * 2.2; tvLight.color.set(k < 0 ? '#ffc39a' : '#a8d8ff');
  // IR rings
  let used = 0;
  const led = new THREE.Vector3(); gPCB.localToWorld(led.set(LEDP[0], Y.pcb1 + 2.8, LEDP[1] - 4));
  const shoot = (t0, t1, to, speed, r0, grow, maxD) => {
    if (t < t0 || t > t1 + maxD / speed) return;
    const dir = to.clone().sub(led), L = Math.min(dir.length(), maxD); dir.normalize();
    for (let te = t0; te < Math.min(t, t1); te += .45) for (let j = 0; j < 3; j++) {
      const ts = te + j * .07, d = (t - ts) * speed; if (d < 0 || d > L || used >= RINGS.length) continue;
      const r = RINGS[used++]; r.visible = true; r.position.copy(led).addScaledVector(dir, d); r.lookAt(r.position.clone().add(dir));
      const s = r0 + grow * d; r.scale.set(s, s, s); r.material.opacity = .85 * Math.min(1, d / 6) * (1 - ss(seg(d, L * .7, L)));
    }
  };
  for (const r of RINGS) r.visible = false;
  shoot(T.led0 + .2, T.led1 - .6, led.clone().add(new THREE.Vector3(0, 0, -200)), 70, 2.6, .1, 120);
  shoot(T.beam0, T.beam1, RX, 520, 3, .025, 2000);
  Object.assign(state, { ex, p, glow, camOn });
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
  post.dof.focus = dist; post.dof.aper = 260; post.dof.maxCoc = 8;
  const A = Math.atan2(ex - tx, ez - tz), la = A - .9;
  key.position.set(tx - 600 * Math.cos(la), ty + 700, tz + 600 * Math.sin(la) + 200); key.target.position.set(tx, ty, tz);
  rim.position.set(tx + 360 * Math.sin(A + 2.7), ty + 160, tz + 360 * Math.cos(A + 2.7)); rim.lookAt(tx, ty, tz);
  top.position.set(tx, ty + 480, tz); top.lookAt(tx, ty, tz);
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
function viewfinder(t, cx, cy, w, h, a) {   // a phone camera frame around the tip
  g.globalAlpha = a; g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round'; const L = 46;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = cx + sx * w / 2, y = cy + sy * h / 2; g.beginPath(); g.moveTo(x, y - sy * L); g.lineTo(x, y); g.lineTo(x - sx * L, y); g.stroke(); }
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.35)';
  for (const f of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(cx - w / 2 + w * f, cy - h / 2); g.lineTo(cx - w / 2 + w * f, cy + h / 2); g.stroke(); g.beginPath(); g.moveTo(cx - w / 2, cy - h / 2 + h * f); g.lineTo(cx + w / 2, cy - h / 2 + h * f); g.stroke(); }
  g.fillStyle = '#ff3b3b'; g.globalAlpha = a * (Math.sin(t * 6) > -.3 ? 1 : .2); g.beginPath(); g.arc(cx - w / 2 + 30, cy - h / 2 + 34, 10, 0, 7); g.fill();
  g.globalAlpha = a; g.font = `600 30px ${MONO}`; otext('REC', cx - w / 2 + 50, cy - h / 2 + 45, INK, 4); g.lineCap = 'butt';
}
function scope(t, t0, t1, y) {   // a strip of the signal: bursts of a fast carrier
  const a = Math.min(fade(t, t0, .4), 1 - fade(t, t1 - .3, .3)); if (a <= 0) return;
  const x0 = 64, x1 = 900, hh = 46; g.globalAlpha = a * .55; g.fillStyle = 'rgba(10,12,16,.6)'; g.fillRect(x0 - 16, y - hh - 22, x1 - x0 + 32, 2 * hh + 44);
  g.globalAlpha = a; g.strokeStyle = '#ff7ac0'; g.lineWidth = 2.4; g.beginPath();
  const grow = eo(seg(t, t0, t0 + 1)), sh0 = (t - t0) * 120;
  for (let x = x0; x <= x0 + (x1 - x0) * grow; x += 1) {
    const u = (x - x0 + sh0) % 260, on = u < 120 || (u > 170 && u < 205);
    const v = on ? (Math.floor((x - x0 + sh0) / 4) % 2 ? -hh : hh) * .8 : hh * .8;
    x === x0 ? g.moveTo(x, y + v) : g.lineTo(x, y + v);
  }
  g.stroke();
}
function bitsAlong(t, t0, t1, pts, str) {   // 1s and 0s that travel along a path on the board
  const a = Math.min(fade(t, t0, .3), 1 - fade(t, t1 - .4, .4)); if (a <= 0) return;
  const P = pts.map(([x, z]) => pw(gPCB, x, Y.pcb1 + 3, z)), segL = []; let tot = 0;
  for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); segL.push(l); tot += l; }
  const at = s => { for (let i = 0; i < segL.length; i++) { if (s <= segL[i]) { const k = s / segL[i]; return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; } s -= segL[i]; } return P[P.length - 1]; };
  g.font = `700 34px ${MONO}`; g.textAlign = 'center';
  for (let i = 0; i < 26; i++) {
    const s = ((t - t0) * 260 - i * 46); if (s < 0 || s > tot) continue;
    const [x, y] = at(s); g.globalAlpha = a * Math.min(1, s / 40, (tot - s) / 40); otext(str[i % str.length], x, y + 12, '#7dffe0', 5);
  }
  g.textAlign = 'left';
}
const CODE = '10110010';
function drawOverlay(t) {
  texts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const P = (grp, x, y, z) => pw(grp, x, y, z);
  // 0 · hook card and model note
  card(t, LBL.wires[0], LBL.wires[1], 330, '0 fire', 'DOAR LUMINĂ', 'wires');
  if (t > LBL.model[0] && t < LBL.model[1]) {
    const a = Math.min(fade(t, LBL.model[0], .4), 1 - fade(t, LBL.model[1] - .4, .4)), s = 'MODEL SCHEMATIC';
    g.globalAlpha = a; g.font = `500 26px ${MONO}`; otext(s, 64, 120, DIM, 4);
    if (a > .99) texts.push({ id: 'model', text: s, x0: 64, y0: 96, x1: 64 + g.measureText(s).width, y1: 128 });
  }
  // 1 · keypad and pills
  if (t > LBL.keypad[0] - .05 && t < LBL.keypad[1] + .1) {
    const a = P(keyPiv, -10, 0, 8); label(t, { id: 'keypad', t0: LBL.keypad[0], t1: LBL.keypad[1], a, lx: LX, ly: 360, name: 'Buton de cauciuc' });
    const b = P(keyPiv, 0, -.9, -50); label(t, { id: 'pill', t0: LBL.pill[0], t1: LBL.pill[1], a: b, lx: LX, ly: 600, name: 'Pastilă conductoare', spec: 'sub fiecare buton' });
  }
  // 2 · contact pads
  if (t > LBL.pads[0] - .05 && t < LBL.pads[1] + .1) {
    const a = P(gPCB, 4, Y.pcb1, -61); label(t, { id: 'pads', t0: LBL.pads[0], t1: LBL.pads[1], a, lx: LX, ly: a[1] + 230, name: 'Contacte', spec: 'circuitul se închide' });
  }
  // 3 · chip
  if (t > LBL.chip[0] - .05 && t < LBL.chip[1] + .1) {
    const a = P(gPCB, 4.5, Y.pcb1 + 1.6, CHIP[1] - 4.5); label(t, { id: 'chip', t0: LBL.chip[0], t1: LBL.chip[1], a, lx: LX, ly: a[1] - 250, name: 'Microcontroler', spec: 'află ce buton ai apăsat' });
  }
  // 4 · the code
  bitsAlong(t, T.code, T.led0 + .3, ROUTE_B, CODE);
  card(t, LBL.code[0], LBL.code[1], 330, '1011 0010', 'CODUL TASTEI 2', 'code');
  // 5 · LED
  if (t > LBL.led[0] - .05 && t < LBL.led[1] + .1) {
    const a = P(gPCB, 0, Y.pcb1 + 5.4, LEDP[1]); label(t, { id: 'led', t0: LBL.led[0], t1: LBL.led[1], a, lx: LX, ly: a[1] - 260, name: 'LED infraroșu', spec: 'lumina pe care n-o vezi' });
  }
  // 6 · eye vs phone camera
  const tip = P(remote, 0, 13, SZ0);
  if (t > LBL.eye[0] && t < LBL.eye[1]) {
    const a = Math.min(fade(t, LBL.eye[0], .3), 1 - fade(t, LBL.eye[1] - .25, .25));
    g.globalAlpha = a; g.font = `600 40px ${SANS}`; g.textAlign = 'center'; otext('OCHIUL: nimic', W / 2, 420, INK, 5); g.textAlign = 'left';
    if (a > .99) texts.push({ id: 'eye', text: 'OCHIUL: nimic', x0: W / 2 - 150, y0: 385, x1: W / 2 + 150, y1: 430 });
  }
  if (t > LBL.camera[0] && t < LBL.camera[1]) {
    const a = Math.min(fade(t, LBL.camera[0], .25), 1 - fade(t, LBL.camera[1] - .3, .3));
    viewfinder(t, tip[0], tip[1] + 40, 520, 600, a);
  }
  // 7 · 38 kHz
  card(t, LBL.khz[0], LBL.khz[1], 330, '38.000 / s', 'PÂLPÂIRI · 38 kHz', 'khz');
  scope(t, LBL.khz[0] + .2, LBL.khz[1], 470);
  // 8 · TV sensor, the code read, the channel
  if (t > LBL.sensor[0] - .05 && t < LBL.sensor[1] + .1) {
    const a = proj(RX.x, RX.y, RX.z); label(t, { id: 'sensor', t0: LBL.sensor[0], t1: LBL.sensor[1], a, lx: LX, ly: a[1] + 190, name: 'Senzor IR', spec: 'citește codul' });
  }
  if (t > T.read && t < T.chan + .6) {
    const a = Math.min(fade(t, T.read, .25), 1 - fade(t, T.chan + .2, .4)), p = proj(RX.x, RX.y, RX.z);
    g.globalAlpha = a; g.font = `700 36px ${MONO}`; g.textAlign = 'center'; otext(CODE.slice(0, Math.min(8, Math.floor((t - T.read) * 9) + 1)), p[0] - 40, p[1] + 80, '#7dffe0', 5); g.textAlign = 'left';
  }
  // 9 · title
  if (t > LBL.title[0]) {
    const k0 = LBL.title[0];
    g.globalAlpha = fade(t, k0, .5); g.fillStyle = ACC; g.fillRect(64, 150, 56 * eo(seg(t, k0, k0 + .6)), 5);
    const items = [{ id: 'tT', font: `600 76px ${SANS}`, col: INK, text: 'Telecomanda', y: 250, d: .1 }, { id: 'tS', font: `500 26px ${MONO}`, col: DIM, text: "HOW IT'S BUILT · MODEL", y: 304, d: .3 }];
    for (const it of items) { const a = fade(t, k0 + it.d, .45); if (a <= 0) continue; g.globalAlpha = a; g.font = it.font; otext(it.text, 64, it.y + (1 - a) * 10, it.col, 5); if (a > .99) texts.push({ id: it.id, text: it.text, x0: 64, y0: it.y - 70, x1: 64 + g.measureText(it.text).width, y1: it.y + 12 }); }
  }
  // subtitles, raised clear of the Shorts interface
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
for (const k of ['press0', 'press2', 'press3', 'press4', 'press5']) EV.push({ t: T[k], type: 'press' });
EV.push({ t: T.press1, type: 'pressHold' }, { t: T.release1, type: 'release' }, { t: T.press1 + .2, type: 'contact' });
EV.push({ t: T.ex0, type: 'whoosh', pan: .2 }, { t: T.ex1 - .1, type: 'settle' }, { t: T.flip0, type: 'flip' }, { t: T.unflip0, type: 'flip' });
EV.push({ t: T.kdown1 - .1, type: 'settle' }, { t: T.kup0, type: 'lift' }, { t: T.chip, type: 'chip' });
for (let i = 0; i < 8; i++) EV.push({ t: +(T.code + .5 + i * .22).toFixed(3), type: 'bit', v: +CODE[i] });
for (let i = 0; i < 8; i++) EV.push({ t: +(T.bits + i * .14).toFixed(3), type: 'bit', v: +CODE[i] });
EV.push({ t: T.led0 + .2, type: 'ir', d: T.led1 - T.led0 - .5 }, { t: T.as0, type: 'whooshIn' }, { t: T.as1 - .05, type: 'snap' });
EV.push({ t: T.cam0, type: 'camera' }, { t: LBL.khz[0], type: 'khz', d: LBL.khz[1] - LBL.khz[0] }, { t: T.tv0, type: 'whoosh', pan: 0 });
EV.push({ t: T.beam0, type: 'ir', d: T.beam1 - T.beam0 }, { t: T.chan, type: 'channel' });
for (const k of ['keypad', 'pill', 'pads', 'chip', 'led', 'sensor']) EV.push({ t: LBL[k][0], type: 'tick' });
for (const k of ['wires', 'code', 'khz']) EV.push({ t: LBL[k][0], type: 'card' });
EV.push({ t: LBL.title[0], type: 'title' });
LINE.forEach((t, i) => EV.push({ t, type: 'line', i }));
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR; window.LINE = LINE; window.CUES = CUE;

window.render = t => { pose(t); setCamera(t); post.composer.render(); drawOverlay(t); };
window.TEXTS = () => texts;
await document.fonts.load(`600 46px Inter`); await document.fonts.load(`500 22px JBMono`); await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
