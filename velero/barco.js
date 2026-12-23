// Prototipo «Las partes del barco» en 3D para Rumbo al examen.
// Velero de 10 m construido por código (cada pieza por separado), con puntos que abren
// las fichas del tema 1 del PER y un modo examen («Toca: …»).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { Sky } from 'three/addons/Sky.js';
const FICHAS = window.frameElement?.fichas || {};

const $ = id => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------------- forma del casco (x: popa −5 → proa +5; y: flotación 0; z: estribor +) ---------------- */
const uX = x => (x + 5) / 10;
function B(u) { // semimanga en la regala
  if (u < 0.45) return lerp(1.28, 1.72, Math.sin(u / 0.45 * Math.PI / 2));
  const t = (u - 0.45) / 0.55;
  return 1.72 * Math.pow(Math.max(0, 1 - t * t), 0.62);
}
function S(u) { return 1.02 + 0.32 * u ** 3 - 0.06 * Math.sin(Math.PI * u); } // altura de la regala
function D(u) { // fondo del casco en crujía
  if (u < 0.3) return lerp(0.06, -0.45, sm(0, 0.3, u));
  if (u < 0.76) return -0.45;
  const t = (u - 0.76) / 0.24;
  return lerp(-0.45, S(1) - 0.02, Math.pow(t, 1.7));
}
function P(u, v, s) {
  const th = v * Math.PI / 2, b = B(u), d = D(u), h = S(u);
  return V(-5 + 10 * u, d + (h - d) * Math.pow(1 - Math.cos(th), 1.15), s * b * Math.pow(Math.sin(th), 0.8));
}
function hullZAt(x, y) { // semimanga del casco a una altura dada
  const u = uX(x); let lo = 0, hi = 1;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (P(u, m, 1).y < y) lo = m; else hi = m; }
  return P(u, (lo + hi) / 2, 1).z;
}
const deckY = (x, z = 0) => { const u = uX(x), b = Math.max(B(u), 1e-3); return S(u) + 0.07 * (1 - Math.min(1, (z / b) ** 2)); };

/* ---------------- motor 3D ---------------- */
const vista = $('vista');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.62;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
vista.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.05, 4000);
const vertical = innerWidth < innerHeight;
const CAM0 = vertical ? { pos: V(15.5, 6.5, 17.5), tgt: V(0, 3.6, 0) } : { pos: V(9.8, 4.6, 11), tgt: V(0, 3.4, 0) };
camera.position.copy(CAM0.pos);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(CAM0.tgt);
controls.enableDamping = true;
controls.minDistance = 1.6; controls.maxDistance = 45;
controls.maxPolarAngle = Math.PI * 0.495;

// cielo y luz del sol
const sky = new Sky(); sky.scale.setScalar(3000);
const su = sky.material.uniforms;
su.turbidity.value = 2.2; su.rayleigh.value = 1.1; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.82;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 32), THREE.MathUtils.degToRad(145));
su.sunPosition.value.copy(sunDir);
scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene(); const sky2 = sky.clone(); envScene.add(sky2);
scene.environment = pmrem.fromScene(envScene, 0.02).texture;

const sol = new THREE.DirectionalLight(0xfff3e2, 3.2);
sol.position.copy(sunDir).multiplyScalar(40);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 16, bottom: -6, near: 1, far: 90 });
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
scene.add(sol, sol.target);
scene.add(new THREE.HemisphereLight(0xcfe3f5, 0x1b3a4f, 0.5));

/* ---------------- materiales ---------------- */
function texTeca() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#9b6b3e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { // vetas
    const y = Math.random() * 512; g.strokeStyle = `rgba(${Math.random() < .5 ? '60,38,20' : '190,140,90'},${Math.random() * .18})`;
    g.lineWidth = Math.random() * 2; g.beginPath(); g.moveTo(Math.random() * 512, y); g.lineTo(Math.random() * 512, y + (Math.random() - .5) * 3); g.stroke();
  }
  g.fillStyle = '#2a1d12'; for (let y = 0; y < 512; y += 64) g.fillRect(0, y, 512, 5); // juntas
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
const TECA = texTeca();
const M = {
  teca: (rx = 1, ry = 1) => { const t = TECA.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }); },
  blanco: () => new THREE.MeshPhysicalMaterial({ color: 0xf6f6f2, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
  cubierta: () => new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.88 }),
  inox: () => new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 1, roughness: 0.18 }),
  alu: () => new THREE.MeshStandardMaterial({ color: 0xc3c8ce, metalness: 0.9, roughness: 0.35 }),
  cristal: () => new THREE.MeshPhysicalMaterial({ color: 0x0b1117, roughness: 0.04, metalness: 0.2, clearcoat: 1 }),
  oscuro: () => new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6 }),
  bronce: () => new THREE.MeshStandardMaterial({ color: 0xc9944a, metalness: 1, roughness: 0.28 }),
  antifouling: () => new THREE.MeshStandardMaterial({ color: 0x4a0c0c, roughness: 0.7 }),
  gris: () => new THREE.MeshStandardMaterial({ color: 0x7c848c, metalness: 0.6, roughness: 0.4 }),
  vela: () => new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: 0.85, side: THREE.DoubleSide }),
  cable: () => new THREE.MeshStandardMaterial({ color: 0xaab0b7, metalness: 1, roughness: 0.3 }),
};
const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xf7f7f4, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide });
hullMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHy;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHy = position.y;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHy;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      if (vHy < 0.04) diffuseColor.rgb = vec3(0.20, 0.025, 0.025);
      else if (vHy > 0.07 && vHy < 0.17) diffuseColor.rgb = vec3(0.012, 0.035, 0.11);`);
};

/* ---------------- utilidades de geometría ---------------- */
const boat = new THREE.Group(); scene.add(boat);
const PIEZAS = {};        // id de parte → [mallas]
const PICK = [];          // mallas que se pueden tocar
function add(geo, mat, tags = [], { sombra = true, pos, rot } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.copy(pos);
  if (rot) m.rotation.set(...rot);
  m.castShadow = sombra; m.receiveShadow = true;
  m.userData.tags = tags;
  tags.forEach(t => (PIEZAS[t] ||= []).push(m));
  boat.add(m); PICK.push(m); return m;
}
function tubo(a, b, r, mat, tags, seg = 10) { // cilindro entre dos puntos
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  const m = add(g, mat, tags); m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}
function loft(secs, capas = true) { // superficie entre secciones cerradas
  const n = secs[0].length, pos = [], idx = [];
  secs.forEach(s => s.forEach(p => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n, c = (i + 1) * n + (j + 1) % n, d = (i + 1) * n + j;
    idx.push(a, b, c, a, c, d);
  }
  if (capas) for (const k of [0, secs.length - 1]) {
    const base = pos.length / 3, s = secs[k], cen = V(0, 0, 0);
    s.forEach(p => { cen.add(p); pos.push(p.x, p.y, p.z); }); cen.divideScalar(n); pos.push(cen.x, cen.y, cen.z);
    for (let j = 0; j < n; j++) k ? idx.push(base + j, base + (j + 1) % n, base + n) : idx.push(base + (j + 1) % n, base + j, base + n);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
function perfil(xle, y, c, t, n = 18) { // perfil hidrodinámico NACA 00xx (borde de ataque hacia proa)
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const s = (1 - Math.cos(Math.PI * i / n)) / 2;
    const yt = 5 * t * c * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1036 * s ** 4);
    top.push(V(xle - s * c, y, yt)); bot.push(V(xle - s * c, y, -yt));
  }
  return top.concat(bot.reverse().slice(1, -1));
}

/* ---------------- casco ---------------- */
{
  const NU = 96, NV = 30, pos = [], idx = [];
  for (const s of [-1, 1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const p = P(i / NU, j / NV, s); pos.push(p.x, p.y, p.z); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const a = base + i * (NV + 1) + j, b = a + NV + 1;
      s > 0 ? idx.push(a, b, b + 1, a, b + 1, a + 1) : idx.push(a, b + 1, b, a, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(g, hullMat, ['@casco']);
  // espejo de popa
  const sec = []; for (let j = NV; j >= 0; j--) sec.push(P(0, j / NV, -1)); for (let j = 1; j <= NV; j++) sec.push(P(0, j / NV, 1));
  const tp = [], ti = [], cen = sec.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(sec.length);
  sec.forEach(p => tp.push(p.x, p.y, p.z)); tp.push(cen.x, cen.y, cen.z);
  for (let j = 0; j < sec.length - 1; j++) ti.push(j, j + 1, sec.length);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setIndex(ti); tg.computeVertexNormals();
  add(tg, hullMat, ['@casco']);
  // nombre en el espejo
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#0b1b3a'; x.font = 'italic 700 64px Georgia, serif'; x.textAlign = 'center'; x.fillText('RUMBO', 256, 70);
  x.font = '600 30px sans-serif'; x.fillText('MARBELLA', 256, 112);
  const nt = new THREE.CanvasTexture(c); nt.colorSpace = THREE.SRGBColorSpace;
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.32), new THREE.MeshStandardMaterial({ map: nt, transparent: true, roughness: 0.4 }));
  nm.position.set(-5.008, 0.68, 0); nm.rotation.y = -Math.PI / 2; boat.add(nm);
}

/* ---------------- cubierta, bañera y regala ---------------- */
const COCK = { x0: -4.3, x1: -2.0, z: 0.72 };
const yBanera = S(uX(-3.15)) - 0.42;
{
  const NU = 96, NZ = 18, pos = [], idx = [], uv = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NZ; j++) {
    const u = i / NU, b = B(u), z = lerp(-b, b, j / NZ);
    pos.push(-5 + 10 * u, deckY(-5 + 10 * u, z), z); uv.push(u * 10, z);
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NZ; j++) {
    const a = i * (NZ + 1) + j, b = a + NZ + 1;
    const xc = -5 + 10 * (i + 0.5) / NU, zc = (pos[a * 3 + 2] + pos[(b + 1) * 3 + 2]) / 2;
    if (xc > COCK.x0 && xc < COCK.x1 && Math.abs(zc) < COCK.z) continue;
    idx.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = add(g, M.cubierta(), ['cubierta']); m.material.side = THREE.DoubleSide;

  // bañera: suelo, paredes, bancos
  const lx = COCK.x1 - COCK.x0, cx = (COCK.x0 + COCK.x1) / 2, yTop = S(uX(cx)) + 0.17;
  add(new THREE.BoxGeometry(lx, 0.04, COCK.z * 2), M.teca(lx / 1.2, 1.2), ['banera'], { pos: V(cx, yBanera, 0) });
  const hW = yTop - yBanera;
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(lx, hW, 0.05), M.blanco(), ['banera'], { pos: V(cx, yBanera + hW / 2, s * COCK.z) });
  add(new THREE.BoxGeometry(0.05, hW, COCK.z * 2), M.blanco(), ['banera'], { pos: V(COCK.x0, yBanera + hW / 2, 0) });
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(lx - 0.5, 0.4, 0.42), M.blanco(), ['banera'], { pos: V(cx + 0.1, yBanera + 0.2, s * (COCK.z - 0.21)) });
    add(new THREE.BoxGeometry(lx - 0.5, 0.03, 0.44), M.teca(2, 0.4), ['banera'], { pos: V(cx + 0.1, yBanera + 0.415, s * (COCK.z - 0.22)) });
  }
  // imbornales en el espejo
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), M.oscuro(), ['imbornales', 'popa'], { pos: V(-5.0, yBanera - 0.02, s * 0.36), rot: [0, 0, Math.PI / 2] });

  // regala (listón de teca a lo largo del borde)
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60 * 0.985; pts.push(V(-5 + 10 * u, S(u) + 0.03, s * Math.max(0, B(u) - 0.025))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.032, 6), M.teca(20, 1), ['regala']);
  }
}

/* ---------------- cámara (superestructura), portillos, tragaluces, tambucho ---------------- */
const CAB = [[-2.0, 0.52], [-1.2, 0.55], [0.2, 0.53], [0.9, 0.42], [1.45, 0.12]];
const cabH = x => { for (let i = 0; i < CAB.length - 1; i++) if (x <= CAB[i + 1][0]) return lerp(CAB[i][1], CAB[i + 1][1], (x - CAB[i][0]) / (CAB[i + 1][0] - CAB[i][0])); return 0.12; };
const cabW = x => Math.min(B(uX(x)) - 0.42, 1.05);
let cabina;
{
  const secs = [];
  for (let k = 0; k <= 34; k++) {
    const x = lerp(-2.0, 1.45, k / 34), w = cabW(x), h = cabH(x), y0 = S(uX(x)) - 0.02;
    secs.push([V(x, y0, -w), V(x, y0 + h, -w * 0.9), V(x, y0 + h + 0.045, -w * 0.45), V(x, y0 + h + 0.06, 0), V(x, y0 + h + 0.045, w * 0.45), V(x, y0 + h, w * 0.9), V(x, y0, w)]);
  }
  const g = loft(secs).toNonIndexed(); g.computeVertexNormals();
  cabina = add(g, M.blanco(), ['camara']);
}
const ray = new THREE.Raycaster();
function sobre(mallas, x, z) { // punto sobre una superficie (lanzando un rayo hacia abajo)
  boat.updateMatrixWorld(true);
  ray.set(boat.localToWorld(V(x, 30, z)), V(0, -1, 0));
  const h = ray.intersectObjects(mallas, false)[0];
  return h ? boat.worldToLocal(h.point.clone()) : V(x, deckY(x, z), z);
}
{
  // portillos en los costados de la cámara
  for (const s of [-1, 1]) for (const x of [-1.45, -0.6, 0.25]) {
    const w = cabW(x), y0 = S(uX(x)) - 0.02, h = cabH(x), tilt = Math.atan2(w * 0.1, h);
    add(new THREE.CapsuleGeometry(0.06, 0.42, 4, 12), M.cristal(), ['portillos'], { pos: V(x, y0 + h * 0.58, s * (w - w * 0.1 * 0.58 + 0.008)), rot: [s * tilt, 0, Math.PI / 2] }).scale.set(1, 1, 0.25);
  }
  // portillos alargados en el casco
  for (const s of [-1, 1]) {
    const x = -0.2, y = 0.72, z = hullZAt(x, y);
    add(new THREE.CapsuleGeometry(0.05, 0.9, 4, 12), M.cristal(), ['portillos'], { pos: V(x, y, s * (z + 0.006)), rot: [0, 0, Math.PI / 2] }).scale.set(1, 1, 0.2);
  }
  // tragaluces en el techo
  for (const x of [-0.95, 0.05]) {
    const p = sobre([cabina], x, 0);
    add(new THREE.BoxGeometry(0.5, 0.05, 0.5), M.alu(), ['tragaluces'], { pos: p.clone().add(V(0, 0.02, 0)) });
    add(new THREE.BoxGeometry(0.44, 0.012, 0.44), M.cristal(), ['tragaluces'], { pos: p.clone().add(V(0, 0.05, 0)) });
  }
  // escotilla de proa
  {
    const p = V(2.75, deckY(2.75), 0);
    add(new THREE.BoxGeometry(0.58, 0.09, 0.58), M.alu(), ['escotilla'], { pos: p.clone().add(V(0, 0.02, 0)) });
    add(new THREE.BoxGeometry(0.52, 0.012, 0.52), M.cristal(), ['escotilla'], { pos: p.clone().add(V(0, 0.07, 0)) });
  }
  // tambucho: tapa corredera y entrada
  {
    const p = sobre([cabina], -1.75, 0);
    add(new THREE.BoxGeometry(0.62, 0.07, 0.72), M.blanco(), ['tambucho'], { pos: p.clone().add(V(0.05, 0.035, 0)) });
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.9, 0.05, 0.04), M.teca(1, 0.2), ['tambucho'], { pos: p.clone().add(V(0.25, 0.01, s * 0.4)) });
    const yt = S(uX(-2)) + 0.45;
    add(new THREE.BoxGeometry(0.03, yt - yBanera - 0.05, 0.62), M.teca(0.6, 1), ['tambucho'], { pos: V(-2.015, (yt + yBanera + 0.05) / 2, 0) });
  }
  // manguerote
  {
    const p = sobre([cabina], 0.55, 0.55);
    add(new THREE.CylinderGeometry(0.055, 0.07, 0.16, 20), M.blanco(), ['manguerote'], { pos: p.clone().add(V(0, 0.08, 0)) });
    const cowl = add(new THREE.SphereGeometry(0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), M.blanco(), ['manguerote'], { pos: p.clone().add(V(0.02, 0.2, 0)), rot: [0, 0, -Math.PI / 2] });
    add(new THREE.CircleGeometry(0.085, 20), M.oscuro(), ['manguerote'], { pos: p.clone().add(V(0.083, 0.2, 0)), rot: [0, Math.PI / 2, 0] });
    cowl.scale.set(1, 1.05, 1);
  }
  // pasamanos en el techo
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const x = lerp(-1.75, 0.45, i / 8); pts.push(sobre([cabina], x, s * (cabW(x) - 0.2))); }
    const rail = pts.map(p => p.clone().add(V(0, 0.07, 0)));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 40, 0.018, 6), M.teca(4, 0.2), ['pasamanos']);
    for (const i of [0, 3, 5, 8]) tubo(pts[i], rail[i], 0.016, M.teca(), ['pasamanos']);
  }
}

/* ---------------- candeleros, guardamancebos y púlpitos ---------------- */
const H_CAND = 0.62;
const lado = (x, s, off = 0.1) => { const z = s * (B(uX(x)) - off); return V(x, deckY(x, z), z); };
{
  const xs = [-3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.2];
  for (const s of [-1, 1]) {
    for (const x of xs) { const b = lado(x, s); tubo(b, b.clone().add(V(0, H_CAND, 0)), 0.013, M.inox(), ['candeleros']); }
    for (const hh of [H_CAND, H_CAND - 0.3]) {
      const pts = [lado(-4.45, s), ...xs.map(x => lado(x, s)), lado(3.95, s, 0.12)].map(p => p.add(V(0, hh, 0)));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 120, 0.0045, 5), M.cable(), ['guardamancebos'], { sombra: false });
    }
  }
  // púlpito de proa
  const pp = [lado(3.95, -1, 0.12), V(4.55, 0, -0.33), V(4.92, 0, 0), V(4.55, 0, 0.33), lado(3.95, 1, 0.12)]
    .map(p => V(p.x, deckY(Math.min(p.x, 4.9), p.z) + H_CAND + 0.05, p.z));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp), 60, 0.016, 8), M.inox(), ['pulpito']);
  for (const p of [pp[0], pp[1], pp[3], pp[4]]) tubo(V(p.x, deckY(p.x, p.z), p.z), p, 0.015, M.inox(), ['pulpito']);
  // púlpito de popa
  const yp = deckY(-4.45, 0) + H_CAND;
  const pa = [V(-4.45, yp, -(B(uX(-4.45)) - 0.1)), V(-4.9, yp, -0.95), V(-4.9, yp, 0.95), V(-4.45, yp, B(uX(-4.45)) - 0.1)];
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pa, false, 'catmullrom', 0.2), 60, 0.016, 8), M.inox(), ['pulpito']);
  for (const p of pa) tubo(V(p.x, deckY(p.x, p.z) - 0.02, p.z), p, 0.015, M.inox(), ['pulpito']);
}

/* ---------------- fondeo: molinete, cadena y ancla ---------------- */
const ANCLA = V(5.28, S(1) - 0.42, 0);
{
  const yb = deckY(4.25);
  add(new THREE.BoxGeometry(0.28, 0.14, 0.22), M.gris(), ['molinete'], { pos: V(4.25, yb + 0.06, 0) });
  add(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 18), M.inox(), ['molinete'], { pos: V(4.25, yb + 0.2, 0.06), rot: [Math.PI / 2, 0, 0] });
  add(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 18), M.inox(), ['molinete'], { pos: V(4.25, yb + 0.2, -0.08), rot: [Math.PI / 2, 0, 0] });
  // roldana de proa
  add(new THREE.BoxGeometry(0.55, 0.06, 0.12), M.inox(), ['ancla'], { pos: V(5.02, S(1) + 0.04, 0) });
  // cadena
  const cad = new THREE.CatmullRomCurve3([V(4.25, yb + 0.2, 0.06), V(4.8, S(1) + 0.1, 0.02), V(5.24, S(1) + 0.06, 0), V(5.29, S(1) - 0.12, 0)]);
  add(new THREE.TubeGeometry(cad, 40, 0.014, 6), M.gris(), ['ancla']);
  // ancla de arado: caña y reja
  const g = new THREE.Group(); g.position.copy(ANCLA); g.rotation.z = -0.35; boat.add(g);
  const cana = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.035), M.inox()); cana.position.y = 0.16;
  const reja = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 3, 1), M.inox()); reja.scale.set(1, 1, 0.45); reja.position.set(0.02, -0.12, 0); reja.rotation.set(0, 0, Math.PI);
  [cana, reja].forEach(m => { m.castShadow = true; m.userData.tags = ['ancla']; g.add(m); PICK.push(m); (PIEZAS.ancla ||= []).push(m); });
}

/* ---------------- obra viva: quilla de lastre, timón, eje y hélice ---------------- */
{
  const secs = []; for (let k = 0; k <= 10; k++) { const t = k / 10; secs.push(perfil(lerp(1.05, 0.55, t), lerp(-0.3, -1.85, t), lerp(1.45, 0.85, t), 0.12)); }
  add(loft(secs), M.antifouling(), ['quilla', 'orza']);
  add(new THREE.SphereGeometry(1, 32, 16), M.antifouling(), ['quilla', 'orza'], { pos: V(0.15, -1.9, 0) }).scale.set(0.95, 0.2, 0.22);
}
const X_TIMON = -3.72, yTimonTop = D(uX(X_TIMON)) + 0.05;
{
  const secs = []; for (let k = 0; k <= 10; k++) { const t = k / 10; secs.push(perfil(lerp(-3.6, -3.68, t), lerp(yTimonTop, -1.25, t), lerp(0.5, 0.32, t), 0.12)); }
  add(loft(secs), M.antifouling(), ['pala', 'timon']);
  tubo(V(X_TIMON, -1.0, 0), V(X_TIMON, yBanera + 0.32, 0), 0.035, M.inox(), ['mecha', 'timon']);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16), M.inox(), ['mecha', 'timon'], { pos: V(X_TIMON, yBanera + 0.36, 0) });
  // caña
  const c = new THREE.CatmullRomCurve3([V(X_TIMON, yBanera + 0.38, 0), V(-3.2, yBanera + 0.47, 0), V(-2.55, yBanera + 0.52, 0)]);
  add(new THREE.TubeGeometry(c, 30, 0.024, 8), M.teca(3, 0.2), ['cana', 'timon']);
}
const EJE = { a: V(-0.7, -0.38, 0), slope: 0.278 };
const ejeY = x => EJE.a.y + (x - EJE.a.x) * EJE.slope;
const X_HELICE = -1.85;
{
  tubo(V(-0.7, ejeY(-0.7), 0), V(X_HELICE + 0.05, ejeY(X_HELICE + 0.05), 0), 0.022, M.inox(), ['eje', 'bocina']);
  const xb = -0.98; tubo(V(xb + 0.14, ejeY(xb + 0.14), 0), V(xb - 0.14, ejeY(xb - 0.14), 0), 0.045, M.bronce(), ['bocina']);
  // arbotante
  add(new THREE.BoxGeometry(0.1, 0.24, 0.025), M.bronce(), ['bocina'], { pos: V(-1.55, -0.52, 0), rot: [0, 0, 0.15] });
  // hélice: núcleo, palas, capacete (grupo alineado con el eje)
  const g = new THREE.Group(); g.position.set(X_HELICE, ejeY(X_HELICE), 0); g.rotation.z = Math.atan(EJE.slope); boat.add(g);
  const piezas = [];
  const nuc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 20), M.bronce()); nuc.rotation.z = Math.PI / 2; nuc.userData.tags = ['helice']; piezas.push(nuc);
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI * 2 / 3, pa = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), M.bronce());
    pa.scale.set(0.05, 0.17, 0.008); pa.position.set(0, Math.cos(a) * 0.15, Math.sin(a) * 0.15);
    pa.rotation.set(a, 0, 0); pa.rotateY(0.55); pa.userData.tags = ['helice']; piezas.push(pa);
  }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.bronce());
  cap.scale.set(1, 1.5, 1); cap.rotation.z = Math.PI / 2; cap.position.x = -0.065; cap.userData.tags = ['capacete', 'helice'];
  piezas.push(cap);
  piezas.forEach(m => { m.castShadow = true; g.add(m); PICK.push(m); m.userData.tags.forEach(t => (PIEZAS[t] ||= []).push(m)); });
}

/* ---------------- aparejo y velas ---------------- */
const MAST = (() => { const p = sobre([cabina], 1.0, 0); return { x: 1.0, y0: p.y, top: 14.4 }; })();
const VELAS = [];
const BOTA = { y: MAST.y0 + 0.95, fin: V(-3.4, MAST.y0 + 0.95, 0.6) };
{
  const mast = add(new THREE.CylinderGeometry(0.085, 0.085, MAST.top - MAST.y0, 18), M.alu(), ['mastil'], { pos: V(MAST.x, (MAST.top + MAST.y0) / 2, 0) });
  mast.scale.set(1, 1, 0.65);
  tubo(V(MAST.x - 0.05, BOTA.y, 0), BOTA.fin, 0.065, M.alu(), ['botavara']);
  const crY = 8.0;
  for (const s of [-1, 1]) {
    const tip = V(MAST.x - 0.12, crY, s * 0.95), cp = lado(0.75, s, 0.14);
    tubo(V(MAST.x, crY, s * 0.04), tip, 0.025, M.alu(), ['crucetas']);
    tubo(cp, tip, 0.007, M.cable(), ['obenques'], 6);
    tubo(tip, V(MAST.x, MAST.top - 0.15, s * 0.04), 0.007, M.cable(), ['obenques'], 6);
    tubo(lado(0.6, s, 0.14), V(MAST.x, crY - 0.1, s * 0.05), 0.007, M.cable(), ['obenques'], 6);
  }
  tubo(V(MAST.x + 0.06, MAST.top - 0.25, 0), V(4.96, S(1) + 0.08, 0), 0.008, M.cable(), ['estay'], 6);
  tubo(V(MAST.x - 0.06, MAST.top - 0.05, 0), V(-4.92, S(0) + 0.12, 0), 0.007, M.cable(), ['backstay'], 6);
  add(new THREE.BoxGeometry(0.24, 0.06, 0.12), M.alu(), ['mastil'], { pos: V(MAST.x, MAST.top + 0.03, 0) });

  function vela(tack, head, clew, camber, roach, tags) {
    const NA = 24, NB = 14, pos = [], idx = [];
    for (let i = 0; i <= NA; i++) {
      const a = i / NA, luff = tack.clone().lerp(head, a), leech = clew.clone().lerp(head, a);
      const cuerda = leech.clone().sub(luff), len = cuerda.length();
      const normal = V(0, 1, 0).cross(cuerda).normalize();
      if (normal.z < 0) normal.negate();
      for (let j = 0; j <= NB; j++) {
        const b = j / NB, p = luff.clone().lerp(leech, b);
        p.add(cuerda.clone().normalize().multiplyScalar(roach * Math.sin(Math.PI * a) * b ** 3));
        p.add(normal.clone().multiplyScalar(camber * len * Math.sin(Math.PI * b) * (1 - 0.35 * a)));
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const a = i * (NB + 1) + j, b = a + NB + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = add(g, M.vela(), tags); VELAS.push(m); return m;
  }
  vela(V(MAST.x - 0.09, BOTA.y + 0.08, 0), V(MAST.x - 0.09, MAST.top - 0.5, 0), BOTA.fin.clone().add(V(0.05, 0.08, 0)), 0.07, 0.35, ['mayor']);
  const est = t => V(4.96, S(1) + 0.08, 0).lerp(V(MAST.x + 0.06, MAST.top - 0.25, 0), t);
  vela(est(0.035), est(0.8), V(-0.35, MAST.y0 + 0.35, 0.95), 0.09, 0.05, ['genova']);
}

/* ---------------- agua ---------------- */
function normalesAgua(N = 256) {
  const h = (x, y) => { const a = 2 * Math.PI / N; let v = 0;
    for (const [fx, fy, amp, ph] of [[3, 1, 1, 0], [1, 4, .8, 1.3], [5, -2, .5, 2.1], [-4, 6, .35, .4], [9, 3, .25, 3.1], [2, 11, .2, 1.7], [13, -7, .12, .9], [-11, 14, .1, 2.5]])
      v += amp * Math.sin(a * (fx * x + fy * y) + ph);
    return v; };
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1);
    const n = V(-dx * 0.9, -dy * 0.9, 1).normalize(), i = (y * N + x) * 4;
    d[i] = (n.x * 0.5 + 0.5) * 255; d[i + 1] = (n.y * 0.5 + 0.5) * 255; d[i + 2] = (n.z * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.needsUpdate = true; return t;
}
const NMAP = normalesAgua(); NMAP.repeat.set(260, 260);
const aguaMat = new THREE.MeshPhysicalMaterial({ color: 0x0a3550, roughness: 0.06, metalness: 0, normalMap: NMAP, normalScale: new THREE.Vector2(0.55, 0.55), side: THREE.DoubleSide });
const agua = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), aguaMat);
agua.rotation.x = -Math.PI / 2; agua.receiveShadow = true; scene.add(agua);
scene.fog = new THREE.Fog(0xc4d6e4, 60, 900);
sky.material.fog = false;

/* ---------------- ayudas visuales al seleccionar ---------------- */
const AYUDAS = {};
{
  const pts = []; for (let i = 0; i <= 120; i++) { const x = lerp(-5, 5, i / 120); const z = x > 4.97 ? 0 : hullZAt(x, 0); pts.push(V(x, 0.012, z + 0.015)); }
  for (let i = 120; i >= 0; i--) { const p = pts[i]; pts.push(V(p.x, p.y, -p.z)); }
  const l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 300, 0.02, 6, true), new THREE.MeshBasicMaterial({ color: 0xf6c700 }));
  l.visible = false; boat.add(l); AYUDAS.flotacion = l;
  const cr = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 17), new THREE.MeshBasicMaterial({ color: 0xf6c700, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  cr.position.set(0, 6, 0); cr.visible = false; boat.add(cr); AYUDAS.crujia = cr;
  const tr = new THREE.Group(); tr.visible = false; boat.add(tr); AYUDAS.traves = tr;
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 8), new THREE.MeshBasicMaterial({ color: 0xf6c700 })); m.rotation.x = Math.PI / 2; m.position.set(-0.2, 0.9, s * 3.7); tr.add(m);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 12), m.material); c.rotation.x = s * Math.PI / 2; c.position.set(-0.2, 0.9, s * 5.8); tr.add(c); }
}
// medidas
const MEDIDAS = new THREE.Group(); MEDIDAS.visible = false; boat.add(MEDIDAS);
function cota(a, b, tick) {
  const mat = new THREE.LineBasicMaterial({ color: 0x0b4ea2, depthTest: false, transparent: true });
  const g = new THREE.BufferGeometry().setFromPoints([a, b, a, a.clone().add(tick), b, b.clone().add(tick), a, a.clone().sub(tick), b, b.clone().sub(tick)]);
  const l = new THREE.LineSegments(g, mat); l.renderOrder = 5; MEDIDAS.add(l);
}
const zMax = 1.72, xMg = uX(-0.5) * 0 - 0.5;
cota(V(-5, 1.6, 2.6), V(5, 1.6, 2.6), V(0, 0.15, 0));                  // eslora
cota(V(xMg, 1.95, -zMax), V(xMg, 1.95, zMax), V(0, 0.15, 0));            // manga
cota(V(-0.5, D(uX(-0.5)), 2.3), V(-0.5, S(uX(-0.5)), 2.3), V(0.15, 0, 0)); // puntal
cota(V(2.0, 0, 2.3), V(2.0, S(uX(2.0)), 2.3), V(0.15, 0, 0));            // francobordo
cota(V(0.2, 0, -2.3), V(0.2, -2.1, -2.3), V(0.15, 0, 0));                // calado
// líneas de referencia del calado (flotación y fondo de la quilla)
{
  const mat = new THREE.LineDashedMaterial({ color: 0x0b4ea2, dashSize: 0.1, gapSize: 0.07, depthTest: false });
  for (const [a, b] of [[V(0.2, -2.1, -2.3), V(0.2, -2.1, 0)], [V(-0.5, -0.45, 2.3), V(-0.5, -0.45, 0)], [V(-0.5, S(uX(-0.5)), 2.3), V(-0.5, S(uX(-0.5)), 1.6)]]) {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), mat); l.computeLineDistances(); l.renderOrder = 5; MEDIDAS.add(l);
  }
}

/* ---------------- partes y puntos ---------------- */
const APAREJO = 'Aparejo del velero · no entra en el tema 1 · texto provisional, por revisar';
const PARTES = {
  proa: { n: 'Proa', g: 'Casco', f: 'Casco y cubierta' },
  popa: { n: 'Popa', g: 'Casco', f: 'Casco y cubierta' },
  cubierta: { n: 'Cubierta', g: 'Casco', f: 'Casco y cubierta' },
  crujia: { n: 'Plano de crujía', g: 'Casco', f: 'Crujía, babor y estribor' },
  babor: { n: 'Babor', g: 'Casco', f: 'Crujía, babor y estribor' },
  estribor: { n: 'Estribor', g: 'Casco', f: 'Crujía, babor y estribor' },
  amura: { n: 'Amura de estribor', g: 'Casco', f: 'Costados, amuras, través y aletas' },
  traves: { n: 'Través', g: 'Casco', f: 'Costados, amuras, través y aletas' },
  aleta: { n: 'Aleta de estribor', g: 'Casco', f: 'Costados, amuras, través y aletas' },
  costado: { n: 'Costado', g: 'Casco', f: 'Costados, amuras, través y aletas' },
  flotacion: { n: 'Línea de flotación', g: 'Casco', f: 'Flotación, obra viva y obra muerta' },
  obramuerta: { n: 'Obra muerta', g: 'Casco', f: 'Flotación, obra viva y obra muerta' },
  obraviva: { n: 'Obra viva (carena)', g: 'Casco', f: 'Flotación, obra viva y obra muerta' },
  quilla: { n: 'Quilla', g: 'Estructura', f: 'Estructura: la espina dorsal', nota: 'En los veleros también se llama quilla (o quilla de lastre) a la aleta con plomo que va bajo el casco y le da estabilidad.' },
  roda: { n: 'Roda', g: 'Estructura', f: 'Estructura: la espina dorsal' },
  codaste: { n: 'Codaste', g: 'Estructura', f: 'Estructura: la espina dorsal', nota: 'En este velero, con timón suspendido y espejo de popa, el codaste queda en el extremo de popa de la quilla del casco.' },
  regala: { n: 'Regala', g: 'Estructura', f: 'Estructura: baos, regala, borda y mamparos' },
  banera: { n: 'Bañera', g: 'Cubierta', f: 'Bañera e imbornales' },
  imbornales: { n: 'Imbornales', g: 'Cubierta', f: 'Bañera e imbornales' },
  escotilla: { n: 'Escotilla', g: 'Cubierta', f: 'Aberturas de cubierta' },
  tambucho: { n: 'Tambucho', g: 'Cubierta', f: 'Aberturas de cubierta' },
  manguerote: { n: 'Manguerote', g: 'Cubierta', f: 'Aberturas de cubierta' },
  tragaluces: { n: 'Tragaluces', g: 'Cubierta', f: 'Portillos y tragaluces' },
  portillos: { n: 'Portillos', g: 'Cubierta', f: 'Portillos y tragaluces' },
  pasamanos: { n: 'Pasamanos', g: 'Cubierta', f: 'Pasamanos, candeleros y guardamancebos' },
  candeleros: { n: 'Candeleros', g: 'Cubierta', f: 'Pasamanos, candeleros y guardamancebos' },
  guardamancebos: { n: 'Guardamancebos', g: 'Cubierta', f: 'Pasamanos, candeleros y guardamancebos' },
  molinete: { n: 'Molinete', g: 'Fondeo', f: 'Molinete' },
  ancla: { n: 'Ancla y línea de fondeo', g: 'Fondeo', f: 'Línea de fondeo y ancla' },
  pala: { n: 'Pala del timón', g: 'Gobierno y propulsión', f: 'Timón' },
  mecha: { n: 'Mecha del timón', g: 'Gobierno y propulsión', f: 'Timón' },
  cana: { n: 'Caña del timón', g: 'Gobierno y propulsión', f: 'Timón' },
  helice: { n: 'Hélice (núcleo y palas)', g: 'Gobierno y propulsión', f: 'Hélice: partes' },
  capacete: { n: 'Capacete', g: 'Gobierno y propulsión', f: 'Capacete' },
  bocina: { n: 'Bocina y eje', g: 'Gobierno y propulsión', f: 'Hélice: partes' },
  mastil: { n: 'Mástil (palo)', g: 'Aparejo', t: 'El <b>mástil</b> o palo es la percha vertical que sostiene las velas y la jarcia.' },
  botavara: { n: 'Botavara', g: 'Aparejo', t: 'La <b>botavara</b> es la percha horizontal, articulada al palo, en la que va el pujamen (el borde inferior) de la vela mayor.' },
  crucetas: { n: 'Crucetas', g: 'Aparejo', t: 'Las <b>crucetas</b> son las barras que separan los obenques del palo para que lo sujeten con mejor ángulo.' },
  obenques: { n: 'Obenques', g: 'Aparejo', t: 'Los <b>obenques</b> son los cables que sujetan el palo por los costados, a babor y a estribor.' },
  estay: { n: 'Estay de proa', g: 'Aparejo', t: 'El <b>estay de proa</b> es el cable que sujeta el palo hacia proa; en él va el génova o el foque.' },
  backstay: { n: 'Estay de popa (backstay)', g: 'Aparejo', t: 'El <b>estay de popa</b> o backstay es el cable que sujeta el palo hacia popa.' },
  mayor: { n: 'Vela mayor', g: 'Aparejo', t: 'La <b>mayor</b> es la vela que va a popa del palo, entre el palo y la botavara.' },
  genova: { n: 'Génova', g: 'Aparejo', t: 'El <b>génova</b> es una vela de proa grande, envergada en el estay, que pasa por detrás del palo (si no llega a pasarlo, se llama foque).' },
  pulpito: { n: 'Púlpito', g: 'Aparejo', t: 'El <b>púlpito</b> es la barandilla de tubo de la proa (y de la popa, el púlpito de popa) donde empiezan y terminan los guardamancebos.' },
  eslora: { n: 'Eslora', g: 'Medidas', f: 'Eslora, manga y puntal' },
  manga: { n: 'Manga', g: 'Medidas', f: 'Eslora, manga y puntal' },
  puntal: { n: 'Puntal', g: 'Medidas', f: 'Eslora, manga y puntal' },
  francobordo: { n: 'Francobordo', g: 'Medidas', f: 'Francobordo, calado y asiento' },
  calado: { n: 'Calado', g: 'Medidas', f: 'Francobordo, calado y asiento' },
};
const zH = (x, y) => hullZAt(x, y) + 0.01;
const HS = [ // [parte, posición, dirección desde la que mirar, distancia]
  ['proa', V(5.05, S(1) + 0.15, 0), [1, 0.35, 0.5], 4],
  ['popa', V(-5.03, 0.95, 0), [-1, 0.3, 0.35], 4.5],
  ['cubierta', V(2.2, deckY(2.2, 0.75), 0.75), [0.5, 1, 0.6], 4.5],
  ['crujia', V(3.45, deckY(3.45) + 0.02, 0), [0.3, 0.6, 1], 11],
  ['babor', V(0.9, 0.55, -zH(0.9, 0.55)), [0.1, 0.25, -1], 6],
  ['estribor', V(0.9, 0.55, zH(0.9, 0.55)), [0.1, 0.25, 1], 6],
  ['amura', V(3.4, 0.7, zH(3.4, 0.7)), [0.6, 0.25, 1], 5],
  ['traves', V(-0.2, 0.9, 5.8), [0.2, 0.5, 1], 9],
  ['aleta', V(-3.9, 0.6, zH(-3.9, 0.6)), [-0.5, 0.25, 1], 5],
  ['flotacion', V(1.6, 0.02, zH(1.6, 0.02)), [0.2, 0.2, 1], 5],
  ['obramuerta', V(-2.0, 0.45, zH(-2.0, 0.45)), [0, 0.3, 1], 5],
  ['obraviva', V(-1.2, -0.25, zH(-1.2, -0.25)), [0, -0.15, 1], 5],
  ['quilla', V(2.4, D(uX(2.4)) - 0.01, 0), [0.3, -0.35, 1], 5],
  ['roda', V(4.84, 0.75, 0), [1, 0.2, 0.6], 3.2],
  ['codaste', V(-4.97, 0.1, 0), [-1, -0.1, 0.5], 3.2],
  ['regala', V(-2.7, S(uX(-2.7)) + 0.05, B(uX(-2.7))), [-0.2, 0.6, 1], 3],
  ['banera', V(-3.3, yBanera + 0.05, 0.25), [-0.6, 1, 0.4], 4],
  ['imbornales', V(-5.03, yBanera - 0.02, 0.36), [-1, 0.2, 0.4], 2.5],
  ['escotilla', V(2.75, deckY(2.75) + 0.09, 0), [0.5, 1, 0.5], 3.2],
  ['tambucho', V(-1.75, 0, 0), [-0.9, 0.7, 0.4], 3.2],
  ['manguerote', V(0.55, 0, 0.55), [0.6, 0.5, 0.8], 2.4],
  ['tragaluces', V(-0.95, 0, 0), [0.2, 1, 0.5], 3.5],
  ['portillos', V(-0.6, 0, 0), [0, 0.2, 1], 3.5],
  ['pasamanos', V(-0.7, 0, 0), [0, 0.8, -1], 3],
  ['candeleros', V(1.1, 0, 0), [0.2, 0.4, 1], 3],
  ['guardamancebos', V(-0.55, 0, 0), [0, 0.4, 1], 3],
  ['molinete', V(4.25, deckY(4.25) + 0.3, 0), [0.6, 0.8, 0.6], 2.4],
  ['ancla', V(ANCLA.x + 0.02, ANCLA.y, 0.04), [1, 0.1, 0.6], 2.6],
  ['pala', V(-3.75, -0.7, 0.05), [-0.1, -0.15, 1], 3.5],
  ['mecha', V(X_TIMON, yBanera + 0.45, 0), [-0.6, 0.8, 0.5], 2.6],
  ['cana', V(-3.0, yBanera + 0.5, 0), [-0.4, 0.8, 0.6], 3],
  ['helice', V(X_HELICE, ejeY(X_HELICE) + 0.15, 0.05), [-0.3, -0.1, 1], 2.2],
  ['capacete', V(X_HELICE - 0.12, ejeY(X_HELICE - 0.12), 0.02), [-1, -0.1, 0.6], 1.8],
  ['bocina', V(-0.98, ejeY(-0.98), 0.05), [0, -0.2, 1], 2.2],
  ['mastil', V(MAST.x, 5.2, 0), [0.4, 0.3, 1], 9],
  ['botavara', V(-1.6, BOTA.y, 0.25), [-0.2, 0.4, 1], 6],
  ['crucetas', V(MAST.x - 0.1, 8.0, 0.55), [0.3, 0.1, 1], 6],
  ['obenques', null, [0.2, 0.3, 1], 7],
  ['estay', V(3.6, 4.9, 0), [1, 0.3, 0.8], 8],
  ['backstay', V(-2.6, 6.3, 0), [-1, 0.3, 0.6], 9],
  ['mayor', V(-0.7, 5.5, 0.35), [0.1, 0.2, 1], 12],
  ['genova', V(2.0, 4.6, 0.45), [0.4, 0.2, 1], 11],
  ['pulpito', V(4.6, deckY(4.6) + H_CAND + 0.06, 0.3), [1, 0.5, 0.6], 3],
  ['eslora', V(0, 1.6, 2.6), [0.05, 0.3, 1], 13],
  ['manga', V(xMg, 1.95, 0.9), [-1, 0.4, 0.05], 7],
  ['puntal', V(-0.5, 0.3, 2.3), [0.1, 0.1, 1], 6],
  ['francobordo', V(2.0, 0.55, 2.3), [0.1, 0.1, 1], 6],
  ['calado', V(0.2, -1.05, -2.3), [0.1, -0.1, -1], 6.5],
];
// colocar los puntos que dependen de la geometría ya montada
for (const h of HS) {
  const id = h[0];
  if (id === 'tambucho') h[1] = sobre([cabina], -1.75, 0).add(V(0, 0.1, 0));
  if (id === 'manguerote') h[1] = sobre([cabina], 0.55, 0.55).add(V(0.05, 0.3, 0));
  if (id === 'tragaluces') h[1] = sobre([cabina], -0.95, 0).add(V(0, 0.07, 0));
  if (id === 'portillos') { const w = cabW(-0.6); h[1] = V(-0.6, S(uX(-0.6)) - 0.02 + cabH(-0.6) * 0.58, w - 0.05 + 0.03); }
  if (id === 'pasamanos') { const p = sobre([cabina], -0.7, -(cabW(-0.7) - 0.2)); h[1] = p.add(V(0, 0.09, 0)); }
  if (id === 'candeleros') h[1] = lado(1.1, 1).add(V(0, H_CAND * 0.75, 0));
  if (id === 'guardamancebos') h[1] = lado(-0.55, 1).add(V(0, H_CAND, 0));
  if (id === 'obenques') h[1] = lado(0.75, 1, 0.14).lerp(V(MAST.x - 0.12, 8.0, 0.95), 0.45);
}
const SEL_GRUPOS = { mayor: 'velas', genova: 'velas' };
const ES_MEDIDA = id => PARTES[id].g === 'Medidas';

/* ---------------- interfaz ---------------- */
const puntos = $('puntos');
const HSD = HS.map(([id, pos, view, dist]) => {
  const el = document.createElement('div'); el.className = 'hs' + (ES_MEDIDA(id) ? ' medida' : '');
  el.innerHTML = `<i></i><span>${PARTES[id].n}</span>`;
  el.addEventListener('click', e => { e.stopPropagation(); if (modo === 'explorar') seleccionar(id); });
  puntos.appendChild(el);
  return { id, pos, view, dist, el, vis: true, sx: 0, sy: 0 };
});
const estado = { agua: false, velas: true, medidas: false, nombres: false };
function setAgua(on) {
  estado.agua = on; $('bAgua').classList.toggle('on', on);
  aguaMat.transparent = on; aguaMat.opacity = on ? 0.3 : 1; aguaMat.depthWrite = !on; aguaMat.needsUpdate = true;
  controls.maxPolarAngle = on ? Math.PI * 0.8 : Math.PI * 0.495;
}
function setVelas(on) { estado.velas = on; $('bVelas').classList.toggle('on', on); VELAS.forEach(v => v.visible = on); }
function setMedidas(on) { estado.medidas = on; $('bMedidas').classList.toggle('on', on); MEDIDAS.visible = on; if (on) setAgua(true); }
$('bAgua').onclick = () => setAgua(!estado.agua);
$('bVelas').onclick = () => setVelas(!estado.velas);
$('bMedidas').onclick = () => setMedidas(!estado.medidas);
$('bNombres').onclick = () => { estado.nombres = !estado.nombres; document.body.classList.toggle('nombres', estado.nombres); $('bNombres').classList.toggle('on', estado.nombres); };
$('bVista').onclick = () => { cerrarFicha(); volarA(CAM0.tgt, CAM0.pos); };
$('bPartes').onclick = () => $('lista').classList.toggle('on');
$('fichaX').onclick = cerrarFicha;

// lista de partes
{
  const grupos = {};
  for (const h of HS) (grupos[PARTES[h[0]].g] ||= []).push(h[0]);
  $('lista').innerHTML = Object.entries(grupos).map(([g, ids]) => `<h3>${g}</h3>` + ids.map(id => `<button data-id="${id}">${PARTES[id].n}</button>`).join('')).join('');
  $('lista').addEventListener('click', e => { const id = e.target.dataset?.id; if (!id) return; $('lista').classList.remove('on'); if (modo !== 'explorar') setModo('explorar'); seleccionar(id); });
}

// cámara: vuelo suave
let vuelo = null;
function volarA(tgt, pos, ms = 750) { vuelo = { t0: performance.now(), ms, t1: controls.target.clone(), t2: tgt.clone(), p1: camera.position.clone(), p2: pos.clone() }; }
function volarAParte(h) {
  boat.updateMatrixWorld(true);
  const w = boat.localToWorld(h.pos.clone());
  const dir = V(...h.view).normalize();
  volarA(w, w.clone().add(dir.multiplyScalar(h.dist)));
}

// selección y ficha
let sel = null, brillo = [];
function iluminar(id) {
  brillo.forEach(m => { m.material.emissive?.setHex(0); });
  Object.values(AYUDAS).forEach(a => a.visible = false);
  brillo = (PIEZAS[id] || []).filter(m => m.material.emissive);
  if (AYUDAS[id]) AYUDAS[id].visible = true;
  if (id === 'obraviva' || id === 'obramuerta') AYUDAS.flotacion.visible = true;
}
function seleccionar(id, titulo, volar = true) {
  const p = PARTES[id], h = HSD.find(x => x.id === id);
  sel = id; HSD.forEach(x => x.el.classList.toggle('sel', x.id === id));
  iluminar(id);
  const f = p.f && FICHAS[p.f];
  $('fichaT').textContent = f ? `Tema 1 · Nomenclatura náutica · ficha «${p.f}» (${f.ref})` : p.f || APAREJO;
  $('fichaH').textContent = titulo || p.n;
  $('fichaP').innerHTML = f ? f.b : p.t || p.n;
  $('fichaN').hidden = !p.nota; $('fichaN').textContent = p.nota || '';
  $('ficha').classList.add('on');
  if (ES_MEDIDA(id) && !estado.medidas) setMedidas(true);
  if (SEL_GRUPOS[id] === 'velas' && !estado.velas) setVelas(true);
  if (h && volar) { if (h.pos.y < -0.05 && !estado.agua) setAgua(true); volarAParte(h); }
}
function cerrarFicha() { $('ficha').classList.remove('on'); sel = null; HSD.forEach(x => x.el.classList.remove('sel')); iluminar(null); }

/* ---------------- tocar el barco ---------------- */
function etiquetas(hit) {
  const o = hit.object, p = boat.worldToLocal(hit.point.clone()), t = [];
  const side = p.z >= 0 ? 'estribor' : 'babor';
  if (o.userData.tags.includes('@casco')) {
    t.push('casco', side);
    if (p.y < -0.02) t.push('obraviva'); else t.push('obramuerta', 'costado');
    if (Math.abs(p.y) < 0.13) t.push('flotacion');
    if (p.x > 4.25 && Math.abs(p.z) < 0.3) t.push('roda');
    if (p.x < -4.85 && Math.abs(p.z) < 0.35 && p.y < 0.35) t.push('codaste');
    if (Math.abs(p.z) < 0.28 && p.y < -0.25) t.push('quilla');
    if (p.x > -4.95 && p.y > S(uX(p.x)) - 0.08) t.push('regala');
    if (p.x > -4.95) { if (p.x > 1.6) t.push('amura-' + side); else if (p.x < -1.6) t.push('aleta-' + side); else t.push('traves-' + side); }
  } else t.push(...o.userData.tags.filter(x => x[0] !== '@'));
  if (p.y < -0.02) t.push('obraviva');
  if (p.x > 3.6) t.push('proa');
  if (p.x < -3.9) t.push('popa');
  return { tags: t, side, p };
}
function nombreDe(e) { // qué ha tocado, en palabras
  const t = e.tags;
  for (const k of ['flotacion', 'roda', 'codaste', 'quilla', 'regala']) if (t.includes(k)) return PARTES[k].n;
  if (t.includes('casco')) {
    if (t.includes('obraviva')) return `la obra viva, por ${e.side}`;
    const z = t.find(x => /^(amura|aleta|traves)-/.test(x));
    if (z) { const [a, s] = z.split('-'); return a === 'traves' ? `el costado de ${s}, por el través` : `la ${a} de ${s}`; }
  }
  const k = t.find(x => PARTES[x]);
  return k ? PARTES[k].n : 'el barco';
}
function tocar(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const objs = PICK.filter(m => m.visible && (estado.velas || !VELAS.includes(m)));
  let hits = ray.intersectObjects(objs, false);
  if (!estado.agua) hits = hits.filter(h => boat.worldToLocal(h.point.clone()).y > -0.03 || camera.position.y < 0);
  const e = hits[0] ? etiquetas(hits[0]) : null;
  if (modo === 'examen') return responder(e, cx - r.left, cy - r.top);
  if (!e) return cerrarFicha();
  const t = e.tags;
  if (t.includes('casco')) {
    const k = ['flotacion', 'roda', 'codaste', 'quilla'].find(x => t.includes(x)) || (t.includes('obraviva') ? 'obraviva' : null);
    if (k) return seleccionar(k);
    const z = t.find(x => /^(amura|aleta|traves)-/.test(x)), [a, s] = z ? z.split('-') : ['costado', e.side];
    const id = a === 'traves' ? 'costado' : a;
    return seleccionarSinVolar(id, a === 'traves' ? `Costado de ${s} (a la altura del través)` : `${a === 'amura' ? 'Amura' : 'Aleta'} de ${s}`);
  }
  const k = t.find(x => PARTES[x]);
  if (k) seleccionarSinVolar(k);
}
const seleccionarSinVolar = (id, titulo) => seleccionar(id, titulo, false);

let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if (d < 7 && dt < 450) tocar(e.clientX, e.clientY);
});

/* ---------------- modo examen ---------------- */
const PREGUNTAS = [
  ['la proa', ['proa']], ['la popa', ['popa']], ['la cubierta', ['cubierta']],
  ['la amura de babor', ['amura-babor']], ['la amura de estribor', ['amura-estribor']],
  ['la aleta de babor', ['aleta-babor']], ['la aleta de estribor', ['aleta-estribor']],
  ['el costado de babor, por el través', ['traves-babor']], ['el costado de estribor, por el través', ['traves-estribor']],
  ['la obra muerta', ['obramuerta']], ['la obra viva', ['obraviva'], 1], ['la línea de flotación', ['flotacion']],
  ['la bañera', ['banera']], ['un imbornal', ['imbornales']], ['el tambucho', ['tambucho']], ['un tragaluz', ['tragaluces']],
  ['un portillo', ['portillos']], ['la escotilla de proa', ['escotilla']], ['el manguerote', ['manguerote']],
  ['un candelero', ['candeleros']], ['un guardamancebo', ['guardamancebos']], ['un pasamanos', ['pasamanos']],
  ['la roda', ['roda']], ['la regala', ['regala']], ['el molinete', ['molinete']], ['el ancla', ['ancla']],
  ['la pala del timón', ['pala'], 1], ['la caña del timón', ['cana']], ['las palas de la hélice', ['helice'], 1],
  ['el capacete', ['capacete'], 1], ['la bocina', ['bocina'], 1], ['la quilla', ['quilla'], 1],
];
let modo = 'explorar', ex = null;
function setModo(m) {
  modo = m; document.body.classList.toggle('examen', m === 'examen');
  document.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.modo === m));
  cerrarFicha(); $('lista').classList.remove('on');
  if (m === 'examen') empezarExamen(); else { ex = null; $('preg').className = 'preg'; }
}
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => setModo(b.dataset.modo));
function empezarExamen() {
  const qs = PREGUNTAS.slice().sort(() => Math.random() - 0.5).slice(0, 10);
  ex = { qs, i: 0, ok: 0, bloqueo: false };
  setMedidas(false); volarA(CAM0.tgt, CAM0.pos); mostrarPregunta();
}
function mostrarPregunta() {
  const q = ex.qs[ex.i]; $('preg').className = 'preg';
  if (q[2] && !estado.agua) setAgua(true);
  $('pregQ').innerHTML = `Toca ${q[0]}<small>${q[2] ? 'Está bajo el agua: gira el barco para verla' : 'Gira y acerca el barco con los dedos'}</small>`;
  $('pregN').textContent = `${ex.i + 1}/10 · ${ex.ok} ✓`;
}
function cercaDelPunto(ids, x, y) { // tolerancia para piezas pequeñas
  return HSD.some(h => ids.includes(h.id) && h.vis && Math.hypot(h.sx - x, h.sy - y) < 26);
}
function responder(e, x, y) {
  if (!ex || ex.bloqueo) return;
  const q = ex.qs[ex.i], bien = (e && q[1].some(t => e.tags.includes(t))) || cercaDelPunto(q[1], x, y);
  ex.bloqueo = true;
  if (bien) { ex.ok++; $('preg').className = 'preg ok'; $('pregQ').innerHTML = `¡Bien! Es ${q[0]}`; }
  else {
    $('preg').className = 'preg mal';
    $('pregQ').innerHTML = `No: has tocado ${e ? nombreDe(e) : 'el agua'}<small>Mira dónde está ${q[0]}</small>`;
    const base = q[1][0].split('-')[0], id = PARTES[base] ? base : null;
    const h = HSD.find(x => x.id === id);
    if (id) iluminar(id);
    if (h) { const pos = h.pos.clone(), view = [...h.view]; if (/-babor$/.test(q[1][0])) { pos.z = -pos.z; view[2] = -view[2]; } volarAParte({ ...h, pos, view }); h.el.classList.add('sel'); setTimeout(() => h.el.classList.remove('sel'), 2200); }
  }
  $('pregN').textContent = `${ex.i + 1}/10 · ${ex.ok} ✓`;
  setTimeout(() => {
    iluminar(null); ex.bloqueo = false; ex.i++;
    if (ex.i < ex.qs.length) return mostrarPregunta();
    $('preg').className = 'preg ' + (ex.ok >= 6 ? 'ok' : 'mal');
    $('pregQ').innerHTML = `${ex.ok} de 10 ${ex.ok >= 6 ? '· ¡Aprobado!' : '· Repasa en «Explorar»'}`;
    $('pregN').innerHTML = '<button id="bOtra">Otra vez</button>';
    $('bOtra').onclick = empezarExamen; ex.bloqueo = true;
  }, bien ? 900 : 2300);
}

/* ---------------- bucle ---------------- */
const tmp = V(0, 0, 0), occ = PICK.filter(m => !VELAS.includes(m));
let frame = 0, ultimo = performance.now();
function bucle(now) {
  const dt = Math.min(0.05, (now - ultimo) / 1000); ultimo = now; const t = now / 1000;
  boat.position.y = 0.025 * Math.sin(t * 0.9);
  boat.rotation.x = 0.012 * Math.sin(t * 0.7);
  boat.rotation.z = 0.005 * Math.sin(t * 0.5 + 1);
  NMAP.offset.x += dt * 0.006; NMAP.offset.y += dt * 0.004;
  if (vuelo) {
    const k = Math.min(1, (now - vuelo.t0) / vuelo.ms), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    controls.target.lerpVectors(vuelo.t1, vuelo.t2, e); camera.position.lerpVectors(vuelo.p1, vuelo.p2, e);
    if (k >= 1) vuelo = null;
  }
  controls.update();
  brillo.forEach(m => { m.material.emissive.setHex(0xffa000); m.material.emissiveIntensity = 0.35 + 0.3 * Math.sin(t * 6); });
  // puntos en pantalla
  boat.updateMatrixWorld(true);
  const W = innerWidth, H = innerHeight, check = frame++ % 5 === 0, puestos = [];
  if (sel) { const hs = HSD.find(x => x.id === sel); if (hs) puestos.push(hs); }
  for (const h of HSD) {
    const med = ES_MEDIDA(h.id), vela = SEL_GRUPOS[h.id] === 'velas';
    let vis = !(med && !estado.medidas) && !(vela && !estado.velas);
    tmp.copy(h.pos); boat.localToWorld(tmp);
    const wp = tmp.clone(); tmp.project(camera);
    if (tmp.z > 1) vis = false;
    h.sx = (tmp.x * 0.5 + 0.5) * W; h.sy = (-tmp.y * 0.5 + 0.5) * H;
    if (vis && check) {
      let tapado = false;
      if (!estado.agua && h.pos.y < -0.05 && camera.position.y > 0) tapado = true;
      else if (!med) {
        const d = wp.distanceTo(camera.position); ray.set(camera.position, wp.clone().sub(camera.position).normalize()); ray.far = d - 0.12;
        tapado = ray.intersectObjects(occ, false).some(x => x.object.visible); ray.far = Infinity;
      }
      h.tap = tapado;
    }
    if (vis && h.tap && h.id !== sel) vis = false;
    h.vis = vis;
    // no amontonar: si otro punto ya está a menos de 24 px, este se esconde (acercándose aparecen)
    if (vis && h.id !== sel && !med) { if (puestos.some(o => o !== h && o.vis && Math.hypot(o.sx - h.sx, o.sy - h.sy) < 24)) vis = false; else puestos.push(h); }
    h.el.classList.toggle('oculto', !vis);
    h.el.style.transform = `translate(${h.sx}px, ${h.sy}px) translate(-9px, -50%)`;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(bucle);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
// Safari: sin zoom de página con gestos
['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));
requestAnimationFrame(t => { bucle(t); const c = $('cargando'); c.style.opacity = 0; setTimeout(() => c.remove(), 450); });
window.__barco = { seleccionar, setAgua, setVelas, setMedidas, setModo, camera, controls, volarA, V };

const inicio = location.hash.slice(1);
if (Object.hasOwn(PARTES, inicio)) seleccionar(inicio);
