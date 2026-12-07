/* Прогулка по салону: фото можно тянуть, точки открывают мебель, стрелки ведут в другое место */
(function () {
  "use strict";
  var d = document, W = window.AZIZ_WALK, root = d.getElementById("walk");
  if (!W || !root || !W.points.length) return;
  var A = window.AzizApp, K = window.AzizCatalog;
  var $ = function (id) { return d.getElementById(id); };
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stage = $("wk-stage"), list = $("wk-pts");
  var pts = {}, floors = W.floors || [], floorOf = {}, floorB = $("wk-floor");
  W.points.forEach(function (p) { pts[p.id] = p; });
  floors.forEach(function (f) { floorOf[f.id] = f; });
  function onFloor(id) { return W.points.filter(function (p) { return p.floor === id; }); }
  if (floors.length < 2) floorB = null;
  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function pic(k, w) { var s = "img/" + k + "-" + w + ".webp"; return (window.AZIZ_IMG && window.AZIZ_IMG[s]) || s; }
  function big() { return Math.max(stage.clientWidth, stage.clientHeight) * (window.devicePixelRatio || 1) > 1000 ? 1200 : 800; }
  function label(s) {
    if (s.label) return s.label;
    if (s.item) { var it = K && K.item(s.item); return it ? it.name : ""; }
    return pts[s.to] ? pts[s.to].name : "";
  }
  function many(n, a, b, c) { var m = n % 10, h = n % 100; return n + " " + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); }

  var v = null, vx = 0, vy = 0, raf = 0, drag = null, first = true;

  /* ---------- одно место: фото, точки и стрелки ---------- */
  function make(p) {
    var n = p.loop ? 2 : 1, html = "", src = pic(p.img, big());
    for (var c = 0; c < n; c++) html += '<img alt="' + (c ? "" : esc(p.name)) + '" draggable="false" src="' + src + '">';
    p.spots.forEach(function (s) {
      for (var c = 0; c < n; c++) {
        var go = !!s.to, back = go && s.x < 34;
        html += '<button type="button" class="' + (go ? "wk-go" : "wk-s") + '" style="left:' + ((s.x + 100 * c) / n) + "%;top:" + s.y + '%"' +
          (go ? ' data-to="' + esc(s.to) + '"' : ' data-item="' + esc(s.item) + '"') + (c ? ' tabindex="-1" aria-hidden="true"' : "") +
          (go ? ' aria-label="Пройти: ' + esc(label(s)) + '"' : ' aria-label="' + esc(label(s)) + ': фото и цена"') + ">" +
          (go ? '<i><svg aria-hidden="true"><use href="#i-' + (back ? "l" : "r") + '"/></svg></i>' : "<i></i>") +
          "<span>" + esc(label(s)) + "</span></button>";
      }
    });
    var el = d.createElement("div");
    el.className = "wk-v wait";
    el.innerHTML = '<div class="wk-l">' + html + "</div>";
    return el;
  }
  function fit(keep) {
    if (!v || !v.iw) return;
    var vw = stage.clientWidth, vh = stage.clientHeight, p = v.p, cx, cy;
    var s = Math.max(vw / v.iw, vh / v.ih);
    if (!p.loop) s = Math.max(s, vw * 1.04 / v.iw, vh * 1.05 / v.ih);
    if (keep && v.w) { cx = (vw / 2 - v.x) / v.w; cy = (vh / 2 - v.y) / v.h; }
    else { cx = (p.look ? p.look[0] : 50) / 100; cy = (p.look ? p.look[1] : 50) / 100; }
    v.vw = vw; v.vh = vh; v.w = v.iw * s; v.h = v.ih * s;
    v.layer.style.width = v.w * (p.loop ? 2 : 1) + "px";
    v.layer.style.height = v.h + "px";
    v.x = vw / 2 - cx * v.w; v.y = vh / 2 - cy * v.h;
    clamp(); put();
  }
  function clamp() {
    if (v.p.loop) v.x = ((v.x % v.w) + v.w) % v.w - v.w;
    else v.x = Math.min(0, Math.max(v.vw - v.w, v.x));
    v.y = Math.min(0, Math.max(v.vh - v.h, v.y));
  }
  function put() {
    v.layer.style.transform = "translate3d(" + v.x.toFixed(1) + "px," + v.y.toFixed(1) + "px,0)";
    /* подпись точки всегда в ту сторону, где больше места на экране */
    if (!v.spots) v.spots = Array.prototype.map.call(v.layer.querySelectorAll(".wk-s,.wk-go"), function (b) { return { b: b, f: parseFloat(b.style.left) / 100 }; });
    var lw = v.w * (v.p.loop ? 2 : 1);
    v.spots.forEach(function (s) {
      var l = v.x + s.f * lw > v.vw * 0.6;
      if (l !== s.l) { s.l = l; s.b.classList.toggle("lft", l); }
    });
  }

  function load(id, from) {
    var p = pts[id];
    if (!p || (v && v.p === p)) return;
    var el = make(p), im = el.querySelector("img"), old = v, done = false;
    var nv = { p: p, el: el, layer: el.firstChild, iw: 0, ih: 0 };
    stage.appendChild(el);
    root.classList.add("busy");
    function ready() {
      if (done) return; done = true;
      root.classList.remove("busy");
      nv.iw = im.naturalWidth || 1280; nv.ih = im.naturalHeight || 960;
      stopAnim(); v = nv; fit(false);
      el.classList.remove("wait");
      if (!calm) el.classList.add("in");
      if (old) {
        if (from && !calm) {
          var r = from.getBoundingClientRect(), sr = stage.getBoundingClientRect();
          old.el.style.transformOrigin = (r.left + r.width / 2 - sr.left) + "px " + (r.top + r.height / 2 - sr.top) + "px";
        }
        old.el.classList.add("out");
        setTimeout(function () { old.el.remove(); }, calm ? 0 : 900);
      }
      ui();
      if (first) { first = false; glance(); }
    }
    if (im.complete && im.naturalWidth) ready();
    else im.addEventListener("load", ready);
  }
  function ui() {
    var same = onFloor(v.p.floor), i = same.indexOf(v.p), f = floorOf[v.p.floor];
    $("wk-name").textContent = v.p.name;
    $("wk-num").textContent = (f ? (f.short || f.name) + " · " : "") + (same.length > 1 ? (i + 1) + " из " + same.length : "");
    Array.prototype.forEach.call(list.querySelectorAll("button"), function (b) {
      if (b.dataset.to === v.p.id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    if (floorB) {
      var other = floors.filter(function (x) { return x.id !== v.p.floor; })[0];
      floorB.hidden = !other;
      if (other) {
        var down = floors.indexOf(other) > floors.indexOf(f);
        floorB.dataset.to = onFloor(other.id)[0].id;
        floorB.querySelector("span").textContent = down ? "Спуститься вниз" : "Подняться наверх";
        floorB.querySelector("use").setAttribute("href", down ? "#i-down" : "#i-up");
      }
    }
  }

  /* ---------- тянуть пальцем или мышью ---------- */
  function seen() { root.classList.add("seen"); }
  function stopAnim() { cancelAnimationFrame(raf); raf = 0; }
  function glide() {
    var last = performance.now();
    stopAnim();
    raf = requestAnimationFrame(function f(now) {
      var dt = Math.min(40, now - last); last = now;
      v.x += vx * dt; v.y += vy * dt; clamp(); put();
      var k = Math.pow(0.94, dt / 16); vx *= k; vy *= k;
      raf = Math.abs(vx) + Math.abs(vy) > 0.01 ? requestAnimationFrame(f) : 0;
    });
  }
  /* в начале фото чуть покачивается: видно, что его можно двигать */
  function glance() {
    if (calm || !v) return;
    var x0 = v.x, amp = v.p.loop ? 80 : Math.min(80, (v.w - v.vw) / 2.2), t0 = performance.now() + 500;
    if (amp < 12) return;
    raf = requestAnimationFrame(function f(now) {
      var t = (now - t0) / 2400;
      if (t < 0) { raf = requestAnimationFrame(f); return; }
      if (t >= 1) { v.x = x0; clamp(); put(); raf = 0; return; }
      v.x = x0 - Math.sin(t * Math.PI * 2) * amp * (1 - t); clamp(); put();
      raf = requestAnimationFrame(f);
    });
  }
  stage.addEventListener("pointerdown", function (e) {
    if (!v || e.button > 0 || e.target.closest("button")) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    vx = vy = 0; stopAnim(); seen();
    try { stage.setPointerCapture(e.pointerId); } catch (er) { /* старый браузер */ }
    root.classList.add("grab");
  });
  stage.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var now = performance.now(), dt = Math.max(1, now - drag.t), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    v.x += dx; v.y += dy; clamp(); put();
    vx = vx * 0.5 + (dx / dt) * 0.5; vy = vy * 0.5 + (dy / dt) * 0.5;
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
  });
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (performance.now() - drag.t > 90) vx = vy = 0;
    drag = null; root.classList.remove("grab");
    if (!calm && Math.abs(vx) + Math.abs(vy) > 0.05) glide();
  }
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("wheel", function (e) {
    if (!v || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); stopAnim(); seen();
    v.x -= e.deltaX; clamp(); put();
  }, { passive: false });
  stage.addEventListener("keydown", function (e) {
    var k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!k || !v) return;
    e.preventDefault(); seen();
    if (calm) { v.x += k[0] * 90; v.y += k[1] * 90; clamp(); put(); return; }
    vx = k[0] * 0.9; vy = k[1] * 0.9; glide();
  });
  /* точка за краем фото: при переходе клавишей Tab показываем её */
  stage.addEventListener("focusin", function (e) {
    stage.scrollLeft = 0; stage.scrollTop = 0;
    var b = e.target.closest("button"); if (!b || !v) return;
    var r = b.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    if (r.left < sr.left + 16 || r.right > sr.right - 16 || r.top < sr.top + 16 || r.bottom > sr.bottom - 16) {
      stopAnim();
      v.x += sr.left + sr.width / 2 - (r.left + r.width / 2); v.y += sr.top + sr.height / 2 - (r.top + r.height / 2);
      clamp(); put();
    }
  });
  if (window.ResizeObserver) new ResizeObserver(function () { fit(true); }).observe(stage);
  else window.addEventListener("resize", function () { fit(true); });

  /* ---------- нажатия: мебель и переходы ---------- */
  d.addEventListener("click", function (e) {
    var b = e.target.closest("[data-to]");
    if (b && pts[b.dataset.to] && root.parentNode.contains(b)) {
      seen();
      var inside = stage.contains(b);
      load(b.dataset.to, inside ? b : null);
      if (!inside && !root.classList.contains("full")) {
        var y = root.getBoundingClientRect().top + window.scrollY - (d.querySelector(".top").offsetHeight || 0);
        window.scrollTo({ top: y, behavior: calm ? "auto" : "smooth" });
      }
      return;
    }
    var s = e.target.closest(".wk-s");
    if (s && K) { seen(); K.open(s.dataset.item); }
  });

  /* ---------- весь экран ---------- */
  var fullB = $("wk-full");
  function full(on) {
    root.classList.toggle("full", on);
    d.documentElement.classList.toggle("wk-lock", on);
    fullB.setAttribute("aria-pressed", on);
    fullB.querySelector("span").textContent = on ? "Свернуть" : "Во весь экран";
    try {
      if (on && root.requestFullscreen && !d.fullscreenElement) root.requestFullscreen().catch(function () {});
      if (!on && d.fullscreenElement) d.exitFullscreen().catch(function () {});
    } catch (er) { /* без настоящего полного экрана хватит и большого окна */ }
    stage.focus({ preventScroll: true });
  }
  fullB.addEventListener("click", function () { full(!root.classList.contains("full")); });
  d.addEventListener("fullscreenchange", function () { if (!d.fullscreenElement && root.classList.contains("full")) full(false); });
  d.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && root.classList.contains("full") && !d.querySelector("dialog[open]")) full(false);
  });

  /* ---------- двигать телефоном ---------- */
  var gyroB = $("wk-gyro"), gyro = false, last = null, got = false;
  function look(e) {
    var r = Math.PI / 180, a = (e.alpha || 0) * r, b = (e.beta || 0) * r, g = (e.gamma || 0) * r;
    var cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
    var fx = -(cA * sG + cG * sA * sB), fy = -(sA * sG - cA * cG * sB), fz = -cB * cG;
    return { h: Math.atan2(fx, fy) / r, p: Math.asin(Math.max(-1, Math.min(1, fz))) / r };
  }
  function ori(e) {
    if (e.alpha == null || !v) return;
    got = true;
    var o = look(e);
    if (last) {
      var dh = o.h - last.h; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
      var ppd = v.w / (v.p.fov || (v.p.loop ? 360 : 70));
      if (Math.abs(dh) < 30) { v.x -= dh * ppd; v.y += (o.p - last.p) * ppd; clamp(); put(); }
    }
    last = o;
  }
  function setGyro(on) {
    gyro = on; last = null; got = false;
    gyroB.setAttribute("aria-pressed", on);
    if (on) {
      window.addEventListener("deviceorientation", ori);
      setTimeout(function () {
        if (gyro && !got) { setGyro(false); if (A) A.toast("Телефон не дал доступ к датчику. Тяните фото пальцем."); }
      }, 1500);
    } else window.removeEventListener("deviceorientation", ori);
  }
  if (window.DeviceOrientationEvent && window.matchMedia && matchMedia("(pointer:coarse)").matches) gyroB.hidden = false;
  gyroB.addEventListener("click", function () {
    if (gyro) { setGyro(false); return; }
    seen();
    var D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === "function") {
      D.requestPermission().then(function (r) {
        if (r === "granted") setGyro(true); else if (A) A.toast("Без разрешения не получится. Тяните фото пальцем.");
      }, function () { if (A) A.toast("Без разрешения не получится. Тяните фото пальцем."); });
    } else setGyro(true);
  });

  /* ---------- список мест под фото ---------- */
  function row(p) {
    var n = p.spots.filter(function (s) { return s.item; }).length;
    return '<li><button type="button" data-to="' + esc(p.id) + '"><img src="' + pic(p.img, 480) + '" alt="" loading="lazy" width="480" height="360">' +
      "<span><b>" + esc(p.name) + "</b><small>" + (n ? "Можно нажать: " + many(n, "точка", "точки", "точек") : "Только осмотреться") + "</small></span></button></li>";
  }
  if (floors.length > 1) {
    list.outerHTML = floors.map(function (f) {
      return '<h3 class="wk-fh">' + esc(f.name) + '</h3><ul class="wk-pts">' + onFloor(f.id).map(row).join("") + "</ul>";
    }).join("");
    list = d.querySelector(".wk-list");
  } else list.innerHTML = W.points.map(row).join("");

  setTimeout(seen, 9000);
  load(W.start || W.points[0].id, null);
})();
