// Încuietoarea cu cartelă — How It's Built · Exploded Teardown (Lemo-Opuscar). render(t) draws one frame; everything is a function of t.
// World units: millimetres. A hotel door in a corridor wall; the door face is z = 0 (toward the corridor, +z), its latch edge x = 250.
// A schematic MODEL (FACTS.md): RFID card (chip + antenna, no battery) ↔ reader in the lock → the lock's own chip checks the code →
// a small motor couples the handle → the handle pulls the latch.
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

// ---------- renderer / scene: a warm hotel corridor ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, 5, 9000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: 4, aoThickness: 4, aoScale: 1.2, aoAmt: .4 });
post.bloom.strength = .45; post.bloom.radius = .55; post.bloom.threshold = 1.2;
post.vig.uniforms.amt.value = .32; post.vig.uniforms.contrast.value = .05; post.vig.uniforms.warm.value = .14;
scene.background = new THREE.Color('#2a3433');
const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
scene.environmentIntensity = .5; scene.environmentRotation = new THREE.Euler(0, 1.2, 0);
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#ffe2c4', 1.8);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -700, right: 700, top: 700, bottom: -700, near: 20, far: 3600 });
key.shadow.bias = -.0004; key.shadow.normalBias = .3; key.shadow.radius = 6;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#cfe0ff', 2.5, 300, 600); scene.add(rim);
const top = new THREE.RectAreaLight('#fff1e0', .8, 600, 300); scene.add(top);
scene.add(new THREE.HemisphereLight('#f2e6d6', '#2d2620', .35));
// a wall sconce glow on the corridor wall, left of the door
const sconce = new THREE.PointLight('#ffc98a', 2.2e4, 1600, 2); sconce.position.set(-560, 380, 120); scene.add(sconce);

const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), c); const tx = new THREE.CanvasTexture(c); if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; };

// ---------- materials ----------
const wood = canvasTex(512, 1024, (g) => {
  g.fillStyle = '#7b5034'; g.fillRect(0, 0, 512, 1024); const R = mulberry(3);
  for (let i = 0; i < 140; i++) { const x = R() * 512, w = 1 + R() * 4; g.fillStyle = `rgba(${R() < .5 ? '60,34,20' : '150,100,66'},${.08 + R() * .12})`; g.fillRect(x, 0, w, 1024); }
  for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(55,30,18,.12)'; g.lineWidth = 2; g.beginPath(); const x = R() * 512; g.moveTo(x, 0); for (let y = 0; y <= 1024; y += 32) g.lineTo(x + 10 * Math.sin(y / 90 + i), y); g.stroke(); }
});
const M = {
  wall: new THREE.MeshStandardMaterial({ color: '#4d6560', roughness: .85, metalness: 0 }),
  trim: new THREE.MeshStandardMaterial({ color: '#ece6dc', roughness: .5, metalness: 0 }),
  floor: new THREE.MeshStandardMaterial({ color: '#5a3a2e', roughness: .9, metalness: 0 }),
  door: new THREE.MeshStandardMaterial({ map: wood, roughness: .5, metalness: 0, transparent: true }),
  cover: new THREE.MeshStandardMaterial({ color: '#30353b', roughness: .35, metalness: .7 }),
  satin: new THREE.MeshStandardMaterial({ color: '#d7dade', roughness: .22, metalness: 1 }),
  steel: new THREE.MeshStandardMaterial({ color: '#a9afb6', roughness: .3, metalness: 1 }),
  brass: new THREE.MeshStandardMaterial({ color: '#d9b45f', roughness: .3, metalness: 1 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0d1216', roughness: .08, metalness: 0, clearcoat: 1 }),
  ledOff: new THREE.MeshStandardMaterial({ color: '#1a2a20', roughness: .2, emissive: '#36ff8a', emissiveIntensity: 0 }),
  pcb: new THREE.MeshStandardMaterial({ color: '#1d5a49', roughness: .5, metalness: .1 }),
  chip: new THREE.MeshStandardMaterial({ color: '#16181b', roughness: .35, metalness: .2, emissive: '#3fffd2', emissiveIntensity: 0 }),
  motor: new THREE.MeshStandardMaterial({ color: '#c9ced4', roughness: .25, metalness: 1, emissive: '#ffb347', emissiveIntensity: 0 }),
  copper: new THREE.MeshStandardMaterial({ color: '#d4874e', roughness: .3, metalness: 1, emissive: '#ffb84d', emissiveIntensity: 0 }),
  room: new THREE.MeshBasicMaterial({ color: '#ffe3bf' }),
};
const extZ = (shape, d, mat, z0 = 0, bev = .6) => {   // an outline in (x, y) extruded toward +z from z0
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.05, d - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 20 });
  g.translate(0, 0, z0 + bev); return sh(new THREE.Mesh(g, mat));
};
const rr = (x0, y0, x1, y1, r, s = new THREE.Shape()) => {
  s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s;
};
const box = (w, h, d, mat, x, y, z) => { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); return m; };

// ---------- corridor: wall with a doorway, frame, floor, the lit room behind ----------
const DOOR = { x0: -300, x1: 250, y0: -500, y1: 520, t: 44 };
{
  const s = new THREE.Shape(); s.moveTo(-3000, -500); s.lineTo(3000, -500); s.lineTo(3000, 2500); s.lineTo(-3000, 2500); s.closePath();
  const h = new THREE.Path(); h.moveTo(-380, -500); h.lineTo(-380, 600); h.lineTo(330, 600); h.lineTo(330, -500); h.closePath(); s.holes.push(h);
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(s), M.wall); wall.position.z = -60; wall.receiveShadow = true; scene.add(wall);
  scene.add(box(80, 1100, 90, M.trim, -340, 50, -25), box(80, 1100, 90, M.trim, 290, 50, -25), box(710, 80, 90, M.trim, -25, 560, -25));
  scene.add(box(12, 180, 2, M.steel, 256, -40, 20.5));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8000, 4000), M.floor); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -500, 1500); fl.receiveShadow = true; scene.add(fl);
  const rm = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), M.room); rm.position.set(0, 0, -900); scene.add(rm);
  const sc = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe1b3' })); sc.rotation.x = Math.PI; sc.position.set(-560, 380, -50); scene.add(sc);
}
// ---------- the door (it swings about its hinge edge) ----------
const doorG = new THREE.Group(); doorG.position.set(DOOR.x0, 0, -DOOR.t / 2); scene.add(doorG);
{
  const slab = box(DOOR.x1 - DOOR.x0, DOOR.y1 - DOOR.y0, DOOR.t, M.door, (DOOR.x1 - DOOR.x0) / 2, (DOOR.y0 + DOOR.y1) / 2, 0); doorG.add(slab);
  M.doorPanel = M.door;
}
// ---------- the lock (all in lock-local coordinates: x across, y up, z out of the door face) ----------
const lockG = new THREE.Group(); lockG.position.set(170 - DOOR.x0, 0, DOOR.t / 2); doorG.add(lockG);
const EDGE = 80;   // the door edge, in lock coordinates
const L = { cover: new THREE.Group(), reader: new THREE.Group(), motor: new THREE.Group(), body: new THREE.Group() };
for (const k in L) lockG.add(L[k]);
// front cover: plate, reader glass with the contactless mark, status LED, rose and lever handle
const READ = [0, 85];   // reader centre
{
  L.cover.add(extZ(rr(-32, -150, 32, 150, 14), 14, M.cover, 0, 2));
  const mark = canvasTex(256, 400, (g) => {
    g.fillStyle = '#0d1216'; g.fillRect(0, 0, 256, 400); g.strokeStyle = 'rgba(220,230,240,.75)'; g.lineWidth = 9; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(98, 200, 34 + i * 28, -.75, .75); g.stroke(); }
    g.fillStyle = 'rgba(220,230,240,.75)'; g.beginPath(); g.arc(98, 200, 12, 0, 7); g.fill();
  });
  const gl = new THREE.Mesh(new THREE.BoxGeometry(52, 90, 1.2), [M.glass, M.glass, M.glass, M.glass, new THREE.MeshPhysicalMaterial({ map: mark, roughness: .08, clearcoat: 1 }), M.glass]);
  gl.position.set(READ[0], READ[1], 14.6); L.cover.add(sh(gl));
  const led = sh(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 2, 24), M.ledOff)); led.rotation.x = Math.PI / 2; led.position.set(0, 28, 15); L.cover.add(led);
  const rose = sh(new THREE.Mesh(new THREE.CylinderGeometry(22, 23, 9, 48), M.satin)); rose.rotation.x = Math.PI / 2; rose.position.set(0, -60, 18.5); L.cover.add(rose);
}
const lever = new THREE.Group(); lever.position.set(0, -60, 23); L.cover.add(lever);
{
  const neck = sh(new THREE.Mesh(new THREE.CylinderGeometry(11, 12, 22, 32), M.satin)); neck.rotation.x = Math.PI / 2; neck.position.z = 11; lever.add(neck);
  const arm = extZ(rr(-138, -9, 6, 9, 8.9), 14, M.satin, 15, 3); lever.add(arm);
}
// reader module: a board with the reader coil (copper loop around the glass) and the lock's own chip
const PC = { x0: -27, x1: 27, y0: 10, y1: 140 };
{
  const brd = box(PC.x1 - PC.x0, PC.y1 - PC.y0, 1.6, M.pcb, 0, (PC.y0 + PC.y1) / 2, 4); L.reader.add(brd);
  const coilS = rr(-24, READ[1] - 46, 24, READ[1] + 46, 8); coilS.holes.push((() => { const p = new THREE.Path(); p.setFromPoints(rr(-20, READ[1] - 42, 20, READ[1] + 42, 6).getPoints(12).reverse()); return p; })());
  L.reader.add(extZ(coilS, 1.4, M.copper, 4.8, 0));
  const ch = box(12, 12, 1.8, M.chip, 0, 26, 5.7); L.reader.add(ch);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) L.reader.add(box(2, .6, .5, M.steel, s * 7, 21 + i * 2, 5.2));
  L.reader.add(box(6, 18, 3, M.steel, -16, 22, 6));   // a connector
}
// motor module: bracket, motor, worm, clutch pin sliding into the spindle hub
const PIN = new THREE.Group(), WORM = new THREE.Group();
{
  L.motor.add(box(48, 100, 2, M.steel, 0, -60, 2));
  const mt = sh(new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 22, 32), M.motor)); mt.rotation.z = Math.PI / 2; mt.position.set(-10, -30, 10); L.motor.add(mt);
  WORM.position.set(8, -30, 10); L.motor.add(WORM);
  const ws = sh(new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 14, 16), M.brass)); ws.rotation.z = Math.PI / 2; WORM.add(ws);
  for (let i = 0; i < 6; i++) { const r = sh(new THREE.Mesh(new THREE.TorusGeometry(2.6, .7, 8, 20), M.brass)); r.rotation.y = Math.PI / 2 + .25; r.position.x = -5 + i * 2; WORM.add(r); }
  PIN.position.set(0, -42, 10); L.motor.add(PIN);
  const pn = sh(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 12, 20), M.brass)); PIN.add(pn);
  const hub = sh(new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 8, 32), M.steel)); hub.rotation.x = Math.PI / 2; hub.position.set(0, -60, 8); L.motor.add(hub);
}
// lock body inside the door: case, spindle, latch through the edge plate
const LATCH = new THREE.Group();
{
  L.body.add(box(150, 160, 20, M.steel, 0, -20, -22));
  L.body.add(box(8, 8, 60, M.steel, 0, -60, -12));
  L.body.add(box(2, 190, 30, M.satin, EDGE + 1, -30, -22));
  LATCH.position.set(EDGE - 8, -60, -22); L.body.add(LATCH);
  const s = new THREE.Shape(); s.moveTo(-14, -9); s.lineTo(18, -9); s.lineTo(24, 3); s.lineTo(24, 9); s.lineTo(-14, 9); s.closePath();
  const lg = new THREE.ExtrudeGeometry(s, { depth: 12, bevelEnabled: true, bevelThickness: .8, bevelSize: .8, bevelSegments: 2 }); lg.translate(0, 0, -6);
  LATCH.add(sh(new THREE.Mesh(lg, M.satin)));
}

// ---------- the card: print on the face, an x-ray layer with the coil and the chip inside ----------
const CW = 85.6, CH = 54;
const cardG = new THREE.Group(); scene.add(cardG);
const cardPrint = canvasTex(856, 540, (g) => {
  const gr = g.createLinearGradient(0, 0, 856, 540); gr.addColorStop(0, '#1c2b4b'); gr.addColorStop(1, '#2f4677'); g.fillStyle = gr; g.fillRect(0, 0, 856, 540);
  g.strokeStyle = 'rgba(227,190,112,.55)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 380 + i * 18); for (let x = 0; x <= 856; x += 16) g.lineTo(x, 380 + i * 18 - 60 * Math.sin(x / 260 + i * .3)); g.stroke(); }
  g.fillStyle = '#e3be70'; g.font = '700 74px serif'; g.fillText('HOTEL', 70, 150); g.font = '500 34px sans-serif'; g.fillStyle = '#e9e4da'; g.fillText('CARTELĂ CAMERĂ', 72, 205);
  g.font = '700 46px sans-serif'; g.fillStyle = '#e9e4da'; g.textAlign = 'right'; g.fillText('214', 790, 150);
});
cardPrint.repeat.set(1 / CW, 1 / CH); cardPrint.offset.set(.5, .5);
M.card = new THREE.MeshStandardMaterial({ map: cardPrint, roughness: .35, metalness: 0, transparent: true });
M.cardEdge = new THREE.MeshStandardMaterial({ color: '#f1ede6', roughness: .4, transparent: true });
{
  const g = new THREE.ExtrudeGeometry(rr(-CW / 2, -CH / 2, CW / 2, CH / 2, 3.2), { depth: .8, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -.4);
  cardG.add(sh(new THREE.Mesh(g, [M.card, M.cardEdge])));
  const coil = canvasTex(856, 540, (g) => {
    g.clearRect(0, 0, 856, 540); g.strokeStyle = '#e09a5c'; g.lineWidth = 7;
    for (let i = 0; i < 5; i++) { const m = 26 + i * 16; g.beginPath(); g.roundRect(m, m, 856 - 2 * m, 540 - 2 * m, 30); g.stroke(); }
    g.beginPath(); g.moveTo(100, 300); g.lineTo(650, 300); g.stroke(); g.beginPath(); g.moveTo(650, 300); g.lineTo(700, 300); g.stroke();
  });
  M.coil = new THREE.MeshStandardMaterial({ map: coil, alphaMap: null, transparent: true, roughness: .3, metalness: .8, emissive: '#ffb84d', emissiveMap: coil, emissiveIntensity: 0, opacity: 0, depthWrite: false });
  const cp = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), M.coil); cp.position.z = .45; cardG.add(cp);
  M.cardChip = M.chip.clone();
  const chip = box(7, 5, .5, M.cardChip, 22, -6, .2); cardG.add(chip);
}

// radio rings (out of the reader) and answer rings (out of the card)
const RINGS = [];
for (let i = 0; i < 40; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); r.visible = false; scene.add(r); RINGS.push(r); }

// ---------- motion ----------
const ramp = (t, a, b) => eio(seg(t, a, b));
const hold = (t, a0, a1, b0, b1) => Math.min(ramp(t, a0, a1), 1 - ramp(t, b0, b1));
const cardTrack = track([
  [0.0, [420, 140, 320, -.6]], [1.2, [230, 95, 90, -.25]], [1.6, [170, 85, 34, 0]], [2.6, [170, 85, 34, 0]], [3.6, [300, 150, 180, -.3]],
  [7.0, [170, 85, 250, 0]], [11.8, [170, 85, 255, .05]], [14.6, [170, 85, 250, 0]], [16.4, [170, 85, 72, 0]], [30.3, [170, 85, 72, 0]],
  [31.3, [480, 240, 420, -.6]], [39.9, [480, 240, 420, -.6]], [40.75, [170, 85, 34, 0]], [42.6, [170, 85, 34, 0]], [44.4, [560, 300, 360, -.5]], [56, [600, 320, 380, -.5]],
]);
const v = new THREE.Vector3();
const wpos = (obj, x, y, z) => obj.localToWorld(new THREE.Vector3(x, y, z));
const state = {};
function pose(t) {
  // door: opens in the hook and at the end
  doorG.rotation.y = .22 * (hold(t, T.open0 + .4, T.open0 + 1.4, T.shut0, T.shut0 + .8) + ramp(t, T.open1, T.open1 + 1.4));
  const hd = Math.max(hold(t, T.open0, T.open0 + .3, T.open0 + .9, T.open0 + 1.3), hold(t, T.handle1, T.handle1 + .35, 44.0, 44.5));
  lever.rotation.z = .5 * hd; LATCH.position.x = EDGE - 8 - 20 * hd;
  const green = (t > T.ok0 && t < T.ok0 + 2) || (t > T.ok1 && t < 44.8);
  M.ledOff.emissiveIntensity = green ? 3 : 0;
  // exploded view
  const E = ramp(t, T.ex0, T.ex1) * (1 - ramp(t, T.as0, T.as1));
  L.cover.position.z = 170 * E; L.reader.position.z = 110 * E; L.motor.position.z = 60 * E;
  M.door.opacity = 1 - .62 * E; M.door.depthWrite = E < .05;
  // the card
  const [cx, cy, cz, ry] = cardTrack(t); cardG.position.set(cx, cy, cz); cardG.rotation.set(0, ry, 0);
  const xr = ramp(t, T.xray0, T.xray1) * (1 - ramp(t, 29.6, 30.4));
  M.card.opacity = 1 - .78 * xr; M.cardEdge.opacity = 1 - .6 * xr; M.card.depthWrite = xr < .05; M.coil.opacity = xr;
  M.coil.emissiveIntensity = 2.4 * ss(seg(t, T.power, T.power + .6)) * (1 - ramp(t, T.reply1, T.reply1 + .8)) * (.8 + .2 * Math.sin(t * 9));
  M.cardChip.emissiveIntensity = 1.3 * ss(seg(t, T.wake, T.wake + .3)) * (1 - ramp(t, T.reply1 + .2, T.reply1 + .8));
  M.chip.emissiveIntensity = 1.1 * ss(seg(t, T.check, T.check + .4)) * (1 - ramp(t, LBL.mcu[1] - .2, LBL.mcu[1] + .4));
  M.copper.emissiveIntensity = .6 * hold(t, T.waves0, T.waves0 + .4, T.waves1 - .4, T.waves1);
  // motor: the worm turns, the pin drops into the hub
  M.motor.emissiveIntensity = .22 * hold(t, LBL.motor[0], LBL.motor[0] + .4, LBL.motor[1] - .4, LBL.motor[1]);
  WORM.rotation.x = 70 * seg(t, T.motor0, T.motor1) + 20 * seg(t, T.ok0, T.ok0 + .3) + 20 * seg(t, T.ok1, T.ok1 + .3);
  PIN.position.y = -42 - 8 * Math.max(hold(t, T.motor0 + .2, T.motor1, T.as0 - .2, T.as0), hold(t, T.ok0, T.ok0 + .3, T.open0 + 1.4, T.open0 + 1.8), hold(t, T.ok1, T.ok1 + .3, 44.4, 44.8));
  // rings: radio out of the reader, the answer out of the card
  for (const r of RINGS) r.visible = false;
  let used = 0;
  const rd = wpos(L.cover, READ[0], READ[1], 16), cd = cardG.position.clone();
  const shoot = (t0, t1, a, b, speed, r0, r1, col, every) => {
    if (t < t0 || t > t1 + 3) return;
    const dir = b.clone().sub(a), Ln = dir.length(); dir.normalize();
    for (let ts = t0; ts < Math.min(t, t1); ts += every) {
      const d = (t - ts) * speed; if (d > Ln || used >= RINGS.length) continue;
      const r = RINGS[used++]; r.visible = true; r.position.copy(a).addScaledVector(dir, d); r.lookAt(r.position.clone().add(dir));
      const s = r0 + (r1 - r0) * d / Ln; r.scale.set(s, s, s); r.material.color.set(col); r.material.opacity = .9 * Math.min(1, d / 8) * (1 - ss(seg(d, Ln * .75, Ln)));
    }
  };
  shoot(T.waves0, T.waves1, rd, cd, 130, 14, 42, '#7fdcff', .28);
  shoot(T.reply0, T.reply1, cd, rd, 90, 10, 26, '#ffb36b', .22);
  Object.assign(state, { E, xr });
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
  post.dof.focus = dist; post.dof.aper = 220; post.dof.maxCoc = 8;
  const A = Math.atan2(ex - tx, ez - tz), la = A - .9;
  key.position.set(tx - 900 * Math.cos(la), ty + 1000, tz + 900 * Math.sin(la) + 600); key.target.position.set(tx, ty, tz);
  rim.position.set(tx + 500 * Math.sin(A + 2.4), ty + 200, tz + 500 * Math.cos(A + 2.4)); rim.lookAt(tx, ty, tz);
  top.position.set(tx, ty + 700, tz + 200); top.lookAt(tx, ty, tz);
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
function check(x, y, s, col) { g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; const p = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * .38, y + s * .38); g.lineTo(x + s, y - s * .45); }; p(); g.stroke(); g.strokeStyle = col; g.lineWidth = 5; p(); g.stroke(); g.lineCap = 'butt'; }
function panel(t, t0, t1, y, rows, id) {   // a dark panel with rows that appear one after another
  const a = Math.min(fade(t, t0, .35), 1 - fade(t, t1 - .3, .3)); if (a <= 0) return;
  const h = 40 + rows.length * 62; g.globalAlpha = a * .7; g.fillStyle = 'rgba(12,16,18,.82)'; g.beginPath(); g.roundRect(48, y - 52, 760, h, 18); g.fill();
  rows.forEach((r, i) => {
    const k = fade(t, t0 + .25 + i * (r.dt ?? .55), .3); if (k <= 0) return; g.globalAlpha = a * k;
    g.font = `500 34px ${MONO}`; otext(r.a, 76, y + i * 62, 'rgba(241,239,233,.75)', 4);
    g.font = `600 38px ${SANS}`; otext(r.b, 76 + (r.w ?? 250), y + i * 62, INK, 5);
    if (r.ok) check(724, y - 10 + i * 62, 30, '#5dff9a');
  });
  if (a > .99) texts.push({ id, text: rows.map(r => r.a + ' ' + r.b).join(' / '), x0: 48, y0: y - 52, x1: 808, y1: y - 52 + h });
}
function bitsLine(t, t0, t1, A, B, str) {   // 1s and 0s that fly from screen point A to B
  const a = Math.min(fade(t, t0, .3), 1 - fade(t, t1 - .3, .3)); if (a <= 0) return;
  g.font = `700 34px ${MONO}`; g.textAlign = 'center';
  for (let i = 0; i < 14; i++) {
    const k = ((t - t0) * 1.3 - i * .12); if (k < 0 || k > 1) continue;
    const x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k - 30 * Math.sin(Math.PI * k);
    g.globalAlpha = a * Math.min(1, k * 6, (1 - k) * 6); otext(str[i % str.length], x, y, '#ffcf8a', 5);
  }
  g.textAlign = 'left';
}
function drawOverlay(t) {
  texts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  card(t, LBL.keys[0], LBL.keys[1], 330, '0 chei', 'DOAR PLASTIC', 'keys');
  if (t > LBL.model[0] && t < LBL.model[1]) {
    const a = Math.min(fade(t, LBL.model[0], .4), 1 - fade(t, LBL.model[1] - .4, .4)), s = 'MODEL SCHEMATIC';
    g.globalAlpha = a; g.font = `500 26px ${MONO}`; otext(s, 64, 120, DIM, 4);
    if (a > .99) texts.push({ id: 'model', text: s, x0: 64, y0: 96, x1: 64 + g.measureText(s).width, y1: 128 });
  }
  // 1 · inside the card
  if (t > LBL.chip[0] - .05 && t < LBL.chip[1] + .1) {
    const a = pw(cardG, 22, -6, 1); label(t, { id: 'chip', t0: LBL.chip[0], t1: LBL.chip[1], a, lx: LX, ly: a[1] + 230, name: 'Cip', spec: 'ține codul' });
    const b = pw(cardG, CW / 2 - 4, 16, 1); label(t, { id: 'ant', t0: LBL.antenna[0], t1: LBL.antenna[1], a: b, lx: LX, ly: b[1] - 260, name: 'Antenă', spec: 'spire subțiri de cupru' });
  }
  // 2 · no battery, the reader
  card(t, LBL.battery[0], LBL.battery[1], 330, '0 baterii', 'ENERGIE DIN UNDE RADIO', 'battery');
  if (t > LBL.reader[0] - .05 && t < LBL.reader[1] + .1) {
    const a = pw(L.cover, 0, READ[1] - 30, 16); label(t, { id: 'reader', t0: LBL.reader[0], t1: LBL.reader[1], a, lx: LX, ly: a[1] + 260, name: 'Cititor', spec: 'trimite unde radio' });
  }
  // 3 · the answer
  { const A = pw(cardG, 22, -6, 1), B = pw(L.cover, 0, READ[1], 16); bitsLine(t, T.reply0, T.reply1 + .3, A, B, '01101011'); }
  // 4 · what reception wrote on it
  card(t, LBL.room[0], LBL.room[1], 330, 'Camera 214', 'VALABILĂ PÂNĂ PE 18 DEC · 12:00', 'room');
  // 5 · no wires; the lock checks by itself
  card(t, LBL.wires[0], LBL.wires[1], 330, 'Fără fire', 'NICIO LEGĂTURĂ CU RECEPȚIA', 'wires');
  if (t > LBL.mcu[0] - .05 && t < LBL.mcu[1] + .1) {
    const a = pw(L.reader, 6, 26, 7); label(t, { id: 'mcu', t0: LBL.mcu[0], t1: LBL.mcu[1], a, lx: LX, ly: a[1] + 240, name: 'Microcontroler', spec: 'verifică singur codul' });
  }
  panel(t, LBL.mcu[0] + .2, LBL.mcu[1], 330, [{ a: 'CAMERA', b: '214 = 214', ok: true }, { a: 'AZI', b: 'înainte de 18 DEC', ok: true }], 'checks');
  // 6 · motor
  if (t > LBL.motor[0] - .05 && t < LBL.motor[1] + .1) {
    const a = pw(L.motor, -10, -24, 16); label(t, { id: 'motor', t0: LBL.motor[0], t1: LBL.motor[1], a, lx: LX, ly: a[1] - 260, name: 'Motoraș', spec: 'cuplează clanța' });
  }
  // 7 · latch
  if (t > LBL.latch[0] - .05 && t < LBL.latch[1] + .1) {
    const a = pw(L.body, EDGE - 2, -60, -22); label(t, { id: 'latch', t0: LBL.latch[0], t1: LBL.latch[1], a, lx: 500, align: 'right', ly: a[1] - 150, name: 'Limba ușii', spec: 'trasă de clanță' });
  }
  // 8 · the lock's memory
  panel(t, LBL.log[0], LBL.log[1], 330, [{ a: '15 DEC 21:47', b: 'cartela 214', w: 280 }, { a: '15 DEC 09:12', b: 'cartela 214', w: 280 }, { a: '14 DEC 13:30', b: 'curățenie', w: 280 }], 'log');
  // 9 · title
  if (t > LBL.title[0]) {
    const k0 = LBL.title[0];
    g.globalAlpha = fade(t, k0, .5); g.fillStyle = ACC; g.fillRect(64, 150, 56 * eo(seg(t, k0, k0 + .6)), 5);
    const items = [{ id: 'tT', font: `600 72px ${SANS}`, col: INK, text: 'Încuietoarea cu cartelă', y: 250, d: .1 }, { id: 'tS', font: `500 26px ${MONO}`, col: DIM, text: "HOW IT'S BUILT · MODEL", y: 304, d: .3 }];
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
for (const k of ['tap0', 'tap1']) EV.push({ t: T[k], type: 'tap' });
for (const k of ['ok0', 'ok1']) EV.push({ t: T[k], type: 'beep' }, { t: T[k] + .02, type: 'motor', d: .35 });
EV.push({ t: T.open0, type: 'handle' }, { t: T.open0 + .4, type: 'door' }, { t: T.shut0 + .8, type: 'shut' });
EV.push({ t: T.handle1, type: 'handle' }, { t: T.open1, type: 'door' });
EV.push({ t: T.xray0, type: 'xray' }, { t: T.near0, type: 'whoosh', pan: 0 }, { t: T.waves0, type: 'rf', d: T.waves1 - T.waves0 }, { t: T.power, type: 'charge' });
EV.push({ t: T.wake, type: 'wake' });
for (let i = 0; i < 8; i++) EV.push({ t: +(T.reply0 + .1 + i * .17).toFixed(3), type: 'bit', v: +'01101011'[i] });
EV.push({ t: T.away, type: 'whoosh', pan: .3 }, { t: T.ex0, type: 'whoosh', pan: .2 }, { t: T.ex1 - .1, type: 'settle' });
EV.push({ t: LBL.mcu[0] + .45, type: 'ok' }, { t: LBL.mcu[0] + 1.0, type: 'ok' });
EV.push({ t: T.motor0, type: 'motor', d: T.motor1 - T.motor0 }, { t: T.motor1 - .1, type: 'clutch' });
EV.push({ t: T.as0, type: 'whooshIn' }, { t: T.as1 - .05, type: 'snap' });
for (let i = 0; i < 3; i++) EV.push({ t: +(LBL.log[0] + .25 + i * .55).toFixed(2), type: 'row' });
for (const k of ['chip', 'antenna', 'reader', 'mcu', 'motor', 'latch']) EV.push({ t: LBL[k][0], type: 'tick' });
for (const k of ['keys', 'battery', 'room', 'wires']) EV.push({ t: LBL[k][0], type: 'card' });
EV.push({ t: LBL.title[0], type: 'title' });
LINE.forEach((t, i) => EV.push({ t, type: 'line', i }));
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR; window.LINE = LINE; window.CUES = CUE;

window.render = t => { pose(t); setCamera(t); post.composer.render(); drawOverlay(t); };
window.TEXTS = () => texts;
await document.fonts.load(`600 46px Inter`); await document.fonts.load(`500 22px JBMono`); await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
