// Poza instant — How It's Built · Exploded Teardown (Lemo-Opuscar). render(t) draws one frame; everything is a function of t.
// World: millimetres, Y up. The camera body stands at the origin (base y = 0, lens towards +z); the film sheet is shown
// enlarged ×2 on a "macro table" at MAC. A schematic MODEL of an instant camera and of integral film (FACTS.md).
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
const MAC = new THREE.Vector3(320, 20, 0);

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
const flashL = new THREE.PointLight('#f4f7ff', 0, 0, 2); scene.add(flashL);

// ---------- the photo (made here: a lake at sunset) ----------
const photoTex = (() => {
  const c = document.createElement('canvas'); c.width = 460; c.height = 620; const g = c.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, 360);
  gr.addColorStop(0, '#2c3e7a'); gr.addColorStop(.45, '#c8607a'); gr.addColorStop(.8, '#f6a25a'); gr.addColorStop(1, '#ffd27e');
  g.fillStyle = gr; g.fillRect(0, 0, 460, 380);
  g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(250, 330, 46, 0, 7); g.fill();
  const ridge = (y0, amp, col, seed) => { const r = mulberry(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, 380); for (let x = 0; x <= 460; x += 20) g.lineTo(x, y0 - amp * (Math.sin(x / 70 + seed) * .5 + .5) - 18 * r()); g.lineTo(460, 380); g.fill(); };
  ridge(300, 90, '#7a4a78', 1); ridge(335, 60, '#4e3160', 3); ridge(370, 35, '#2c1f3d', 5);
  gr = g.createLinearGradient(0, 380, 0, 620); gr.addColorStop(0, '#f2a868'); gr.addColorStop(.3, '#a6587a'); gr.addColorStop(1, '#22284e');
  g.fillStyle = gr; g.fillRect(0, 380, 460, 240);
  g.fillStyle = 'rgba(255,240,190,.55)'; for (let k = 0; k < 9; k++) g.fillRect(250 - 50 + k * 3, 392 + k * 22, 100 - k * 6, 5);
  g.fillStyle = '#1b1530'; g.fillRect(0, 376, 460, 6);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
})();

// ---------- materials ----------
const M = {
  body: new THREE.MeshPhysicalMaterial({ color: '#9cc4d8', roughness: .5, metalness: 0, clearcoat: .25, clearcoatRoughness: .4, transparent: true }),
  bodyDark: new THREE.MeshStandardMaterial({ color: '#2b2f35', roughness: .5, metalness: .1, transparent: true }),
  silver: new THREE.MeshStandardMaterial({ color: '#e6e6e2', roughness: .3, metalness: .7, transparent: true }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0c1116', roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, transparent: true }),
  lensEl: new THREE.MeshPhysicalMaterial({ color: '#bfe1ff', roughness: .05, metalness: 0, clearcoat: 1, transparent: true, opacity: .55, depthWrite: false }),
  plate: new THREE.MeshStandardMaterial({ color: '#1c1d20', roughness: .45, metalness: .6 }),
  blade: new THREE.MeshStandardMaterial({ color: '#3a3c40', roughness: .35, metalness: .9 }),
  flash: new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: .25, metalness: 0, emissive: '#f4f7ff', emissiveIntensity: 0, transparent: true }),
  pack: new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: .55, metalness: .1 }),
  steel: new THREE.MeshStandardMaterial({ color: '#cfd3d8', roughness: .22, metalness: 1 }),
  battery: new THREE.MeshStandardMaterial({ color: '#d9a640', roughness: .35, metalness: .7 }),
  motor: new THREE.MeshStandardMaterial({ color: '#b8bcc2', roughness: .3, metalness: 1 }),
  cone: new THREE.MeshBasicMaterial({ color: '#ffe3b0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
  // the film sheet
  card: new THREE.MeshStandardMaterial({ color: '#dcd9d2', roughness: .75, metalness: 0 }),
  back: new THREE.MeshStandardMaterial({ color: '#141416', roughness: .6 }),
  red: new THREE.MeshPhysicalMaterial({ color: '#d8473a', roughness: .35, transmission: 0, transparent: true, opacity: .85, emissive: '#d8473a', emissiveIntensity: 0 }),
  green: new THREE.MeshPhysicalMaterial({ color: '#3faa5a', roughness: .35, transparent: true, opacity: .85, emissive: '#3faa5a', emissiveIntensity: 0 }),
  blue: new THREE.MeshPhysicalMaterial({ color: '#3d6fd6', roughness: .35, transparent: true, opacity: .85, emissive: '#3d6fd6', emissiveIntensity: 0 }),
  blank: new THREE.MeshStandardMaterial({ color: '#c3c8cd', roughness: .5, transparent: true, opacity: 1 }),
  image: new THREE.MeshStandardMaterial({ map: photoTex, roughness: .25, transparent: true, opacity: 0, depthWrite: false }),
  reagent: new THREE.MeshStandardMaterial({ color: '#12171c', roughness: .4, metalness: 0, transparent: true, opacity: .95, depthWrite: false }),
  pod: new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: .3, metalness: .6 }),
  dye: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, depthWrite: false }),
};
const GHOSTED = [M.body, M.bodyDark, M.silver, M.glass, M.flash];
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
function prismZ(w, h, r, d, z0, mat, bev = 1.5, y0 = 0) {   // a rounded rectangle in x·y, extruded along z
  const s = new THREE.Shape(), x = w / 2 - r - bev, y = h / 2 - r - bev;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 18 });
  g.translate(0, y0 + h / 2, z0 + bev);
  return sh(new THREE.Mesh(g, mat));
}
const latheZ = (pts, mat, n = 64) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), n); g.rotateX(Math.PI / 2); return sh(new THREE.Mesh(g, mat)); };
const cylX = (r, len, mat, n = 32) => { const g = new THREE.CylinderGeometry(r, r, len, n); g.rotateZ(Math.PI / 2); return sh(new THREE.Mesh(g, mat)); };

// ---------- the camera (schematic model) ----------
const LENS_Y = 54, FRONT = 33, FILM_Z = -22;
const cam = new THREE.Group(); scene.add(cam);
const front = prismZ(104, 122, 16, 33, 0, M.body); const backS = prismZ(104, 122, 16, 33, -33, M.body);
front.renderOrder = backS.renderOrder = 5; cam.add(front, backS);
const slot = new THREE.Mesh(new THREE.PlaneGeometry(60, 3), M.bodyDark); slot.rotation.x = -Math.PI / 2; slot.position.set(0, 122.1, FILM_Z); cam.add(slot);
const vf = prismZ(16, 13, 3, 2, FRONT - .5, M.bodyDark, .5, 96); vf.position.x = 32; cam.add(vf);
const vfg = new THREE.Mesh(new THREE.PlaneGeometry(11, 8), M.glass); vfg.position.set(32, 102.5, FRONT + 1.6); cam.add(vfg);
const flashW = prismZ(28, 17, 3, 2.4, FRONT - .5, M.flash, .6, 94); flashW.position.x = -28; cam.add(flashW);
const btn = latheZ([[0, 0], [5.5, 0], [5.5, 3], [5, 3.6], [0, 3.6]], M.silver, 32); btn.position.set(40, 80, FRONT - .2); cam.add(btn);
// lens barrel: a silver collar, the barrel, the front ring
const barrel = new THREE.Group(); barrel.position.set(0, LENS_Y, FRONT); cam.add(barrel);
barrel.add(latheZ([[0, -.5], [31, -.5], [31, 2], [29.5, 3.4], [25, 3.4], [25, 6]], M.silver));
barrel.add(latheZ([[24, 5], [24, 19], [22.5, 21], [16, 21], [14, 19.5], [12.5, 19.5]], M.body));
barrel.add(latheZ([[12.6, 19.4], [12.6, 14], [0, 14]], M.bodyDark));
// lens parts on the optical axis (they move forward in the exploded view): front element, aperture plate, shutter blades
const lensEl = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 16, 0, Math.PI * 2, 0, .36), M.lensEl);
lensEl.rotation.x = Math.PI / 2; lensEl.scale.set(1, .6, 1);
const lensG = new THREE.Group(); lensG.add(lensEl); cam.add(lensG);
const glassFace = new THREE.Mesh(new THREE.CircleGeometry(11.5, 48), M.glass); glassFace.position.set(0, LENS_Y, FRONT + 19.2); cam.add(glassFace);
const apG = new THREE.Group(); cam.add(apG);
{ const g = new THREE.RingGeometry(1.6, 15, 48); const m = sh(new THREE.Mesh(g, M.plate)); m.material.side = THREE.DoubleSide; apG.add(m); }
const shG = new THREE.Group(); cam.add(shG);
const bladeL = sh(new THREE.Mesh(new THREE.BoxGeometry(16, 20, .6), M.blade)), bladeR = sh(new THREE.Mesh(new THREE.BoxGeometry(16, 20, .6), M.blade));
shG.add(bladeL, bladeR);
// inside: film pack, the two rollers at the top, batteries, motor, flash tube
const pack = prismZ(64, 100, 3, 10, FILM_Z - 9.6, M.pack, .8, 12); cam.add(pack);
const packFace = new THREE.Mesh(new THREE.PlaneGeometry(54, 86), M.card); packFace.position.set(0, 62, FILM_Z + .6); cam.add(packFace);
const camRoll = [cylX(3.5, 64, M.steel), cylX(3.5, 64, M.steel)];
camRoll[0].position.set(0, 116, FILM_Z + 4.4); camRoll[1].position.set(0, 116, FILM_Z - 4.4); cam.add(...camRoll);
const inner = [];
for (const z of [8, -8]) { const b = cylX(7.2, 50, M.battery); b.position.set(-12, 12, z); cam.add(b); inner.push(b); }
const mot = cylX(6.5, 18, M.motor); mot.position.set(38, 108, -12); cam.add(mot); inner.push(mot);
const tube = cylX(1.6, 22, M.flash); tube.position.set(-28, 102.5, FRONT - 4); cam.add(tube); inner.push(tube);
inner.push(pack, packFace, ...camRoll, apG, shG, lensG);
// the light cone: from the aperture to the 62 × 46 mm picture on the film
const cone = (() => {
  const a = 1.6, w = 23, h = 31, z0 = FRONT + 8, z1 = FILM_Z + .8, y = LENS_Y, yc = 62;
  const P = [[-a, y - a, z0], [a, y - a, z0], [a, y + a, z0], [-a, y + a, z0], [-w, yc - h, z1], [w, yc - h, z1], [w, yc + h, z1], [-w, yc + h, z1]];
  const idx = [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, M.cone); m.renderOrder = 9; cam.add(m); return m;
})();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ color: '#000', opacity: .3 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -40; floor.receiveShadow = true; scene.add(floor);

// ---------- the film sheet (one integral print; local: x across, y up = image side, z along, the base with the pod at +z) ----------
// card 54 × 86, picture 46 × 62 (z −37…25), pod in the wide bottom margin (z ≈ 33)
const sheet = new THREE.Group(); scene.add(sheet);
{
  const s = new THREE.Shape(); s.moveTo(-27, -43); s.lineTo(27, -43); s.lineTo(27, 43); s.lineTo(-27, 43); s.lineTo(-27, -43);
  const h = new THREE.Path(); h.moveTo(-23, -25); h.lineTo(23, -25); h.lineTo(23, 37); h.lineTo(-23, 37); h.lineTo(-23, -25); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: true, bevelThickness: .15, bevelSize: .3, bevelSegments: 2 }); g.rotateX(-Math.PI / 2);
  sheet.add(sh(new THREE.Mesh(g, M.card)));
  const b = sh(new THREE.Mesh(new THREE.BoxGeometry(54, .4, 86), M.back)); b.position.y = -.2; sheet.add(b);
}
const PIC_Z = -6, LAY = {};
for (const [k, y] of [['red', .25], ['green', .5], ['blue', .75]]) { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(46, .2, 62), M[k])); m.position.set(0, y, PIC_Z); m.userData.y = y; sheet.add(m); LAY[k] = m; }
LAY.blank = new THREE.Mesh(new THREE.BoxGeometry(46, .1, 62), M.blank); LAY.blank.position.set(0, 1.0, PIC_Z); LAY.blank.userData.y = 1.0; sheet.add(LAY.blank);
LAY.image = new THREE.Mesh(new THREE.PlaneGeometry(46, 62), M.image); LAY.image.rotation.x = -Math.PI / 2; LAY.image.position.set(0, 1.07, PIC_Z); LAY.image.userData.y = 1.07; sheet.add(LAY.image);
const reag = new THREE.Mesh(new THREE.BoxGeometry(46, .12, 1), M.reagent); reag.renderOrder = 4; sheet.add(reag);
const pod = sh(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16), M.pod)); pod.position.set(0, 1.3, 32.5); sheet.add(pod);
const M_roll = new THREE.MeshStandardMaterial({ color: '#b9bec4', roughness: .38, metalness: 1 });
const rollers = [cylX(3.5, 62, M_roll), cylX(3.5, 62, M_roll)]; sheet.add(...rollers);
// dye: small grains that rise to the surface
const NDYE = 150, dyeG = new THREE.InstancedMesh(new THREE.SphereGeometry(.65, 12, 10), M.dye, NDYE); sheet.add(dyeG);
const DYE = (() => { const r = mulberry(11), cols = ['#22c6e0', '#e0368f', '#f5d13a'].map(c => new THREE.Color(c)); return Array.from({ length: NDYE }, (_, i) => { const k = i % 3; dyeG.setColorAt(i, cols[k]); return { x: (r() - .5) * 42, z: PIC_Z + (r() - .5) * 58, k, d: r() * .9 }; }); })();
dyeG.instanceColor.needsUpdate = true;

// ---------- motion ----------
const flashK = t => [T.flash0, T.flash1].reduce((s, a) => s + Math.exp(-Math.max(0, t - a) / .07) * (t >= a ? 1 : 0), 0);
const ghostK = t => ss(seg(t, T.ghost, T.ghost + .7)) * (1 - ss(seg(t, T.back0 + .4, T.back1 + .2)));
const stackK = t => ss(seg(t, T.stack, T.stack + .9)) * (1 - ss(seg(t, 13.3, 14.1)));
const shutK = t => { const o = (a, d) => ss(seg(t, a, a + .07)) * (1 - ss(seg(t, a + d, a + d + .07))); return Math.max(o(T.sh1, .18), o(T.sh2, .62), o(T.flash0 - .03, .1), o(T.flash1 - .03, .1)); };
const explodeK = t => Math.max(ss(seg(t, T.explode, T.explode + 1.0)) * (1 - ss(seg(t, T.collapse, T.collapse + .7))), .25 * ss(seg(t, T.rise0 - .4, T.rise0 + .5)) * (1 - ss(seg(t, T.back0, T.back0 + .6))));
const rollZ = track([[0, [80]], [T.rollIn, [80]], [T.rollIn + .8, [46]], [T.crush0, [46]], [T.crush1, [32.5]], [T.spread0, [32.5]], [T.spread1, [-40]], [T.spread1 + .9, [-90]], [DUR, [-90]]]);
const rollVis = t => t > T.rollIn - .1 && t < T.spread1 + .9;
const crushK = t => ss(seg(t, T.crush0 + .25, T.crush1));
// the sheet's pose: in the slot (e: 0 inside … 1 out), floating above the camera, on the macro table, back in the slot
const SLOT = e => ({ p: [0, 77 + 74 * e, FILM_Z], rx: Math.PI / 2, ry: 0, s: 1 });
const FLOAT = { p: [0, 176, 6], rx: Math.PI / 2 - .12, ry: -.18, s: 1.12 };
const PACK = { p: [0, 62, FILM_Z + 1], rx: Math.PI / 2, ry: 0, s: 1 };
const TABLE = { p: [MAC.x, MAC.y, MAC.z], rx: 0, ry: 0, s: 2 };
const END = { p: [0, 160, FILM_Z + 2], rx: Math.PI / 2 - .06, ry: -.12, s: 1 };
const mixP = (A, B, k) => ({ p: A.p.map((v, i) => v + (B.p[i] - v) * k), rx: A.rx + (B.rx - A.rx) * k, ry: A.ry + (B.ry - A.ry) * k, s: A.s + (B.s - A.s) * k });
function sheetPose(t) {
  if (t < T.eject0) return null;
  if (t < T.eject1) return SLOT(seg(t, T.eject0, T.eject1));
  if (t < T.away) return mixP(SLOT(1), FLOAT, eio(seg(t, T.eject1 + .1, T.eject1 + .9)));
  if (t < T.away + .8) { const k = eio(seg(t, T.away, T.away + .8)); const P = mixP(FLOAT, FLOAT, 0); P.p = [FLOAT.p[0] - 40 * k, FLOAT.p[1] + 260 * k, FLOAT.p[2] + 60 * k]; P.ry += 1.2 * k; return P; }
  if (t < T.fly0) return null;
  if (t < T.fly1) { const k = eio(seg(t, T.fly0, T.fly1)), P = mixP(PACK, TABLE, k); P.p[1] += 70 * Math.sin(Math.PI * k); P.p[2] += 40 * Math.sin(Math.PI * k); return P; }
  if (t < T.back0) return TABLE;
  const k = eio(seg(t, T.back0, T.back1)), P = mixP(TABLE, END, k); P.p[1] += 60 * Math.sin(Math.PI * k); return P;
}

const state = {};
function pose(t) {
  const gk = ghostK(t), sk = stackK(t), fk = Math.min(1, flashK(t)), so = shutK(t);
  for (const m of GHOSTED) { m.opacity = 1 - .9 * gk; m.depthWrite = gk < .1; }
  M.flash.emissiveIntensity = 3 * fk; flashL.intensity = 3e3 * fk; flashL.position.set(-28, 102, FRONT + 30);
  front.castShadow = backS.castShadow = gk < .5;
  for (const o of inner) o.visible = gk > .02;
  lensG.position.set(0, LENS_Y, FRONT + 11 + 22 * sk); lensEl.material.opacity = .55 * gk;
  apG.position.set(0, LENS_Y, FRONT + 8 + 13 * sk);
  shG.position.set(0, LENS_Y, FRONT + 4 + 5 * sk);
  bladeL.position.x = -6 - 9 * so; bladeR.position.x = 6 + 9 * so;
  M.cone.opacity = .3 * so * gk;
  const spin = t < T.eject1 + .1 && t > T.eject0 - .1 ? (t - T.eject0) * 22 : 0;
  camRoll[0].rotation.x = -spin; camRoll[1].rotation.x = spin;
  // the sheet
  const P = sheetPose(t); sheet.visible = !!P;
  if (P) { sheet.position.set(...P.p); sheet.rotation.set(P.rx, P.ry, 0, 'YXZ'); sheet.scale.setScalar(P.s); }
  const ex = explodeK(t);
  const off = { red: 6, green: 12, blue: 18, blank: 26, image: 26 };
  for (const k in off) LAY[k].position.y = LAY[k].userData.y + off[k] * ex;
  // opening: the print comes out dark, clears, the image comes up. Macro: no reagent yet, then the rollers spread it.
  let ext, dark, img, crush;
  if (t < 7.8) { ext = 62; dark = .94 * (1 - ss(seg(t, T.dev0, T.dev0 + 1.6))); img = ss(seg(t, T.dev0 + .5, T.dev1)); crush = 1; }
  else if (t < T.back0) {
    const rz = rollZ(t)[0]; ext = clamp(27 - rz, 0, 62) + (t > T.crush1 ? 2.5 * eo(seg(t, T.crush1, T.crush1 + .3)) : 0);
    ext = Math.min(62, ext); dark = .95 * (1 - ss(seg(t, T.clear0, T.clear1))); img = ss(seg(t, T.img0, T.img1)); crush = crushK(t);
  } else { ext = 62; dark = 0; img = 1; crush = 1; }
  reag.visible = ext > .05; reag.scale.z = Math.max(.01, ext); reag.position.set(0, 1.14 + 26 * ex, 25 - ext / 2 + Math.min(0, 0));
  M.reagent.opacity = dark; reag.visible = reag.visible && dark > .01;
  M.image.opacity = img; M.blank.opacity = 1 - .55 * Math.sin(Math.PI * seg(t, T.rise0 - .2, T.img1)) ** .5 * (t < T.back0 ? 1 : 0);
  pod.visible = t > 7.8 && t < T.back0 + .3; pod.scale.set(21, 1.6 * (1 - .82 * crush), 4 * (1 + .35 * crush)); pod.position.y = 1.2 + .5 * (1 - crush);
  const glow = .35 * Math.sin(Math.PI * seg(t, T.spread0 + 1.2, T.spread1 + 1.2)) ** 2;
  for (const k of ['red', 'green', 'blue']) M[k].emissiveIntensity = glow;
  // rollers on the macro table
  const rz = rollZ(t)[0]; const rv = rollVis(t);
  rollers[0].visible = rollers[1].visible = rv;
  rollers[0].position.set(0, 1.4 + 3.5 + .1, rz); rollers[1].position.set(0, -.4 - 3.5, rz);
  rollers[0].rotation.x = rz / 3.5; rollers[1].rotation.x = -rz / 3.5;
  // dye grains: from their layer up to the surface
  const rk = seg(t, T.rise0, T.rise1), dv = t > T.rise0 && t < T.rise1 + .6; dyeG.visible = dv;
  if (dv) {
    const m4 = new THREE.Matrix4(), base = [LAY.red, LAY.green, LAY.blue];
    DYE.forEach((d, i) => {
      const u = ss(clamp((rk - d.d * .55) / .45)), y0 = base[d.k].position.y + .2, y1 = LAY.image.position.y + .1;
      const s = u >= 1 ? Math.max(0, 1 - (t - T.rise1) / .6) : Math.min(1, u * 8 + .15);
      m4.makeScale(s, s, s).setPosition(d.x, y0 + (y1 - y0) * u, d.z); dyeG.setMatrixAt(i, m4);
    });
    dyeG.instanceMatrix.needsUpdate = true;
  }
  Object.assign(state, { gk, sk, so, ex, rz, dark, img });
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
  const S = state;
  // 0 · the counter: 90 s, shown fast
  if (t > LBL.counter[0] && t < LBL.counter[1]) {
    const n = Math.round(90 * ss(seg(t, T.dev0, T.dev1)));
    card(t, LBL.counter[0], LBL.counter[1], 330, `${n} s`, 'DEVELOPARE · ≈ 90 s', 'counter');
  }
  // 1 · lens, aperture, shutter
  if (t > LBL.lens[0] - .05 && t < LBL.shutter[1] + .1) {
    const a = pw(lensG, 0, -9, 4);
    label(t, { id: 'lens', t0: LBL.lens[0], t1: LBL.lens[1], a, lx: LX, ly: a[1] - 250, name: 'Obiectiv', spec: '60 mm' });
    const b = pw(apG, 0, -12, 0);
    label(t, { id: 'ap', t0: LBL.aperture[0], t1: LBL.aperture[1], a: b, lx: LX, ly: b[1] + 40, name: 'Deschidere fixă', spec: 'f/12.7' });
    const c = pw(shG, 0, -10, 0);
    label(t, { id: 'sh', t0: LBL.shutter[0], t1: LBL.shutter[1], a: c, lx: LX, ly: c[1] + 240, name: 'Obturator', spec: '1/2 – 1/250 s · automat' });
  }
  if (t > LBL.flash[0] - .05 && t < LBL.flash[1] + .1) {
    const a = proj(-28, 102.5, FRONT + 2);
    label(t, { id: 'flash', t0: LBL.flash[0], t1: LBL.flash[1], a, lx: LX, ly: a[1] - 150, name: 'Bliț', spec: 'la fiecare poză' });
  }
  // 2 · the three sensitive layers (named in the order spoken: red, green, blue)
  if (t > LBL.red[0] - .05 && t < LBL.blue[1] + .1) {
    const L = [['red', 'Sensibil la roșu', '#e2574a'], ['green', 'Sensibil la verde', '#4fbf6a'], ['blue', 'Sensibil la albastru', '#5a88ea']];
    L.forEach(([k, name, col], i) => {
      const a = pw(sheet, 23, LAY[k].position.y, PIC_Z + 20);
      label(t, { id: k, t0: LBL[k][0], t1: LBL[k][1], a, lx: LX, ly: a[1] + 30, idx: '0' + (i + 1), name, dotCol: col });
    });
  }
  // 3 · rollers, pod, reagent
  if (t > LBL.rollers[0] - .05 && t < LBL.rollers[1] + .1) {
    const a = pw(sheet, 24, 8.4, S.rz);
    label(t, { id: 'roll', t0: LBL.rollers[0], t1: LBL.rollers[1], a, lx: LX, ly: a[1] - 220, name: '2 role', spec: 'strâng poza între ele' });
  }
  if (t > LBL.pod[0] - .05 && t < LBL.pod[1] + .1) {
    const a = pw(sheet, -14, 1.4, 34.5);
    label(t, { id: 'pod', t0: LBL.pod[0], t1: LBL.pod[1], a, lx: LX, ly: a[1] + 190, name: 'Pungă cu reactiv', spec: 'la baza pozei' });
  }
  if (t > LBL.reagent[0] - .05 && t < LBL.reagent[1] + .1) {
    const a = pw(sheet, -10, 1.2, 25 - Math.min(62, 27 - Math.min(27, S.rz)) * .5);
    label(t, { id: 'reag', t0: LBL.reagent[0], t1: LBL.reagent[1], a, lx: LX, ly: a[1] + 230, name: 'Reactiv', spec: 'pornește developarea' });
  }
  // 4 · the opaque layer: light from above is stopped, then it clears
  if (t > LBL.opaque[0] - .05 && t < LBL.clear[1] + .1) {
    [-14, 0, 14].forEach((x, i) => {
      const a = pw(sheet, x, 32, -16 + i * 6), b = pw(sheet, x, 2.2, -16 + i * 6);
      arrow(t, LBL.opaque[0] + .3 + i * .12, LBL.opaque[1], a, b);
      const k = fade(t, LBL.opaque[0] + .75 + i * .12, .2) * (1 - fade(t, LBL.opaque[1] - .3, .3));
      if (k > 0) { g.globalAlpha = k; g.strokeStyle = ACC; g.lineWidth = 5; g.beginPath(); g.moveTo(b[0] - 20, b[1] + 2); g.lineTo(b[0] + 20, b[1] + 2); g.stroke(); }
    });
    const a = pw(sheet, 23, 1.2, 12);
    label(t, { id: 'opq', t0: LBL.opaque[0], t1: LBL.opaque[1], a, lx: LX, ly: a[1] + 180, name: 'Strat opac', spec: 'ține lumina afară' });
    label(t, { id: 'clr', t0: LBL.clear[0], t1: LBL.clear[1], a, lx: LX, ly: a[1] + 180, name: 'Devine transparent' });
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
    const items = [{ id: 'tT', font: `600 76px ${SANS}`, col: INK, text: 'Poza instant', y: 250, d: .1 }, { id: 'tS', font: `500 26px ${MONO}`, col: DIM, text: "HOW IT'S BUILT · MODEL", y: 304, d: .3 }];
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
EV.push({ t: T.press, type: 'button' }, { t: T.flash0 - .03, type: 'shutter' }, { t: T.flash0, type: 'flash' });
EV.push({ t: T.eject0, type: 'motor', d: T.eject1 - T.eject0 + .15 }, { t: T.eject1 + .05, type: 'paper' });
EV.push({ t: T.away, type: 'whoosh', pan: -.2 }, { t: T.ghost, type: 'glass' }, { t: T.stack, type: 'lift' });
for (const k of ['lens', 'aperture', 'shutter', 'flash', 'red', 'green', 'blue', 'rollers', 'pod', 'reagent', 'opaque', 'clear']) EV.push({ t: LBL[k][0], type: 'tick' });
EV.push({ t: T.sh1, type: 'shOpen' }, { t: T.sh1 + .2, type: 'shShut' }, { t: T.sh2, type: 'shOpen' }, { t: T.sh2 + .64, type: 'shShut' });
EV.push({ t: T.flash1 - .03, type: 'shutter' }, { t: T.flash1, type: 'flash' });
EV.push({ t: T.fly0, type: 'whoosh', pan: .2 }, { t: T.fly1, type: 'paper' }, { t: T.explode, type: 'lift' }, { t: T.collapse + .3, type: 'settle' });
EV.push({ t: T.rollIn, type: 'roll', d: .8 }, { t: T.crush0 + .25, type: 'crush' }, { t: T.spread0, type: 'roll', d: T.spread1 - T.spread0 + .9 }, { t: T.spread0, type: 'spread' });
EV.push({ t: T.clear0, type: 'clear' }, { t: T.rise0, type: 'rise' }, { t: T.img1 - .4, type: 'glint' });
EV.push({ t: T.back0, type: 'whoosh', pan: -.2 }, { t: T.back1 - .1, type: 'paper' }, { t: LBL.title[0], type: 'tick' });
LINE.forEach((t, i) => EV.push({ t, type: 'line', i }));
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR; window.LINE = LINE; window.CUES = CUE;

window.render = t => { pose(t); setCamera(t); post.composer.render(); drawOverlay(t); };
window.TEXTS = () => texts;
await document.fonts.load(`600 46px Inter`); await document.fonts.load(`500 22px JBMono`); await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
