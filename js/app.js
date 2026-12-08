/* Меню, работы, комплекты, заявки */
(function () {
  "use strict";
  var C = window.AZIZ, d = document;
  var $ = function (id) { return d.getElementById(id); };
  var all = function (q, r) { return Array.prototype.slice.call((r || d).querySelectorAll(q)); };
  var mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function pretty(p) { return "+7 " + p.slice(1, 4) + " " + p.slice(4, 7) + "-" + p.slice(7, 9) + "-" + p.slice(9); }
  /* ссылка на страницу товара t/<id>.html: WhatsApp показывает по ней в чате фото и название */
  var SITE = C.site ? C.site.replace(/\/?$/, "/") : "";
  function share(id) { return SITE && id ? SITE + "t/" + id + ".html" : ""; }

  /* ---------- телефон из настроек ---------- */
  all('a[href="tel:+79896660624"]').forEach(function (a) {
    a.href = "tel:+" + C.phone;
    if (/^\+7 989/.test(a.textContent.trim())) a.textContent = pretty(C.phone);
  });

  /* ---------- шапка и меню ---------- */
  var top = d.querySelector(".top"), nav = $("nav"), burger = d.querySelector(".burger");
  function onScroll() {
    top.classList.toggle("on", window.scrollY > 8);
    var max = d.documentElement.scrollHeight - window.innerHeight;
    top.style.setProperty("--sp", max > 0 ? Math.min(1, window.scrollY / max) : 0);
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  function menu(on) { nav.classList.toggle("on", on); burger.setAttribute("aria-expanded", on); }
  burger.addEventListener("click", function () { menu(!nav.classList.contains("on")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) menu(false); });
  d.addEventListener("click", function (e) { if (!e.target.closest(".top")) menu(false); });
  d.addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });

  /* ---------- открыто или закрыто, время московское ---------- */
  function state() {
    var now = new Date(Date.now() + 3 * 3600e3), day = now.getUTCDay(), h = now.getUTCHours() + now.getUTCMinutes() / 60;
    all("[data-open]").forEach(function (el) {
      var w = C.hours[el.dataset.open]; if (!w) return;
      var today = w.days.indexOf(day) >= 0, txt, yes = false;
      if (today && h >= w.from && h < w.to) { yes = true; txt = "Открыто до " + w.to + ":00"; }
      else if (today && h < w.from) txt = "Откроемся в " + w.from + ":00";
      else {
        var next = 1; while (next < 7 && w.days.indexOf((day + next) % 7) < 0) next++;
        txt = (next === 1 ? "Откроемся завтра в " : "Откроемся в понедельник в ") + w.from + ":00";
      }
      el.textContent = txt; el.classList.toggle("yes", yes);
    });
  }
  state(); setInterval(state, 60000);

  /* ---------- фильтр работ ---------- */
  var chips = all(".chips button"), works = all(".work");
  function filter(f) {
    if (!$("grid")) return;
    $("grid").dataset.f = f;
    chips.forEach(function (b) {
      var on = b.dataset.f === f;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
    });
    works.forEach(function (w) { w.hidden = f !== "all" && w.dataset.cat.split(" ").indexOf(f) < 0; });
  }
  chips.forEach(function (b) { b.addEventListener("click", function () { filter(b.dataset.f); }); });
  all("[data-go]").forEach(function (a) { a.addEventListener("click", function () { filter(a.dataset.go); }); });

  /* ---------- окна ---------- */
  var opener = null;
  function open(dlg) { opener = d.activeElement; dlg.showModal(); d.body.classList.add("lock"); }
  all("dialog").forEach(function (g) {
    g.addEventListener("click", function (e) { if (e.target === g || e.target.closest("[data-close]")) g.close(); });
    g.addEventListener("close", function () {
      if (!d.querySelector("dialog[open]")) { d.body.classList.remove("lock"); if (opener && opener.focus) opener.focus({ preventScroll: true }); }
    });
  });

  /* ---------- просмотр фото ---------- */
  var lb = $("lb"), img = $("lb-img"), cur = { list: [], i: 0, title: "" };
  function src(key, i, w) { return "img/" + (/^salon/.test(key) ? key : key + "-" + (i + 1)) + "-" + w + ".webp"; }
  function pic(key, i, w) { var p = src(key, i, w); return (window.AZIZ_IMG && window.AZIZ_IMG[p]) || p; }
  function paint() {
    var it = cur.list[cur.i], big = window.innerWidth * (window.devicePixelRatio || 1) > 900 ? 1200 : 800;
    img.src = pic(it.key, it.i, big);
    img.alt = cur.title + ", фото " + (cur.i + 1);
    $("lb-t").textContent = cur.title;
    $("lb-n").textContent = cur.list.length > 1 ? (cur.i + 1) + " из " + cur.list.length : "";
    var nx = cur.list[(cur.i + 1) % cur.list.length];
    if (nx !== it) new Image().src = pic(nx.key, nx.i, big);
  }
  function step(n) { cur.i = (cur.i + n + cur.list.length) % cur.list.length; paint(); }
  if (lb) {
  works.forEach(function (w) {
    w.querySelector(".shot").addEventListener("click", function () {
      cur.list = []; cur.i = 0; cur.title = w.querySelector("h3").textContent;
      for (var i = 0; i < +w.dataset.n; i++) cur.list.push({ key: w.dataset.set, i: i });
      lb.classList.toggle("one", cur.list.length < 2);
      paint(); open(lb);
    });
  });
  all("[data-step]", lb).forEach(function (b) { b.addEventListener("click", function () { step(+b.dataset.step); }); });
  lb.addEventListener("keydown", function (e) {
    if (cur.list.length < 2) return;
    if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1);
  });
  var sx = null;
  img.addEventListener("touchstart", function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  img.addEventListener("touchend", function (e) {
    if (sx === null || cur.list.length < 2) return;
    var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
  });
  $("lb-ask").addEventListener("click", function () {
    var t = cur.title, it = cur.list[cur.i] || {}, lk = share(it.key); lb.close();
    request("Понравилась работа: «" + t + "»." + (lk ? "\nФото: " + lk : "") + "\nХочу похожую.", { img: it.key ? pic(it.key, it.i, 480) : "" });
  });
  }

  /* ---------- комплект стол и стулья ---------- */
  var qty = 6, hasSet = !!$("set");
  /* фото товара: своё (img) или из каталога (pid) */
  function key(x) { return x.img || (x.pid ? "k-" + x.pid : ""); }
  function radios(box, name, list) {
    $(box).insertAdjacentHTML("beforeend", list.map(function (x, i) {
      var k = key(x), th = k ? '<img class="set-th" src="img/' + k + '-120.webp" width="54" height="54" alt="" loading="lazy">' : "";
      return '<label><input type="radio" name="' + name + '" value="' + x.id + '"' + (i ? "" : " checked") + '>' + th + '<span></span><b></b></label>';
    }).join(""));
    all("label", $(box)).forEach(function (l, i) {
      var p = list[i].name.split(", "), sp = l.querySelector("span"); sp.textContent = p.shift();
      if (p.length) { var sm = d.createElement("small"); sm.textContent = p.join(", "); sp.appendChild(sm); }
      l.querySelector("b").textContent = fmt(list[i].price) + "\u00a0₽";
    });
  }
  function pick(list, name) {
    var v = $("set").querySelector('input[name="' + name + '"]:checked');
    return list.filter(function (x) { return v && x.id === v.value; })[0] || list[0];
  }
  function total() {
    var t = pick(C.tables, "tb"), c = pick(C.chairs, "ch"), sum = t.price + c.price * qty;
    $("qty").textContent = qty; $("set-sum").textContent = fmt(sum) + "\u00a0₽";
    return { t: t, c: c, sum: sum };
  }
  /* большое фото слева: показывает то, что выбрали последним, плавно сменяясь */
  var kim = $("kit-im");
  function show(x, what) {
    if (!kim) return;
    var k = key(x), cap = kim.querySelector("figcaption"), name = x.name.split(", ")[0];
    cap.innerHTML = "<small></small><span></span><b></b>";
    cap.querySelector("small").textContent = what; cap.querySelector("span").textContent = name;
    cap.querySelector("b").textContent = fmt(x.price) + "\u00a0₽" + (what === "Стулья" ? " за штуку" : "");
    if (!k) return;
    var olds = all("img", kim), src = "img/" + k + "-800.webp";
    if (olds.length && olds[olds.length - 1].getAttribute("src") === src) return;
    var im = new Image();
    im.className = "nw"; im.alt = name; im.width = 800; im.height = 800; im.decoding = "async";
    im.srcset = "img/" + k + "-480.webp 480w, " + src + " 800w" + (x.img ? "" : ", img/" + k + "-1200.webp 1200w");
    im.sizes = "(max-width:900px) 92vw, 60vw"; im.src = src;
    var go = function () {
      kim.insertBefore(im, cap);
      requestAnimationFrame(function () { requestAnimationFrame(function () { im.classList.remove("nw"); }); });
      setTimeout(function () { olds.forEach(function (o) { if (o.parentNode) o.remove(); }); }, 600);
    };
    if (im.decode) im.decode().then(go, go); else im.onload = go;
  }
  if (hasSet) {
    radios("set-table", "tb", C.tables); radios("set-chair", "ch", C.chairs);
    $("set").addEventListener("change", function (e) {
      total();
      if (e.target.name === "tb") show(pick(C.tables, "tb"), "Стол");
      else if (e.target.name === "ch") show(pick(C.chairs, "ch"), "Стулья");
    });
    show(pick(C.tables, "tb"), "Стол");
    $("set").addEventListener("submit", function (e) { e.preventDefault(); });
    all("[data-q]").forEach(function (b) {
      b.addEventListener("click", function () { qty = Math.min(20, Math.max(0, qty + +b.dataset.q)); total(); });
    });
    total();
  }
  /* рассрочка и доставка: текст из config.js, чтобы менять в одном месте */
  all("[data-perk]").forEach(function (el) { var v = (C.perks || {})[el.dataset.perk]; if (v) el.textContent = v; });
  /* полоса товаров: стрелки листают на целую страницу карточек, мышью можно тянуть, пальцем листать */
  var calm = function () { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; };
  all(".hits").forEach(function (box) {
    var btns = all('[aria-controls="' + box.id + '"]');
    var step = function () { var c = box.children; return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : box.clientWidth; };
    var max = function () { return box.scrollWidth - box.clientWidth; };
    var upd = function () { btns.forEach(function (x) { x.disabled = +x.dataset.scroll < 0 ? box.scrollLeft <= 4 : box.scrollLeft >= max() - 4; }); };
    var go = function (left) { box.scrollTo({ left: Math.max(0, Math.min(max(), left)), behavior: calm() ? "auto" : "smooth" }); };
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var s = step(), n = Math.max(1, Math.round((box.clientWidth + 1) / s));
        go((Math.round(box.scrollLeft / s) + +b.dataset.scroll * n) * s);
      });
    });
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(box.scrollLeft + (e.key === "ArrowRight" ? 1 : -1) * step()); }
    });
    /* мышь: тянем ленту, отпустили — встаёт ровно по карточке; после перетаскивания клик не открывает товар */
    var id = null, x0 = 0, s0 = 0, moved = false, lx = 0, lt = 0, v = 0, tm, rel = false, relT = 0;
    /* докрутилась после отпускания: возвращаем привязку к карточкам и, если надо, доводим до ближайшей */
    var fin = function () {
      if (!rel) return; rel = false; clearTimeout(tm); box.classList.remove("drag");
      var s = step(), r = Math.round(box.scrollLeft / s) * s;
      if (Math.abs(box.scrollLeft - r) > 2 && box.scrollLeft < max() - 2) go(r);
    };
    box.addEventListener("scrollend", function () { if (Date.now() - relT > 150) fin(); });
    box.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      fin(); id = e.pointerId; x0 = lx = e.clientX; lt = e.timeStamp; s0 = box.scrollLeft; moved = false; v = 0;
    });
    box.addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 6) { moved = true; clearTimeout(tm); box.classList.add("drag"); try { box.setPointerCapture(id); } catch (er) {} }
      if (!moved) return;
      box.scrollLeft = s0 - dx;
      if (e.timeStamp > lt) { v = (e.clientX - lx) / (e.timeStamp - lt); lx = e.clientX; lt = e.timeStamp; }
    });
    var end = function (e) {
      if (e.pointerId !== id) return; id = null;
      if (!moved) return;
      var s = step(), to = Math.round((box.scrollLeft - Math.max(-2, Math.min(2, v)) * 180) / s) * s;
      go(to); rel = true; relT = Date.now(); clearTimeout(tm); tm = setTimeout(fin, 900);
    };
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
    box.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    box.addEventListener("dragstart", function (e) { e.preventDefault(); });
    box.addEventListener("scroll", upd, { passive: true }); window.addEventListener("resize", upd); upd();
  });
  all("[data-rate]").forEach(function (el) {
    el.textContent = C.showPrices ? "от " + fmt(C.rates[el.dataset.rate]) + "\u00a0₽ за метр" : "цену считаем под ваш размер";
  });

  /* ---------- заявка ---------- */
  var dlg = $("dlg"), body = "", rp = null;
  /* o.img: фото товара, его видно в окне заявки; в само сообщение уходит ссылка, по ней WhatsApp покажет фото */
  function request(text, o) {
    body = text;
    /* в окне строки «Фото: ссылка» не показываем, они уходят только в сообщение */
    var shown = text.replace(/\n[ \t]*[Фф]ото[^:\n]*: https?:\/\/\S+/g, "");
    if (shown !== text && !(o && o.img)) shown += "\n\nК товарам добавлены ссылки на их фото.";
    $("req-sum").textContent = shown.replace(/https?:\/\/\S+/g, "ссылка на фото");
    if (!rp) {
      rp = d.createElement("figure"); rp.className = "req-pic";
      rp.innerHTML = '<img alt="" width="96" height="96"><figcaption>Это фото менеджер увидит по ссылке в сообщении</figcaption>';
      $("req-sum").parentNode.insertBefore(rp, $("req-sum"));
    }
    var im = o && o.img;
    rp.hidden = !im;
    if (im) rp.querySelector("img").src = (window.AZIZ_IMG && window.AZIZ_IMG[im]) || im;
    links();
    open(dlg);
  }
  function full() {
    var name = $("f-name").value.trim(), city = $("f-city").value.trim(), msg = $("f-msg").value.trim();
    var t = "Здравствуйте! Пишу с сайта Aziz.\n\n" + body;
    if (msg) t += "\n\nПожелания: " + msg;
    if (city) t += "\nГород: " + city;
    if (name) t += "\nМеня зовут " + name + ".";
    return t;
  }
  /* сайт открыт внутри чужой страницы (например, для показа): там работает только обычная ссылка */
  var framed = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  function wa(text) {
    return (mobile && !framed ? "whatsapp://send?phone=" + C.whatsapp + "&text=" : "https://wa.me/" + C.whatsapp + "?text=") + encodeURIComponent(text);
  }
  function links() {
    var t = encodeURIComponent(full()), ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    $("alt-sms").href = "sms:+" + C.phone + (ios ? "&" : "?") + "body=" + t;
    $("alt-sms").hidden = !mobile;
    if (C.telegram) { $("alt-tg").href = "https://t.me/" + C.telegram + "?text=" + t; $("alt-tg").hidden = false; }
    if (C.max) { $("alt-max").href = C.max; $("alt-max").hidden = false; }
  }
  $("req").addEventListener("input", links);
  function go(text) {
    goal("whatsapp");
    if (framed) {
      var a = d.createElement("a");
      a.href = wa(text); a.target = "_blank"; a.rel = "noopener";
      d.body.appendChild(a); a.click(); a.remove();
      return;
    }
    if (mobile) location.href = wa(text);
    else window.open(wa(text), "_blank", "noopener");
  }
  $("req").addEventListener("submit", function (e) {
    e.preventDefault(); go(full());
    toast("Открываем WhatsApp. Нажмите там «Отправить».");
  });
  $("alt-copy").addEventListener("click", function () {
    var t = full();
    var ok = function () { toast("Текст скопирован. Вставьте его в любой чат с салоном."); };
    var old = function () {
      var a = d.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; dlg.appendChild(a);
      a.select(); try { d.execCommand("copy"); ok(); } catch (er) { toast("Не получилось скопировать. Позвоните нам."); } a.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, old); else old();
  });
  d.addEventListener("click", function (e) {
    var b = e.target.closest("[data-request]");
    if (b) {
      var k = b.dataset.request;
      if (k === "project") request(window.AzizBuilder.text());
      else if (k === "set") {
        var r = total(), lt = share(r.t.pid);
        request("Хочу комплект:\n• " + r.t.name + ", " + fmt(r.t.price) + "\u00a0₽" +
          (qty ? "\n• " + r.c.name + ", " + qty + " шт. по " + fmt(r.c.price) + "\u00a0₽" : "") + "\nИтого: " + fmt(r.sum) + "\u00a0₽" +
          (lt ? "\nФото стола: " + lt : ""), { img: r.t.pid ? "img/k-" + r.t.pid + "-480.webp" : "" });
      }
      else if (k === "item") request("Интересует: " + b.dataset.item + ".\nПодскажите цену и наличие.");
      else {
        var ws = b.closest("[data-set]"), key = ws && ws.dataset.set, lw = share(key);
        request("Понравилась работа: «" + b.dataset.item + "»." + (lw ? "\nФото: " + lw : "") + "\nХочу похожую.", { img: key ? pic(key, 0, 480) : "" });
      }
      return;
    }
    var w = e.target.closest("[data-wa]");
    if (w) {
      var hello = w.dataset.wa || "Здравствуйте! Пишу с сайта Aziz.";
      if (framed) { w.href = wa(hello); w.target = "_blank"; w.rel = "noopener"; return; }
      e.preventDefault(); go(hello);
    }
  });

  /* ---------- сообщение внизу ---------- */
  var tt;
  function toast(t) {
    var el = $("toast"), host = d.querySelector("dialog[open]") || d.body;
    host.appendChild(el); el.textContent = t; void el.offsetWidth; el.classList.add("on");
    clearTimeout(tt); tt = setTimeout(function () { el.classList.remove("on"); }, 2800);
  }

  window.AzizApp = {
    request: request, toast: toast, fmt: fmt, show: open, share: share,
    /* выбранный комплект стола и стульев: для корзины */
    set: function () { if (!hasSet) return null; var r = total(); r.qty = qty; return r; }
  };

  /* ---------- быстрая связь на телефоне: одна маленькая кнопка в углу, по нажатию три действия ----------
     Прячется на первом экране и у контактов: там те же кнопки и так на виду */
  var bar = d.querySelector(".bar");
  if (bar) {
    var bb = d.createElement("button");
    bb.type = "button"; bb.className = "bar-b";
    bb.setAttribute("aria-expanded", "false"); bb.setAttribute("aria-label", "Связаться с салоном");
    bb.innerHTML = '<svg class="o" aria-hidden="true"><use href="#i-wa"/></svg><svg class="c" aria-hidden="true"><use href="#i-x"/></svg>';
    bar.appendChild(bb); bar.classList.add("js");
    var barOpen = function (on) { bar.classList.toggle("open", on); bb.setAttribute("aria-expanded", on); };
    bb.addEventListener("click", function () { barOpen(!bar.classList.contains("open")); });
    bar.addEventListener("click", function (e) { if (e.target.closest("a")) barOpen(false); });
    d.addEventListener("click", function (e) { if (!bar.contains(e.target)) barOpen(false); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") barOpen(false); });
    var spots = all(".hero-s, .shero .btns, .foot, #kontakty"), seen = [];
    if (window.IntersectionObserver && spots.length) {
      var bio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var i = seen.indexOf(e.target); if (e.isIntersecting && i < 0) seen.push(e.target); if (!e.isIntersecting && i >= 0) seen.splice(i, 1); });
        bar.classList.toggle("away", seen.length > 0);
        if (seen.length) barOpen(false);
      });
      spots.forEach(function (el) { bio.observe(el); });
    }
  }

  /* ---------- Яндекс Метрика: номер счётчика в config.js. Цели: whatsapp, call (звонок), route (маршрут) ---------- */
  function goal(name) { try { if (window.ym && METRIKA) window.ym(METRIKA, "reachGoal", name); } catch (e) { /* без статистики */ } }
  var METRIKA = /^\d+$/.test(C.metrika || "") ? +C.metrika : 0;
  if (METRIKA) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = +new Date();
    var ms = d.createElement("script"); ms.async = true; ms.src = "https://mc.yandex.ru/metrika/tag.js"; d.head.appendChild(ms);
    window.ym(METRIKA, "init", { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
    d.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]"); if (!a) return;
      var h = a.getAttribute("href");
      if (/^tel:/.test(h)) goal("call");
      else if (/2gis\.|yandex\.ru\/maps/.test(h)) goal("route");
    }, true);
    /* о cookies говорим один раз */
    var seenCk = false; try { seenCk = localStorage.getItem("aziz-ck") === "1"; } catch (e) { seenCk = true; }
    if (!seenCk) {
      var ck = d.createElement("div");
      ck.className = "ck"; ck.setAttribute("role", "region"); ck.setAttribute("aria-label", "Cookies");
      ck.innerHTML = '<p>Сайт считает посещения через Яндекс Метрику (cookies). <a href="privacy.html">Подробнее</a></p><button type="button" class="btn line">Понятно</button>';
      ck.querySelector("button").addEventListener("click", function () { try { localStorage.setItem("aziz-ck", "1"); } catch (e) { /* приватный режим */ } ck.remove(); });
      d.body.appendChild(ck);
    }
  }

  /* ---------- карта и отзывы грузятся, только когда до них дошли ---------- */
  all("iframe[data-src]").forEach(function (fr) {
    var load = function () { fr.addEventListener("load", function () { fr.classList.add("ok"); }); fr.src = fr.dataset.src; };
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: "300px" });
      io.observe(fr);
    } else load();
  });
})();
