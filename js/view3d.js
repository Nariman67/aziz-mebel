/* 3D-просмотр товара: вырезанное фото + карта глубины = объёмная фигура, её можно поворачивать
   пальцем, мышью или наклоном телефона. Вызывается из catalog.js: mount(блок, вырезка, глубина, тёмный фон?) */
import * as THREE from "./vendor/three.module.min.js";

const VS = `
uniform sampler2D dep; uniform float amp;
varying vec2 vUv;
void main(){
  vUv = uv;
  float z = texture2D(dep, uv).r;
  vec3 p = position; p.z += (z - 0.5) * amp;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FS = `
uniform sampler2D map; uniform sampler2D dep; uniform vec2 px; uniform vec3 light; uniform float amp;
varying vec2 vUv;
void main(){
  vec4 c = texture2D(map, vUv);
  if (c.a < 0.06) discard;
  float l = texture2D(dep, vUv - vec2(px.x, 0.0)).r, r = texture2D(dep, vUv + vec2(px.x, 0.0)).r;
  float b = texture2D(dep, vUv - vec2(0.0, px.y)).r, t = texture2D(dep, vUv + vec2(0.0, px.y)).r;
  vec3 n = normalize(vec3((l - r) * amp * 6.0, (b - t) * amp * 6.0, 1.0));
  float s = 0.9 + 0.16 * dot(n, normalize(light)) - 0.06;
  gl_FragColor = vec4(c.rgb * s, c.a);
  #include <colorspace_fragment>
}`;

function tex(url) {
  return new Promise((ok, no) => new THREE.TextureLoader().load(url, ok, undefined, no));
}

export function mount(el, cutUrl, depUrl, opt = {}) {
  let alive = true, raf = 0, ren = null, onResize = null, onTilt = null;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const st = { yaw: 0, pitch: 0, vy: 0, vp: 0, ty: 0, tp: 0, drag: null, idle: !calm, t0: performance.now(), tilt: null };
  const api = { kill() { alive = false; stop(); if (onResize) removeEventListener("resize", onResize); if (onTilt) removeEventListener("deviceorientation", onTilt); if (ren) { ren.dispose(); ren.forceContextLoss(); } }, tilt: null };

  let canvas;
  try {
    canvas = document.createElement("canvas");
    ren = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { el.classList.add("v3-no"); return api; }
  ren.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  ren.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(canvas);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const group = new THREE.Group(); scene.add(group);
  let mesh = null, shadow = null, mat = null, aspect = 1, dims = [1, 1];

  function size() {
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    ren.setSize(w, h, false);
    cam.aspect = w / h;
    // вписать фигуру в кадр с запасом под поворот
    const fh = dims[1] * 1.12, fw = dims[0] * 1.16;
    const dist = Math.max(fh / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), fw / 2 / Math.tan(Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect)));
    cam.position.set(0, 0, dist + 0.25);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    draw();
  }

  Promise.all([tex(cutUrl), tex(depUrl)]).then(([map, dep]) => {
    if (!alive) { map.dispose(); dep.dispose(); return; }
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4; map.generateMipmaps = true;
    const iw = map.image.width, ih = map.image.height;
    aspect = iw / ih;
    const w = aspect >= 1 ? 1 : aspect, h = aspect >= 1 ? 1 / aspect : 1;
    aspect = w / h; dims = [w, h];
    const segX = Math.round(Math.min(220, Math.max(60, 200 * w))), segY = Math.round(Math.min(220, Math.max(60, 200 * h)));
    const geo = new THREE.PlaneGeometry(w, h, segX, segY);
    const amp = (opt.amp || 0.22) * Math.max(w, h);
    mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, dep: { value: dep }, amp: { value: amp }, px: { value: new THREE.Vector2(1 / dep.image.width, 1 / dep.image.height) }, light: { value: new THREE.Vector3(-0.4, 0.6, 1) } },
      vertexShader: VS, fragmentShader: FS, transparent: true, side: THREE.DoubleSide
    });
    mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    if (!opt.hang) {
      // мягкая тень на полу
      const c = document.createElement("canvas"); c.width = 256; c.height = 64;
      const g = c.getContext("2d"), gr = g.createRadialGradient(128, 32, 4, 128, 32, 128);
      gr.addColorStop(0, opt.dark ? "rgba(0,0,0,.55)" : "rgba(60,40,20,.38)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.setTransform(1, 0, 0, 0.25, 0, 24); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      const st2 = new THREE.CanvasTexture(c); st2.colorSpace = THREE.SRGBColorSpace;
      shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.05, w * 0.26), new THREE.MeshBasicMaterial({ map: st2, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, -h / 2 + 0.005, 0.02);
      scene.add(shadow);
    }
    el.classList.add("ready");
    size();
    go();
  }).catch(() => { el.classList.add("v3-no"); });

  function draw() {
    if (!mesh) return;
    group.rotation.set(st.pitch, st.yaw, 0);
    if (shadow) shadow.rotation.z = -st.yaw * 0.4;
    mat.uniforms.light.value.set(-0.4 - st.yaw * 0.8, 0.6 + st.pitch, 1);
    ren.render(scene, cam);
  }
  const MAXY = 0.55, MAXP = 0.2;
  function frame(now) {
    raf = 0;
    if (!alive) return;
    if (st.idle) {
      const t = (now - st.t0) / 1000;
      st.ty = Math.sin(t * 0.7) * 0.42; st.tp = Math.sin(t * 0.45) * 0.06;
    } else if (st.tilt) {
      st.ty = st.tilt[0]; st.tp = st.tilt[1];
    } else if (!st.drag) {
      st.ty += st.vy; st.tp += st.vp; st.vy *= 0.93; st.vp *= 0.93;
    }
    st.ty = Math.max(-MAXY, Math.min(MAXY, st.ty)); st.tp = Math.max(-MAXP, Math.min(MAXP, st.tp));
    st.yaw += (st.ty - st.yaw) * 0.14; st.pitch += (st.tp - st.pitch) * 0.14;
    draw();
    const moving = st.idle || st.tilt || st.drag || Math.abs(st.ty - st.yaw) > 1e-4 || Math.abs(st.tp - st.pitch) > 1e-4 || Math.abs(st.vy) > 1e-4;
    if (moving && !document.hidden && vis) go();
  }
  // не рисовать, когда 3D не видно (листнули к фото или закрыли окно)
  let vis = true;
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((e) => { vis = e[e.length - 1].isIntersecting; if (vis) go(); }, { threshold: 0.2 });
    io.observe(el);
    const k = api.kill; api.kill = () => { io.disconnect(); k(); };
  }
  function go() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  canvas.addEventListener("pointerdown", (e) => {
    st.idle = false; st.tilt = null; el.classList.add("used");
    st.drag = { x: e.clientX, y: e.clientY, ty: st.ty, tp: st.tp, lx: e.clientX, ly: e.clientY, t: e.timeStamp };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    el.classList.add("grab"); go();
  });
  canvas.addEventListener("pointermove", (e) => {
    const d = st.drag; if (!d) return;
    const k = 2.2 / Math.max(260, el.clientWidth);
    st.ty = d.ty + (e.clientX - d.x) * k; st.tp = d.tp + (e.clientY - d.y) * k * 0.5;
    const dt = Math.max(8, e.timeStamp - d.t);
    st.vy = (e.clientX - d.lx) * k * 16 / dt; st.vp = (e.clientY - d.ly) * k * 8 / dt;
    d.lx = e.clientX; d.ly = e.clientY; d.t = e.timeStamp;
    go();
  });
  const up = () => { st.drag = null; el.classList.remove("grab"); go(); };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("dblclick", () => { st.ty = 0; st.tp = 0; st.vy = st.vp = 0; go(); });

  // наклон телефона
  api.tilt = function () {
    const start = () => {
      let base = null;
      onTilt = (e) => {
        if (e.gamma == null) return;
        if (!base) base = [e.gamma, e.beta];
        st.idle = false; el.classList.add("used");
        st.tilt = [THREE.MathUtils.degToRad(e.gamma - base[0]) * 1.4, THREE.MathUtils.degToRad(e.beta - base[1]) * 0.6];
        go();
      };
      addEventListener("deviceorientation", onTilt);
    };
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === "function") D.requestPermission().then((r) => { if (r === "granted") start(); }).catch(() => {});
    else start();
  };

  onResize = () => size();
  addEventListener("resize", onResize);
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => alive && size()); ro.observe(el);
    const k = api.kill; api.kill = () => { ro.disconnect(); k(); };
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) go(); });
  return api;
}
