/* 3D на главной: при прокрутке кухня собирается из чертежа.
   Чертёж на полу → каркас → фасады → столешница → люстра и свет.
   Three.js лежит в js/vendor, сборка не нужна. Размеры в метрах.
   Шаги и тексты: в index.html, блок <section class="k3">. */
import * as THREE from "./vendor/three.module.min.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - t, 3);
const eBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const lerp = (a, b, t) => a + (b - a) * t;

/* границы шагов (доля прокрутки секции): чертёж, каркас, фасады, столешница, свет, готово */
const STEPS = [0, 0.2, 0.4, 0.58, 0.74, 0.9, 1];

/* камера: [прокрутка, поворот вокруг, наклон от вертикали, расстояние, цель x, y, z] */
const CAM = [
  [0.00, 0.0, 0.02, 7.0, 0.0, 0.0, 0.95],
  [0.15, -0.05, 0.12, 6.8, 0.0, 0.0, 0.9],
  [0.33, -0.55, 0.92, 7.6, 0.0, 0.8, 0.6],
  [0.50, -0.72, 1.10, 7.2, 0.0, 1.0, 0.5],
  [0.66, -0.42, 1.16, 6.9, 0.1, 1.0, 0.6],
  [0.82, 0.10, 1.22, 6.7, 0.2, 1.15, 0.8],
  [1.00, 0.34, 1.19, 6.4, 0.25, 1.15, 0.8],
];

function main() {
  const sec = document.getElementById("k3");
  const cv = document.getElementById("k3-c");
  if (!sec || !cv) return;
  const pin = sec.querySelector(".k3-pin");
  const lis = Array.prototype.slice.call(sec.querySelectorAll(".k3-steps > li"));
  const bars = Array.prototype.slice.call(sec.querySelectorAll(".k3-bar i"));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return; }
  if (!renderer.getContext()) return;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);

  /* ---------- текстуры, рисуются на лету ---------- */
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }

  function woodCanvas() {
    const [c, g] = canvas(512, 1024);
    g.fillStyle = "#583622"; g.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 16; i++) {
      const x = rnd() * 512, w = 20 + rnd() * 90, dark = rnd() < 0.55;
      const col = dark ? "rgba(30,16,8," : "rgba(132,92,60,", a = 0.08 + rnd() * 0.16;
      const gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, col + "0)"); gr.addColorStop(0.5, col + a + ")"); gr.addColorStop(1, col + "0)");
      g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
    }
    for (let i = 0; i < 460; i++) {
      const x = rnd() * 512, dark = rnd() < 0.72;
      g.strokeStyle = dark ? "rgba(34,17,7," + (0.05 + rnd() * 0.22) + ")" : "rgba(170,124,86," + (0.04 + rnd() * 0.1) + ")";
      g.lineWidth = 0.5 + rnd() * 1.8;
      const f = 0.002 + rnd() * 0.006, a = 2 + rnd() * 9, ph = rnd() * 6;
      g.beginPath();
      for (let y = -16; y <= 1040; y += 16) {
        const xx = x + Math.sin(y * f + ph) * a + Math.sin(y * f * 3.1 + ph) * a * 0.25;
        if (y < 0) g.moveTo(xx, y); else g.lineTo(xx, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 4; i++) {           /* «арки» рисунка ореха */
      const cx = rnd() * 512, cy = 200 + rnd() * 700;
      for (let k = 0; k < 8; k++) {
        g.strokeStyle = "rgba(40,20,10," + (0.05 + rnd() * 0.08) + ")"; g.lineWidth = 1 + rnd() * 1.4;
        g.beginPath(); g.ellipse(cx, cy, 8 + k * 8, 90 + k * 34, 0, Math.PI, Math.PI * 2); g.stroke();
      }
    }
    return c;
  }
  function marbleCanvas() {
    const [c, g] = canvas(1024, 512);
    g.fillStyle = "#f3f0ea"; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 1024, y = rnd() * 512, r = 40 + rnd() * 160;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(205,198,188," + (0.06 + rnd() * 0.1) + ")"); gr.addColorStop(1, "rgba(205,198,188,0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function vein(col, w, blur, len) {
      let x = rnd() * 1024, y = rnd() * 512, ang = rnd() * Math.PI * 2;
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < len; i++) { ang += (rnd() - 0.5) * 0.55; x += Math.cos(ang) * 9; y += Math.sin(ang) * 6; g.lineTo(x, y); }
      g.strokeStyle = col; g.lineWidth = w; g.shadowColor = col; g.shadowBlur = blur; g.stroke();
    }
    for (let i = 0; i < 7; i++) vein("rgba(118,112,106," + (0.25 + rnd() * 0.3) + ")", 0.7 + rnd() * 2, 7, 70 + rnd() * 90);
    for (let i = 0; i < 4; i++) vein("rgba(176,142,92," + (0.25 + rnd() * 0.25) + ")", 0.6 + rnd() * 1.2, 4, 50 + rnd() * 60);
    for (let i = 0; i < 14; i++) vein("rgba(140,134,128," + (0.1 + rnd() * 0.15) + ")", 0.4, 2, 20 + rnd() * 40);
    g.shadowBlur = 0;
    return c;
  }
  function glowCanvas() {
    const [c, g] = canvas(128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.45)");
    gr.addColorStop(0.6, "rgba(255,255,255,.08)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return c;
  }
  function starCanvas() {
    const [c, g] = canvas(64, 64);
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "rgba(255,255,255,.9)";
    g.fillRect(31, 2, 2, 60); g.fillRect(2, 31, 60, 2);
    return c;
  }
  function tex(c, srgb) {
    const t = new THREE.CanvasTexture(c);
    if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const woodT = tex(woodCanvas()), marbleT = tex(marbleCanvas()), glowT = tex(glowCanvas()), starT = tex(starCanvas());

  /* ---------- материалы ---------- */
  const M = {
    carc: new THREE.MeshStandardMaterial({ color: 0xe0d6c6, roughness: 0.78 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xe4d9c7, roughness: 0.42 }),
    plinth: new THREE.MeshStandardMaterial({ color: 0x2a2521, roughness: 0.6 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd4ad66, metalness: 1, roughness: 0.28 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0d0d11, metalness: 0.3, roughness: 0.12 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x55565a, metalness: 0.9, roughness: 0.35 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.95 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xdfe9ea, roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false }),
    crystal: new THREE.MeshStandardMaterial({ color: 0xf3f6ff, roughness: 0.06, metalness: 1, flatShading: true, envMap: scene.environment, envMapIntensity: 2.6, emissive: 0xffd29a, emissiveIntensity: 0 }),
    led: new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }),
    vitrine: new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.6, emissive: 0xffc27a, emissiveIntensity: 0 }),
  };
  function walnut(rx, ry, sideways) {
    const t = woodT.clone();
    t.repeat.set(rx || 1, ry || 1);
    if (sideways) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.52 });
  }
  function marble(rx, ry) {
    const t = marbleT.clone(); t.repeat.set(rx || 1, ry || 1); t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.12, envMapIntensity: 1.2 });
  }

  /* ---------- детали и их появление ---------- */
  const K = new THREE.Group(); scene.add(K);
  const parts = [];
  function part(o, t0, d, f) {
    f = f || {};
    o.userData.k = { t0: t0, d: d, x: o.position.x, y: o.position.y, z: o.position.z, ry0: o.rotation.y,
      dx: f.dx || 0, dy: f.dy || 0, dz: f.dz || 0, ry: f.ry || 0, sy: f.sy, s: f.s, e: f.e || eOut };
    parts.push(o); (f.to || K).add(o); return o;
  }
  function animParts(P) {
    for (let i = 0; i < parts.length; i++) {
      const o = parts[i], q = o.userData.k, k = clamp((P - q.t0) / q.d);
      o.visible = k > 0;
      if (!o.visible) continue;
      const e = q.e(k), r = 1 - e;
      o.position.set(q.x + q.dx * r, q.y + q.dy * r, q.z + q.dz * r);
      o.rotation.y = q.ry0 + q.ry * r;
      if (q.sy !== undefined) o.scale.y = Math.max(1e-3, lerp(q.sy, 1, e));
      if (q.s !== undefined) o.scale.setScalar(Math.max(1e-3, lerp(q.s, 1, e)));
    }
  }
  /* коробка с началом координат внизу: растёт из пола */
  function box(w, h, d, mat, r) {
    r = r === undefined ? 0.006 : r;
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)) : new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function at(o, x, y, z) { o.position.set(x, y, z); return o; }

  /* размеры */
  const WALL = -0.3, DL = 0.56, PL = 0.1, HL = 0.76, TOP = PL + HL, CT = 0.04;
  const UY = 1.46, UH = 0.8, DU = 0.34, FT = 0.018, GAP = 0.004;
  const MODS = [[-1.0, 0.6, "drawers"], [-0.4, 0.6, "sink"], [0.2, 0.8, "oven"], [1.0, 0.6, "drawers"]];
  const TALL = [-1.6, 0.6];
  const ISL = { x: 0.3, z: 1.4, w: 1.8, d: 0.9 };

  /* шаг 2: каркас */
  let n = 0;
  MODS.forEach(function (m) {
    const cx = m[0] + m[1] / 2;
    part(at(box(m[1] - GAP, HL, DL, M.carc), cx, PL, WALL + DL / 2), 0.2 + n * 0.022, 0.07, { sy: 0 });
    part(at(box(m[1], PL, DL - 0.06, M.plinth, 0), cx, 0, WALL + DL / 2 - 0.03), 0.2 + n * 0.022, 0.05, { sy: 0 });
    n++;
  });
  part(at(box(TALL[1] - GAP, 2.2 - PL, DL, M.carc), TALL[0] + TALL[1] / 2, PL, WALL + DL / 2), 0.21, 0.09, { sy: 0 });
  part(at(box(TALL[1], PL, DL - 0.06, M.plinth, 0), TALL[0] + TALL[1] / 2, 0, WALL + DL / 2 - 0.03), 0.21, 0.05, { sy: 0 });
  part(at(box(ISL.w - 0.1, TOP, ISL.d - 0.06, M.carc), ISL.x, 0, ISL.z), 0.27, 0.08, { sy: 0 });
  n = 0;
  MODS.forEach(function (m) {
    const cx = m[0] + m[1] / 2;
    let u;
    if (m[2] === "drawers" && m[0] > 0) {   /* витрина: пустой короб, внутри светится задняя стенка */
      const w = m[1] - GAP, s = 0.016;
      u = new THREE.Group();
      u.add(at(box(w, UH, s, M.vitrine, 0.002), 0, 0, -DU / 2 + s / 2),
        at(box(s, UH, DU, M.carc, 0.002), -w / 2 + s / 2, 0, 0), at(box(s, UH, DU, M.carc, 0.002), w / 2 - s / 2, 0, 0),
        at(box(w, s, DU, M.carc, 0.002), 0, 0, 0), at(box(w, s, DU, M.carc, 0.002), 0, UH - s, 0));
      u.position.set(cx, UY, WALL + DU / 2);
    } else {
      u = at(box(m[1] - GAP, UH, DU, M.carc), cx, UY, WALL + DU / 2);
    }
    part(u, 0.3 + n * 0.025, 0.08, { dy: 1.6 });
    n++;
  });

  /* шаг 3: фасады и ручки */
  const fz = WALL + DL + FT / 2, uz = WALL + DU + FT / 2;
  function front(x, y, w, h, mat, t0, z) {
    return part(at(box(w, h, FT, mat, 0.004), x, y, z === undefined ? fz : z), t0, 0.07, { dz: 0.7, ry: 0.25 });
  }
  function handle(x, y, len, vertical, t0, z) {
    const h = vertical ? box(0.012, len, 0.016, M.brass, 0.005) : box(len, 0.012, 0.016, M.brass, 0.005);
    return part(at(h, x, y, (z === undefined ? fz : z) + FT / 2 + 0.008), t0, 0.05, { s: 0, e: eBack });
  }
  n = 0;
  MODS.forEach(function (m) {
    const x0 = m[0], w = m[1], cx = x0 + w / 2, t = 0.41 + n * 0.022, wm = walnut(w / 0.6, 0.5);
    if (m[2] === "drawers") {
      const hs = [0.2, 0.27, 0.27]; let y = PL + GAP;
      hs.forEach(function (h, j) {
        const hh = h - GAP;
        front(cx, y, w - GAP * 2, hh, wm, t + j * 0.012);
        handle(cx, y + hh - 0.045, w * 0.5, false, 0.52 + n * 0.008 + j * 0.006);
        y += h;
      });
    } else if (m[2] === "sink") {
      [-1, 1].forEach(function (s, j) {
        const dw = w / 2 - GAP * 1.5;
        front(cx + s * (dw / 2 + GAP / 2), PL + GAP, dw, HL - GAP * 2, wm, t + j * 0.012);
        handle(cx + s * GAP * 4, PL + HL - 0.2, 0.22, true, 0.53 + j * 0.006);
      });
    } else {
      front(cx, PL + HL - 0.13, w - GAP * 2, 0.13 - GAP, wm, t);
      handle(cx, PL + HL - 0.06, w * 0.5, false, 0.53);
      const ov = front(cx, PL + 0.16, w - GAP * 2, 0.47, M.black, t + 0.01);
      ov.castShadow = false;
      handle(cx, PL + 0.56, w * 0.6, false, 0.54, fz + 0.002);
      front(cx, PL + GAP, w - GAP * 2, 0.16 - GAP * 2, wm, t + 0.02);
    }
    n++;
  });
  /* верхние фасады: светлые, без ручек; последний — витрина со стеклом */
  n = 0;
  MODS.forEach(function (m) {
    const w = m[1], cx = m[0] + w / 2, t = 0.45 + n * 0.022;
    if (m[2] === "drawers" && m[0] > 0) {
      const fr = new THREE.Group();
      const fw = w - GAP * 2, fh = UH - GAP * 2, b = 0.045;
      fr.add(at(box(fw, b, FT, M.cream, 0.003), 0, fh - b, 0), at(box(fw, b, FT, M.cream, 0.003), 0, 0, 0),
        at(box(b, fh, FT, M.cream, 0.003), -fw / 2 + b / 2, 0, 0), at(box(b, fh, FT, M.cream, 0.003), fw / 2 - b / 2, 0, 0));
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(fw - b * 2, fh - b * 2), M.glass);
      gl.position.set(0, fh / 2, 0); fr.add(gl);
      fr.position.set(cx, UY + GAP, uz);
      part(fr, t, 0.08, { dz: 0.7, ry: 0.25 });
      [0.27, 0.53].forEach(function (sy) {        /* полки и посуда внутри */
        part(at(box(w - 0.04, 0.012, DU - 0.04, M.glass, 0), cx, UY + sy, WALL + DU / 2), 0.36, 0.05, { s: 0 });
      });
      for (let i = 0; i < 4; i++) {
        const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 32), M.cream);
        pl.rotation.x = Math.PI / 2 - 0.25; pl.castShadow = true;
        part(at(pl, cx - 0.18 + i * 0.12, UY + 0.37, WALL + 0.1), 0.38 + i * 0.01, 0.05, { s: 0, e: eBack });
      }
      for (let i = 0; i < 3; i++) {
        const gs = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.12, 24, 1, true), M.glass);
        part(at(gs, cx - 0.12 + i * 0.12, UY + 0.6, WALL + 0.16), 0.39 + i * 0.01, 0.05, { s: 0, e: eBack });
      }
    } else {
      front(cx, UY + GAP, w - GAP * 2, UH - GAP * 2, M.cream, t, uz);
    }
    n++;
  });
  /* высокий шкаф: две дверцы под орех */
  const tw = walnut(1, 1.2), tcx = TALL[0] + TALL[1] / 2;
  front(tcx, PL + GAP, TALL[1] - GAP * 2, 1.36 - GAP, tw, 0.42);
  front(tcx, PL + 1.36 + GAP, TALL[1] - GAP * 2, 2.2 - PL - 1.36 - GAP * 2, tw, 0.43);
  handle(TALL[0] + TALL[1] - 0.06, PL + 0.75, 0.42, true, 0.53);
  handle(TALL[0] + TALL[1] - 0.06, PL + 1.45, 0.3, true, 0.54);
  /* остров: обшивка под орех */
  const iw = walnut(3, 0.6, true);
  part(at(box(ISL.w - 0.1, TOP - 0.02, FT, iw, 0.004), ISL.x, 0.01, ISL.z + ISL.d / 2 - 0.03 + FT / 2), 0.46, 0.08, { dz: 0.8 });
  part(at(box(ISL.w - 0.1, TOP - 0.02, FT, iw, 0.004), ISL.x, 0.01, ISL.z - ISL.d / 2 + 0.03 - FT / 2), 0.47, 0.08, { dz: -0.8 });

  /* шаг 4: столешница, фартук, мойка, варочная, стулья */
  const runX0 = MODS[0][0], runX1 = 1.6, runW = runX1 - runX0;
  part(at(box(runW + 0.01, CT, DL + 0.05, marble(2.2, 0.6), 0.008), runX0 + runW / 2, TOP, WALL + (DL + 0.05) / 2), 0.59, 0.07, { dy: 0.9 });
  part(at(box(runW, UY - TOP - CT, 0.012, marble(2, 0.5), 0.003), runX0 + runW / 2, TOP + CT, WALL + 0.006), 0.63, 0.07, { sy: 0 });
  part(at(box(ISL.w + 0.06, CT, ISL.d + 0.06, marble(1.6, 0.9), 0.008), ISL.x, TOP, ISL.z), 0.62, 0.07, { dy: 1.1 });
  [-1, 1].forEach(function (s, j) {        /* «водопад»: камень спускается до пола */
    part(at(box(CT, TOP, ISL.d + 0.06, marble(0.8, 0.5), 0.006), ISL.x + s * (ISL.w / 2 + 0.03 - CT / 2), 0, ISL.z), 0.65 + j * 0.01, 0.06, { sy: 0 });
  });
  const sink = at(box(0.48, 0.004, 0.38, M.steel, 0), -0.1, TOP + CT, WALL + 0.3);
  sink.castShadow = false;
  part(sink, 0.67, 0.04, { s: 0 });
  const tap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.26, 0), new THREE.Vector3(0, 0.33, 0.06), new THREE.Vector3(0, 0.3, 0.17), new THREE.Vector3(0, 0.24, 0.19)
  ]), 32, 0.011, 10), M.brass);
  tap.castShadow = true;
  part(at(tap, -0.1, TOP + CT, WALL + 0.07), 0.68, 0.05, { s: 0, e: eBack });
  const hob = at(box(0.6, 0.006, 0.5, M.black, 0.002), 0.6, TOP + CT, WALL + 0.29);
  part(hob, 0.68, 0.04, { s: 0 });
  function stool(x, t) {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.07, 40), M.fabric);
    seat.position.y = 0.66; seat.castShadow = true; g.add(seat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.008, 8, 40), M.black);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.26; g.add(rim);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.64, 8), M.black);
      leg.position.set(Math.cos(a) * 0.15, 0.32, Math.sin(a) * 0.15); leg.rotation.set(Math.sin(a) * 0.06, 0, -Math.cos(a) * 0.06);
      leg.castShadow = true; g.add(leg);
    }
    g.position.set(x, 0, ISL.z + ISL.d / 2 + 0.33);
    part(g, t, 0.07, { dy: 1.4, ry: 0.8 });
  }
  stool(ISL.x - 0.4, 0.66); stool(ISL.x + 0.4, 0.68);

  /* шаг 5: люстра «каскад» опускается и загорается */
  const CH = new THREE.Group(), CHi = new THREE.Group();
  CH.add(CHi);
  CH.position.set(ISL.x, 2.25, ISL.z);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 5, 8), M.brass);
  stem.geometry.translate(0, 2.5, 0); CHi.add(stem);
  const rings = [[0.46, 0], [0.37, -0.13], [0.27, -0.25], [0.16, -0.36]];
  const cg = new THREE.OctahedronGeometry(0.02, 0); cg.scale(1, 3.4, 1);
  let total = 0; rings.forEach(function (r) { total += Math.round(Math.PI * 2 * r[0] / 0.026); });
  const cryst = new THREE.InstancedMesh(cg, M.crystal, total);
  const dm = new THREE.Object3D(), spark = [];
  let ci = 0;
  rings.forEach(function (r, ri) {
    const R = r[0], y = r[1];
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.006, 8, 72), M.brass);
    ring.rotation.x = Math.PI / 2; ring.position.y = y; CHi.add(ring);
    const cnt = Math.round(Math.PI * 2 * R / 0.026);
    for (let i = 0; i < cnt; i++) {
      const a = i / cnt * Math.PI * 2, drop = 0.07 + (i % 2) * 0.035 + (ri === 3 ? 0.05 : 0);
      dm.position.set(Math.cos(a) * R, y - drop, Math.sin(a) * R);
      dm.rotation.set(0, a + rnd() * 0.6, 0);
      dm.updateMatrix(); cryst.setMatrixAt(ci++, dm.matrix);
      if (i % 2 === 0) spark.push(dm.position.clone());
    }
    if (ri === 0) {
      for (let i = 0; i < 6; i++) {        /* спицы к центру */
        const a = i / 6 * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, R, 6), M.brass);
        sp.rotation.z = Math.PI / 2; sp.rotation.y = -a; sp.position.set(Math.cos(a) * R / 2, 0.03, Math.sin(a) * R / 2);
        CHi.add(sp);
      }
    }
  });
  cryst.castShadow = true; CHi.add(cryst);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), M.crystal);
  ball.position.y = -0.55; CHi.add(ball);
  const bulb = new THREE.PointLight(0xffb36b, 0, 0, 2);
  bulb.position.y = -0.2; CHi.add(bulb);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffc07a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  glow.scale.set(2.4, 2.4, 1); glow.position.y = -0.2; CHi.add(glow);
  const sg = new THREE.BufferGeometry();
  const sp = new Float32Array(spark.length * 3), sc = new Float32Array(spark.length * 3), ph = [];
  spark.forEach(function (v, i) { sp[i * 3] = v.x; sp[i * 3 + 1] = v.y - 0.04; sp[i * 3 + 2] = v.z; ph.push(rnd() * 6.28, 1.5 + rnd() * 3); });
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  sg.setAttribute("color", new THREE.BufferAttribute(sc, 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: starT, size: 0.13, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  CHi.add(sparks);
  part(CH, 0.74, 0.12, { dy: 2.8 });

  /* свет внизу шкафов и пятно света на полу */
  const ledBar = at(box(runW - 0.04, 0.006, 0.02, M.led, 0), runX0 + runW / 2, UY - 0.008, WALL + DU - 0.03);
  ledBar.castShadow = false; ledBar.receiveShadow = false; K.add(ledBar);
  const leds = [-0.4, 0.9].map(function (x) {
    const l = new THREE.PointLight(0xffc68a, 0, 1.6, 2); l.position.set(x, UY - 0.06, WALL + 0.22); scene.add(l); return l;
  });
  const vit = new THREE.PointLight(0xffc27a, 0, 1.0, 2); vit.position.set(1.3, UY + 0.4, WALL + 0.15); scene.add(vit);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: glowT, color: 0xffb46b, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(ISL.x, 0.004, ISL.z); scene.add(pool);

  /* ---------- шаг 1: чертёж на полу ---------- */
  const inkM = new THREE.MeshBasicMaterial({ color: 0x17152f, transparent: true, depthWrite: false, toneMapped: false });
  const dimM = new THREE.MeshBasicMaterial({ color: 0x17152f, transparent: true, depthWrite: false, toneMapped: false });
  const redM = new THREE.MeshBasicMaterial({ color: 0xc21f32, transparent: true, depthWrite: false, toneMapped: false });
  const strip = new THREE.PlaneGeometry(1, 1); strip.rotateX(-Math.PI / 2); strip.translate(0.5, 0, 0);
  const lines = [];
  function line(x1, z1, x2, z2, w, mat, t0, d) {
    const m = new THREE.Mesh(strip, mat);
    const L = Math.hypot(x2 - x1, z2 - z1);
    m.position.set(x1, 0.003, z1); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); m.scale.set(1e-3, 1, w);
    m.userData.l = { L: L, t0: t0, d: d }; m.renderOrder = 2; scene.add(m); lines.push(m);
  }
  function rect(x0, z0, x1, z1, w, t0, d) {
    line(x0, z0, x1, z0, w, inkM, t0, d); line(x1, z0, x1, z1, w, inkM, t0 + d * 0.5, d);
    line(x1, z1, x0, z1, w, inkM, t0 + d, d); line(x0, z1, x0, z0, w, inkM, t0 + d * 1.5, d);
  }
  const ticks = [];
  function tick(x, z, t0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.016), redM);
    m.rotation.set(-Math.PI / 2, 0, Math.PI / 4); m.position.set(x, 0.004, z); m.renderOrder = 3;
    m.userData.t0 = t0; scene.add(m); ticks.push(m);
  }
  const labels = [];
  function label(text, x, z, rot, t0) {
    const [c, g] = canvas(320, 80);
    g.font = "600 50px Onest, 'Segoe UI', Arial, sans-serif"; g.fillStyle = "#17152f"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, 160, 42);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.21), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
    m.rotation.set(-Math.PI / 2, 0, rot || 0); m.position.set(x, 0.004, z); m.renderOrder = 3;
    m.userData.t0 = t0; scene.add(m); labels.push(m);
  }
  line(-2.1, WALL - 0.02, 2.1, WALL - 0.02, 0.04, inkM, 0.02, 0.05);                 /* стена */
  rect(TALL[0], WALL, 1.6, WALL + DL + 0.04, 0.012, 0.05, 0.025);                      /* линия низа */
  [-1.0, -0.4, 0.2, 1.0].forEach(function (x, i) { line(x, WALL, x, WALL + DL + 0.04, 0.007, inkM, 0.09 + i * 0.008, 0.02); });
  rect(ISL.x - ISL.w / 2, ISL.z - ISL.d / 2, ISL.x + ISL.w / 2, ISL.z + ISL.d / 2, 0.012, 0.1, 0.02);
  line(-0.32, WALL + 0.08, 0.12, WALL + 0.08, 0.006, inkM, 0.12, 0.015);             /* мойка */
  line(0.12, WALL + 0.08, 0.12, WALL + 0.46, 0.006, inkM, 0.125, 0.015);
  line(0.12, WALL + 0.46, -0.32, WALL + 0.46, 0.006, inkM, 0.13, 0.015);
  line(-0.32, WALL + 0.46, -0.32, WALL + 0.08, 0.006, inkM, 0.135, 0.015);
  /* размерные линии с красными засечками, как в шапке сайта */
  const dz1 = WALL + DL + 0.32;
  line(TALL[0], dz1, 1.6, dz1, 0.006, dimM, 0.13, 0.04);
  line(TALL[0], WALL + DL + 0.08, TALL[0], dz1 + 0.06, 0.005, dimM, 0.13, 0.01);
  line(1.6, WALL + DL + 0.08, 1.6, dz1 + 0.06, 0.005, dimM, 0.13, 0.01);
  tick(TALL[0], dz1, 0.15); tick(1.6, dz1, 0.16); label("3 200", 0, dz1 - 0.1, 0, 0.16);
  const dz2 = ISL.z + ISL.d / 2 + 0.3;
  line(ISL.x - ISL.w / 2, dz2, ISL.x + ISL.w / 2, dz2, 0.006, dimM, 0.145, 0.035);
  tick(ISL.x - ISL.w / 2, dz2, 0.165); tick(ISL.x + ISL.w / 2, dz2, 0.17); label("1 800", ISL.x, dz2 + 0.11, 0, 0.17);
  const dx3 = 1.6 + 0.3;
  line(dx3, WALL, dx3, WALL + DL + 0.04, 0.006, dimM, 0.15, 0.025);
  tick(dx3, WALL, 0.17); tick(dx3, WALL + DL + 0.04, 0.175); label("600", dx3 + 0.11, WALL + 0.3, Math.PI / 2, 0.175);

  function animPlan(P) {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i], q = m.userData.l, k = eOut(clamp((P - q.t0) / q.d));
      m.visible = k > 0; m.scale.x = Math.max(1e-3, q.L * k);
    }
    inkM.opacity = 0.85 * (1 - sm(0.3, 0.46, P)) + 0.0;
    dimM.opacity = 0.75 * (1 - sm(0.24, 0.34, P));
    redM.opacity = 1 - sm(0.24, 0.34, P);
    ticks.forEach(function (m) { const k = clamp((P - m.userData.t0) / 0.02); m.visible = k > 0 && redM.opacity > 0; m.scale.setScalar(Math.max(1e-3, eBack(k))); });
    labels.forEach(function (m) { m.material.opacity = sm(m.userData.t0, m.userData.t0 + 0.02, P) * (1 - sm(0.24, 0.34, P)); m.visible = m.material.opacity > 0.01; });
  }

  /* ---------- свет сцены ---------- */
  const hemi = new THREE.HemisphereLight(0xfff6ea, 0xd8c4a8, 0.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1df, 1.8);
  sun.position.set(-3.2, 6.5, 4.8); sun.target.position.set(0, 0, 0.6);
  sun.castShadow = true;
  const sh = sun.shadow; sh.camera.left = -3.6; sh.camera.right = 3.6; sh.camera.top = 3.6; sh.camera.bottom = -3.6;
  sh.camera.near = 1; sh.camera.far = 16; sh.bias = -0.0004; sh.normalBias = 0.02; sh.radius = 5;
  scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: 0x3b2a1a, opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.renderOrder = 1; scene.add(floor);

  /* ---------- размер и камера ---------- */
  let W = 1, H = 1, small = false;
  function size() {
    const r = pin.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    small = W < 760;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
    const ms = small ? 1024 : 2048;
    if (sh.mapSize.x !== ms) { sh.mapSize.set(ms, ms); if (sh.map) { sh.map.dispose(); sh.map = null; } }
    camera.aspect = W / H;
    camera.fov = small ? 40 : 35;
    /* на компьютере текст слева: сдвигаем кухню вправо; на телефоне текст снизу: кухню вверх */
    if (small) camera.setViewOffset(W, H, 0, H * 0.17, W, H);
    else camera.setViewOffset(W, H, -W * 0.2, 0, W, H);
    camera.updateProjectionMatrix();
    const top = document.querySelector(".top");
    pin.style.setProperty("--toph", (top ? top.offsetHeight : 70) + "px");
  }
  function key(P, j) {   /* сплайн Эрмита по ключам камеры */
    let i = 0; while (i < CAM.length - 2 && P > CAM[i + 1][0]) i++;
    const a = CAM[Math.max(0, i - 1)], b = CAM[i], c = CAM[i + 1], d = CAM[Math.min(CAM.length - 1, i + 2)];
    const t = clamp((P - b[0]) / (c[0] - b[0])), h = c[0] - b[0];
    const m0 = (c[j] - a[j]) / Math.max(1e-6, c[0] - a[0]) * h, m1 = (d[j] - b[j]) / Math.max(1e-6, d[0] - b[0]) * h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m1;
  }
  const tgt = new THREE.Vector3();
  let mx = 0, my = 0, smx = 0, smy = 0;
  function cam(P, time) {
    let az = key(P, 1), pol = key(P, 2), r = key(P, 3);
    tgt.set(key(P, 4), key(P, 5), key(P, 6));
    if (!reduce) { const free = sm(0.2, 0.4, P); az += (smx * 0.07 + Math.sin(time * 0.25) * 0.015) * free; pol += smy * 0.035 * free; }
    const asp = small ? W / H : (W / H) * 0.66;
    r *= Math.max(1, (small ? 0.8 : 1.12) / asp);
    pol = clamp(pol, 0.02, 1.4);
    camera.position.set(tgt.x + r * Math.sin(pol) * Math.sin(az), tgt.y + r * Math.cos(pol), tgt.z + r * Math.sin(pol) * Math.cos(az));
    camera.lookAt(tgt);
  }

  /* ---------- день → вечер ---------- */
  const night = new THREE.Color();
  function light(P, time) {
    const N = sm(0.77, 0.88, P);
    scene.environmentIntensity = lerp(0.85, 0.2, N);
    hemi.intensity = lerp(0.7, 0.06, N);
    sun.intensity = lerp(1.8, 0.18, N);
    floor.material.opacity = lerp(0.2, 0.32, N);
    bulb.intensity = 6.5 * N;
    glow.material.opacity = 0.75 * N;
    pool.material.opacity = 0.32 * N;
    M.crystal.emissiveIntensity = 0.3 * N;
    M.vitrine.emissiveIntensity = 1.1 * N;
    leds.forEach(function (l) { l.intensity = 1.6 * N; });
    vit.intensity = 0.9 * N;
    night.setRGB(1, 0.78, 0.5).multiplyScalar(1.6 * N); M.led.color.copy(night);
    ledBar.visible = N > 0.01;
    const col = sparks.geometry.attributes.color;
    for (let i = 0; i < col.count; i++) {
      const tw = Math.pow(0.5 + 0.5 * Math.sin(time * ph[i * 2 + 1] + ph[i * 2]), 5) * N * 1.3;
      col.setXYZ(i, tw, tw * 0.9, tw * 0.75);
    }
    col.needsUpdate = true;
    CHi.rotation.y = P * 2.4 + (reduce ? 0 : time * 0.08);
    return N;
  }

  /* ---------- текст шагов ---------- */
  let cur = -1;
  function ui(P, N) {
    let i = 0; while (i < STEPS.length - 2 && P >= STEPS[i + 1]) i++;
    if (i !== cur) {
      lis.forEach(function (li, j) { li.classList.toggle("cur", j === i); li.classList.toggle("was", j < i); li.setAttribute("aria-hidden", j === i ? "false" : "true"); });
      cur = i;
    }
    bars.forEach(function (b, j) { b.style.setProperty("--f", clamp((P - STEPS[j]) / (STEPS[j + 1] - STEPS[j])).toFixed(3)); });
    pin.style.setProperty("--p", P.toFixed(4));
    pin.style.setProperty("--n", N.toFixed(3));
    sec.classList.toggle("night", N > 0.45);
  }

  /* ---------- цикл ---------- */
  function progress() {
    const r = sec.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - H));
  }
  let P = progress(), Pt = P, last = performance.now(), live = false, raf = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    Pt = progress();
    P = reduce ? Pt : P + (Pt - P) * (1 - Math.pow(0.0008, dt));
    smx += (mx - smx) * (1 - Math.pow(0.02, dt)); smy += (my - smy) * (1 - Math.pow(0.02, dt));
    const time = now / 1000;
    animPlan(P); animParts(P);
    const N = light(P, time);
    cam(P, time);
    renderer.render(scene, camera);
    ui(P, N);
    if (live) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && live) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  new IntersectionObserver(function (es) {
    live = es[0].isIntersecting && !document.hidden;
    if (live) start();
  }, { rootMargin: "60px 0px" }).observe(sec);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) live = false;
    else { const r = sec.getBoundingClientRect(); live = r.bottom > 0 && r.top < innerHeight; start(); }
  });
  addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });
  new ResizeObserver(function () { size(); if (!raf) frame(performance.now()); }).observe(pin);

  sec.classList.add("on");
  size();
  frame(performance.now());
}

function run() {
  try { main(); } catch (e) {
    const s = document.getElementById("k3");
    if (s) s.classList.remove("on");
    if (window.console) console.warn("3D-кухня не запустилась:", e);
  }
}
/* подписи размеров рисуются фирменным шрифтом, поэтому ждём шрифт (но не дольше секунды) */
Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(function (r) { setTimeout(r, 1000); })]).then(run);
