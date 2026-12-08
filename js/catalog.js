/* Каталог: разделы, карточки, окно товара с фото */
(function () {
  "use strict";
  var d = document, A = window.AzizApp, CAT = window.AZIZ_CATALOG, C = window.AZIZ || {};
  var pv = d.getElementById("pv");
  if (!A || !CAT || !pv) return;
  var $ = function (id) { return d.getElementById(id); };
  var all = function (q, r) { return Array.prototype.slice.call((r || d).querySelectorAll(q)); };
  var ST = { salon: "Образец в салоне", stock: "В наличии", order: "На заказ" };
  var byId = {};
  CAT.items.forEach(function (it) { byId[it.id] = it; });
  var secs = CAT.sections.filter(function (s) { return CAT.items.some(function (it) { return it.sec === s.id; }); });
  var secOf = {};
  CAT.sections.forEach(function (s) { secOf[s.id] = s; });

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function pic(p, w) { var s = "img/" + p + "-" + w + ".webp"; return (window.AZIZ_IMG && window.AZIZ_IMG[s]) || s; }
  function big() { return window.innerWidth * (window.devicePixelRatio || 1) > 900 ? 1200 : 800; }
  function price(it) {
    if (it.price) return A.fmt(it.price) + " ₽";
    if (it.rate && C.showPrices && C.rates && C.rates[it.rate]) return "от " + A.fmt(C.rates[it.rate]) + " ₽ за метр";
    if (it.rate) return "Цена под ваш размер";
    return "Цена по запросу";
  }
  /* в разделе сначала вещи с ценой: человек сразу видит, сколько стоит */
  function items(sec) {
    return CAT.items.map(function (it, i) { return [it, i]; }).filter(function (p) { return p[0].sec === sec; })
      .sort(function (a, b) { return (a[0].price ? 0 : 1) - (b[0].price ? 0 : 1) || a[1] - b[1]; })
      .map(function (p) { return p[0]; });
  }
  /* рассрочка и доставка из настроек: строка под ценой в окне товара */
  var PK = C.perks || {};
  var PERKS = [PK.installment, PK.delivery].filter(Boolean);
  /* нет маленькой или большой картинки: берём среднюю */
  d.addEventListener("error", function (e) {
    var im = e.target;
    if (!im || im.tagName !== "IMG" || im.dataset.fb || !/-(480|1200)\.webp/.test(im.src)) return;
    im.dataset.fb = "1"; im.removeAttribute("srcset");
    im.src = im.src.replace(/-(480|1200)\.webp/, "-800.webp");
  }, true);

  var ROT = '<svg class="rot" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">' +
    '<ellipse cx="12" cy="12" rx="9" ry="3.600"/><path d="M15.500 6.200l2.300 2.200-2.300 2"/><path d="M12 3v3M12 18v3"/></g></svg>';
  function spins(it) { return !it.d3 && !!(it.frames || (it.spin && it.photos.length > 1)); }
  function card(it, i) {
    var p = it.photos[0], n = it.photos.length;
    if (spins(it) || it.d3) n = 0;
    return '<article class="card" style="--i:' + i + '">' +
      '<a class="card-a" href="t/' + esc(it.id) + '.html" data-pid="' + esc(it.id) + '">' +
      '<span class="card-im' + (it.d3 ? " cut" + (it.dark ? " dark" : "") : "") + '"><img src="' + pic(p, 480) + '" srcset="' + pic(p, 480) + ' 480w, ' + pic(p, 800) + ' 800w" ' +
      'sizes="(max-width:760px) 46vw, (max-width:1180px) 31vw, 330px" width="600" height="600" loading="lazy" alt="' + esc(it.name) + '"' +
      (it.pos ? ' style="object-position:' + esc(it.pos) + '"' : "") + '>' +
      (n > 1 ? '<span class="card-n">' + n + " фото</span>" : "") +
      (it.d3 ? '<span class="card-n spin-b">' + ROT + "3D</span>" : "") +
      (spins(it) ? '<span class="card-n spin-b">' + ROT + "Покрутить</span>" : "") + "</span>" +
      '<span class="card-s ' + esc(it.status) + '">' + (ST[it.status] || "") + "</span>" +
      "<h3>" + esc(it.name) + "</h3>" +
      '<span class="card-p">' + price(it) + "</span></a>" +
      '<button class="fav" type="button" data-fav="' + esc(it.id) + '" data-t="' + esc(it.name) + '" aria-pressed="false" aria-label="В избранное: ' + esc(it.name) + '">' +
      '<svg aria-hidden="true"><use href="#i-heart"/></svg></button></article>';
  }

  /* ---------- страница каталога ---------- */
  var box = $("cat"), tabs = $("tabs"), cur = "";
  if (box) {
    var total = 0;
    box.innerHTML = secs.map(function (s) {
      var list = items(s.id); total += list.length;
      return '<section class="csec" id="' + s.id + '" aria-labelledby="h-' + s.id + '">' +
        '<div class="csec-h"><h2 id="h-' + s.id + '">' + esc(s.name) + "</h2><span>" + list.length + "</span>" +
        (s.link ? '<a class="lnk" href="' + esc(s.link[1]) + '">' + esc(s.link[0]) + "</a>" : "") + "</div>" +
        '<div class="cards">' + list.map(card).join("") + "</div></section>";
    }).join("");
    tabs.innerHTML = '<a href="catalog.html" data-sec="">Все <i>' + total + "</i></a>" + secs.map(function (s) {
      return '<a href="#' + s.id + '" data-sec="' + s.id + '">' + esc(s.name) + " <i>" + items(s.id).length + "</i></a>";
    }).join("");
  }
  function show(sec, user) {
    if (!box) return;
    if (sec && !secOf[sec]) sec = "";
    if (sec && !items(sec).length) sec = "";
    cur = sec;
    all(".csec", box).forEach(function (s) {
      var on = !sec || s.id === sec;
      s.hidden = !on;
      if (on && user) {
        var c = s.querySelector(".cards");
        all(".rv", c).forEach(function (el) { el.classList.remove("rv", "in"); });
        c.classList.remove("swap"); void c.offsetWidth; c.classList.add("swap");
      }
    });
    all("a", tabs).forEach(function (a) {
      var on = a.dataset.sec === sec;
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      if (on && user && tabs.scrollWidth > tabs.clientWidth) {
        var r = a.getBoundingClientRect(), t = tabs.getBoundingClientRect();
        tabs.scrollBy({ left: r.left + r.width / 2 - (t.left + t.width / 2), behavior: "smooth" });
      }
    });
    if (user) {
      var y = box.getBoundingClientRect().top + window.scrollY - tabs.parentNode.offsetHeight - (d.querySelector(".top").offsetHeight || 0) - 8;
      if (window.scrollY > y) window.scrollTo({ top: y });
    }
  }
  if (tabs) tabs.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-sec]"); if (!a) return;
    e.preventDefault();
    show(a.dataset.sec, true);
    history.replaceState(null, "", a.dataset.sec ? "#" + a.dataset.sec : location.pathname + location.search);
  });

  /* ---------- окно товара ---------- */
  var track = $("pv-track"), it = null, pushed = false, byPop = false, spin = null;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- «покрутить»: ракурсы плавно перетекают, кадры облёта сменяют друг друга ---------- */
  function Spin(el, n, hard) {
    var ims = el.querySelectorAll(".spin-st img"), p = 0, shown = -1, drag = null, v = 0, raf = 0, alive = true;
    function draw() {
      p = Math.max(0, Math.min(n - 1, p));
      if (hard) {
        var k = Math.round(p);
        if (k !== shown) { if (shown >= 0) ims[shown].classList.add("off"); ims[k].classList.remove("off"); shown = k; }
      } else {
        var a = Math.min(n - 2, Math.floor(p)), f = p - a;
        for (var i = 0; i < n; i++) ims[i].style.opacity = i === a ? 1 : i === a + 1 ? f.toFixed(3) : 0;
      }
    }
    function step() { return Math.max(40, el.clientWidth / Math.max(1, n - 1) * (hard ? 1.4 : 0.9)); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function used() { el.classList.add("used"); }
    function anim(to, ms, then) {
      stop();
      var from = p, t0 = performance.now();
      raf = requestAnimationFrame(function f(now) {
        if (!alive) return;
        var t = Math.min(1, (now - t0) / ms), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        p = from + (to - from) * e; draw();
        if (t < 1) raf = requestAnimationFrame(f); else { raf = 0; if (then) then(); }
      });
    }
    function glide() {
      var last = performance.now();
      stop();
      raf = requestAnimationFrame(function f(now) {
        if (!alive) return;
        var dt = Math.min(40, now - last); last = now;
        p -= v * dt / step(); draw();
        v *= Math.pow(0.93, dt / 16);
        raf = Math.abs(v) > 0.02 && p > 0 && p < n - 1 ? requestAnimationFrame(f) : 0;
      });
    }
    el.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      stop(); used(); v = 0;
      drag = { id: e.pointerId, x: e.clientX, t: performance.now() };
      try { el.setPointerCapture(e.pointerId); } catch (er) { /* старый браузер */ }
      el.classList.add("grab");
    });
    el.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var now = performance.now(), dx = e.clientX - drag.x, dt = Math.max(1, now - drag.t);
      p -= dx / step(); draw();
      v = v * 0.5 + (dx / dt) * 0.5;
      drag.x = e.clientX; drag.t = now;
    });
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (performance.now() - drag.t > 90) v = 0;
      drag = null; el.classList.remove("grab");
      if (!calm && Math.abs(v) > 0.05) glide();
    }
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    draw();
    /* при открытии вещь чуть поворачивается сама: видно, что её можно крутить */
    if (!calm) setTimeout(function () {
      if (!alive || el.classList.contains("used")) return;
      var to = hard ? Math.min(n - 1, Math.round(n * 0.35)) : Math.min(n - 1, 1);
      anim(to, hard ? 1400 : 1100, function () { setTimeout(function () { if (!el.classList.contains("used")) anim(0, hard ? 1400 : 1100); }, 350); });
    }, 700);
    return {
      go: function (k) { used(); var to = Math.max(0, Math.min(n - 1, Math.round(p) + k)); if (calm) { p = to; draw(); } else anim(to, hard ? 160 : 420); },
      kill: function () { alive = false; stop(); }
    };
  }

  function count() {
    if (spin) return;
    var n = it ? it.photos.length : 0, i = track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0;
    $("pv-n").textContent = (i + 1) + " из " + n;
    pv.querySelector('[data-pv="-1"]').disabled = i <= 0;
    pv.querySelector('[data-pv="1"]').disabled = i >= n - 1;
  }
  /* ---------- 3D: модуль с three.js грузится, только когда открыли вещь с 3D ---------- */
  var v3 = null, v3mod = null;
  var TILT = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 9c-1 2-1 4 0 6M21 9c1 2 1 4 0 6"/></g></svg>';
  var touch = window.matchMedia && matchMedia("(pointer:coarse)").matches && "DeviceOrientationEvent" in window;
  function kill3d() { if (v3) { v3.kill(); v3 = null; } }
  function load3d(el, x) {
    var gl = false;
    try { var c = d.createElement("canvas"); gl = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { /* нет WebGL */ }
    if (!gl) { el.classList.add("v3-no"); return; }
    if (!v3mod) {
      try { v3mod = new Function("u", "return import(u)")(new URL("js/view3d.js", d.baseURI).href); }
      catch (e) { v3mod = Promise.reject(e); }
    }
    v3mod.then(function (m) {
      if (it !== x || !el.isConnected) return;
      kill3d();
      v3 = m.mount(el, "img/3d/" + x.d3 + "-c.webp", "img/3d/" + x.d3 + "-d.webp", { dark: !!x.dark, hang: !!x.hang });
      var b = el.querySelector(".v3-t");
      if (b) b.addEventListener("click", function () { if (v3 && v3.tilt) { v3.tilt(); b.setAttribute("aria-pressed", "true"); } });
    }, function () { el.classList.add("v3-no"); });
  }
  function fill(x) {
    it = x;
    var w = big();
    if (spin) { spin.kill(); spin = null; }
    kill3d();
    pv.querySelector(".pv-g").classList.toggle("studio", !!x.studio && !x.d3);
    if (x.d3) {
      track.innerHTML = '<div class="v3' + (x.dark ? " dark" : "") + '" role="img" aria-label="' + esc(x.name) + ' в 3D: потяните в сторону, чтобы повернуть">' +
        '<img src="' + pic(x.photos[0], w) + '" alt="" draggable="false"><span class="spin-h">' + ROT + "Потяните, чтобы повернуть</span>" +
        (touch ? '<button class="v3-t" type="button" aria-pressed="false">' + TILT + "Наклоном</button>" : "") + "</div>" +
        x.photos.slice(1).map(function (p, i) {
          return '<img src="' + pic(p, w) + '" alt="' + esc(x.name) + ", фото " + (i + 1) + '" loading="lazy">';
        }).join("");
      load3d(track.firstChild, x);
    } else if (spins(x)) {
      var list = x.frames ? Array.apply(null, Array(x.frames.n)).map(function (_, i) { return x.frames.k + "-s" + (i < 9 ? "0" : "") + (i + 1); }) : x.photos;
      track.innerHTML = '<div class="spin' + (x.frames ? " fr" : "") + '" role="img" aria-label="' + esc(x.name) + ': потяните в сторону, чтобы покрутить">' +
        '<div class="spin-st">' + list.map(function (p, i) {
          return '<img src="' + pic(p, x.frames ? 800 : w) + '" alt="" draggable="false"' + (x.frames && i ? ' class="off"' : "") + ">";
        }).join("") + '</div><span class="spin-h">' + ROT + "Потяните, чтобы покрутить</span></div>";
      spin = Spin(track.firstChild, list.length, !!x.frames);
    } else {
      track.innerHTML = x.photos.map(function (p, i) {
        return '<img src="' + pic(p, w) + '" alt="' + esc(x.name) + ", фото " + (i + 1) + '"' + (i > 1 ? ' loading="lazy"' : "") + ">";
      }).join("");
    }
    track.scrollLeft = 0;
    pv.classList.toggle("one", !!spin || x.photos.length < 2);
    $("pv-s").textContent = ST[x.status] || ""; $("pv-s").className = "pv-s card-s " + (x.status || "");
    $("pv-h").textContent = x.name;
    $("pv-z").textContent = x.size || ""; $("pv-z").hidden = !x.size;
    $("pv-t").textContent = x.text || ""; $("pv-t").hidden = !x.text;
    $("pv-p").textContent = price(x);
    var k = $("pv-k");
    if (!k && PERKS.length) {
      k = d.createElement("ul"); k.id = "pv-k"; k.className = "pv-k";
      k.innerHTML = PERKS.map(function (t) { return '<li><svg aria-hidden="true"><use href="#i-check"/></svg>' + esc(t) + "</li>"; }).join("");
      $("pv-p").insertAdjacentElement("afterend", k);
    }
    $("pv-o").hidden = x.status !== "order" && !x.rate;
    var f = $("pv-fav"); f.dataset.fav = x.id; f.dataset.t = x.name;
    var c = $("pv-cart");
    if (c) {
      c.dataset.cart = x.id; c.dataset.t = x.name + (x.size ? ", " + x.size : "");
      c.dataset.p = x.price || 0; c.dataset.img = "img/" + x.photos[0] + "-480.webp";
      c.classList.remove("ok"); c.querySelector("span").textContent = "В корзину";
    }
    if (window.AzizFav) window.AzizFav.paint();
    var more = items(x.sec).filter(function (y) { return y !== x; }).slice(0, 3), m = $("pv-more");
    m.hidden = !more.length;
    if (more.length) {
      m.querySelector("h3").textContent = "Ещё: " + ((secOf[x.sec] || {}).name || "").toLowerCase();
      m.querySelector("div").innerHTML = more.map(function (y) {
        return '<button type="button" data-pid="' + esc(y.id) + '"><img src="' + pic(y.photos[0], 480) + '" alt="" loading="lazy"' +
          (y.pos ? ' style="object-position:' + esc(y.pos) + '"' : "") + "><span>" + esc(y.name) + "</span></button>";
      }).join("");
    }
    pv.querySelector(".pv-i").scrollTop = 0;
    if (pv.scrollTop) pv.scrollTop = 0;
    pv.classList.remove("in"); void pv.offsetWidth; pv.classList.add("in");
    count();
  }
  function open(id, how) {
    var x = byId[id]; if (!x) return false;
    fill(x);
    if (how === "push") { history.pushState({ pv: id }, "", "#p-" + id); pushed = true; }
    else if (how === "replace") history.replaceState(history.state, "", "#p-" + id);
    if (!pv.open) A.show(pv);
    return true;
  }
  pv.addEventListener("close", function () {
    if (spin) { spin.kill(); spin = null; track.innerHTML = ""; }
    if (v3) { kill3d(); track.innerHTML = ""; }
    if (byPop) { byPop = false; return; }
    if (/^#p-/.test(location.hash)) {
      if (pushed) { pushed = false; history.back(); }
      else history.replaceState(null, "", location.pathname + location.search + (cur ? "#" + cur : ""));
    }
  });
  window.addEventListener("popstate", function () {
    var m = location.hash.match(/^#p-(.+)$/);
    if (m && byId[m[1]]) { open(m[1], "none"); return; }
    if (pv.open) { byPop = true; pushed = false; pv.close(); }
    if (box) show(location.hash.slice(1), false);
  });
  d.addEventListener("click", function (e) {
    var a = e.target.closest("[data-pid]");
    if (!a || !byId[a.dataset.pid]) return;
    if (a.tagName === "A" && (e.ctrlKey || e.metaKey || e.shiftKey)) return;  /* открыть в новой вкладке: страница товара */
    e.preventDefault();
    open(a.dataset.pid, pv.open ? "replace" : "push");
  });
  track.addEventListener("scroll", count, { passive: true });
  function go(n) {
    if (!it) return;
    if (spin) { spin.go(n); return; }
    var w = track.clientWidth, from = track.scrollLeft;
    var to = Math.max(0, Math.min(it.photos.length - 1, Math.round(from / w) + n)) * w;
    if (Math.abs(to - from) < 2) return;
    track.scrollTo({ left: to, behavior: calm ? "auto" : "smooth" });
    /* если браузер не прокрутил плавно, переключаем сразу */
    setTimeout(function () { if (Math.abs(track.scrollLeft - from) < 2) { track.scrollLeft = to; count(); } }, 450);
  }
  all("[data-pv]", pv).forEach(function (b) { b.addEventListener("click", function () { go(+b.dataset.pv); }); });
  pv.addEventListener("keydown", function (e) {
    if (e.target.closest("input,textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  });
  window.addEventListener("resize", function () {
    if (!pv.open || !it) return;
    var i = Math.round(track.scrollLeft / (track.clientWidth || 1));
    track.scrollLeft = i * track.clientWidth;
  });
  $("pv-ask").addEventListener("click", function () {
    /* название, размер, цена и ссылка: по ссылке WhatsApp покажет менеджеру фото этого товара */
    var x = it, lk = A.share ? A.share(x.id) : "", t = "Интересует: " + x.name;
    if (x.size) t += "\nРазмер: " + x.size;
    if (x.price) t += "\nЦена на сайте: " + A.fmt(x.price) + " ₽";
    if (lk) t += "\nФото: " + lk;
    if (x.price) t += "\nЕсть в наличии?";
    else if (x.rate || x.status === "order") t += "\nХочу похожую. Подскажите цену под мой размер.";
    else t += "\nПодскажите цену и наличие.";
    A.request(t, { img: pic(x.photos[0], 480) });
  });

  /* ---------- открыть раздел или товар по ссылке ---------- */
  var h = location.hash.slice(1), pm = h.match(/^p-(.+)$/);
  if (pm && byId[pm[1]]) { show("", false); open(pm[1], "none"); }
  else show(h, false);

  window.AzizCatalog = { open: function (id) { return open(id, pv.open ? "replace" : "push"); }, item: function (id) { return byId[id]; }, pic: pic };
})();
