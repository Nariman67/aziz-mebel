/* Галерея работ: разделы, плитка фото, просмотр на весь экран */
(function () {
  "use strict";
  var G = window.AZIZ_GAL, d = document, A = window.AzizApp;
  var $ = function (id) { return d.getElementById(id); };
  var grid = $("gal"), tabs = $("gtabs"), lb = $("glb"), img = $("gl-img");
  if (!G || !grid) return;
  var cats = {}, list = [], cur = 0, f = "all";
  G.cats.forEach(function (c) { cats[c.id] = c; });
  var photos = G.photos.map(function (p) {
    var c = p[0].split("-")[0];
    return { id: p[0], c: c, w: p[1], h: p[2], max: p[3], src: p[4] };
  }).filter(function (p) { return cats[p.c]; });
  /* живые фото из салона лежат как img/f-<номер>-480|800|1200.webp */
  function pic(p, w) { return p.src ? "img/" + p.src + "-" + Math.min(w, 1200) + ".webp" : "img/g-" + p.id + "-" + w + ".webp"; }
  /* люстры и столы продаются готовыми, остальное делаем под размеры */
  var ASK = { sve: "Хочу такую", sto: "Хочу такие же", sal: "Хочу такую же" };
  function ask(p) { return ASK[p.c] || "Хочу похожую"; }

  /* ---------- разделы ---------- */
  var count = {};
  photos.forEach(function (p) { count[p.c] = (count[p.c] || 0) + 1; });
  tabs.innerHTML = '<button type="button" data-g="all" aria-pressed="true">Все <i>' + photos.length + "</i></button>" +
    G.cats.filter(function (c) { return count[c.id]; }).map(function (c) {
      return '<button type="button" data-g="' + c.id + '" aria-pressed="false">' + c.name + " <i>" + count[c.id] + "</i></button>";
    }).join("");
  tabs.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-g]"); if (!b || b.dataset.g === f) return;
    f = b.dataset.g;
    Array.prototype.forEach.call(tabs.children, function (x) { x.setAttribute("aria-pressed", x === b); });
    b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    draw();
    var y = grid.getBoundingClientRect().top + window.scrollY - (d.querySelector(".top").offsetHeight || 0) - tabs.parentNode.offsetHeight - 10;
    if (window.scrollY > y) window.scrollTo({ top: y });
    if (history.replaceState) history.replaceState(null, "", f === "all" ? location.pathname : "#" + f);
  });

  /* ---------- плитка ---------- */
  function draw() {
    list = photos.filter(function (p) { return f === "all" || p.c === f; });
    grid.innerHTML = list.map(function (p, i) {
      var c = cats[p.c];
      return '<button type="button" class="gp" data-i="' + i + '" aria-label="' + c.one + ': открыть фото">' +
        '<img src="' + pic(p, 480) + '" srcset="' + pic(p, 480) + " 480w, " + pic(p, 800) + ' 800w" sizes="(max-width:600px) 48vw, (max-width:960px) 31vw, 24vw"' +
        ' width="' + p.w + '" height="' + p.h + '" loading="' + (i < 8 ? "eager" : "lazy") + '" alt="' + c.one + (p.src ? ", в салоне Aziz в Каспийске" : ", работа салона Aziz") + '"></button>';
    }).join("");
    grid.classList.remove("in"); void grid.offsetWidth; grid.classList.add("in");
  }

  /* ---------- просмотр ---------- */
  function big(p) {
    var need = window.innerWidth * (window.devicePixelRatio || 1);
    return need > 900 && p.max >= 1200 ? (need > 1400 && p.max >= 1600 ? 1600 : 1200) : 800;
  }
  function paint() {
    var p = list[cur], c = cats[p.c];
    img.src = pic(p, big(p));
    img.alt = c.one + ", фото " + (cur + 1);
    $("gl-t").textContent = c.one;
    $("gl-n").textContent = (cur + 1) + " из " + list.length;
    $("gl-ask").textContent = ask(p);
    [1, -1].forEach(function (k) { var n = list[(cur + k + list.length) % list.length]; new Image().src = pic(n, big(n)); });
  }
  function step(n) { cur = (cur + n + list.length) % list.length; paint(); }
  grid.addEventListener("click", function (e) {
    var b = e.target.closest(".gp"); if (!b) return;
    cur = +b.dataset.i; lb.classList.toggle("one", list.length < 2); paint();
    if (A && A.show) A.show(lb); else lb.showModal();
  });
  Array.prototype.forEach.call(lb.querySelectorAll("[data-gstep]"), function (b) {
    b.addEventListener("click", function () { step(+b.dataset.gstep); });
  });
  lb.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1);
  });
  var sx = null;
  img.addEventListener("touchstart", function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  img.addEventListener("touchend", function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
  });
  $("gl-ask").addEventListener("click", function () {
    var p = list[cur], c = cats[p.c];
    lb.close();
    /* в сообщение уходит ссылка на это фото: WhatsApp покажет его менеджеру прямо в чате */
    var lk = A && A.share ? A.share("g-" + p.id) : "";
    if (A) A.request((p.src || ASK[p.c] ? "Понравилось фото из салона: " : "Понравилась работа из галереи: ") + c.one.toLowerCase() + "." +
      (lk ? "\nФото: " + lk : "") + "\n" + ask(p) + ".", { img: pic(p, 480) });
  });

  /* раздел из адреса: galereya.html#kuh */
  var h = location.hash.slice(1);
  if (cats[h] && count[h]) {
    f = h;
    Array.prototype.forEach.call(tabs.children, function (x) { x.setAttribute("aria-pressed", x.dataset.g === h); });
  }
  draw();
})();
