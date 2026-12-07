/* Избранное и корзина (у логотипа), совет дня с чертежом, подбор, появление блоков, огоньки на фоне */
(function () {
  "use strict";
  var d = document, A = window.AzizApp, B = window.AzizBuilder, C = window.AZIZ || {};
  if (!A) return;
  var $ = function (id) { return d.getElementById(id); };
  var all = function (q, r) { return Array.prototype.slice.call((r || d).querySelectorAll(q)); };
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function title(w) { return w.querySelector("h3").textContent; }
  function work(key) { return d.querySelector('.work[data-set="' + key + '"]'); }
  function pic(p) { return (window.AZIZ_IMG && window.AZIZ_IMG[p]) || p; }
  var CAT = window.AZIZ_CATALOG;
  function catItem(k) { return CAT ? CAT.items.filter(function (x) { return x.id === k; })[0] : null; }

  /* ---------- хрусталики-огоньки на фоне ---------- */
  if (!calm) {
    var sky = d.createElement("div");
    sky.className = "sky"; sky.setAttribute("aria-hidden", "true");
    sky.innerHTML = [[7, 16, 9, 7, 0], [21, 66, 6, 9, 2.5], [36, 8, 7, 8, 4], [55, 80, 11, 7.5, 1.2], [69, 22, 7, 9, 3.4],
      [84, 57, 9, 8, 0.6], [93, 12, 6, 10, 5], [12, 90, 8, 8.5, 2], [47, 40, 5, 11, 6]].map(function (p) {
      return '<i style="left:' + p[0] + "%;top:" + p[1] + "%;--s:" + p[2] + "px;--t:" + p[3] + "s;--d:" + p[4] + 's"></i>';
    }).join("");
    d.body.appendChild(sky);
  }

  /* ---------- избранное и корзина: общие для всех страниц ---------- */
  /* избранное: [{k, t}], корзина: [{k, t, p (цена за штуку, 0 = по запросу), q, img, note, ap (примерная)}] */
  function nameOf(k) {
    var w = work(k); if (w) return title(w);
    var it = catItem(k); return it ? it.name : "";
  }
  function imgOf(k) {
    if (/^(oreh|sery|mdf|salon|tv|devochka|belaya|baget|spalnya)/.test(k) && !catItem(k))
      return "img/" + (/^salon/.test(k) ? k : k + "-1") + "-480.webp";
    var it = catItem(k); return it ? "img/" + it.photos[0] + "-480.webp" : "";
  }
  function hrefOf(k) {
    if (work(k)) return "#raboty";
    if (catItem(k)) return "catalog.html#p-" + k;
    if (/^(oreh|sery|mdf|salon|tv|devochka|belaya|baget|spalnya)/.test(k)) return "index.html#raboty";
    return "";
  }
  /* ссылка с фото для сообщения: товар каталога, стол из комплекта или работа */
  function linkOf(k) {
    if (!A.share || /^proj-/.test(k)) return "";
    var tk = /^set-/.test(k) ? k.split("-")[1] : k;
    var t = (C.tables || []).filter(function (x) { return x.id === tk; })[0];
    if (t) return t.pid ? A.share(t.pid) : "";
    if (/^set-/.test(k) || (CAT && !catItem(k))) return "";
    return A.share(k);
  }
  function withLink(x) { var l = linkOf(x.k); return l ? "\n   фото: " + l : ""; }
  var fav = (store("aziz-fav") || []).map(function (x) {
    return typeof x === "string" ? { k: x, t: nameOf(x) } : x;
  }).filter(function (x) { return x && x.k && x.t; });
  var cart = (store("aziz-cart") || []).filter(function (x) { return x && x.k && x.t && x.q > 0; });
  function fi(k) { for (var i = 0; i < fav.length; i++) if (fav[i].k === k) return i; return -1; }
  function ci(k) { for (var i = 0; i < cart.length; i++) if (cart[i].k === k) return i; return -1; }
  function cartN() { return cart.reduce(function (s, x) { return s + x.q; }, 0); }
  function counts() {
    var n = cartN();
    all('[data-n="fav"],[data-n="fav-t"]').forEach(function (el) { el.textContent = fav.length; if (el.dataset.n === "fav") el.hidden = !fav.length; });
    all('[data-n="cart"],[data-n="cart-t"]').forEach(function (el) { el.textContent = n; if (el.dataset.n === "cart") el.hidden = !n; });
    all('.hb-b[data-drawer="fav"]').forEach(function (b) { b.classList.toggle("has", fav.length > 0); b.setAttribute("aria-label", "Избранное" + (fav.length ? ": " + fav.length : "")); });
    all('.hb-b[data-drawer="cart"]').forEach(function (b) { b.classList.toggle("has", n > 0); b.setAttribute("aria-label", "Корзина" + (n ? ": " + n : "")); });
  }
  function save() { store("aziz-fav", fav); store("aziz-cart", cart); counts(); paintDrawer(); }
  function favPaint() {
    all("[data-fav]").forEach(function (b) { b.setAttribute("aria-pressed", fi(b.dataset.fav) >= 0); });
    counts();
  }
  /* при изменении в другой вкладке */
  window.addEventListener("storage", function (e) {
    if (e.key !== "aziz-fav" && e.key !== "aziz-cart") return;
    fav = store("aziz-fav") || []; cart = store("aziz-cart") || []; favPaint(); paintDrawer();
  });

  function bump(b) { if (!b) return; b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
  /* сердечко или пакет улетает из кнопки в шапку */
  function fly(from, kind) {
    var hb = d.querySelector('.hb-b[data-drawer="' + kind + '"]');
    if (!hb) return;
    if (calm || !from || d.querySelector("dialog[open]") || !Element.prototype.animate) { bump(hb); return; }
    var a = from.getBoundingClientRect(), b = hb.getBoundingClientRect();
    var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    var el = d.createElement("i"), inner = d.createElement("b");
    el.className = "fly" + (kind === "cart" ? " bag" : "");
    el.style.left = x0 + "px"; el.style.top = y0 + "px";
    inner.style.display = "block"; inner.style.width = inner.style.height = "100%";
    inner.innerHTML = '<svg aria-hidden="true"><use href="#i-' + (kind === "cart" ? "bag" : "heart") + '"/></svg>';
    el.appendChild(inner); d.body.appendChild(el);
    var t = 760;
    el.animate([{ transform: "translateX(0)" }, { transform: "translateX(" + (x1 - x0) + "px)" }], { duration: t, easing: "cubic-bezier(.2,.6,.35,1)", fill: "forwards" });
    var an = inner.animate([
      { transform: "translateY(0) scale(.5)", opacity: 0 },
      { transform: "translateY(-26px) scale(1.35)", opacity: 1, offset: 0.2 },
      { transform: "translateY(" + (y1 - y0) + "px) scale(.5)", opacity: 0.85 }
    ], { duration: t, easing: "cubic-bezier(.55,0,.75,.4)", fill: "forwards" });
    an.onfinish = function () { el.remove(); bump(hb); };
  }

  /* карточки работ получают сердечко */
  all(".work").forEach(function (w) {
    var b = d.createElement("button");
    b.type = "button"; b.className = "fav"; b.dataset.fav = w.dataset.set; b.dataset.t = title(w);
    b.setAttribute("aria-label", "В избранное: " + title(w));
    b.innerHTML = '<svg aria-hidden="true"><use href="#i-heart"/></svg>';
    w.appendChild(b);
  });

  function addCart(x, btn) {
    var i = ci(x.k);
    if (i >= 0) cart[i].q = Math.min(99, cart[i].q + 1);
    else cart.push({ k: x.k, t: x.t, p: +x.p || 0, q: 1, img: x.img || "", note: x.note || "", ap: !!x.ap });
    save();
    fly(btn, "cart");
    if (btn) {
      var sp = btn.querySelector("span"), was = sp ? sp.textContent : "";
      btn.classList.add("ok");
      if (sp) sp.textContent = "В корзине";
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.classList.remove("ok"); if (sp) sp.textContent = was === "В корзине" ? "В корзину" : was; }, 1800);
    }
    if (!store("aziz-cart-seen")) { store("aziz-cart-seen", 1); setTimeout(function () { A.toast("Корзина у логотипа вверху. Отправить можно в WhatsApp."); }, calm ? 0 : 700); }
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  d.addEventListener("click", function (e) {
    var b = e.target.closest("[data-fav]");
    if (b && b.dataset.fav) {
      var i = fi(b.dataset.fav);
      if (i >= 0) fav.splice(i, 1);
      else { fav.push({ k: b.dataset.fav, t: b.dataset.t || nameOf(b.dataset.fav) }); fly(b, "fav"); }
      b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
      save(); favPaint();
      return;
    }
    var c = e.target.closest("[data-cart]");
    if (c && c.dataset.cart) { addCart({ k: c.dataset.cart, t: c.dataset.t || nameOf(c.dataset.cart), p: c.dataset.p, img: c.dataset.img || imgOf(c.dataset.cart) }, c); return; }
    if (e.target.closest("[data-cart-set]")) {
      var r = A.set && A.set(); if (!r) return;
      var tn = r.t.name.split(", ");
      addCart({ k: "set-" + r.t.id + "-" + r.c.id + "-" + r.qty, t: "Комплект: " + tn[0].replace("Стол ", "стол ") + (r.qty ? " и " + r.qty + " стул" + (r.qty === 1 ? "" : r.qty < 5 ? "а" : "ьев") : ""),
        p: r.sum, img: r.t.pid ? "img/k-" + r.t.pid + "-480.webp" : "img/stol-2-480.webp", note: (tn[1] || "") + (r.qty ? (tn[1] ? "; " : "") + r.c.name.toLowerCase() + " по " + A.fmt(r.c.price) + " ₽" : "") }, e.target.closest("[data-cart-set]"));
      return;
    }
    if (e.target.closest("[data-cart-project]") && B && B.summary) {
      var s = B.summary();
      addCart({ k: "proj-" + hash(s.join("|")), t: "Проект: " + s[0], p: C.showPrices ? B.price() : 0, ap: true, note: s.slice(1).join(", ") }, e.target.closest("[data-cart-project]"));
      return;
    }
    var o = e.target.closest("[data-drawer]");
    if (o) openDrawer(o.dataset.drawer);
  });
  window.AzizFav = { paint: favPaint };
  window.AzizCart = { add: function (x, btn) { addCart(x, btn); }, open: function (k) { openDrawer(k || "cart"); } };

  /* ---------- панель «Избранное | Корзина» ---------- */
  var drw = null, tab = "fav";
  var ICON = {
    fav: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 66S14 50 8 35C3 22 11 12 23 12c7 0 12 4 17 10 5-6 10-10 17-10 12 0 20 10 15 23-6 15-32 31-32 31z"/><path d="M58 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></svg>',
    cart: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M16 26h48l-4 42a4 4 0 0 1-4 3.6H24a4 4 0 0 1-4-3.6z"/><path d="M29 26v-5a11 11 0 0 1 22 0v5M30 44h20M40 34v20"/></svg>',
    ruler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18v8H3zM7 8v4M11 8v3M15 8v4M19 8v3"/></svg>'
  };
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; }
  function thumb(x) {
    var src = x.img || imgOf(x.k), h = hrefOf(x.k);
    var inner = src ? '<img src="' + esc(pic(src)) + '" alt="" loading="lazy">' : ICON.ruler;
    return h ? '<a class="di-im" href="' + esc(h) + '" data-go>' + inner + "</a>" : '<span class="di-im">' + inner + "</span>";
  }
  function build() {
    drw = d.createElement("dialog");
    drw.className = "drw"; drw.id = "drw"; drw.setAttribute("aria-label", "Избранное и корзина");
    drw.innerHTML = '<div class="drw-h"><div class="drw-tabs" role="tablist">' +
      '<button type="button" role="tab" data-tab="fav"><svg aria-hidden="true"><use href="#i-heart"/></svg>Избранное<i data-n="fav-t">0</i></button>' +
      '<button type="button" role="tab" data-tab="cart"><svg aria-hidden="true"><use href="#i-bag"/></svg>Корзина<i data-n="cart-t">0</i></button></div>' +
      '<button class="x" type="button" data-close aria-label="Закрыть"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div>' +
      '<div class="drw-b" id="drw-b" role="tabpanel"></div><div class="drw-f" id="drw-f"></div>';
    d.body.appendChild(drw);
    drw.addEventListener("click", function (e) {
      if (e.target === drw || e.target.closest("[data-close]")) { drw.close(); return; }
      var t = e.target.closest("[data-tab]"); if (t) { tab = t.dataset.tab; paintDrawer(); return; }
      if (e.target.closest("[data-go]")) { drw.close(); return; }
      var rm = e.target.closest("[data-rm]");
      if (rm) {
        var p = rm.dataset.rm.split(":"), list = p[0] === "fav" ? fav : cart;
        list.splice(+p[1], 1); save(); favPaint(); return;
      }
      var q = e.target.closest("[data-q]");
      if (q) {
        var n = +q.dataset.i, it = cart[n]; if (!it) return;
        it.q += +q.dataset.q;
        if (it.q < 1) cart.splice(n, 1);
        it.q = Math.min(99, it.q); save(); return;
      }
      var tc = e.target.closest("[data-tocart]");
      if (tc) {
        var f = fav[+tc.dataset.tocart]; if (!f) return;
        var cat = catItem(f.k);
        addCart({ k: f.k, t: f.t, p: cat && cat.price || 0, img: imgOf(f.k) }, tc);
        tab = "cart"; paintDrawer(); return;
      }
      var s = e.target.closest("[data-send]");
      if (s) { var text = s.dataset.send === "fav" ? favText() : cartText(); drw.close(); A.request(text); }
    });
    drw.addEventListener("close", function () { if (!d.querySelector("dialog[open]")) d.body.classList.remove("lock"); });
  }
  function favText() {
    return "Мне понравилось:\n" + fav.map(function (x) { return "• " + x.t + withLink(x); }).join("\n") + "\nПодскажите цену и сроки.";
  }
  function totals() {
    var sum = 0, ask = 0, ap = false;
    cart.forEach(function (x) { if (x.p) { sum += x.p * x.q; if (x.ap) ap = true; } else ask++; });
    return { sum: sum, ask: ask, ap: ap };
  }
  function cartText() {
    var T = totals();
    return "Хочу заказать:\n" + cart.map(function (x) {
      return "• " + x.t + (x.note ? " (" + x.note + ")" : "") + (x.q > 1 ? ", " + x.q + " шт." : "") +
        (x.p ? ", " + (x.ap ? "от " : "") + A.fmt(x.p * x.q) + " ₽" : ", цена по запросу") + withLink(x);
    }).join("\n") + (T.sum ? "\nИтого по ценам сайта: " + (T.ap ? "от " : "") + A.fmt(T.sum) + " ₽" : "") + "\nПодскажите наличие и сроки.";
  }
  function paintDrawer() {
    if (!drw) return;
    all("[data-tab]", drw).forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === tab); });
    var body = $("drw-b"), foot = $("drw-f");
    if (tab === "fav") {
      if (!fav.length) {
        body.innerHTML = '<div class="drw-empty">' + ICON.fav + "<b>Здесь будет то, что понравилось</b><span>Нажмите на сердечко на фото работы или в каталоге. Оно сохранится, даже если закрыть сайт.</span></div>";
        foot.hidden = true;
      } else {
        body.innerHTML = fav.map(function (x, i) {
          var cat = catItem(x.k), h = hrefOf(x.k);
          return '<div class="di">' + thumb(x) + "<div>" + (h ? '<a href="' + esc(h) + '" data-go><b>' + esc(x.t) + "</b></a>" : "<b>" + esc(x.t) + "</b>") +
            "<small>" + (cat ? (cat.price ? A.fmt(cat.price) + " ₽" : "Цена по запросу") : "Наша работа, сделаем похожую") + "</small>" +
            '<button type="button" class="di-add" data-tocart="' + i + '"><svg aria-hidden="true"><use href="#i-bag"/></svg>В корзину</button></div>' +
            '<button type="button" class="di-x" data-rm="fav:' + i + '" aria-label="Убрать из избранного"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div>';
        }).join("");
        foot.hidden = false;
        foot.innerHTML = '<p class="drw-note">Пришлём цены и сроки на всё, что вам понравилось.</p><div class="btns"><button class="btn red" type="button" data-send="fav"><svg aria-hidden="true"><use href="#i-wa"/></svg>Спросить цену в WhatsApp</button></div>';
      }
    } else {
      if (!cart.length) {
        body.innerHTML = '<div class="drw-empty">' + ICON.cart + "<b>Корзина пока пуста</b><span>Добавьте стол, комплект, вещь из каталога или проект из расчёта.</span></div>";
        foot.hidden = true;
      } else {
        body.innerHTML = cart.map(function (x, i) {
          return '<div class="di">' + thumb(x) + "<div><b>" + esc(x.t) + "</b>" + (x.note ? "<small>" + esc(x.note) + "</small>" : "") +
            '<span class="pr">' + (x.p ? (x.ap ? "от " : "") + A.fmt(x.p * x.q) + " ₽" : "Цена по запросу") + "</span>" +
            '<span class="di-q"><button type="button" data-q="-1" data-i="' + i + '" aria-label="Меньше">−</button><output>' + x.q + '</output><button type="button" data-q="1" data-i="' + i + '" aria-label="Больше">+</button></span></div>' +
            '<button type="button" class="di-x" data-rm="cart:' + i + '" aria-label="Убрать из корзины"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div>';
        }).join("");
        var T = totals();
        foot.hidden = false;
        foot.innerHTML = (T.sum ? '<div class="drw-tot"><span>Итого' + (T.ap ? ", примерно" : "") + "</span><b>" + (T.ap ? "от " : "") + A.fmt(T.sum) + " ₽</b></div>" : "") +
          '<p class="drw-note">' + (T.ask ? (T.sum ? "И ещё " : "") + T.ask + " " + plural(T.ask, "позиция", "позиции", "позиций") + " с ценой по запросу. " : "") +
          "Цены на сайте примерные. Точную цену и срок подтвердит менеджер.</p>" +
          '<div class="btns"><button class="btn red" type="button" data-send="cart"><svg aria-hidden="true"><use href="#i-wa"/></svg>Отправить заказ в WhatsApp</button></div>';
      }
    }
    counts();
  }
  function openDrawer(which) {
    tab = which === "cart" ? "cart" : "fav";
    if (!drw) build();
    paintDrawer();
    if (!drw.open) A.show(drw);
  }
  favPaint();

  /* ---------- совет на сегодня: текст и чертёж к нему ---------- */
  /* в чертежах: l — золотая линия, s — тонкая, d — размерная, k — красные засечки, w — пунктир, fl/fd — светлая и тёмная заливка */
  var tips = [
    ["Шкафы до потолка: сверху не копится пыль, а места для вещей становится больше.",
      '<path class="s" d="M24 18h312M24 206h312"/><rect class="l" x="64" y="20" width="232" height="74"/><path class="l" d="M64 44h232M122 20v74M180 20v74M238 20v74"/>' +
      '<rect class="l" x="60" y="136" width="240" height="6"/><rect class="l" x="64" y="142" width="232" height="58"/><path class="l" d="M122 142v58M180 142v58M238 142v58"/>' +
      '<path class="d" d="M318 20v74M310 20h16M310 94h16"/><path class="k" d="M314 24l8-8M314 98l8-8"/>' +
      '<text class="h" x="180" y="36" text-anchor="middle">антресоли</text><text x="180" y="120" text-anchor="middle">сверху нет пыли</text><text class="r" x="336" y="57" text-anchor="middle" transform="rotate(-90 336 57)">до потолка</text>'],
    ["Светлый верх и тёмный низ делают кухню выше и легче на вид.",
      '<path class="s" d="M24 206h300"/><rect class="fl" x="64" y="26" width="220" height="72"/><path class="sd" d="M119 26v72M174 26v72M229 26v72"/>' +
      '<rect class="l" x="60" y="136" width="228" height="6"/><rect class="fd" x="64" y="142" width="220" height="58"/><path class="s" d="M119 142v58M174 142v58M229 142v58"/>' +
      '<path class="l" d="M318 190V40M310 52l8-12 8 12"/><text class="i" x="174" y="66" text-anchor="middle">светлый верх</text><text x="174" y="176" text-anchor="middle">тёмный низ</text>' +
      '<text class="h" x="330" y="16" text-anchor="end">выше и легче</text>'],
    ["Мойку, плиту и холодильник удобно ставить в 1,2–2,7 метра друг от друга.",
      '<path class="s" d="M30 30h300v54H84v110H30z"/><rect class="l" x="110" y="42" width="44" height="30" rx="4"/><path class="l" d="M132 42v-6"/>' +
      '<rect class="l" x="222" y="42" width="44" height="30" rx="2"/><circle class="l" cx="234" cy="52" r="4"/><circle class="l" cx="254" cy="52" r="4"/><circle class="l" cx="234" cy="63" r="4"/><circle class="l" cx="254" cy="63" r="4"/>' +
      '<rect class="l" x="38" y="138" width="40" height="48" rx="3"/><path class="l" d="M38 152h40"/><path class="w" d="M132 74L244 74L58 146Z"/>' +
      '<text x="132" y="96" text-anchor="middle">мойка</text><text x="244" y="96" text-anchor="middle">плита</text><text x="92" y="170">холодильник</text><text class="r" x="226" y="128" text-anchor="middle">1,2–2,7 м</text>'],
    ["В нижних шкафах кухни ящики удобнее полок: всё видно сверху и не нужно тянуться вглубь шкафа.",
      '<path class="s" d="M36 198h290"/><rect class="l" x="54" y="38" width="134" height="6"/><rect class="s" x="60" y="44" width="122" height="152"/>' +
      '<path class="l" d="M68 58v32h182M250 48h7v46h-7zM68 106v30h142M210 98h7v44h-7z"/><path class="l" d="M182 150h7v42h-7z"/>' +
      '<rect class="s" x="86" y="74" width="22" height="16" rx="2"/><rect class="s" x="116" y="66" width="16" height="24" rx="2"/><rect class="s" x="142" y="76" width="34" height="14" rx="2"/><rect class="s" x="196" y="78" width="40" height="12" rx="2"/>' +
      '<rect class="s" x="88" y="120" width="30" height="16" rx="2"/><rect class="s" x="128" y="114" width="20" height="22" rx="2"/><rect class="s" x="160" y="124" width="36" height="12" rx="2"/>' +
      '<path class="l" d="M290 22v26M282 40l8 8 8-8"/><text class="h" x="290" y="16" text-anchor="middle">всё видно</text>'],
    ["Розетки на кухне ставят на 15–20 см выше столешницы.",
      '<rect class="s" x="40" y="18" width="280" height="44"/><path class="s" d="M110 18v44M180 18v44M250 18v44"/>' +
      '<rect class="l" x="30" y="150" width="300" height="8"/><rect class="s" x="36" y="158" width="288" height="44"/><path class="s" d="M132 158v44M228 158v44"/>' +
      '<rect class="l" x="146" y="102" width="62" height="28" rx="5"/><circle class="l" cx="163" cy="116" r="6.5"/><circle class="l" cx="191" cy="116" r="6.5"/>' +
      '<path class="d" d="M236 130v20M228 130h16M228 150h16"/><path class="k" d="M232 134l8-8M232 154l8-8"/><text class="r" x="250" y="145">15–20 см</text>' +
      '<path class="s" d="M70 150v-22q0-10 10-10h18q10 0 10 10v22M108 128h7l5 10M82 118v-6h14v6"/>'],
    ["Тёплая подсветка под верхними шкафами делает кухню уютной вечером.",
      '<path class="fg" d="M48 84h264l24 70H24z"/><rect class="l" x="40" y="22" width="280" height="58"/><path class="l" d="M110 22v58M180 22v58M250 22v58"/>' +
      '<path class="led" d="M48 84h264"/><rect class="l" x="24" y="154" width="312" height="8"/><path class="s" d="M30 162h300v40H30zM110 162v40M180 162v40M250 162v40"/>' +
      '<path class="s" d="M150 154v-16h12v16M170 154v-11h9v11M232 154c0-12 18-12 18 0"/><text class="h" x="180" y="126" text-anchor="middle">тёплый свет вечером</text>'],
    ["Шкаф для одежды на плечиках делают глубиной около 60 см.",
      '<rect class="l" x="76" y="62" width="248" height="96"/><path class="s" d="M80 110h240"/>' +
      '<path class="l" d="M100 72q7 38 0 76M122 72q7 38 0 76M144 72q7 38 0 76M166 72q7 38 0 76M188 72q7 38 0 76M210 72q7 38 0 76M232 72q7 38 0 76M254 72q7 38 0 76M276 72q7 38 0 76M298 72q7 38 0 76"/>' +
      '<path class="s" d="M76 164h126M198 170h126"/><path class="d" d="M50 62v96M42 62h16M42 158h16"/><path class="k" d="M46 66l8-8M46 162l8-8"/>' +
      '<text class="r" x="34" y="110" text-anchor="middle" transform="rotate(-90 34 110)">60 см</text><text class="h" x="200" y="44" text-anchor="middle">вид сверху</text><text x="200" y="192" text-anchor="middle">плечики входят целиком</text>'],
    ["Зеркало на двери шкафа-купе зрительно делает комнату больше.",
      '<path class="s" d="M20 206h320"/><rect class="l" x="96" y="22" width="168" height="182"/><path class="l" d="M180 22v182"/>' +
      '<path class="s" d="M110 28v170M124 28v170M138 28v170M152 28v170M166 28v170"/><rect class="fm" x="184" y="26" width="76" height="174"/>' +
      '<path class="s" d="M196 64l44-38M196 104l62-54M214 180l46-40"/><path class="l" d="M84 114H30M42 106l-12 8 12 8M276 114h54M318 106l12 8-12 8"/>' +
      '<text class="h" x="222" y="16" text-anchor="middle">зеркало</text><text x="138" y="16" text-anchor="middle">рифлёная</text>'],
    ["Между столом и стеной оставьте 70–80 см, чтобы свободно отодвинуть стул.",
      '<path class="l" d="M40 16v176"/><path class="s" d="M40 30l-10 10M40 60l-10 10M40 90l-10 10M40 120l-10 10M40 150l-10 10"/>' +
      '<rect class="l" x="190" y="50" width="134" height="116" rx="6"/><rect class="s" x="124" y="90" width="40" height="38" rx="5"/><path class="l" d="M118 88v42"/>' +
      '<path class="d" d="M40 192h150M190 184v16"/><path class="k" d="M36 196l8-8M186 196l8-8"/><text class="r" x="115" y="184" text-anchor="middle">70–80 см</text>' +
      '<path class="s" d="M172 109h12M150 140l-14 0"/><text class="h" x="257" y="112" text-anchor="middle">стол</text>'],
    ["За столом на одного человека нужно около 60 см края столешницы.",
      '<rect class="l" x="40" y="86" width="280" height="62" rx="4"/>' +
      '<rect class="s" x="57" y="48" width="36" height="28" rx="5"/><rect class="s" x="127" y="48" width="36" height="28" rx="5"/><rect class="s" x="197" y="48" width="36" height="28" rx="5"/><rect class="s" x="267" y="48" width="36" height="28" rx="5"/>' +
      '<path class="l" d="M57 46h36M127 46h36M197 46h36M267 46h36M57 188h36M127 188h36M197 188h36M267 188h36"/>' +
      '<rect class="s" x="57" y="158" width="36" height="28" rx="5"/><rect class="s" x="127" y="158" width="36" height="28" rx="5"/><rect class="s" x="197" y="158" width="36" height="28" rx="5"/><rect class="s" x="267" y="158" width="36" height="28" rx="5"/>' +
      '<path class="d" d="M40 28h280M40 22v12M110 22v12M180 22v12M250 22v12M320 22v12"/><path class="k" d="M36 32l8-8M106 32l8-8M176 32l8-8M246 32l8-8M316 32l8-8"/>' +
      '<text class="r" x="75" y="18" text-anchor="middle">60</text><text class="r" x="145" y="18" text-anchor="middle">60</text><text class="r" x="215" y="18" text-anchor="middle">60</text><text class="r" x="285" y="18" text-anchor="middle">60</text>'],
    ["Для детской выбирайте скруглённые углы и ручки без острых краёв.",
      '<rect class="l" x="40" y="40" width="150" height="160" rx="18"/><path class="s" d="M115 40v160"/><path class="l" d="M102 110v24M128 110v24"/>' +
      '<circle class="d" cx="176" cy="54" r="16"/><path class="d" d="M190 46l50-14"/><circle class="l" cx="282" cy="72" r="48"/>' +
      '<path class="l" d="M252 112V84a30 30 0 0 1 30-30h28"/><path class="d" d="M282 84l-21-21"/><text class="r" x="276" y="94">R</text><text class="h" x="282" y="142" text-anchor="middle">мягкий угол</text>'],
    ["Фасад с рамкой прощает мелкие следы от рук лучше, чем глянец.",
      '<rect class="l" x="50" y="22" width="110" height="160" rx="2"/><rect class="l" x="64" y="36" width="82" height="132"/><path class="s" d="M64 36l-14-14M146 36l14-14M64 168l-14 14M146 168l14 14"/>' +
      '<rect class="l" x="200" y="22" width="110" height="160" rx="2"/><path class="s" d="M214 60l44-34M214 96l70-56M236 178l70-56"/>' +
      '<ellipse class="k" cx="250" cy="122" rx="7" ry="9"/><ellipse class="k" cx="270" cy="142" rx="6" ry="8"/><ellipse class="k" cx="236" cy="150" rx="6" ry="8"/>' +
      '<text class="h" x="105" y="206" text-anchor="middle">рамка</text><text x="255" y="206" text-anchor="middle">глянец</text>'],
    ["Перед замером уберите от стен то, что мешает: так размеры будут точнее.",
      '<path class="l" d="M24 40h312"/><path class="s" d="M40 40l10-10M80 40l10-10M120 40l10-10M160 40l10-10M200 40l10-10M240 40l10-10M280 40l10-10M320 40l10-10"/>' +
      '<path class="d" d="M40 62h260"/><path class="s" d="M40 56v12M60 59v6M80 56v12M100 59v6M120 56v12M140 59v6M160 56v12M180 59v6M200 56v12M220 59v6M240 56v12M260 59v6M280 56v12"/>' +
      '<rect class="l" x="296" y="50" width="34" height="26" rx="5"/><rect class="s" x="80" y="124" width="58" height="46" rx="3"/><path class="l" d="M109 84v28M101 104l8 8 8-8"/>' +
      '<path class="s" d="M210 122h40v34h-40zM210 122v-26M216 156v20M244 156v20"/><path class="l" d="M230 84v18M222 94l8 8 8-8"/><text class="r" x="180" y="206" text-anchor="middle">свободная стена: точный замер</text>'],
    ["Купили технику заранее? Возьмите в салон её размеры, шкафы сделаем точно под неё.",
      '<path class="s" d="M196 40l44-22v130l-44 22M70 40l44-22h126"/><rect class="l" x="70" y="40" width="126" height="130" rx="4"/><rect class="l" x="84" y="74" width="98" height="78" rx="3"/>' +
      '<path class="l" d="M84 56h98"/><circle class="l" cx="96" cy="48" r="3"/><circle class="l" cx="110" cy="48" r="3"/><circle class="l" cx="170" cy="48" r="3"/>' +
      '<path class="d" d="M70 190h126M70 182v16M196 182v16M52 40v130M44 40h16M44 170h16"/><path class="k" d="M66 194l8-8M192 194l8-8M48 44l8-8M48 174l8-8"/>' +
      '<text x="133" y="212" text-anchor="middle">ширина</text><text x="36" y="105" text-anchor="middle" transform="rotate(-90 36 105)">высота</text><text x="262" y="96">глубина</text><text class="h" x="300" y="150" text-anchor="middle">Ш × В × Г</text>']
  ];
  var DEFS = '<defs><linearGradient id="tipg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD58F" stop-opacity=".5"/><stop offset="1" stop-color="#FFD58F" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="tipm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9F0F4" stop-opacity=".34"/><stop offset="1" stop-color="#B9C6D6" stop-opacity=".1"/></linearGradient></defs>';
  var now = new Date(), day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5), ti = day % tips.length, tipSeen = false;
  function tipArt() {
    var box = $("tip-art"); if (!box) return;
    box.innerHTML = '<svg viewBox="0 0 360 224">' + DEFS + tips[ti][1] + "</svg>";
    all("path,rect,circle,ellipse", box).forEach(function (el) { el.setAttribute("pathLength", "1"); });
  }
  function tipPaint(art) {
    $("tip").textContent = tips[ti][0];
    if ($("tip-n")) $("tip-n").textContent = (ti < 9 ? "0" : "") + (ti + 1) + " / " + tips.length;
    if (art) tipArt();
  }
  function tipGo(n) {
    ti = (ti + n + tips.length) % tips.length; var p = $("tip");
    p.classList.remove("swap"); void p.offsetWidth; p.classList.add("swap"); tipPaint(true);
  }
  if ($("tip")) {
    $("tip-d").textContent = "Совет на " + now.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
    $("tip-next").addEventListener("click", function () { tipGo(1); });
    if ($("tip-prev")) $("tip-prev").addEventListener("click", function () { tipGo(-1); });
    tipPaint(false);
    /* чертёж рисуется, когда до него долистали */
    var art = $("tip-art");
    if (art && window.IntersectionObserver && !calm) {
      var to = new IntersectionObserver(function (en) { if (en[0].isIntersecting && !tipSeen) { tipSeen = true; tipArt(); to.disconnect(); } }, { threshold: 0.35 });
      to.observe(art);
    } else tipArt();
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
      $("q-price").textContent = C.showPrices ? "Примерно от " + A.fmt(ans.price) + " ₽" : "Цену посчитаем под ваш размер";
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
          (C.showPrices ? "\nПо расчёту на сайте: примерно от " + A.fmt(ans.price) + " ₽" : "") +
          "\nПонравились работы: " + ans.works.join(", ") + ".");
      }
    });
    q.addEventListener("submit", function (e) { e.preventDefault(); });
    go(0);
  }

  /* ---------- факты: золотой свет идёт за курсором ---------- */
  var facts = d.querySelector(".facts");
  if (facts) facts.addEventListener("pointermove", function (e) {
    var li = e.target.closest("li"); if (!li || e.pointerType !== "mouse") return;
    var r = li.getBoundingClientRect();
    li.style.setProperty("--mx", (e.clientX - r.left) + "px"); li.style.setProperty("--my", (e.clientY - r.top) + "px");
  });

  /* ---------- блоки плавно появляются ---------- */
  /* .facts и .doc получают класс in: иконки дорисовываются, на договоре ставится печать */
  var mark = all(".facts, .doc");
  if (calm || !window.IntersectionObserver) mark.forEach(function (el) { el.classList.add("in"); });
  else {
    var mo = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); mo.unobserve(e.target); } });
    }, { threshold: 0.35 });
    mark.forEach(function (el) { mo.observe(el); });
  }
  if (!calm && window.IntersectionObserver) {
    var els = all(".sec .head, .grid .work, .item, .set, .mat li, .steps ol li, .steps-b > *, .rq, .rv-live, .qa details, .cph, .place, .quiz-in > *, .tip-t, .tip-art, .card, .otile, .deal-t, .deal-l li, .wk-pts li, .wk-cta > *");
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
