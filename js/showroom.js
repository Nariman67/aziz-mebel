/* 3D-шоурум Aziz: мебель из салона, которую можно крутить, открывать и перекрашивать.
   Three.js лежит в js/vendor, сборка не нужна. Размеры в метрах.
   Модель строится, только когда её выбрали. Кадр рисуется, только когда что-то меняется:
   так страница не греет телефон и не лагает.
   Тексты и цены моделей: список MODELS внизу файла. Цены за метр берутся из js/config.js. */
import * as THREE from "./vendor/three.module.min.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";
import { OrbitControls } from "./vendor/OrbitControls.js";

const d = document, $ = (id) => d.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const CFG = window.AZIZ || {}, RATE = CFG.rates || {}, EXTRA = CFG.extra || {};
const PRICES = CFG.showPrices !== false;
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const root = $("sr"), view = $("sr-view"), cv = $("sr-c"), hsBox = $("sr-hs"), tip = $("sr-tip"), loader = $("sr-load");
const list = $("sr-list"), head = $("sr-head"), buy = $("sr-buy"), dock = $("sr-dock"), word = $("sr-word"), hint = $("sr-hint");

/* ================= сцена ================= */
let R;
try {
  R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  if (!R.getContext()) throw new Error("no gl");
} catch (e) {
  root.classList.add("nogl");
  throw e;
}
R.outputColorSpace = THREE.SRGBColorSpace;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.02;
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.shadowMap.autoUpdate = false;     /* тени пересчитываем, только когда что-то сдвинулось */
R.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
{
  const pm = new THREE.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
}
scene.environmentIntensity = 0.62;
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80);
camera.position.set(0, 1.6, 7);

const hemi = new THREE.HemisphereLight(0xf6ecff, 0x2a1c16, 0.5);
const key = new THREE.DirectionalLight(0xfff0dc, 2.3);
key.position.set(-3.4, 6.4, 4.6);
key.castShadow = true;
const ksh = key.shadow;
ksh.bias = -0.0004; ksh.normalBias = 0.02; ksh.radius = 4;
ksh.camera.near = 1; ksh.camera.far = 18;
const rim = new THREE.DirectionalLight(0xb9a8ff, 1.1);   /* сиреневый контровой свет, как фон сайта */
rim.position.set(3.5, 3.2, -4.5);
/* лампа люстры живёт в сцене всегда (при 0 яркости), чтобы смена модели не пересобирала шейдеры */
const bulb = new THREE.PointLight(0xffc07a, 0, 0, 2);
scene.add(hemi, key, key.target, rim, bulb);

/* ================= текстуры (рисуются на лету, один раз) ================= */
function cnv(w, h) { const c = d.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function T(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
  return t;
}
const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };

/* шпон: волокна вдоль высоты картинки */
function woodTex(base, dark, light) {
  const [c, g] = cnv(512, 1024);
  g.fillStyle = base; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 16; i++) {
    const x = rnd() * 512, w = 20 + rnd() * 90, dk = rnd() < 0.55;
    const col = "rgba(" + (dk ? dark : light) + ",", a = 0.08 + rnd() * 0.16;
    const gr = g.createLinearGradient(x - w, 0, x + w, 0);
    gr.addColorStop(0, col + "0)"); gr.addColorStop(0.5, col + a + ")"); gr.addColorStop(1, col + "0)");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  }
  for (let i = 0; i < 460; i++) {
    const x = rnd() * 512, dk = rnd() < 0.72;
    g.strokeStyle = "rgba(" + (dk ? dark : light) + "," + (dk ? 0.05 + rnd() * 0.22 : 0.04 + rnd() * 0.1) + ")";
    g.lineWidth = 0.5 + rnd() * 1.8;
    const f = 0.002 + rnd() * 0.006, a = 2 + rnd() * 9, ph = rnd() * 6;
    g.beginPath();
    for (let y = -16; y <= 1040; y += 16) {
      const xx = x + Math.sin(y * f + ph) * a + Math.sin(y * f * 3.1 + ph) * a * 0.25;
      if (y < 0) g.moveTo(xx, y); else g.lineTo(xx, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const cx = rnd() * 512, cy = 200 + rnd() * 700;
    for (let k = 0; k < 8; k++) {
      g.strokeStyle = "rgba(" + dark + "," + (0.05 + rnd() * 0.08) + ")"; g.lineWidth = 1 + rnd() * 1.4;
      g.beginPath(); g.ellipse(cx, cy, 8 + k * 8, 90 + k * 34, 0, Math.PI, Math.PI * 2); g.stroke();
    }
  }
  return T(c);
}
const WOOD = {
  oreh: () => once("w-oreh", () => woodTex("#583622", "30,16,8", "132,92,60")),
  dub: () => once("w-dub", () => woodTex("#B48C62", "96,62,34", "226,190,146")),
};
/* камень: фон и три цвета прожилок */
function stoneTex(bg, v1, v2, v3) {
  const [c, g] = cnv(1024, 512);
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 1024, y = rnd() * 512, r = 40 + rnd() * 160;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(" + v3 + "," + (0.05 + rnd() * 0.08) + ")"); gr.addColorStop(1, "rgba(" + v3 + ",0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function vein(col, w, blur, len) {
    let x = rnd() * 1024, y = rnd() * 512, ang = rnd() * Math.PI * 2;
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < len; i++) { ang += (rnd() - 0.5) * 0.55; x += Math.cos(ang) * 9; y += Math.sin(ang) * 6; g.lineTo(x, y); }
    g.strokeStyle = col; g.lineWidth = w; g.shadowColor = col; g.shadowBlur = blur; g.stroke();
  }
  for (let i = 0; i < 7; i++) vein("rgba(" + v1 + "," + (0.25 + rnd() * 0.3) + ")", 0.7 + rnd() * 2, 7, 70 + rnd() * 90);
  for (let i = 0; i < 4; i++) vein("rgba(" + v2 + "," + (0.3 + rnd() * 0.3) + ")", 0.6 + rnd() * 1.2, 4, 50 + rnd() * 60);
  for (let i = 0; i < 14; i++) vein("rgba(" + v3 + "," + (0.1 + rnd() * 0.15) + ")", 0.4, 2, 20 + rnd() * 40);
  g.shadowBlur = 0;
  return T(c);
}
const STONE = {
  white: () => once("s-w", () => stoneTex("#F2EFE9", "118,112,106", "176,142,92", "150,142,134")),
  grey: () => once("s-g", () => stoneTex("#8E8B87", "58,56,54", "222,218,210", "110,106,102")),
  nero: () => once("s-n", () => stoneTex("#1C1A1E", "214,208,198", "206,166,100", "70,66,74")),
};
/* рифлёный фасад: карта рельефа и лёгкая тень в желобках */
function flute() {
  return once("flute", () => {
    const W = 64, [c, g] = cnv(W, 4), [c2, g2] = cnv(W, 4);
    const n = g.createImageData(W, 4), a = g2.createImageData(W, 4);
    for (let x = 0; x < W; x++) {
      const u = ((x + 0.5) / W) * 2 - 1, nx = clamp(u * 0.92, -0.92, 0.92), nz = Math.sqrt(1 - nx * nx);
      const s = (0.78 + 0.22 * Math.sqrt(Math.max(0, 1 - u * u))) * 255;
      for (let y = 0; y < 4; y++) {
        const i = (y * W + x) * 4;
        n.data[i] = (nx * 0.5 + 0.5) * 255; n.data[i + 1] = 128; n.data[i + 2] = (nz * 0.5 + 0.5) * 255; n.data[i + 3] = 255;
        a.data[i] = a.data[i + 1] = a.data[i + 2] = s; a.data[i + 3] = 255;
      }
    }
    g.putImageData(n, 0, 0); g2.putImageData(a, 0, 0);
    return { N: T(c, false), A: T(c2) };
  });
}
/* букле: мелкие петельки для рельефа */
function boucle() {
  return once("boucle", () => {
    const [c, g] = cnv(256, 256);
    g.fillStyle = "#7a7a7a"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = 1.4 + rnd() * 2.4, l = 140 + rnd() * 110 | 0;
      g.fillStyle = "rgb(" + l + "," + l + "," + l + ")"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    return T(c, false);
  });
}
function glowTex() {
  return once("glow", () => {
    const [c, g] = cnv(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.45)");
    gr.addColorStop(0.6, "rgba(255,255,255,.08)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = T(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  });
}
function starTex() {
  return once("star", () => {
    const [c, g] = cnv(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(31, 2, 2, 60); g.fillRect(2, 31, 60, 2);
    return T(c);
  });
}
/* свет от светодиодной ленты: ярко у ленты, гаснет к краю и по бокам */
function spillTex() {
  return once("spill", () => {
    const [c, g] = cnv(256, 128);
    const v = g.createLinearGradient(0, 0, 0, 128);
    v.addColorStop(0, "rgba(255,255,255,1)"); v.addColorStop(0.35, "rgba(255,255,255,.35)"); v.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = v; g.fillRect(0, 0, 256, 128);
    g.globalCompositeOperation = "destination-in";
    const h = g.createLinearGradient(0, 0, 256, 0);
    h.addColorStop(0, "rgba(0,0,0,0)"); h.addColorStop(0.12, "rgba(0,0,0,1)"); h.addColorStop(0.88, "rgba(0,0,0,1)"); h.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = h; g.fillRect(0, 0, 256, 128);
    const t = T(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  });
}
/* заставка на телевизоре: логотип Aziz */
function screenTex() {
  return once("screen", () => {
    const [c, g] = cnv(1024, 576);
    const bg = g.createRadialGradient(700, 150, 30, 560, 300, 760);
    bg.addColorStop(0, "#40255A"); bg.addColorStop(0.45, "#1B1131"); bg.addColorStop(1, "#06050A");
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 576);
    [[180, 470, 260, "rgba(201,76,158,.35)"], [860, 90, 220, "rgba(221,184,120,.28)"], [520, 300, 300, "rgba(142,123,255,.16)"]].forEach((p) => {
      const r = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], p[2]);
      r.addColorStop(0, p[3]); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 1024, 576);
    });
    const logo = ["M48 282H1005V718H50l222-375h44L118 682H978V308H75V602l-27 43z", "M306 403l86 189-14 30-90-194zM222 515h113l14 30H204z",
      "M345 343h280L446 630h62l132-225 25 50-112 193H385L554 360H436l-61 65z", "M660 350h265L755 637h157v11H680L846 365H716l-31 47z"];
    g.save(); g.translate(512, 262); g.scale(0.44, 0.44); g.translate(-527, -500);
    const lg = g.createLinearGradient(48, 0, 1005, 0);
    lg.addColorStop(0, "#FF5A6E"); lg.addColorStop(0.52, "#C94C9E"); lg.addColorStop(1, "#8E7BFF");
    g.fillStyle = lg; logo.forEach((p) => g.fill(new Path2D(p)));
    g.restore();
    g.fillStyle = "rgba(242,235,224,.8)"; g.textAlign = "center";
    g.font = "500 28px Onest, 'Segoe UI', Arial, sans-serif"; g.fillText("Мебельный салон · Каспийск", 512, 430);
    return T(c);
  });
}

/* ================= материалы и детали ================= */
const std = (o) => new THREE.MeshStandardMaterial(o);
const brass = () => std({ color: 0xd4ad66, metalness: 1, roughness: 0.28 });
function glass(op) { return std({ color: 0xdfe9ea, roughness: 0.04, metalness: 0.1, transparent: true, opacity: op || 0.2, depthWrite: false }); }
function plinthM() { return std({ color: 0x1c1920, roughness: 0.7 }); }
function wallM() { return std({ color: 0x2b2530, roughness: 0.93 }); }
function inM() { return std({ color: 0xe9e3d9, roughness: 0.8 }); }
function blackGlass() { return std({ color: 0x0b0b0e, metalness: 0.4, roughness: 0.08 }); }

/* развёртка «по метрам»: текстура ложится как в жизни, волокна вдоль высоты (на горизонтали вдоль длины) */
function uvm(geo, U, V, ox = 0, oy = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getZ(i); v = p.getX(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u / U + ox, v / V + oy);
  }
  uv.needsUpdate = true;
  return geo;
}
const WUV = [0.6, 1.2];       /* шпон */
const SUV = [1.4, 1.4];       /* камень */
/* коробка с началом координат внизу по центру */
function box(w, h, dp, mat, r = 0.004, uv) {
  r = Math.min(r, w / 2.2, h / 2.2, dp / 2.2);
  const g = r > 0.0006 ? new RoundedBoxGeometry(w, h, dp, 2, r) : new THREE.BoxGeometry(w, h, dp);
  g.translate(0, h / 2, 0);
  if (uv) uvm(g, uv[0], uv[1], rnd(), rnd());
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function at(o, x, y, z) { o.position.set(x, y, z); return o; }
function mesh(geo, mat, shadow = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = shadow; return m; }
/* ручка-скоба на двух ножках; начало координат = поверхность фасада */
function bar(len, vert, mat) {
  const g = new THREE.Group();
  const b = mesh(new THREE.BoxGeometry(vert ? 0.012 : len, vert ? len : 0.012, 0.012), mat);
  b.position.z = 0.024; g.add(b);
  const sg = new THREE.CylinderGeometry(0.0045, 0.0045, 0.024, 10); sg.rotateX(Math.PI / 2);
  [-1, 1].forEach((s) => { const p = mesh(sg, mat, false); p.position.set(vert ? 0 : s * (len / 2 - 0.025), vert ? s * (len / 2 - 0.025) : 0, 0.012); g.add(p); });
  return g;
}
/* корпус шкафа из щитов: внутри пусто, видно полки, когда дверца открыта */
function carc(w, h, dp, mat, shelves, sideMat) {
  const g = new THREE.Group(), t = 0.016, sm = sideMat || mat;
  g.add(at(box(t, h, dp, sm, 0.002), -w / 2 + t / 2, 0, 0), at(box(t, h, dp, sm, 0.002), w / 2 - t / 2, 0, 0),
    at(box(w - 2 * t, t, dp, mat, 0.001), 0, 0, 0), at(box(w - 2 * t, t, dp, sm, 0.001), 0, h - t, 0),
    at(box(w - 2 * t, h - 2 * t, 0.008, mat, 0), 0, t, -dp / 2 + 0.004));
  (shelves || []).forEach((y) => g.add(at(box(w - 2 * t - 0.002, 0.016, dp - 0.04, mat, 0.001), 0, y, -0.02)));
  return g;
}
function wall(w, h, z) {
  const m = box(w, h, 0.06, wallM(), 0.01);
  m.position.set(0, 0, z - 0.03); m.castShadow = false;
  return m;
}
/* мягкий свет: плоскость, которая только добавляет свет */
function glowPlane(w, h, map, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.renderOrder = 3;
  return m;
}
const FT = 0.018, GP = 0.0025;

/* ================= то, что двигается ================= */
/* mover: дверца, ящик, свет. v = 0 закрыто, 1 открыто; apply получает плавное значение */
function mover(M, obj, apply, o = {}) {
  const m = { obj, apply, v: 0, to: 0, e: 0, sp: o.sp || 2.1, say: o.say || ["Открыть дверцу", "Закрыть дверцу"], all: o.all !== false };
  if (obj) obj.traverse((c) => { if (c.isMesh) c.userData.mv = m; });
  M.movers.push(m);
  apply(0);
  return m;
}
function setNow(m, v) { m.v = m.to = v; m.e = v; m.apply(v); }
function door(M, parent, x0, x1, y0, h, z, mat, hinge, o = {}) {
  const w = x1 - x0 - 2 * GP, s = hinge === "l" ? 1 : -1, pv = new THREE.Group();
  pv.position.set(hinge === "l" ? x0 + GP : x1 - GP, y0 + GP, z);
  if (o.leaf) o.leaf(pv, w, h - 2 * GP, s);
  else pv.add(at(box(w, h - 2 * GP, FT, mat, 0.003, WUV), (s * w) / 2, 0, FT / 2));
  if (o.handle) {
    const hb = bar(o.handle[0], true, o.hm);
    hb.position.set(s * (w - (o.handle[2] || 0.045)), o.handle[1], FT);
    pv.add(hb);
    (M.handles || (M.handles = [])).push(hb);
  }
  parent.add(pv);
  const A = o.ang || 1.75;
  return mover(M, pv, (e) => { pv.rotation.y = -s * A * e; }, { say: o.say || ["Открыть дверцу", "Закрыть дверцу"] });
}
function lift(M, parent, x0, x1, yTop, h, z, mat, o = {}) {
  const w = x1 - x0 - 2 * GP, hh = h - 2 * GP, pv = new THREE.Group();
  pv.position.set((x0 + x1) / 2, yTop - GP, z);
  pv.add(at(box(w, hh, FT, mat, 0.003, WUV), 0, -hh, FT / 2));
  parent.add(pv);
  return mover(M, pv, (e) => { pv.rotation.x = -1.62 * e; }, { say: o.say || ["Поднять фасад", "Опустить фасад"] });
}
function drawer(M, parent, cx, y0, w, h, z, depth, mat, mIn, o = {}) {
  const g = new THREE.Group(), fw = w - 2 * GP, fh = h - 2 * GP;
  g.position.set(cx, y0, z);
  g.add(at(box(fw, fh, FT, mat, 0.003, WUV), 0, GP, FT / 2));
  const bw = fw - 0.07, bh = Math.min(fh * 0.7, 0.2), dd = depth - 0.06;
  g.add(at(box(0.012, bh, dd, mIn, 0.002), -bw / 2, 0.03, -dd / 2), at(box(0.012, bh, dd, mIn, 0.002), bw / 2, 0.03, -dd / 2),
    at(box(bw, bh, 0.012, mIn, 0.002), 0, 0.03, -dd + 0.006), at(box(bw, 0.01, dd, mIn, 0), 0, 0.03, -dd / 2));
  if (o.fill) o.fill(g, bw, dd);
  if (o.handle) {
    const hb = bar(o.handle, false, o.hm);
    hb.position.set(0, GP + fh - (o.hy || 0.045), FT);
    g.add(hb);
    (M.handles || (M.handles = [])).push(hb);
  }
  parent.add(g);
  const out = depth * 0.7;
  return mover(M, g, (e) => { g.position.z = z + out * e; }, { say: o.say || ["Выдвинуть ящик", "Задвинуть ящик"] });
}
function step(M, dt) {
  let busy = false;
  for (const m of M.movers) {
    if (m.v === m.to) continue;
    m.v = m.to > m.v ? Math.min(m.to, m.v + dt * m.sp) : Math.max(m.to, m.v - dt * m.sp);
    m.e = ease(m.v); m.apply(m.e); busy = true;
  }
  if (busy && M.pose) M.pose();
  return busy;
}

/* ================= отделки для переключателей ================= */
const F = {
  oreh: { t: "Орех", sw: "linear-gradient(105deg,#6E4529,#4A2C19 38%,#80563A 62%,#56351F)", wood: "oreh", r: 0.5 },
  dub: { t: "Светлый дуб", sw: "linear-gradient(105deg,#C49A6C,#A57A4E 40%,#D2AC80 64%,#AE8256)", wood: "dub", r: 0.55 },
  milk: { t: "Молочный", sw: "#E6DCCB", c: 0xe6dccb, r: 0.42 },
  white: { t: "Белый", sw: "#F1EFEA", c: 0xf1efea, r: 0.4 },
  cash: { t: "Кашемир", sw: "#E3D6C3", c: 0xe3d6c3, r: 0.48 },
  graphite: { t: "Графит", sw: "#3B3A3F", c: 0x3b3a3f, r: 0.5 },
  sage: { t: "Шалфей", sw: "#8A9884", c: 0x8a9884, r: 0.55 },
  sWhite: { t: "Белый мрамор", sw: "radial-gradient(circle at 30% 30%,#fff,#E9E4DC 55%,#CFC6BA)", stone: "white", r: 0.14 },
  sGrey: { t: "Серый камень", sw: "radial-gradient(circle at 30% 30%,#A9A6A1,#87847F 60%,#6C6965)", stone: "grey", r: 0.22 },
  sNero: { t: "Чёрный с золотом", sw: "linear-gradient(125deg,#1C1A1E 40%,#C9A264 47%,#1C1A1E 54%)", stone: "nero", r: 0.12 },
  gold: { t: "Латунь", sw: "linear-gradient(135deg,#F4DDAE,#C99A5B)", metal: 0xd4ad66, r: 0.28 },
  black: { t: "Чёрные", sw: "#18171A", metal: 0x1c1b1f, r: 0.42 },
};
function paint(mat, f) {
  if (f.metal !== undefined) { mat.color.setHex(f.metal); mat.metalness = f.metal === 0x1c1b1f ? 0.55 : 1; mat.roughness = f.r; return; }
  const map = f.wood ? WOOD[f.wood]() : f.stone ? STONE[f.stone]() : null;
  if (mat.map !== map) { mat.map = map; mat.needsUpdate = true; }
  mat.color.setHex(map ? 0xffffff : f.c);
  mat.roughness = f.r;
}
const pick = (ids) => ids.map((k) => Object.assign({ k }, F[k]));

/* общий каркас модели */
function base(def) {
  const M = { def, group: new THREE.Group(), movers: [], hs: [], opts: [], chips: [], sel: {} };
  return M;
}
function hs(M, m, x, y, z, when, obj) { M.hs.push({ m, p: new THREE.Vector3(x, y, z), when, obj }); }
/* свет модели: тоже mover, который не трогает «Открыть всё» */
function lightMover(M, apply, on = true) {
  const m = mover(M, null, apply, { all: false, sp: 1.5, say: ["Включить свет", "Выключить свет"] });
  setNow(m, on ? 1 : 0);
  M.lit = m;
  return m;
}

/* ================= 01. Кухня с витриной ================= */
function buildKitchen(def) {
  const M = base(def), G = M.group;
  const mLow = std({ roughness: 0.5 }), mUp = std({ roughness: 0.42 }), mTop = std({ roughness: 0.14 });
  const mIn = inM(), mPl = plinthM(), mH = brass(), mBG = blackGlass();
  const mSteel = std({ color: 0x9a9ca0, metalness: 0.9, roughness: 0.28 }), mBasin = std({ color: 0x5c5e62, metalness: 0.9, roughness: 0.4 });
  const mVit = std({ color: 0xe6dccb, roughness: 0.6, emissive: 0xffc27a, emissiveIntensity: 0 });
  const mLed = new THREE.MeshBasicMaterial({ color: 0, toneMapped: false });
  const WALL = -0.3, DL = 0.56, PL = 0.1, HL = 0.76, TOP = PL + HL, CT = 0.04, UY = 1.46, UH = 0.94, DU = 0.34;
  const zf = WALL + DL, zu = WALL + DU;
  G.add(wall(4.0, 2.78, WALL));

  /* пенал с духовкой: x от -1.5 до -0.9 */
  const TX = -1.2, TW = 0.6;
  G.add(at(carc(TW, 2.4 - PL, DL, mIn, [0.38, 0.76, 1.34, 1.84]), TX, PL, WALL + DL / 2));
  G.add(at(box(TW, PL, DL - 0.06, mPl, 0), TX, 0, WALL + DL / 2 - 0.03));
  G.add(at(box(TW - 0.04, 0.56, DL - 0.05, mBG, 0.004), TX, 0.88, WALL + DL / 2 - 0.02));
  G.add(at(box(TW - 0.006, 0.57, FT, mBG, 0.003), TX, 0.875, zf + FT / 2));
  const ovh = bar(0.42, false, mH); ovh.position.set(TX, 1.37, zf + FT); G.add(ovh);
  door(M, G, -1.5, -0.9, PL, 0.87 - PL, zf, mLow, "l", { handle: [0.3, 0.87 - PL - 0.22], hm: mH });
  const tallUp = door(M, G, -1.5, -0.9, 1.45, 0.95, zf, mLow, "l", { handle: [0.3, 0.22], hm: mH });
  G.add(at(box(0.018, 2.4, DL + FT, mLow, 0.002, WUV), -1.509, 0, WALL + (DL + FT) / 2));

  /* нижние модули: x от -0.9 до 1.5 */
  let topDrawer, sinkDoor;
  [[-0.9, 0.6, "d3"], [-0.3, 0.8, "sink"], [0.5, 0.6, "d2"], [1.1, 0.4, "door"]].forEach(([x0, w, k]) => {
    const cx = x0 + w / 2;
    G.add(at(carc(w, HL, DL, mIn, k === "sink" ? [] : k === "door" ? [0.37] : []), cx, PL, WALL + DL / 2));
    G.add(at(box(w, PL, DL - 0.06, mPl, 0), cx, 0, WALL + DL / 2 - 0.03));
    if (k === "d3" || k === "d2") {
      const hs3 = k === "d3" ? [0.29, 0.29, 0.18] : [0.38, 0.38];
      let y = PL;
      hs3.forEach((h, j) => {
        const last = j === hs3.length - 1;
        const m = drawer(M, G, cx, y, w, h, zf, DL - 0.02, mLow, mIn, { handle: w * 0.55, hm: mH, fill: last && k === "d3" ? cutlery : null });
        if (last && k === "d3") topDrawer = m;
        y += h;
      });
    } else if (k === "sink") {
      sinkDoor = door(M, G, x0, cx, PL, HL, zf, mLow, "l", { handle: [0.2, HL - 0.2, 0.04], hm: mH });
      door(M, G, cx, x0 + w, PL, HL, zf, mLow, "r", { handle: [0.2, HL - 0.2, 0.04], hm: mH });
      /* сифон и ведро внутри */
      G.add(at(box(0.3, 0.32, 0.26, std({ color: 0x8f8a84, roughness: 0.6 }), 0.02), cx - 0.18, PL + 0.02, WALL + 0.24));
    } else {
      door(M, G, x0, x0 + w, PL, HL, zf, mLow, "r", { handle: [0.2, HL - 0.2], hm: mH });
    }
  });
  G.add(at(box(0.018, TOP, DL + FT, mLow, 0.002, WUV), 1.509, 0, WALL + (DL + FT) / 2));

  /* столешница, фартук, мойка, варочная */
  G.add(at(box(2.42, CT, DL + 0.04, mTop, 0.006, SUV), 0.31, TOP, WALL + (DL + 0.04) / 2));
  G.add(at(box(2.4, UY - TOP - CT, 0.012, mTop, 0.002, SUV), 0.3, TOP + CT, WALL + 0.006));
  const sink = at(box(0.52, 0.004, 0.42, mSteel, 0.002), 0.1, TOP + CT, WALL + 0.3); sink.castShadow = false; G.add(sink);
  G.add(at(box(0.46, 0.002, 0.36, mBasin, 0), 0.1, TOP + CT + 0.0045, WALL + 0.3));
  const tap = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.26, 0), new THREE.Vector3(0, 0.33, 0.06), new THREE.Vector3(0, 0.3, 0.17), new THREE.Vector3(0, 0.24, 0.19),
  ]), 32, 0.011, 10), mH);
  G.add(at(tap, 0.1, TOP + CT, WALL + 0.07));
  G.add(at(box(0.58, 0.006, 0.5, mBG, 0.002), 0.8, TOP + CT, WALL + 0.29));
  const ringM = new THREE.MeshBasicMaterial({ color: 0x3a3a40 });
  [[-0.14, -0.1, 0.085], [0.14, -0.1, 0.07], [-0.14, 0.12, 0.07], [0.14, 0.12, 0.085]].forEach(([x, z, r]) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0018, 4, 48), ringM);
    t.rotation.x = Math.PI / 2; t.position.set(0.8 + x, TOP + CT + 0.0065, WALL + 0.29 + z); G.add(t);
  });
  /* доска и ваза для уюта */
  G.add(at(box(0.36, 0.022, 0.24, std({ map: WOOD.oreh(), roughness: 0.55 }), 0.008, WUV), -0.55, TOP + CT, WALL + 0.16));
  const vase = mesh(new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.065, 0.05], [0.05, 0.14], [0.03, 0.2], [0.032, 0.23]].map((p) => new THREE.Vector2(p[0], p[1])), 28), std({ color: 0x2d2a33, roughness: 0.35 }));
  G.add(at(vase, 1.3, TOP + CT, WALL + 0.2));

  /* верхние шкафы до потолка */
  let midLift;
  [[-0.9, 0.6], [-0.3, 0.8], [0.5, 0.6]].forEach(([x0, w], i) => {
    const cx = x0 + w / 2;
    G.add(at(carc(w, UH, DU, mIn, [UH * 0.48]), cx, UY, WALL + DU / 2));
    dishes(G, cx, UY + 0.016, WALL + DU / 2, w, i);
    const m = lift(M, G, x0, x0 + w, UY + UH, UH, zu, mUp);
    if (i === 1) midLift = m;
  });
  /* витрина со стеклом и подсветкой */
  const vcx = 1.3, vw = 0.4;
  G.add(at(carc(vw, UH, DU, mIn), vcx, UY, WALL + DU / 2));
  G.add(at(box(vw - 0.034, UH - 0.034, 0.006, mVit, 0), vcx, UY + 0.017, WALL + 0.013));
  const mGl = glass(0.25);
  [0.33, 0.63].forEach((y) => G.add(at(box(vw - 0.036, 0.008, DU - 0.05, mGl, 0), vcx, UY + y, WALL + DU / 2 - 0.01)));
  const mPlate = std({ color: 0xf3eee6, roughness: 0.3 });
  for (let i = 0; i < 3; i++) {
    const p = mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.01, 32), mPlate);
    p.rotation.x = Math.PI / 2 - 0.22; p.position.set(vcx - 0.1 + i * 0.1, UY + 0.43, WALL + 0.06); G.add(p);
  }
  for (let i = 0; i < 3; i++) G.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.12, 20, 1, true), mGl, false), vcx - 0.1 + i * 0.1, UY + 0.7, WALL + 0.18));
  const vit = door(M, G, 1.1, 1.5, UY, UH, zu, null, "r", {
    leaf: (pv, w, h, s) => {
      const fr = new THREE.Group(), b = 0.045;
      fr.add(at(box(w, b, FT, mUp, 0.003), 0, h - b, 0), at(box(w, b, FT, mUp, 0.003), 0, 0, 0),
        at(box(b, h, FT, mUp, 0.003), -w / 2 + b / 2, 0, 0), at(box(b, h, FT, mUp, 0.003), w / 2 - b / 2, 0, 0));
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - b * 2, h - b * 2), mGl);
      gl.position.set(0, h / 2, 0); fr.add(gl);
      fr.position.set((s * w) / 2, 0, FT / 2); pv.add(fr);
    },
    say: ["Открыть витрину", "Закрыть витрину"],
  });
  G.add(at(box(0.018, UH, DU + FT, mUp, 0.002, WUV), 1.509, UY, WALL + (DU + FT) / 2));

  /* подсветка под шкафами */
  const led = at(box(2.38, 0.006, 0.016, mLed, 0), 0.3, UY - 0.007, WALL + DU - 0.035);
  led.castShadow = led.receiveShadow = false; G.add(led);
  const sp1 = glowPlane(2.5, UY - TOP - CT, spillTex(), 0xffc58a); sp1.position.set(0.3, (UY + TOP + CT) / 2, WALL + 0.0135); G.add(sp1);
  const sp2 = glowPlane(2.5, 0.5, spillTex(), 0xffc58a); sp2.rotation.x = -Math.PI / 2; sp2.position.set(0.3, TOP + CT + 0.0012, WALL + 0.25); G.add(sp2);
  const sp3 = glowPlane(0.5, 1.2, glowTex(), 0xffc27a); sp3.position.set(vcx, UY + UH / 2, WALL + 0.02); G.add(sp3);
  lightMover(M, (e) => {
    mLed.color.setRGB(1, 0.8, 0.56).multiplyScalar(1.6 * e);
    sp1.material.opacity = 0.42 * e; sp2.material.opacity = 0.35 * e; sp3.material.opacity = 0.25 * e;
    mVit.emissiveIntensity = 1.05 * e;
  });

  hs(M, topDrawer, 0, 0.11, FT + 0.03);
  hs(M, sinkDoor, 0.28, HL * 0.55, FT + 0.03);
  hs(M, midLift, 0, -UH + 0.2, FT + 0.03);
  hs(M, vit, -0.2, UH * 0.5, FT + 0.03);
  hs(M, tallUp, 0.3, 0.6, FT + 0.03);

  M.opts = [
    { id: "low", t: "Низ и пенал", items: pick(["oreh", "graphite", "sage", "milk"]), cur: "oreh", apply: (f) => paint(mLow, f) },
    { id: "up", t: "Верх", items: pick(["milk", "white", "graphite", "oreh"]), cur: "milk", apply: (f) => paint(mUp, f) },
    { id: "top", t: "Столешница", items: pick(["sWhite", "sGrey", "sNero"]), cur: "sWhite", apply: (f) => paint(mTop, f) },
  ];
  M.chips = ["open", "light"];
  M.price = () => {
    const p = Math.floor(((RATE.kitchen || 30000) * 3 * (EXTRA.ceiling || 1) + (EXTRA.vitrine || 0) + (EXTRA.techColumn || 0)) / 1000) * 1000;
    return { p, ap: true, sub: "примерно, за эти 3 метра" };
  };
  M.cam = { t: [0.05, 1.2, 0], d: 6.4, phi: 1.3, th: 0.36, dMin: 2.2, dMax: 9, th0: -1.15, th1: 1.15, phi0: 0.55, phi1: 1.53 };
  M.fit = [3.3, 2.55]; M.R = 2.5; M.wall = true;
  return M;
}
function cutlery(g, bw, dd) {
  const m = std({ color: 0xb08a5c, roughness: 0.6 });
  for (let i = 1; i < 4; i++) g.add(at(box(0.008, 0.05, dd - 0.04, m, 0), -bw / 2 + (bw / 4) * i, 0.04, -dd / 2));
}
function dishes(G, cx, y, z, w, i) {
  const m = std({ color: i === 1 ? 0x2d2a33 : 0xf2ede4, roughness: 0.3 });
  if (i === 1) {
    for (let k = 0; k < 4; k++) G.add(at(mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.11, 20), m), cx - 0.24 + k * 0.16, y, z));
  } else {
    for (let k = 0; k < 6; k++) G.add(at(mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.012, 32), m), cx - 0.12, y + k * 0.013, z));
    for (let k = 0; k < 3; k++) G.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.06, 24), m), cx + 0.13, y + k * 0.062, z));
  }
}

/* ================= 02. Шкаф в спальню: рифлёные двери и зеркало ================= */
function buildWardrobe(def) {
  const M = base(def), G = M.group;
  const W = 1.8, H = 2.4, D = 0.58, PL = 0.06, back = -D / 2, zf = D / 2;
  const fl = flute();
  const mF = std({ roughness: 0.5 }), mIn = inM(), mH = brass(), mPl = plinthM();
  const mSkin = std({ map: fl.A, normalMap: fl.N, normalScale: new THREE.Vector2(1.3, 1.3), roughness: 0.55 });
  const mMir = std({ color: 0xd6dbe1, metalness: 1, roughness: 0.05, envMap: scene.environment, envMapIntensity: 1.25 });
  const mLed = new THREE.MeshBasicMaterial({ color: 0, toneMapped: false });
  G.add(wall(2.9, 2.78, back));
  /* корпус: снаружи цвет фасадов, внутри светлый */
  const t = 0.018;
  G.add(at(box(t, H, D, mF, 0.002), -W / 2 + t / 2, 0, 0), at(box(t, H, D, mF, 0.002), W / 2 - t / 2, 0, 0));
  G.add(at(box(W, t, D, mF, 0.002), 0, H - t, 0), at(box(W - 2 * t, t, D, mIn, 0.001), 0, PL, 0));
  G.add(at(box(W - 2 * t, H - PL - t, 0.008, mIn, 0), 0, PL, back + 0.004));
  G.add(at(box(W - 0.04, PL, D - 0.06, mPl, 0), 0, 0, -0.03));
  [-0.3, 0.3].forEach((x) => G.add(at(box(0.016, H - PL - 2 * t, D - 0.03, mIn, 0.001), x, PL + t, -0.015)));
  const iw = 0.6 - 0.017 - 0.008, sd = D - 0.05;
  /* левая секция: полки и сложенные вещи */
  const pal = [0xe9e1d3, 0xc9a27a, 0x2e3346, 0xf4f1ea, 0x6e3b4e, 0x1f1e22, 0x9a8f84, 0xb7c0c9];
  const cloth = pal.map((c) => std({ color: c, roughness: 0.95 }));
  [0.46, 0.86, 1.26, 1.66, 2.04].forEach((y, i) => {
    G.add(at(box(iw, 0.016, sd, mIn, 0.001), -0.6, y, -0.02));
    if (i < 4) for (let s = 0; s < 2; s++) {
      const n = 2 + ((i + s) % 3);
      for (let k = 0; k < n; k++) G.add(at(box(0.25, 0.05, 0.3, cloth[(i * 3 + s * 2 + k) % 8], 0.016), -0.73 + s * 0.27 + (rnd() - 0.5) * 0.012, y + 0.016 + k * 0.05, 0.0));
    }
  });
  /* середина и правая: штанга и одежда на плечиках */
  const mRail = std({ color: 0xb7b9bd, metalness: 0.9, roughness: 0.25 });
  [[0, 1.0, 1.14], [0.6, 0.62, 0.78]].forEach(([cx, lmin, lmax], j) => {
    G.add(at(box(iw, 0.016, sd, mIn, 0.001), cx, 2.04, -0.02));
    const rail = mesh(new THREE.CylinderGeometry(0.011, 0.011, iw, 14), mRail); rail.rotation.z = Math.PI / 2; rail.position.set(cx, 1.95, 0); G.add(rail);
    for (let k = 0; k < 7; k++) {
      const x = cx - 0.22 + k * 0.072, len = lmin + rnd() * (lmax - lmin);
      G.add(at(box(0.022, len, 0.42, cloth[(k * 3 + j) % 8], 0.01), x, 1.93 - len, 0.0));
      G.add(at(box(0.016, 0.014, 0.4, mH, 0.004), x, 1.925, 0));
    }
  });
  G.add(at(box(iw, 0.016, sd, mIn, 0.001), 0.6, 0.62, -0.02));
  /* светодиоды под верхними полками */
  const leds = [-0.6, 0, 0.6].map((x) => { const l = at(box(iw - 0.04, 0.005, 0.014, mLed, 0), x, 2.03, zf - 0.07); l.castShadow = l.receiveShadow = false; G.add(l); return l; });
  const spills = [-0.6, 0, 0.6].map((x) => { const s = glowPlane(0.62, 1.5, spillTex(), 0xffcf96); s.position.set(x, 2.02 - 0.75, back + 0.009); G.add(s); return s; });
  lightMover(M, (e) => {
    mLed.color.setRGB(1, 0.84, 0.62).multiplyScalar(1.5 * e);
    spills.forEach((s) => { s.material.opacity = 0.32 * e; });
  });
  /* ящики в правой секции, за дверцей */
  const dr = [];
  [[0.07, 0.26], [0.33, 0.26]].forEach(([y, h], i) => {
    dr.push(drawer(M, G, 0.6, PL + 0.005 + y - 0.07, iw - 0.01, h, zf - 0.065, D - 0.1, mF, mIn, { handle: 0.18, hm: mH, hy: 0.05 }));
  });
  /* двери: рифлёная, зеркало, рифлёная */
  const skins = [];
  const fluted = (pv, w, h, s) => {
    pv.add(at(box(w, h, FT, mF, 0.003), (s * w) / 2, 0, FT / 2));
    const sk = new THREE.Mesh(uvm(new THREE.PlaneGeometry(w - 0.002, h - 0.002), 0.024, 1), mSkin);
    sk.position.set((s * w) / 2, h / 2, FT + 0.0007); sk.receiveShadow = true; pv.add(sk); skins.push(sk);
  };
  const dh = H - PL - 0.004;
  const dL = door(M, G, -0.9, -0.3, PL, dh, zf, mF, "l", { leaf: fluted, handle: [0.9, 1.25, 0.04], hm: mH });
  const dM = door(M, G, -0.3, 0.3, PL, dh, zf, mF, "l", {
    leaf: (pv, w, h, s) => {
      pv.add(at(box(w, h, FT, mF, 0.003), (s * w) / 2, 0, FT / 2));
      const mr = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), mMir);
      mr.position.set((s * w) / 2, h / 2, FT + 0.0008); pv.add(mr);
    },
    say: ["Открыть зеркальную дверь", "Закрыть зеркальную дверь"],
  });
  const dR = door(M, G, 0.3, 0.9, PL, dh, zf, mF, "r", { leaf: fluted, handle: [0.9, 1.25, 0.04], hm: mH });
  hs(M, dL, 0.3, 1.0, FT + 0.03);
  hs(M, dM, 0.3, 1.5, FT + 0.03);
  hs(M, dR, -0.3, 0.7, FT + 0.03);
  hs(M, dr[1], 0, 0.15, FT + 0.03, () => dR.to === 1);

  M.opts = [
    { id: "c", t: "Цвет", items: pick(["cash", "white", "graphite", "sage"]), cur: "cash", apply: (f) => { paint(mF, f); mSkin.color.setHex(f.c); } },
    { id: "f", t: "Фасад", items: [{ k: "fl", t: "Рифлёный", txt: 1 }, { k: "sm", t: "Гладкий", txt: 1 }], cur: "fl", apply: (f) => skins.forEach((s) => { s.visible = f.k === "fl"; }) },
    { id: "h", t: "Ручки", items: pick(["gold", "black"]), cur: "gold", apply: (f) => paint(mH, f) },
  ];
  M.chips = ["open", "light"];
  M.price = () => ({ p: Math.round((RATE.wardrobe || 18000) * 1.8), ap: true, sub: "примерно, ширина 1,8 м" });
  M.cam = { t: [0, 1.18, 0], d: 4.8, phi: 1.34, th: 0.5, dMin: 1.8, dMax: 7, th0: -1.2, th1: 1.2, phi0: 0.6, phi1: 1.53 };
  M.fit = [2.1, 2.5]; M.R = 1.95; M.wall = true;
  return M;
}

/* ================= 03. Шкаф с ТВ-зоной ================= */
function buildTV(def) {
  const M = base(def), G = M.group;
  const W = 3.6, H = 2.6, D = 0.6, PL = 0.08, back = -D / 2, zf = D / 2, NY0 = 0.86, NY1 = 1.96;
  const mF = std({ roughness: 0.45 }), mN = std({ roughness: 0.5 }), mIn = inM(), mH = brass(), mPl = plinthM();
  const mLed = new THREE.MeshBasicMaterial({ color: 0, toneMapped: false });
  G.add(wall(4.4, 2.9, back));
  /* высокие шкафы по краям */
  let tallDoor;
  [-1.35, 1.35].forEach((cx, i) => {
    G.add(at(carc(0.9, H - PL, D, mIn, [0.5, 1.0, 1.5, 2.0], mF), cx, PL, 0));
    G.add(at(box(0.9, PL, D - 0.06, mPl, 0), cx, 0, -0.03));
    for (let k = 0; k < 3; k++) G.add(at(box(0.3, 0.16, 0.36, std({ color: [0xd9cbb5, 0x8f7a66, 0xe9e4da][k], roughness: 0.8 }), 0.01), cx - 0.25 + k * 0.25, PL + 1.016, -0.05));
    const a = door(M, G, cx - 0.45, cx, PL, H - PL, zf, mF, "l", { handle: [0.6, 1.2 - PL, 0.04], hm: mH });
    door(M, G, cx, cx + 0.45, PL, H - PL, zf, mF, "r", { handle: [0.6, 1.2 - PL, 0.04], hm: mH });
    if (i === 0) tallDoor = a;
  });
  /* антресоль над нишей */
  let upLift;
  G.add(at(carc(1.8, H - NY1, D, mIn, [], mN), 0, NY1, 0));
  G.add(at(box(1.78, 0.018, D - 0.03, mN, 0.002, WUV), 0, NY1 - 0.017, -0.015));
  [-0.6, 0, 0.6].forEach((cx, i) => { const m = lift(M, G, cx - 0.3, cx + 0.3, H, H - NY1, zf, mF); if (i === 1) upLift = m; });
  /* ниша под орех */
  G.add(at(box(1.8 - 0.004, NY1 - NY0, 0.018, mN, 0.002, WUV), 0, NY0, back + 0.02));
  [-0.891, 0.891].forEach((x) => G.add(at(box(0.018, NY1 - NY0, D - 0.03, mN, 0.002, WUV), x, NY0, -0.015)));
  G.add(at(box(1.78, 0.022, 0.24, mN, 0.003, WUV), 0, 1.66, back + 0.14));
  /* декор на полке */
  const vase = mesh(new THREE.LatheGeometry([[0, 0], [0.04, 0], [0.06, 0.06], [0.045, 0.14], [0.025, 0.19], [0.027, 0.21]].map((p) => new THREE.Vector2(p[0], p[1])), 28), std({ color: 0xe8e0d2, roughness: 0.4 }));
  G.add(at(vase, -0.55, 1.682, back + 0.14));
  [0x2c2a33, 0xb08a5c, 0x7d2f45, 0xd8cfc0].forEach((c, i) => G.add(at(box(0.035, 0.19 + (i % 2) * 0.03, 0.15, std({ color: c, roughness: 0.7 }), 0.004), 0.3 + i * 0.04, 1.682, back + 0.13)));
  const ball = mesh(new THREE.SphereGeometry(0.05, 24, 16), brass()); ball.position.set(0.62, 1.732, back + 0.13); G.add(ball);
  /* ящики: 2 × 3, под орех */
  G.add(at(carc(1.8, NY0 - PL, D, mIn, [], mN), 0, PL, 0));
  G.add(at(box(1.8, PL, D - 0.06, mPl, 0), 0, 0, -0.03));
  let firstDr;
  [-0.45, 0.45].forEach((cx, c) => {
    for (let r = 0; r < 3; r++) {
      const h = (NY0 - PL) / 3, m = drawer(M, G, cx, PL + r * h, 0.9, h, zf, D - 0.03, mN, mIn, { handle: 0.42, hm: mH, hy: 0.06 });
      if (c === 0 && r === 2) firstDr = m;
    }
  });
  /* телевизор на ящиках */
  const tv = new THREE.Group(); tv.position.set(0, NY0, -0.06);
  const mTV = std({ color: 0x0d0d10, metalness: 0.5, roughness: 0.35 });
  tv.add(at(box(1.12, 0.64, 0.035, mTV, 0.006), 0, 0.06, 0));
  const scrM = new THREE.MeshBasicMaterial({ map: screenTex(), color: 0x000000, toneMapped: false });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.62), scrM); scr.position.set(0, 0.06 + 0.32, 0.0179); tv.add(scr);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.62), std({ color: 0x000000, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.3, depthWrite: false }));
  gl.position.set(0, 0.38, 0.0182); tv.add(gl);
  [-0.4, 0.4].forEach((x) => tv.add(at(box(0.16, 0.06, 0.2, mTV, 0.01), x, 0, 0)));
  G.add(tv);
  const tvM = mover(M, tv, (e) => { scrM.color.setScalar(e); }, { all: false, sp: 1.8, say: ["Включить телевизор", "Выключить телевизор"] });
  /* подсветка ниши */
  const led = at(box(1.74, 0.005, 0.014, mLed, 0), 0, NY1 - 0.008, zf - 0.05); led.castShadow = led.receiveShadow = false; G.add(led);
  const sp = glowPlane(1.8, NY1 - NY0, spillTex(), 0xffc58a); sp.position.set(0, (NY0 + NY1) / 2, back + 0.0305); G.add(sp);
  const sp2 = glowPlane(1.8, 0.5, spillTex(), 0xffc58a); sp2.rotation.x = -Math.PI / 2; sp2.position.set(0, NY0 + 0.002, 0.02); G.add(sp2);
  lightMover(M, (e) => {
    mLed.color.setRGB(1, 0.8, 0.56).multiplyScalar(1.6 * e);
    sp.material.opacity = 0.45 * e; sp2.material.opacity = 0.25 * e;
  });
  hs(M, tvM, 0, 0.38, 0.05);
  hs(M, firstDr, 0, 0.14, FT + 0.03);
  hs(M, tallDoor, 0.3, 1.0, FT + 0.03);
  hs(M, upLift, 0, -0.25, FT + 0.03);

  M.opts = [
    { id: "c", t: "Фасады", items: pick(["white", "cash", "graphite"]), cur: "white", apply: (f) => paint(mF, f) },
    { id: "n", t: "Ниша и ящики", items: pick(["oreh", "dub", "graphite"]), cur: "oreh", apply: (f) => paint(mN, f) },
    { id: "h", t: "Ручки", items: pick(["gold", "black"]), cur: "gold", apply: (f) => paint(mH, f) },
  ];
  M.chips = ["open", "light", "tv"];
  M.tv = tvM;
  M.price = () => ({ p: Math.round((RATE.tv || 22000) * 3.6), ap: true, sub: "примерно, ширина 3,6 м" });
  M.cam = { t: [0, 1.3, 0], d: 7, phi: 1.34, th: 0.3, dMin: 2.4, dMax: 10, th0: -1.15, th1: 1.15, phi0: 0.6, phi1: 1.53 };
  M.fit = [3.9, 2.7]; M.R = 2.7; M.wall = true;
  return M;
}

/* ================= 04. Стол «Американский орех» и стулья ================= */
function slab(w, dp, h, rl, rr) {
  const s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2, z0 = -dp / 2, z1 = dp / 2;
  s.moveTo(x0 + rl, z0);
  s.lineTo(x1 - rr, z0); if (rr) s.quadraticCurveTo(x1, z0, x1, z0 + rr);
  s.lineTo(x1, z1 - rr); if (rr) s.quadraticCurveTo(x1, z1, x1 - rr, z1);
  s.lineTo(x0 + rl, z1); if (rl) s.quadraticCurveTo(x0, z1, x0, z1 - rl);
  s.lineTo(x0, z0 + rl); if (rl) s.quadraticCurveTo(x0, z0, x0 + rl, z0);
  const bev = 0.004;
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 10 });
  g.rotateX(Math.PI / 2);
  g.translate(0, h - bev, 0);
  g.computeVertexNormals();
  return g;
}
/* дуга со скруглением: спинка стула */
function arc(R0, t, a, h, bev) {
  const s = new THREE.Shape(), R1 = R0 + t, A0 = Math.PI / 2 - a, A1 = Math.PI / 2 + a;
  s.absarc(0, 0, R1, A0, A1, false);
  s.lineTo(R0 * Math.cos(A1), R0 * Math.sin(A1));
  s.absarc(0, 0, R0, A1, A0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 28 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bev, R0 + t / 2);
  return g;
}
function chairProto(mFab, mW) {
  const c = new THREE.Group();
  const legG = uvm(new THREE.CylinderGeometry(0.016, 0.012, 0.44, 12).translate(0, 0.22, 0), 0.3, 0.6);
  [[-0.19, 0.17, 0], [0.19, 0.17, 0], [-0.19, -0.2, 0.1], [0.19, -0.2, 0.1]].forEach(([x, z, a]) => {
    const l = mesh(legG, mW); l.position.set(x, 0, z); l.rotation.x = a; c.add(l);
  });
  c.add(at(box(0.42, 0.03, 0.4, mW, 0.006, WUV), 0, 0.4, -0.01));
  c.add(at(box(0.47, 0.075, 0.46, mFab, 0.03), 0, 0.43, 0));
  [-0.16, 0.16].forEach((x) => { const p = at(box(0.022, 0.2, 0.022, mW, 0.004, WUV), x, 0.44, -0.205); p.rotation.x = -0.12; c.add(p); });
  /* мягкая спинка и ореховая дуга за ней: у обеих общий центр изгиба */
  const back = mesh(arc(0.4, 0.055, 0.56, 0.22, 0.018), mFab);
  back.position.set(0, 0.6, -0.235); c.add(back);
  const rail = mesh(uvm(arc(0.457, 0.018, 0.5, 0.06, 0.004), 0.3, 0.6), mW); rail.position.set(0, 0.59, -0.2735); c.add(rail);
  return c;
}
function buildDining(def) {
  const M = base(def), G = M.group;
  const mTop = std({ roughness: 0.4 }), mW = std({ map: WOOD.oreh(), roughness: 0.48 });
  const mFab = new THREE.MeshPhysicalMaterial({ roughness: 0.92, sheen: 1, sheenRoughness: 0.55, bumpMap: boucle(), bumpScale: 1.2 });
  const L = 1.3, DP = 0.85, TH = 0.03, Y = 0.76, r = 0.06, ext = 0.15;
  const tL = new THREE.Group(), tR = new THREE.Group(), leaf = new THREE.Group();
  [[tL, -1], [tR, 1]].forEach(([g, s]) => {
    const top = mesh(uvm(slab(L / 2, DP, TH, s < 0 ? r : 0, s > 0 ? r : 0), 0.6, 1.2, rnd(), rnd()), mTop);
    top.position.set((s * L) / 4, Y - TH, 0); g.add(top);
    const al = L / 2 - 0.09;
    g.add(at(box(al, 0.08, 0.02, mW, 0.003, WUV), s * (al / 2 + 0.02), Y - TH - 0.08, DP / 2 - 0.07));
    g.add(at(box(al, 0.08, 0.02, mW, 0.003, WUV), s * (al / 2 + 0.02), Y - TH - 0.08, -DP / 2 + 0.07));
    g.add(at(box(0.02, 0.08, DP - 0.16, mW, 0.003, WUV), s * (L / 2 - 0.07), Y - TH - 0.08, 0));
    const lg = uvm(new THREE.CylinderGeometry(0.027, 0.017, Y - TH, 4, 1).rotateY(Math.PI / 4).translate(0, (Y - TH) / 2, 0), 0.3, 0.6);
    [-1, 1].forEach((zs) => { const l = mesh(lg, mW); l.position.set(s * (L / 2 - 0.07), 0, zs * (DP / 2 - 0.07)); g.add(l); });
    G.add(g);
  });
  const lm = mesh(uvm(slab(ext * 2, DP, TH, 0, 0), 0.6, 1.2, rnd(), rnd()), mTop);
  lm.position.y = Y - TH; leaf.add(lm); G.add(leaf);
  /* стулья: 2 + 2 по длинным сторонам, по одному с торцов */
  const proto = chairProto(mFab, mW);
  const spots = [[-0.33, 0.56, Math.PI, 0, 1], [0.33, 0.56, Math.PI, 0, 1], [-0.33, -0.56, 0, 0, -1], [0.33, -0.56, 0, 0, -1], [0.86, 0, -Math.PI / 2, 1, 0], [-0.86, 0, Math.PI / 2, -1, 0]];
  const chairs = spots.map((p, i) => {
    const c = proto.clone(); G.add(c);
    const m = mover(M, c, () => {}, { sp: 1.9, say: ["Отодвинуть стул", "Задвинуть стул"] });
    m.sp0 = p; m.ix = i;
    return m;
  });
  const table = mover(M, leaf, () => {}, { sp: 1.2, say: ["Разложить стол", "Сложить стол"] });
  tL.traverse((o) => { if (o.isMesh) o.userData.mv = table; });
  tR.traverse((o) => { if (o.isMesh) o.userData.mv = table; });
  M.pose = () => {
    const e = table.e;
    tL.position.x = -ext * e; tR.position.x = ext * e;
    leaf.visible = e > 0.002; leaf.scale.x = Math.max(0.002, e); leaf.position.y = -0.035 * (1 - Math.min(1, e * 1.6));
    chairs.forEach((m) => {
      const [x, z, ry, dx, dz] = m.sp0, pull = 0.3 * m.e, push = m.ix >= 4 ? ext * e : 0;
      const ox = dx || 0, oz = dz || 0;
      m.obj.position.set(x + (ox ? ox * (pull + push) : 0), 0, z + (oz ? oz * pull : 0));
      m.obj.rotation.y = ry + (m.ix % 2 ? 0.16 : -0.16) * m.e;
    });
  };
  M.pose();
  hs(M, table, 0.12, Y + 0.03, 0.1, null, tR);
  hs(M, chairs[1], 0, 0.86, -0.2);

  const T0 = (CFG.tables && CFG.tables[0]) || { price: 40000 }, CH = (CFG.chairs && CFG.chairs[0]) || { price: 12000 };
  M.opts = [
    { id: "top", t: "Столешница", items: pick(["oreh", "sWhite", "sGrey"]).map((f) => (f.k === "sWhite" ? Object.assign({}, f, { t: "Керамогранит, белый" }) : f.k === "sGrey" ? Object.assign({}, f, { t: "Керамогранит, серый" }) : Object.assign({}, f, { t: "Американский орех" }))), cur: "oreh",
      apply: (f) => { paint(mTop, f); mTop.roughness = f.wood ? 0.38 : 0.12; } },
    { id: "fab", t: "Стулья", items: [
      { k: "boucle", t: "Букле, молочный", sw: "radial-gradient(circle at 35% 35%,#FBF7F0,#E2DACD)", c: 0xe9e3d8, sh: 0xffffff, b: 1.2 },
      { k: "blue", t: "Велюр, серо-голубой", sw: "linear-gradient(135deg,#A2B0BC,#76869A)", c: 0x8394a6, sh: 0xc9d6e4, b: 0.2 },
      { k: "powder", t: "Велюр, пудровый", sw: "linear-gradient(135deg,#E2BDB3,#BF9085)", c: 0xcfa59c, sh: 0xf3d2c8, b: 0.2 },
      { k: "olive", t: "Велюр, олива", sw: "linear-gradient(135deg,#A3A17A,#77754F)", c: 0x8a8862, sh: 0xc7c59a, b: 0.2 },
    ], cur: "boucle", apply: (f) => { mFab.color.setHex(f.c); mFab.sheenColor.setHex(f.sh); mFab.bumpScale = f.b; mFab.roughness = f.k === "boucle" ? 0.95 : 0.8; } },
    { id: "n", t: "Стульев", items: [{ k: "6", t: "6", txt: 1 }, { k: "4", t: "4", txt: 1 }], cur: "6", apply: (f) => { chairs[4].obj.visible = chairs[5].obj.visible = f.k === "6"; } },
  ];
  M.chips = ["table"];
  M.table = table;
  M.price = () => {
    const n = +M.sel.n || 6;
    if (M.sel.top !== "oreh") return { p: 0, sub: "керамогранит: цену подтвердит менеджер" };
    return { p: T0.price + n * CH.price, sub: "стол " + fmt(T0.price) + " ₽ + " + n + (n === 4 ? " стула по " : " стульев по ") + fmt(CH.price) + " ₽" };
  };
  M.cam = { t: [0, 0.5, 0], d: 3.6, phi: 1.02, th: 0.72, dMin: 1.5, dMax: 6.5, phi0: 0.3, phi1: 1.5 };
  M.fit = [2.7, 2.0]; M.R = 1.8; M.wall = false;
  return M;
}

/* ================= 05. Люстры ================= */
/* своё «ночное» отражение для хрусталя: тёмный зал и россыпь маленьких ярких окон.
   Каждая грань ловит то темноту, то блик — хрусталь искрится, а не белеет, как пластик */
function crystalEnv() {
  return once("cenv", () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x2a2632);
    const g = new THREE.PlaneGeometry(1, 1);
    const add = (col, k, v, w, h) => {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.copy(v).multiplyScalar(6); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m);
    };
    for (let i = 0; i < 96; i++) {
      const y = rnd() * 1.75 - 0.75, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y);
      const col = i % 9 === 0 ? 0xc2b2ff : i % 7 === 0 ? 0xffb070 : 0xfff4e6;
      add(col, 3 + rnd() * 7, new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), 0.22 + rnd() * 0.55, 0.22 + rnd() * 0.55);
    }
    add(0xffe2bd, 2.4, new THREE.Vector3(0, 1, 0), 5, 5); add(0xe8e0ff, 0.9, new THREE.Vector3(0, -1, 0), 6, 6);
    const pm = new THREE.PMREMGenerator(R), t = pm.fromScene(s, 0).texture; pm.dispose();
    return t;
  });
}
function crystalM() {
  return std({ color: 0xffffff, roughness: 0.03, metalness: 1, flatShading: true, envMap: crystalEnv(), envMapIntensity: 1.5, emissive: 0xffd29a, emissiveIntensity: 0 });
}
function sparkles(list, size) {
  const g = new THREE.BufferGeometry(), n = list.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), ph = [];
  list.forEach((v, i) => { p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; ph.push(rnd() * 6.28, 1.5 + rnd() * 3); });
  g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: starTex(), size: size || 0.12, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  pts.userData.ph = ph;
  return pts;
}
function twinkle(pts, t, k) {
  const col = pts.geometry.attributes.color, ph = pts.userData.ph;
  for (let i = 0; i < col.count; i++) {
    const w = Math.pow(0.5 + 0.5 * Math.sin(t * ph[i * 2 + 1] + ph[i * 2]), 5) * k * 1.3;
    col.setXYZ(i, w, w * 0.9, w * 0.75);
  }
  col.needsUpdate = true;
}
function sprite(scale, color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  s.scale.set(scale, scale, 1);
  return s;
}
function lampKaskad(mB, mC) {
  const g = new THREE.Group(), dm = new THREE.Object3D(), spark = [];
  const rings = [[0.46, 0], [0.33, -0.15], [0.2, -0.3]];
  const cg = new THREE.OctahedronGeometry(0.02, 0); cg.scale(1, 3.4, 1);
  let total = 0; rings.forEach((r) => { total += Math.round((Math.PI * 2 * r[0]) / 0.026); });
  const cr = new THREE.InstancedMesh(cg, mC, total); let ci = 0;
  rings.forEach(([Rr, y], ri) => {
    const ring = mesh(new THREE.TorusGeometry(Rr, 0.006, 8, 72), mB, false); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
    const cnt = Math.round((Math.PI * 2 * Rr) / 0.026);
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2, drop = 0.08 + (i % 2) * 0.035 + (ri === 2 ? 0.05 : 0);
      dm.position.set(Math.cos(a) * Rr, y - drop, Math.sin(a) * Rr); dm.rotation.set(0, a + rnd() * 0.6, 0);
      dm.updateMatrix(); cr.setMatrixAt(ci++, dm.matrix);
      if (i % 2 === 0) spark.push(dm.position.clone().setY(y - drop - 0.04));
    }
    if (ri === 0) for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, sp = mesh(new THREE.CylinderGeometry(0.004, 0.004, Rr, 6), mB, false);
      sp.rotation.z = Math.PI / 2; sp.rotation.y = -a; sp.position.set((Math.cos(a) * Rr) / 2, 0.03, (Math.sin(a) * Rr) / 2); g.add(sp);
    }
  });
  cr.castShadow = true; g.add(cr);
  const ball = mesh(new THREE.IcosahedronGeometry(0.05, 0), mC); ball.position.y = -0.55; g.add(ball);
  g.userData.top = 0.05; g.userData.spark = sparkles(spark, 0.13); g.add(g.userData.spark);
  g.userData.glows = [at(sprite(2.4, 0xffc07a), 0, -0.2, 0)]; g.add(g.userData.glows[0]);
  return g;
}
/* люстра «Шары»: белые матовые шары на латунных рожках, как в салоне */
function lampGlobes(mB, mG) {
  const g = new THREE.Group();
  g.userData.glows = [];
  const hub = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.12, 24), mB); hub.position.y = -0.04; g.add(hub);
  const ball = new THREE.SphereGeometry(0.085, 32, 20), cupG = new THREE.CylinderGeometry(0.03, 0.022, 0.035, 20);
  [[7, 0.38, -0.08, 0.05, 0], [5, 0.2, 0.0, 0.12, 0.45]].forEach(([n, r, y0, rise, ph]) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ph, c = Math.cos(a), s = Math.sin(a);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(c * 0.03, y0, s * 0.03), new THREE.Vector3(c * r * 0.7, y0 - 0.07, s * r * 0.7), new THREE.Vector3(c * r, y0 + rise, s * r));
      g.add(mesh(new THREE.TubeGeometry(curve, 20, 0.006, 8, false), mB, false));
      const end = curve.getPoint(1);
      const cup = mesh(cupG, mB); cup.position.set(end.x, end.y + 0.015, end.z); g.add(cup);
      const b = mesh(ball, mG); b.position.set(end.x, end.y + 0.1, end.z); g.add(b);
      const sp = sprite(0.36, 0xffe2b0); sp.position.copy(b.position); g.add(sp); g.userData.glows.push(sp);
    }
  });
  const bc = mesh(cupG, mB); bc.rotation.x = Math.PI; bc.position.y = -0.115; g.add(bc);
  const bottom = mesh(ball, mG); bottom.position.y = -0.2; g.add(bottom);
  const c = sprite(2.2, 0xffd7a0); c.position.y = -0.06; g.add(c); g.userData.glows.push(c);
  g.userData.top = 0.02;
  return g;
}
function lampHoop(mB, mC, mK) {
  const g = new THREE.Group(), dm = new THREE.Object3D(), spark = [];
  const pg = new THREE.BoxGeometry(0.026, 1, 0.012);
  [[0.37, 0.1, 0.2, 58], [0.5, -0.2, 0.22, 74]].forEach(([Rr, y, h, n]) => {
    const im = new THREE.InstancedMesh(pg, mC, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      dm.position.set(Math.cos(a) * Rr, y, Math.sin(a) * Rr);
      dm.rotation.set(0, Math.PI / 2 - a, 0.52, "YXZ"); dm.scale.set(1, h, 1);
      dm.updateMatrix(); im.setMatrixAt(i, dm.matrix);
      if (i % 3 === 0) spark.push(dm.position.clone().setY(y - h * 0.3));
    }
    im.castShadow = true; g.add(im);
    [y + h / 2, y - h / 2].forEach((yy) => { const t = mesh(new THREE.TorusGeometry(Rr, 0.007, 8, 96), mK, false); t.rotation.x = Math.PI / 2; t.position.y = yy; g.add(t); });
  });
  const hub = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 32), mK); hub.position.y = -0.22; g.add(hub);
  const mBulb = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  g.userData.glows = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, rr = 0.38;
    const arm = mesh(new THREE.CylinderGeometry(0.005, 0.005, rr, 6), mB, false); arm.rotation.z = Math.PI / 2; arm.rotation.y = -a;
    arm.position.set((Math.cos(a) * rr) / 2, -0.22, (Math.sin(a) * rr) / 2); g.add(arm);
    const cup = mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.06, 14), mB); cup.position.set(Math.cos(a) * rr, -0.19, Math.sin(a) * rr); g.add(cup);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), mBulb); bulb.scale.y = 1.5; bulb.position.set(Math.cos(a) * rr, -0.14, Math.sin(a) * rr); g.add(bulb);
    const s = sprite(0.34, 0xffcf8a); s.position.copy(bulb.position); g.add(s); g.userData.glows.push(s);
  }
  const rod = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 8), mB, false); rod.position.y = -0.01; g.add(rod);
  g.userData.top = 0.21; g.userData.bulb = mBulb;
  g.userData.spark = sparkles(spark, 0.12); g.add(g.userData.spark);
  const c = sprite(2.0, 0xffc98a); c.position.y = -0.18; g.add(c); g.userData.glows.push(c);
  return g;
}
function buildLights(def) {
  const M = base(def), G = M.group, Y = 1.95, TOPY = 2.75;
  const mB = brass(), mC = crystalM(), mK = std({ color: 0x1b1a1e, metalness: 0.7, roughness: 0.3 });
  const mG = std({ color: 0xf3efe8, roughness: 0.32, emissive: 0xffe3b8, emissiveIntensity: 0 });
  const canopy = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 40), mB); canopy.position.y = TOPY; G.add(canopy);
  const rod = mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 8), mB, false); G.add(rod);
  const pivot = new THREE.Group(); pivot.position.y = Y; G.add(pivot);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffb46b, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.003; G.add(pool);
  const makers = { kaskad: () => lampKaskad(mB, mC), shary: () => lampGlobes(mB, mG), obruch: () => lampHoop(mB, mC, mK) };
  const lamps = {};
  let cur = null, L = 1;
  function show(k) {
    if (!lamps[k]) { lamps[k] = makers[k](); }
    if (cur) pivot.remove(cur);
    cur = lamps[k]; pivot.add(cur);
    const top = Y + cur.userData.top;
    rod.scale.y = TOPY - top; rod.position.y = (TOPY + top) / 2;
    cur.traverse((o) => { if (o.isMesh || o.isInstancedMesh) o.userData.mv = lit; });
    lit.apply(lit.e);
  }
  let on = false;
  const lit = lightMover(M, (e) => {
    L = e;
    bulb.position.set(0, Y - 0.2, 0);
    bulb.intensity = on ? 9 * e : 0; pool.material.opacity = 0.34 * e;
    mC.emissiveIntensity = 0.2 * e; mG.emissiveIntensity = 0.55 * e;
    if (cur) { cur.userData.glows.forEach((s) => { s.material.opacity = 0.8 * e; }); if (cur.userData.bulb) cur.userData.bulb.color.setRGB(1, 0.85, 0.6).multiplyScalar(2 * e); }
  });
  [canopy, rod].forEach((o) => { o.userData.mv = lit; });
  M.show = () => { on = true; lit.apply(lit.e); };
  M.hide = () => { on = false; bulb.intensity = 0; };
  M.update = (dt, t) => {
    if (!cur) return false;
    if (!calm) pivot.rotation.y += dt * 0.14;
    if (cur.userData.spark) twinkle(cur.userData.spark, t, L);
    return !calm || L > 0;
  };
  hs(M, lit, 0, -0.62, 0);
  M.hs[0].obj = pivot;
  M.opts = [
    { id: "v", t: "Модель", items: [{ k: "kaskad", t: "Три кольца", txt: 1, id: "lyustra-kaskad" }, { k: "shary", t: "Шары", txt: 1, id: "lyustra-shary" }, { k: "obruch", t: "Обруч", txt: 1, id: "lyustra-zoloto" }], cur: "kaskad", apply: (f) => show(f.k) },
  ];
  M.chips = ["light"];
  M.price = () => ({ p: 0, sub: "наличие и цену подскажет менеджер" });
  M.cam = { t: [0, 1.78, 0], d: 2.9, phi: 1.7, th: 0.4, dMin: 1.3, dMax: 5, phi0: 0.9, phi1: 2.3 };
  M.fit = [1.15, 1.25]; M.R = 1.25; M.wall = false; M.noShadowFit = true;
  M.fitS = [1.15, 1.7]; M.tS = [0, 2.04, 0];
  return M;
}

/* ================= список моделей ================= */
const MODELS = [
  { id: "kuhnya", n: "01", short: "Кухня", name: "Кухня с витриной", plain: "Кухня с витриной", word: "Кухня", kick: "Кухни · на заказ", dims: [3000, 2400, 600],
    text: "Низ под орех, светлый верх до потолка, витрина с подсветкой.", photo: "oreh", img: "img/oreh-1-480.webp", want: "Хочу такую", tip: "нажмите на ящик или дверцу", build: buildKitchen },
  { id: "shkaf", n: "02", short: "Шкаф", name: "Шкаф в спальню", plain: "Шкаф в спальню", word: "Шкаф", kick: "Шкафы · на заказ", dims: [1800, 2400, 600],
    text: "Рифлёные двери и большое зеркало. Внутри полки, штанги и ящики.", photo: "spalnya", img: "img/spalnya-1-480.webp", want: "Хочу такой", tip: "нажмите на дверцу", build: buildWardrobe },
  { id: "tv", n: "03", short: "ТВ-зона", name: "Шкаф с ТВ-зоной", plain: "Шкаф с ТВ-зоной", word: "Гостиная", kick: "Гостиные · на заказ", dims: [3600, 2600, 600],
    text: "Светлые фасады, ниша и ящики под орех, ручки под латунь.", photo: "tv", img: "img/tv-1-480.webp", want: "Хочу такой", tip: "нажмите на дверцу или ящик", build: buildTV },
  { id: "stol", n: "04", short: "Стол", name: "Стол и стулья", plain: "Стол «Американский орех» и стулья", word: "Столовая", kick: "Столы и стулья · в салоне", dims: [1300, 850, 760], dimsNote: "раскладывается до 1 600",
    text: "Стол из американского ореха раскладывается со 130 до 160 см. Стулья в белом букле на ореховых ножках.", photo: "stol-oreh", img: "img/k-stol-oreh-480.webp", want: "Хочу комплект", tip: "нажмите на стол, чтобы разложить", build: buildDining },
  { id: "svet", n: "05", short: "Люстры", name: "Люстры из салона", plain: "Люстра", word: "Свет", kick: "Свет · висят в салоне", dims: null,
    text: "Три люстры, которые висят в салоне. Включите свет и посмотрите, как играет хрусталь.", photo: "lyustra-kaskad", img: "img/k-lyustra-kaskad-480.webp", want: "Хочу эту люстру", tip: "нажмите на люстру", build: buildLights },
];

/* ================= подиум ================= */
const stage = new THREE.Group(); scene.add(stage);
const podM = std({ color: 0x16121c, roughness: 0.32, metalness: 0.1 });
const podium = mesh(new THREE.CylinderGeometry(1, 1, 0.08, 120), podM, false); podium.receiveShadow = true; podium.position.y = -0.04;
const rimM = std({ color: 0xd4ad66, metalness: 1, roughness: 0.3, emissive: 0x6b4a1e, emissiveIntensity: 0.6 });
const rimRing = mesh(new THREE.TorusGeometry(1, 0.007, 8, 200), rimM, false); rimRing.rotation.x = Math.PI / 2; rimRing.position.y = -0.004;
const under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x8e7bff, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false }));
under.rotation.x = -Math.PI / 2; under.position.y = -0.085;
scene.add(podium, rimRing, under);
function fitPodium(Rr) {
  podium.scale.set(Rr, 1, Rr); rimRing.scale.set(Rr, Rr, 1); under.scale.set(Rr * 3.2, Rr * 3.2, 1);
  const s = Math.max(2.2, Rr * 1.35);
  const c = ksh.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.updateProjectionMatrix();
}

/* ================= размер, камера, управление ================= */
const controls = new OrbitControls(camera, cv);
controls.enableDamping = true; controls.dampingFactor = 0.075;
controls.enablePan = false; controls.rotateSpeed = 0.7; controls.zoomSpeed = 0.8;
/* на телефоне палец внутри окна 3D только крутит модель, в любую сторону (сверху, сбоку).
   Страница листается за пределами окна, а потягивание вниз её не перезагружает */
const coarse = matchMedia("(pointer: coarse)").matches;
cv.style.touchAction = "none";
d.documentElement.style.overscrollBehaviorY = "none";
let W = 1, H = 1, small = false, free = { x: 0, y: 0, w: 1, h: 1 };
function measure() {
  const r = view.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  small = W < 720;
  /* свободная от надписей часть сцены: модель ставим в её центр */
  const over = matchMedia("(min-width: 761px)").matches || root.classList.contains("fs");
  let L = r.left, Rt = r.right, T = r.top, B = r.bottom;
  if (over) {
    const lr = list.getBoundingClientRect(), hr = head.getBoundingClientRect(), br = buy.getBoundingClientRect(), dr = dock.getBoundingClientRect();
    if (lr.width && lr.right < r.left + W * 0.4) L = Math.max(L, lr.right - 10);
    T = Math.max(T, Math.max(hr.bottom, br.bottom) + 4);
    if (dr.height && dr.top > r.top + H * 0.5) B = Math.min(B, dr.top - 8);
  } else {
    const hr = head.getBoundingClientRect();
    if (hr.height && hr.top >= r.top - 1 && hr.bottom <= r.bottom) T = Math.max(T, hr.bottom - 4);
  }
  free = { x: L - r.left, y: T - r.top, w: Math.max(80, Rt - L), h: Math.max(80, B - T) };
}
function resize() {
  measure();
  const cap = small ? 1.5 : 1.75;
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality < 1 ? 1 : cap));
  R.setSize(W, H, false);
  const ms = small || quality < 1 ? 1024 : 2048;
  if (ksh.mapSize.x !== ms) { ksh.mapSize.set(ms, ms); if (ksh.map) { ksh.map.dispose(); ksh.map = null; } shadowDirty = true; }
  camera.aspect = W / H; camera.fov = small ? 34 : 30;
  const dx = free.x + free.w / 2 - W / 2, dy = free.y + free.h / 2 - H / 2;
  camera.setViewOffset(W, H, -dx, -dy, W, H);
  camera.updateProjectionMatrix();
}
function fitDist(M) {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const th = t * (free.h / H), tw = t * (free.w / H);
  const f = small && M.fitS ? M.fitS : M.fit;   /* на телефоне у люстры в кадр входит и потолочная чаша */
  return Math.max(M.cam.d * (small ? 0.92 : 1), (f[0] / 2) / tw * 1.1 + 0.4, (f[1] / 2) / th * 1.08);
}
const sph = new THREE.Spherical(), off = new THREE.Vector3(), tv3 = new THREE.Vector3();
function camState() { off.copy(camera.position).sub(controls.target); sph.setFromVector3(off); return { t: controls.target.clone(), d: sph.radius, phi: sph.phi, th: sph.theta }; }
function setCam(t, dd, phi, th) {
  controls.target.copy(t); sph.set(dd, phi, th); off.setFromSpherical(sph);
  camera.position.copy(t).add(off); camera.lookAt(t);
}
function limits(M, on) {
  const c = M.cam;
  controls.minDistance = on ? c.dMin : 0.1; controls.maxDistance = on ? Math.max(c.dMax, fitDist(M) * 1.35) : 100;
  controls.minPolarAngle = on ? c.phi0 : 0; controls.maxPolarAngle = on ? c.phi1 : Math.PI;
  controls.minAzimuthAngle = on && c.th0 !== undefined ? c.th0 : -Infinity;
  controls.maxAzimuthAngle = on && c.th1 !== undefined ? c.th1 : Infinity;
}
let flight = null;
function home(M, instant) {
  const c = M.cam, ct = small && M.tS ? M.tS : c.t, to = { t: new THREE.Vector3(ct[0], ct[1], ct[2]), d: fitDist(M), phi: c.phi, th: c.th };
  if (instant || calm) { limits(M, true); setCam(to.t, to.d, to.phi, to.th); controls.update(); return; }
  limits(M, false);
  const from = camState();
  let dth = to.th - from.th; while (dth > Math.PI) dth -= Math.PI * 2; while (dth < -Math.PI) dth += Math.PI * 2;
  flight = { from, to, dth, t0: performance.now(), dur: 1150, M };
}
function fly(now) {
  const f = flight, k = clamp((now - f.t0) / f.dur), e = ease(k);
  tv3.lerpVectors(f.from.t, f.to.t, e);
  setCam(tv3, lerp(f.from.d, f.to.d, e), lerp(f.from.phi, f.to.phi, e), f.from.th + f.dth * e);
  if (k >= 1) { flight = null; limits(f.M, true); }
}

/* ================= кадр ================= */
let M = null, raf = 0, last = 0, inFrame = false, shadowDirty = true, live = true, quality = 1;
let spin = !calm, lastUser = -1e9, dragging = false, swayT = 0;
const perf = { n: 0, sum: 0, done: false };
function invalidate() { if (!raf && !inFrame && live) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = 0; inFrame = true;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
  let busy = false;
  if (flight) { fly(now); busy = true; }
  else if (spin && M && !dragging && now - lastUser > 14000) {
    /* сам медленно поворачивается, пока человек не взялся */
    const s = camState();
    swayT += dt;
    /* у стены качаемся влево-вправо, отдельную вещь обходим по кругу */
    if (M.wall) s.th += 0.42 * (Math.sin(swayT * 0.32) - Math.sin((swayT - dt) * 0.32));
    else s.th += dt * 0.16;
    setCam(s.t, s.d, s.phi, s.th);
    busy = true;
  }
  if (controls.update()) busy = true;
  if (M) {
    if (step(M, dt)) { busy = true; shadowDirty = true; }
    if (M.update && M.update(dt, now / 1000)) busy = true;
  }
  if (shadowDirty) { R.shadowMap.needsUpdate = true; shadowDirty = false; }
  R.render(scene, camera);
  if (M) place();
  if (busy && !perf.done) watch(dt);
  inFrame = false;
  if (busy && live) raf = requestAnimationFrame(frame); else last = 0;
}
/* слабое устройство: снижаем чёткость, а не красоту */
function watch(dt) {
  if (dt > 0.2) return;
  perf.n++; perf.sum += dt;
  if (perf.n >= 50) {
    const avg = perf.sum / perf.n;
    if (avg > 1 / 38 && quality === 1 && (window.devicePixelRatio || 1) > 1) { quality = 0.75; resize(); }
    perf.done = true;
  }
}
controls.addEventListener("change", invalidate);
controls.addEventListener("start", () => { dragging = true; lastUser = performance.now(); flight = null; touched(); });
controls.addEventListener("end", () => { dragging = false; lastUser = performance.now(); if (M) limits(M, true); });

/* ================= точки-подсказки на модели ================= */
const v3 = new THREE.Vector3();
function hotspots() {
  hsBox.textContent = "";
  M.hs.forEach((h) => {
    const b = d.createElement("button");
    b.type = "button"; b.className = "hs off"; b.innerHTML = "<i></i><span></span>";
    b.addEventListener("click", () => toggle(h.m));
    h.el = b; h.vis = false; hsBox.appendChild(b);
  });
  labels();
}
function labels() {
  if (!M) return;
  M.hs.forEach((h) => {
    const s = h.m.say[h.m.to ? 1 : 0];
    h.el.setAttribute("aria-label", s); h.el.lastChild.textContent = s; h.el.classList.toggle("on", !!h.m.to);
  });
}
function place() {
  for (const h of M.hs) {
    v3.copy(h.p); (h.obj || h.m.obj).localToWorld(v3); v3.project(camera);
    const x = ((v3.x + 1) / 2) * W, y = ((1 - v3.y) / 2) * H;
    const vis = (!h.when || h.when()) && v3.z < 1 && x > free.x + 10 && x < free.x + free.w - 10 && y > free.y + 10 && y < free.y + free.h - 10;
    h.x = x; h.y = y;
    h.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
    if (vis !== h.vis) { h.vis = vis; h.el.classList.toggle("off", !vis); }
  }
}

/* ================= нажатие на модель ================= */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function shown(o) { while (o && o !== M.group) { if (!o.visible) return false; o = o.parent; } return !!o; }
function hit(e) {
  if (!M) return null;
  const r = cv.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObject(M.group, true);
  for (const h of hits) {
    if (!shown(h.object) || h.object.isPoints || h.object.isSprite) continue;
    if (h.object.material && h.object.material.blending === THREE.AdditiveBlending) continue;
    return h.object.userData.mv || null;
  }
  return null;
}
/* на телефоне точки пропускают палец к модели (крутить можно, даже начав с точки),
   а короткое нажатие рядом с точкой срабатывает как нажатие на неё */
function nearHs(e) {
  if (!M || e.pointerType === "mouse") return null;
  const r = view.getBoundingClientRect(); let best = null, bd = 30;
  for (const h of M.hs) {
    if (!h.vis) continue;
    const dd = Math.hypot(e.clientX - r.left - h.x, e.clientY - r.top - h.y);
    if (dd < bd) { bd = dd; best = h.m; }
  }
  return best;
}
function toggle(m) {
  m.to = m.to ? 0 : 1;
  lastUser = performance.now(); touched();
  labels(); chipsState(); invalidate();
}
let down = null;
cv.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; tip.hidden = true; });
cv.addEventListener("pointerup", (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), long = performance.now() - down.t;
  down = null;
  if (moved > (e.pointerType === "touch" ? 14 : 7) || long > 650) return;
  const m = nearHs(e) || hit(e);
  if (m) toggle(m);
});
let hov = null, hovRaf = 0;
cv.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || e.buttons) { tip.hidden = true; return; }
  hov = e; if (!hovRaf) hovRaf = requestAnimationFrame(hover);
});
cv.addEventListener("pointerleave", () => { tip.hidden = true; cv.style.cursor = ""; });
function hover() {
  hovRaf = 0;
  const m = hit(hov), r = view.getBoundingClientRect();
  cv.style.cursor = m ? "pointer" : "";
  if (!m) { tip.hidden = true; return; }
  tip.textContent = m.say[m.to ? 1 : 0]; tip.hidden = false;
  tip.style.transform = "translate(" + (hov.clientX - r.left + 16) + "px," + (hov.clientY - r.top + 18) + "px)";
}
let wasTouched = false;
function touched() { if (wasTouched) return; wasTouched = true; if (hint) hint.classList.add("gone"); }

/* ================= панель: название, цвета, цена ================= */
function chipHTML(k) {
  const L = {
    open: ['<svg aria-hidden="true"><use href="#i-door"/></svg>', "Открыть всё"],
    light: ['<svg aria-hidden="true"><use href="#i-spark"/></svg>', M.def.id === "svet" ? "Свет" : "Подсветка"],
    tv: ['<svg aria-hidden="true"><use href="#i-tv"/></svg>', "Телевизор"],
    table: ['<svg aria-hidden="true"><use href="#i-ruler"/></svg>', "Разложить стол"],
  }[k];
  return '<button class="sr-chip" type="button" data-chip="' + k + '" aria-pressed="false">' + L[0] + "<span>" + L[1] + "</span></button>";
}
function chipsState() {
  if (!M) return;
  dock.querySelectorAll("[data-chip]").forEach((b) => {
    const k = b.dataset.chip; let on = false;
    if (k === "open") { const ms = M.movers.filter((m) => m.all); on = ms.length && ms.every((m) => m.to === 1); b.lastChild.textContent = on ? "Закрыть всё" : "Открыть всё"; }
    if (k === "light") on = !!(M.lit && M.lit.to);
    if (k === "tv") on = !!(M.tv && M.tv.to);
    if (k === "table") { on = !!(M.table && M.table.to); b.lastChild.textContent = on ? "Сложить стол" : "Разложить стол"; }
    b.setAttribute("aria-pressed", on);
  });
}
function optHTML(o) {
  const f = o.items.find((x) => x.k === o.cur);
  const txt = o.items[0].txt;
  return '<div class="sr-o" role="group" aria-label="' + esc(o.t) + '"><p class="sr-ol">' + esc(o.t) + "<b>" + esc(f.t) + '</b></p><div class="sr-sw' + (txt ? " txt" : "") + '">' +
    o.items.map((x) => '<button type="button" data-o="' + o.id + '" data-k="' + x.k + '" aria-pressed="' + (x.k === o.cur) + '"' +
      (txt ? ">" + esc(x.t) : ' aria-label="' + esc(x.t) + '" title="' + esc(x.t) + '" style="--sw:' + x.sw + '">') + "</button>").join("") + "</div></div>";
}
function choices() {
  return M.opts.filter((o) => o.id !== "v").map((o) => o.t.toLowerCase() + ": " + o.items.find((x) => x.k === o.cur).t.toLowerCase()).join(", ");
}
function itemName() {
  if (M.def.id === "svet") { const f = M.opts[0].items.find((x) => x.k === M.opts[0].cur); return "Люстра «" + f.t + "»"; }
  return M.def.plain;
}
function paintPanel() {
  const D = M.def;
  head.innerHTML = '<p class="sr-k"><i>' + D.n + "</i> / 0" + MODELS.length + " · " + esc(D.kick) + "</p><h2>" + D.name + "</h2>" +
    (D.dims ? '<p class="sr-dim"><span>' + D.dims.map(fmt).join("</span>×<span>") + "</span> мм" + (D.dimsNote ? "<small>" + esc(D.dimsNote) + "</small>" : "") + "</p>" : "") +
    '<p class="sr-tx">' + esc(D.text) + "</p>";
  dock.innerHTML = '<div class="sr-opts">' + M.opts.map(optHTML).join('<i class="sr-sep" aria-hidden="true"></i>') + "</div>" +
    '<div class="sr-acts">' + M.chips.map(chipHTML).join("") + "</div>" +
    '<div class="sr-tools"><button class="sr-t" type="button" data-tool="spin" aria-pressed="' + spin + '" aria-label="Медленно вращать" title="Медленно вращать"><svg aria-hidden="true"><use href="#i-walk"/></svg></button>' +
    '<button class="sr-t" type="button" data-tool="home" aria-label="Вернуть вид" title="Вернуть вид"><svg aria-hidden="true"><use href="#i-cube"/></svg></button>' +
    (d.fullscreenEnabled ? '<button class="sr-t" type="button" data-tool="full" aria-label="Во весь экран" title="Во весь экран"><svg aria-hidden="true"><use href="#i-full"/></svg></button>' : "") + "</div>";
  buy.innerHTML = '<p class="sr-price" id="sr-price"></p><div class="btns"><button class="btn red" type="button" data-buy="ask"><svg aria-hidden="true"><use href="#i-wa"/></svg><span>' + esc(D.want) + "</span></button>" +
    '<button class="btn line" type="button" data-buy="cart"><svg aria-hidden="true"><use href="#i-bag"/></svg><span>В корзину</span></button></div>' +
    '<a class="sr-photo" href="catalog.html#p-' + D.photo + '">Фото в каталоге</a>';
  word.textContent = D.word;
  if (hint) hint.innerHTML = "<i></i>" + (coarse ? "Крутите пальцем · " : "Тяните, чтобы повернуть · ") + esc(D.tip);
  price(); chipsState();
}
function price() {
  const el = $("sr-price"); if (!el) return;
  const p = M.price();
  el.innerHTML = p.p && PRICES ? "<b>" + (p.ap ? "от " : "") + fmt(p.p) + " ₽</b><small>" + esc(p.sub) + "</small>" : "<b>Цена по запросу</b><small>" + esc(p.sub) + "</small>";
  const ph = buy.querySelector(".sr-photo");
  if (ph && M.def.id === "svet") ph.href = "catalog.html#p-" + M.opts[0].items.find((x) => x.k === M.opts[0].cur).id;
}
function setOpt(id, k) {
  const o = M.opts.find((x) => x.id === id); if (!o) return;
  const f = o.items.find((x) => x.k === k); if (!f) return;
  o.cur = k; M.sel[id] = k; o.apply(f);
  dock.querySelectorAll('[data-o="' + id + '"]').forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === k));
  const lab = dock.querySelector('[data-o="' + id + '"]').closest(".sr-o").querySelector(".sr-ol b"); if (lab) lab.textContent = f.t;
  price(); shadowDirty = true; lastUser = performance.now(); invalidate();
}
dock.addEventListener("click", (e) => {
  const o = e.target.closest("[data-o]"); if (o) { setOpt(o.dataset.o, o.dataset.k); return; }
  const c = e.target.closest("[data-chip]");
  if (c && M) {
    const k = c.dataset.chip;
    if (k === "open") { const ms = M.movers.filter((m) => m.all), allOpen = ms.every((m) => m.to === 1); ms.forEach((m) => { m.to = allOpen ? 0 : 1; }); }
    if (k === "light" && M.lit) M.lit.to = M.lit.to ? 0 : 1;
    if (k === "tv" && M.tv) M.tv.to = M.tv.to ? 0 : 1;
    if (k === "table" && M.table) M.table.to = M.table.to ? 0 : 1;
    lastUser = performance.now(); touched(); labels(); chipsState(); invalidate();
    return;
  }
  const t = e.target.closest("[data-tool]");
  if (t) {
    const k = t.dataset.tool;
    if (k === "spin") { spin = !spin; t.setAttribute("aria-pressed", spin); lastUser = -1e9; swayT = 0; invalidate(); }
    if (k === "home" && M) { home(M); invalidate(); }
    if (k === "full") { if (d.fullscreenElement) d.exitFullscreen(); else root.requestFullscreen().catch(() => {}); }
  }
});
buy.addEventListener("click", (e) => {
  const b = e.target.closest("[data-buy]"); if (!b || !M) return;
  const A = window.AzizApp, name = itemName(), ch = choices(), p = M.price();
  if (b.dataset.buy === "ask") {
    if (A) {
      /* ссылка на этот товар в каталоге: по ней WhatsApp покажет менеджеру фото */
      const ph = buy.querySelector(".sr-photo"), pid = ph ? (ph.getAttribute("href").split("#p-")[1] || "") : "", lk = A.share ? A.share(pid) : "";
      A.request("Понравилось в 3D-шоуруме на сайте: " + name + (ch ? " (" + ch + ")" : "") + "." + (lk ? "\nФото: " + lk : "") + "\nПодскажите цену и сроки.",
        { img: M.def.id === "svet" && pid ? "img/k-" + pid + "-480.webp" : M.def.img });
    }
    return;
  }
  const keyStr = "3d-" + M.def.id + "-" + M.opts.map((o) => o.cur).join("-");
  const img = M.def.id === "svet" ? "img/" + M.opts[0].items.find((x) => x.k === M.opts[0].cur).id + "-1-480.webp" : M.def.img;
  if (window.AzizCart) window.AzizCart.add({ k: keyStr, t: name, p: PRICES ? p.p : 0, ap: !!p.ap, img, note: ch ? "из 3D-шоурума: " + ch : "из 3D-шоурума" }, b);
});

/* ================= выбор модели ================= */
const built = {};
list.innerHTML = MODELS.map((m) => '<button type="button" data-m="' + m.id + '" aria-pressed="false"><i>' + m.n + "</i><span>" + m.short + "</span></button>").join("");
list.addEventListener("click", (e) => { const b = e.target.closest("[data-m]"); if (b) select(b.dataset.m); });
list.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const i = MODELS.findIndex((m) => M && m.id === M.def.id), n = MODELS.length, j = (i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + n) % n;
  e.preventDefault(); select(MODELS[j].id); list.querySelector('[data-m="' + MODELS[j].id + '"]').focus();
});
let busySel = false;
function select(id, first) {
  if (busySel || (M && M.def.id === id)) return;
  const D = MODELS.find((m) => m.id === id) || MODELS[0];
  busySel = true;
  list.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.m === D.id));
  root.classList.add("swap");
  const go = () => {
    try {
      if (!built[D.id]) {
        seed = 11 + +D.n * 7;
        const m = D.build(D);
        m.opts.forEach((o) => { m.sel[o.id] = o.cur; o.apply(o.items.find((x) => x.k === o.cur)); });
        if (m.pose) m.pose();
        built[D.id] = m;
      }
      if (M) { stage.remove(M.group); if (M.hide) M.hide(); }
      M = built[D.id]; stage.add(M.group);
      if (M.show) M.show();
      fitPodium(M.R);
      paintPanel(); measure(); resize(); hotspots();
      home(M, first);
      shadowDirty = true; swayT = 0;
      if (location.hash.slice(1) !== D.id) history.replaceState(null, "", "#" + D.id);
    } finally {
      busySel = false;
      loader.classList.remove("on");
      requestAnimationFrame(() => root.classList.remove("swap"));
      invalidate();
    }
  };
  if (!built[D.id]) { loader.classList.add("on"); requestAnimationFrame(() => requestAnimationFrame(go)); }
  else setTimeout(go, first ? 0 : 170);
}

/* ================= жизнь страницы ================= */
/* размер поменялся: пока человек не крутил, заново вписываем модель; иначе только границы */
new ResizeObserver(() => {
  if (!M) return;
  resize();
  if (!flight) { if (!wasTouched) home(M, true); else limits(M, true); }
  invalidate();
}).observe(view);
d.addEventListener("fullscreenchange", () => { root.classList.toggle("fs", !!d.fullscreenElement); });
new IntersectionObserver((es) => { live = es[0].isIntersecting && !d.hidden; if (live) invalidate(); }, { threshold: 0.02 }).observe(view);
d.addEventListener("visibilitychange", () => { if (d.hidden) live = false; else { live = true; invalidate(); } });
addEventListener("hashchange", () => { const id = location.hash.slice(1); if (MODELS.some((m) => m.id === id)) select(id); });
const startId = location.hash.slice(1);
root.classList.add("ready");
select(MODELS.some((m) => m.id === startId) ? startId : MODELS[0].id, true);
