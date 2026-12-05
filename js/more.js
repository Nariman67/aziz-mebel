/* Подбор, избранное, совет дня, появление блоков */
(function () {
  "use strict";
  var d = document, A = window.AzizApp, B = window.AzizBuilder;
  if (!A) return;
  var $ = function (id) { return d.getElementById(id); };
  var all = function (q, r) { return Array.prototype.slice.call((r || d).querySelectorAll(q)); };
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function title(w) { return w.querySelector("h3").textContent; }
  function work(key) { return d.querySelector('.work[data-set="' + key + '"]'); }

  /* ---------- избранное ---------- */
  /* общее для всех страниц: хранится как [{k: имя, t: название}] */
  var bar = $("favbar"), CAT = window.AZIZ_CATALOG;
  function name(k) {
    var w = work(k); if (w) return title(w);
    var it = CAT && CAT.items.filter(function (x) { return x.id === k; })[0];
    return it ? it.name : "";
  }
  var fav = (store("aziz-fav") || []).map(function (x) {
    return typeof x === "string" ? { k: x, t: name(x) } : x;
  }).filter(function (x) { return x && x.k && x.t; });
  function idx(k) { for (var i = 0; i < fav.length; i++) if (fav[i].k === k) return i; return -1; }
  function favPaint() {
    all("[data-fav]").forEach(function (b) { b.setAttribute("aria-pressed", idx(b.dataset.fav) >= 0); });
    if (bar) { bar.hidden = !fav.length; $("favn").textContent = "Избранное: " + fav.length; }
    store("aziz-fav", fav);
  }
  all(".work").forEach(function (w) {
    var b = d.createElement("button");
    b.type = "button"; b.className = "fav"; b.dataset.fav = w.dataset.set; b.dataset.t = title(w);
    b.setAttribute("aria-label", "В избранное: " + title(w));
    b.innerHTML = '<svg aria-hidden="true"><use href="#i-heart"/></svg>';
    w.appendChild(b);
  });
  d.addEventListener("click", function (e) {
    var b = e.target.closest("[data-fav]");
    if (!b || !b.dataset.fav) return;
    var i = idx(b.dataset.fav);
    if (i >= 0) fav.splice(i, 1);
    else { fav.push({ k: b.dataset.fav, t: b.dataset.t || name(b.dataset.fav) }); A.toast("Сохранили в избранное. Оно останется, когда вернётесь."); }
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
    favPaint();
  });
  if (bar) bar.addEventListener("click", function () {
    A.request("Мне понравилось:\n" + fav.map(function (x) { return "• " + x.t; }).join("\n") + "\nПодскажите цену.");
  });
  window.AzizFav = { paint: favPaint };
  favPaint();

  /* ---------- совет на сегодня ---------- */
  var tips = [
    "Шкафы до потолка: сверху не копится пыль, а места для вещей становится больше.",
    "Светлый верх и тёмный низ делают кухню выше и легче на вид.",
    "Мойка, плита и холодильник: между ними удобно держать от 1,2 до 2,7 метра.",
    "В нижних шкафах кухни ящики удобнее полок: всё видно сверху, ничего не надо доставать с коленей.",
    "Розетки над столешницей ставят примерно на 15–20 см выше её поверхности.",
    "Тёплая подсветка под верхними шкафами делает кухню уютной вечером.",
    "Шкаф для одежды на плечиках делают глубиной около 60 см.",
    "Зеркало на двери шкафа-купе зрительно делает комнату больше.",
    "Между столом и стеной оставьте 70–80 см, чтобы свободно отодвинуть стул.",
    "За столом на одного человека нужно около 60 см края столешницы.",
    "Для детской выбирайте скруглённые углы и ручки без острых краёв.",
    "Фасад с рамкой прощает мелкие следы от рук лучше, чем глянец.",
    "Перед замером уберите от стен то, что мешает: так размеры будут точнее.",
    "Купили технику заранее? Возьмите в салон её размеры, шкафы сделаем точно под неё."
  ];
  var now = new Date(), day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5), ti = day % tips.length;
  function tipPaint() { $("tip").textContent = tips[ti]; }
  if ($("tip")) {
    $("tip-d").textContent = "Совет на " + now.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
    $("tip-next").addEventListener("click", function () {
      ti = (ti + 1) % tips.length; var p = $("tip");
      p.classList.remove("swap"); void p.offsetWidth; p.classList.add("swap"); tipPaint();
    });
    tipPaint();
  }

  /* ---------- подбор за три вопроса ---------- */
  var q = $("quiz");
  if (q && B) {
    var ans = {}, steps = all(".q-step", q), res = q.querySelector(".q-res");
    var NAMES = {
      kitchen: "Кухня", wardrobe: "Шкаф или купе", tv: "ТВ-зона", kids: "Детская", hall: "Прихожая",
      light: "светлый и простой", wood: "тёплое дерево", classic: "классика с рамкой", dark: "тёмный и строгий",
      s: "небольшой", m: "средний", l: "большой"
    };
    var LEN = { kitchen: [2200, 3000, 3000], wardrobe: [1600, 2400, 3600], kids: [1600, 2400, 3600], tv: [3000, 4000, 5200], hall: [1600, 2400, 3400] };
    var COL = {
      light: ["white", "grey", "flat"], wood: ["milk", "walnut", "flat"],
      classic: ["white", "milk", "frame"], dark: ["graph", "walnut", "flat"]
    };
    var LOOK = { light: ["sery", "mdf"], wood: ["oreh", "tv"], classic: ["belaya", "baget"], dark: ["salon-2", "salon-1"] };
    var FIRST = { kitchen: [], wardrobe: ["spalnya"], tv: ["tv"], kids: ["devochka"], hall: [] };
    function go(n) {
      steps.forEach(function (s, i) { s.hidden = i !== n; });
      res.hidden = n < steps.length;
      all(".qbar i", q.parentNode).forEach(function (b, i) { b.classList.toggle("on", i < n + (n >= steps.length ? 0 : 1)); });
      $("qn").textContent = n < steps.length ? "Вопрос " + (n + 1) + " из " + steps.length : "Готово";
    }
    function sizeLabels() {
      var k = ans.t === "kitchen";
      all('[data-v="s"] small, [data-v="m"] small, [data-v="l"] small', q).forEach(function (el, i) {
        el.textContent = k ? ["до 2,5 м", "2,5–3,5 м", "больше 3,5 м, угловая"][i] : ["до 2 м", "2–3 м", "больше 3 м"][i];
      });
    }
    function result() {
      var t = ans.t, c = COL[ans.st], i = { s: 0, m: 1, l: 2 }[ans.sz];
      var p = { type: t === "kids" ? "wardrobe" : t, a: LEN[t][i], top: c[0], bottom: c[1], face: c[2], night: false };
      if (t === "kids") p.top = ans.st === "dark" ? "graph" : "pink";
      if (t === "kitchen") { p.form = ans.sz === "l" ? "corner" : "straight"; p.b = 1800; }
      B.preset(p);
      var keys = [];
      FIRST[t].concat(LOOK[ans.st]).forEach(function (k) { if (keys.indexOf(k) < 0 && work(k)) keys.push(k); });
      keys = keys.slice(0, 3);
      var box = q.querySelector(".q-works");
      box.innerHTML = "";
      keys.forEach(function (k) {
        var w = work(k), im = w.querySelector("img"), btn = d.createElement("button");
        btn.type = "button";
        btn.innerHTML = '<i class="q-im"><img alt="" width="300" height="400"></i><span></span>';
        btn.querySelector("img").src = im.currentSrc || im.src;
        btn.querySelector("span").textContent = title(w);
        btn.setAttribute("aria-label", title(w) + ": открыть фото");
        btn.addEventListener("click", function () { w.querySelector(".shot").click(); });
        box.appendChild(btn);
      });
      ans.works = keys.map(function (k) { return "«" + title(work(k)) + "»"; });
      ans.price = B.price();
      $("q-price").textContent = window.AZIZ.showPrices ? "Примерно от " + A.fmt(ans.price) + " ₽" : "Цену посчитаем под ваш размер";
      go(steps.length);
    }
    q.addEventListener("click", function (e) {
      var o = e.target.closest("[data-v]");
      if (o) {
        var st = o.closest(".q-step"), n = steps.indexOf(st);
        ans[st.dataset.k] = o.dataset.v;
        all("[data-v]", st).forEach(function (x) { x.classList.toggle("on", x === o); });
        if (n === 0) sizeLabels();
        setTimeout(function () { if (n + 1 < steps.length) go(n + 1); else result(); }, calm ? 0 : 160);
        return;
      }
      if (e.target.closest(".q-back")) { var cur = steps.filter(function (s) { return !s.hidden; })[0]; go(Math.max(0, steps.indexOf(cur) - 1)); }
      if (e.target.closest(".q-again")) { ans = {}; all("[data-v]", q).forEach(function (x) { x.classList.remove("on"); }); go(0); }
      if (e.target.closest(".q-send")) {
        A.request("Прошёл подбор на сайте.\n• Что нужно: " + NAMES[ans.t] + "\n• Стиль: " + NAMES[ans.st] + "\n• Размер: " + NAMES[ans.sz] +
          (window.AZIZ.showPrices ? "\nПо расчёту на сайте: примерно от " + A.fmt(ans.price) + " ₽" : "") +
          "\nПонравились работы: " + ans.works.join(", ") + ".");
      }
    });
    q.addEventListener("submit", function (e) { e.preventDefault(); });
    go(0);
  }

  /* ---------- блоки плавно появляются ---------- */
  if (!calm && window.IntersectionObserver) {
    var els = all(".sec .head, .grid .work, .item, .set, .mat li, .steps ol li, .steps-b > *, .rev blockquote, .qa details, .cph, .place, .quiz-in > *, .tip, .card, .walkad-in > *, .wk-pts li, .wk-cta > *");
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    els.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.9 && r.bottom > 0) return;
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty("--d", (i % 4) * 80 + "ms");
      el.classList.add("rv"); io.observe(el);
    });
  }
})();
