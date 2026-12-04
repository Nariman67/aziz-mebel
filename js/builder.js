/* Чертёж мебели и расчёт цены */
(function () {
  "use strict";
  var C = window.AZIZ;
  var root = document.getElementById("builder");
  if (!root) return;

  var svg = document.getElementById("drawing");
  var KEY = "aziz-project";
  var COLORS = {
    milk:    { n: "Молочный", c: "#E7E1D5" },
    white:   { n: "Белый",    c: "#F7F6F3" },
    beige:   { n: "Бежевый",  c: "#BFB3A3" },
    grey:    { n: "Серый",    c: "#8E9492" },
    graph:   { n: "Графит",   c: "#4B4E50" },
    walnut:  { n: "Под орех", c: "#6E4D3A" },
    pink:    { n: "Пудровый", c: "#C88A84" }
  };
  var TYPES = {
    kitchen:  { n: "Кухня",            a: [1200, 6000, 3000], h: [2300, 3200, 2700], topL: "Верх", botL: "Низ" },
    wardrobe: { n: "Шкаф",             a: [800, 5000, 2400],  h: [2000, 3200, 2600], topL: "Двери" },
    sliding:  { n: "Шкаф-купе",        a: [1200, 5000, 2400], h: [2000, 3200, 2500], topL: "Двери" },
    tv:       { n: "Шкаф с ТВ-зоной",  a: [2400, 6000, 4000], h: [2200, 3200, 2700], topL: "Двери", botL: "Ниша" },
    hall:     { n: "Прихожая",         a: [1400, 4500, 2400], h: [2000, 3200, 2500], topL: "Двери", botL: "Мягкая панель" }
  };
  var DEF = { type: "kitchen", form: "straight", a: 3000, b: 1800, c: 1800, h: 2700,
              top: "milk", bottom: "walnut", face: "flat", ceil: true, vitrine: true, tech: true, mirror: true, night: false };
  var DEF_COL = { kitchen: ["milk", "walnut"], wardrobe: ["white", "walnut"], sliding: ["beige", "walnut"],
                  tv: ["white", "walnut"], hall: ["milk", "beige"] };
  var s = load();

  function load() {
    var o = {};
    for (var k in DEF) o[k] = DEF[k];
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "{}");
      for (var q in DEF) if (typeof v[q] === typeof DEF[q]) o[q] = v[q];
    } catch (e) { /* память браузера закрыта */ }
    if (!TYPES[o.type]) o.type = "kitchen";
    if (!COLORS[o.top]) o.top = "milk";
    if (!COLORS[o.bottom]) o.bottom = "walnut";
    if (["straight", "corner", "u"].indexOf(o.form) < 0) o.form = "straight";
    if (["flat", "frame"].indexOf(o.face) < 0) o.face = "flat";
    clamp(o);
    return o;
  }
  function clamp(o) {
    var t = TYPES[o.type];
    o.a = lim(o.a, t.a[0], t.a[1]);
    o.b = lim(o.b, 1000, 4500);
    o.c = lim(o.c, 1000, 4500);
    o.h = lim(o.h, t.h[0], t.h[1]);
  }
  function lim(v, a, b) { v = Math.round(v / 10) * 10; return Math.min(b, Math.max(a, v || a)); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* не страшно */ } }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function metres(mm) { return (mm / 1000).toFixed(2).replace(/0$/, "").replace(".", ","); }

  /* ---------- рисование ---------- */
  var out, k, lit;
  /* то, что светится вечером, рисуем ещё раз поверх затемнения */
  function keep(i) { lit.push.apply(lit, out.slice(i)); }
  function only(fn) { var i = out.length; fn(); lit.push.apply(lit, out.splice(i)); }
  function R(x, y, w, h, fill, extra) {
    out.push('<rect style="--i:' + out.length + '" x="' + (x * k).toFixed(1) + '" y="' + (y * k).toFixed(1) + '" width="' + Math.max(0, w * k).toFixed(1) +
      '" height="' + Math.max(0, h * k).toFixed(1) + '" fill="' + fill + '"' + (extra || "") + "/>");
  }
  function L(x1, y1, x2, y2, col, w, extra) {
    out.push('<line style="--i:' + out.length + '" x1="' + (x1 * k).toFixed(1) + '" y1="' + (y1 * k).toFixed(1) + '" x2="' + (x2 * k).toFixed(1) +
      '" y2="' + (y2 * k).toFixed(1) + '" stroke="' + col + '" stroke-width="' + (w || 1) + '"' + (extra || "") + "/>");
  }
  function fillOf(id) { return id === "walnut" ? "url(#wood)" : COLORS[id].c; }
  function edge(id) { return id === "graph" || id === "walnut" ? "rgba(0,0,0,.55)" : "rgba(23,21,47,.34)"; }
  /* один фасад */
  function F(x, y, w, h, id) {
    R(x, y, w, h, fillOf(id), ' stroke="' + edge(id) + '" stroke-width="1"');
    if (s.face === "frame" && w > 160 && h > 150) {
      var m = Math.min(70, w * 0.16, h * 0.2);
      R(x + m, y + m, w - 2 * m, h - 2 * m, "none", ' stroke="' + edge(id) + '" stroke-width="1"');
      R(x + m * 1.35, y + m * 1.35, w - 2.7 * m, h - 2.7 * m, "none", ' stroke="rgba(255,255,255,.35)" stroke-width="1"');
    }
  }
  function grip(x, y, w) { R(x, y, w, 22, "#1B1B1D"); }
  function bar(x, y, h) { R(x, y, 24, h, "#A98445"); }

  function kitchenWall(x0, len, H, main, last) {
    var top = function (z) { return H - z; };
    var PL = 100, LOW = 820, WT = 860, UP = 1450, UPT = Math.min(2170, H - 60);
    R(x0, 0, len, H, "#F4F1EC");
    R(x0, top(UP), len, UP - WT, "#E9E3DA");
    for (var v = 0; v < 4; v++) {
      var vx = x0 + len * (0.08 + v * 0.25);
      out.push('<path d="M' + (vx * k).toFixed(1) + " " + (top(WT + 60) * k).toFixed(1) + " q" + (len * 0.06 * k).toFixed(1) + " " +
        (-250 * k).toFixed(1) + " " + (len * 0.17 * k).toFixed(1) + " " + (-430 * k).toFixed(1) +
        '" fill="none" stroke="rgba(120,100,80,.22)" stroke-width="1"/>');
    }
    var col = main && s.tech && len >= 1700 ? 600 : 0;
    var vit = main && s.vitrine && len - col >= 1500 ? 500 : 0;
    var L0 = len - col;
    /* низ */
    R(x0, top(PL), len, PL, "#2A2A2C");
    var n = Math.max(1, Math.round(L0 / 600)), w = L0 / n;
    var hob = main ? Math.min(n - 1, Math.max(n > 1 ? 1 : 0, Math.round(n * 0.66))) : -1;
    var sink = main ? Math.max(0, Math.min(hob - 1, 1)) : -1;
    if (main && n === 1) sink = -1;
    for (var i = 0; i < n; i++) {
      var x = x0 + i * w;
      if (i === hob && !col) {
        R(x, top(LOW), w, LOW - PL, "#18181A", ' stroke="#000"');
        R(x + w * 0.12, top(LOW - 190), w * 0.76, 360, "#2B2E33");
        L(x + w * 0.16, top(LOW - 130), x + w * 0.84, top(LOW - 130), "#8B8E93", 2);
      } else if (i % 2 === 0 || i === hob) {
        var hh = (LOW - PL) / 2;
        F(x, top(LOW), w, hh, s.bottom); F(x, top(LOW - hh), w, hh, s.bottom);
        grip(x + w * 0.3, top(LOW) + 6, w * 0.4); grip(x + w * 0.3, top(LOW - hh) + 6, w * 0.4);
      } else {
        F(x, top(LOW), w, LOW - PL, s.bottom);
        grip(x + w * 0.3, top(LOW) + 6, w * 0.4);
      }
    }
    R(x0, top(WT), L0, WT - LOW + 8, "#DCD5CA", ' stroke="rgba(23,21,47,.35)"');
    if (sink >= 0 && sink !== hob) {
      var sx = x0 + (sink + 0.5) * w;
      R(sx - 200, top(WT) - 6, 400, 14, "#1B1B1D");
      out.push('<path d="M' + (sx * k).toFixed(1) + " " + (top(WT) * k).toFixed(1) + " v" + (-250 * k).toFixed(1) + " a" +
        (80 * k).toFixed(1) + " " + (80 * k).toFixed(1) + " 0 0 1 " + (160 * k).toFixed(1) + " 0 v" + (70 * k).toFixed(1) +
        '" fill="none" stroke="#1B1B1D" stroke-width="' + Math.max(1.5, 22 * k).toFixed(1) + '"/>');
    }
    if (hob >= 0) {
      R(x0 + hob * w + w * 0.06, top(WT) - 34, w * 0.88, 34, "#1B1B1D");
    }
    /* верх */
    var ux = x0, ul = L0;
    if (vit) {
      var iv = out.length;
      R(x0, top(UPT), vit, UPT - WT, "url(#glow)", ' stroke="#17152F" stroke-width="2"');
      for (var q = 1; q < 4; q++) L(x0 + 30, top(WT + (UPT - WT) * q / 4), x0 + vit - 30, top(WT + (UPT - WT) * q / 4), "rgba(255,255,255,.75)", 1);
      L(x0 + vit * 0.5, top(UPT - 40), x0 + vit * 0.5, top(WT + 40), "#FFF6DD", Math.max(1.5, 26 * k));
      keep(iv);
      ux += vit; ul -= vit;
    }
    if (s.vitrine && main) {
      only(function () { R(ux, top(UP), ul, 470, "url(#pool)"); });
      var iu = out.length; R(ux, top(UP), ul, 190, "url(#under)"); keep(iu);
    }
    var m = Math.max(1, Math.round(ul / 450)), uw = ul / m;
    for (var j = 0; j < m; j++) F(ux + j * uw, top(UPT), uw, UPT - UP, s.top);
    /* высокий шкаф под технику */
    if (col) {
      var cx = x0 + L0;
      F(cx, top(UPT), col, UPT - 1560, s.bottom);
      R(cx, top(1560), col, 420, "#18181A", ' stroke="#000"');
      R(cx + 60, top(1490), col - 120, 260, "#2B2E33");
      R(cx, top(1140), col, 560, "#18181A", ' stroke="#000"');
      R(cx + 60, top(980), col - 120, 320, "#2B2E33");
      L(cx + 70, top(1040), cx + col - 70, top(1040), "#8B8E93", 2);
      F(cx, top(580), col, 580 - PL, s.bottom);
      grip(cx + col * 0.3, top(580) + 6, col * 0.4);
    }
    /* до потолка */
    if (s.ceil && H - UPT > 120) {
      var t = Math.max(1, Math.round(len / 800)), tw = len / t;
      for (var z = 0; z < t; z++) F(x0 + z * tw, 0, tw, H - UPT, s.top);
    }
  }
  function doorsRow(x, y, w, h, id, long) {
    var n = Math.max(1, Math.round(w / 480)); if (n > 1 && n % 2) n += (w / (n + 1) >= 360 ? 1 : -1);
    var d = w / n;
    for (var i = 0; i < n; i++) {
      F(x + i * d, y, d, h, id);
      if (long) bar(i % 2 ? x + i * d + 34 : x + (i + 1) * d - 58, y + h * 0.44, Math.min(620, h * 0.3));
    }
  }
  function wardrobe(len, H) {
    var A = H > 2350 ? Math.min(560, H - 2080) : 0;
    R(0, 0, len, H, "#F4F1EC");
    R(0, H - 80, len, 80, fillOf(s.top), ' stroke="' + edge(s.top) + '"');
    if (A) doorsRow(0, 0, len, A, s.top, false);
    doorsRow(0, A, len, H - 80 - A, s.top, true);
  }
  function sliding(len, H) {
    R(0, 0, len, H, "#33302E");
    var n = len <= 1900 ? 2 : len <= 3200 ? 3 : 4, d = (len - 60) / n;
    for (var i = 0; i < n; i++) {
      var x = 30 + i * d, mir = s.mirror && (n === 2 ? i === 1 : i === 1 || (n === 4 && i === 2));
      if (mir) {
        R(x, 50, d, H - 120, "url(#mirror)", ' stroke="#33302E" stroke-width="2"');
        L(x + d * 0.2, 50 + H * 0.45, x + d * 0.55, 50 + H * 0.12, "rgba(255,255,255,.8)", 2);
        L(x + d * 0.32, 50 + H * 0.5, x + d * 0.62, 50 + H * 0.22, "rgba(255,255,255,.5)", 2);
      } else {
        F(x, 50, d, H - 120, s.top);
      }
      R(x + d - 26, 50, 26, H - 120, "#4A4643");
    }
  }
  function tvWall(len, H) {
    var A = Math.max(380, Math.min(700, H * 0.22)), nw = Math.min(2200, Math.max(1200, len * 0.42));
    var side = (len - nw) / 2, B = 80, low = 780;
    R(0, 0, len, H, "#F4F1EC");
    R(0, H - B, len, B, fillOf(s.top), ' stroke="' + edge(s.top) + '"');
    doorsRow(0, 0, side, H - B, s.top, true);
    doorsRow(side + nw, 0, side, H - B, s.top, true);
    doorsRow(side, 0, nw, A, s.top, false);
    R(side, A, nw, H - B - A - low, fillOf(s.bottom), ' stroke="rgba(0,0,0,.5)"');
    R(side, A, nw, H - B - A - low, "rgba(0,0,0,.28)");
    L(side + 40, A + 260, side + nw - 40, A + 260, "rgba(255,255,255,.35)", 3);
    var tw = Math.min(nw - 200, 1450), th = Math.min(tw * 0.56, H - B - A - low - 360);
    only(function () { R(side, A, nw, H - B - A - low, "url(#nglow)"); });
    var it = out.length;
    R(side + (nw - tw) / 2, H - B - low - th - 60, tw, th, "#111214");
    R(side + nw / 2 - 200, H - B - low - 60, 400, 24, "#111214");
    keep(it);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 2; c++) {
      F(side + c * nw / 2, H - B - low + r * low / 3, nw / 2, low / 3, s.bottom);
      R(side + c * nw / 2 + nw * 0.06, H - B - low + r * low / 3 + 70, nw * 0.38, 22, "#A98445");
    }
  }
  function hall(len, H) {
    var A = 420, ww = Math.max(700, len * 0.48), bw = len - ww;
    R(0, 0, len, H, "#F4F1EC");
    R(0, H - 80, len, 80, fillOf(s.top), ' stroke="' + edge(s.top) + '"');
    doorsRow(0, 0, len, A, s.top, false);
    doorsRow(0, A, ww, H - 80 - A, s.top, true);
    var bh = 460, py = A, ph = H - 80 - bh - A;
    R(ww, py, bw, ph, fillOf(s.bottom), ' stroke="' + edge(s.bottom) + '"');
    var cols = Math.max(2, Math.round(bw / 300));
    for (var i = 1; i < cols; i++) L(ww + i * bw / cols, py, ww + i * bw / cols, py + ph, "rgba(23,21,47,.28)", 1);
    for (var j = 0; j < Math.max(2, Math.round(bw / 350)); j++) {
      var hx = ww + (j + 0.5) * bw / Math.max(2, Math.round(bw / 350));
      R(hx - 14, py + 330, 28, 90, "#A98445"); R(hx - 50, py + 400, 100, 22, "#A98445");
    }
    R(ww, H - 80 - bh, bw, 110, fillOf(s.bottom), ' stroke="' + edge(s.bottom) + '"');
    var n = Math.max(1, Math.round(bw / 600));
    for (var q = 0; q < n; q++) {
      F(ww + q * bw / n, H - 80 - bh + 110, bw / n, bh - 110, s.top);
      R(ww + (q + 0.3) * bw / n, H - 80 - bh + 150, 0.4 * bw / n, 22, "#A98445");
    }
  }
  /* размерная линия с косыми засечками */
  function dimH(x1, x2, y, text) {
    var r = [];
    r.push('<path d="M' + x1 + " " + y + "H" + x2 + '" stroke="#17152F" fill="none"/>');
    [x1, x2].forEach(function (x) {
      r.push('<path d="M' + (x - 5) + " " + (y + 5) + "l10 -10" + '" stroke="#C21F32" stroke-width="2"/>');
      r.push('<path d="M' + x + " " + (y - 14) + "V" + (y + 6) + '" stroke="rgba(23,21,47,.35)"/>');
    });
    r.push('<text x="' + (x1 + x2) / 2 + '" y="' + (y + 19) + '" text-anchor="middle">' + text + "</text>");
    return r.join("");
  }
  function dimV(x, y1, y2, text) {
    var r = [];
    r.push('<path d="M' + x + " " + y1 + "V" + y2 + '" stroke="#17152F" fill="none"/>');
    [y1, y2].forEach(function (y) {
      r.push('<path d="M' + (x - 5) + " " + (y + 5) + "l10 -10" + '" stroke="#C21F32" stroke-width="2"/>');
      r.push('<path d="M' + (x - 6) + " " + y + "H" + (x + 14) + '" stroke="rgba(23,21,47,.35)"/>');
    });
    var my = (y1 + y2) / 2;
    r.push('<text x="' + (x - 9) + '" y="' + my + '" text-anchor="middle" transform="rotate(-90 ' + (x - 9) + " " + my + ')">' + text + "</text>");
    return r.join("");
  }
  function walls() {
    if (s.type !== "kitchen" || s.form === "straight") return [s.a];
    return s.form === "corner" ? [s.b, s.a] : [s.b, s.a, s.c];
  }
  function draw() {
    var W = svg.clientWidth || 600, H = svg.clientHeight || 380;
    var ws = walls(), sum = ws.reduce(function (p, c) { return p + c; }, 0);
    var padL = 46, padR = 22, padT = 54, padB = 46;
    k = Math.min((W - padL - padR) / sum, (H - padT - padB) / s.h);
    var dw = sum * k, dh = s.h * k;
    var ox = padL + (W - padL - padR - dw) / 2, oy = padT + (H - padT - padB - dh) / 2;
    ox = Math.round(ox); oy = Math.round(oy);
    out = []; lit = [];
    var g = [];
    var acc = 0;
    if (s.type === "kitchen") {
      ws.forEach(function (w, i) {
        var main = ws.length === 1 || i === 1;
        kitchenWall(acc, w, s.h, main, i === ws.length - 1 && !main);
        acc += w;
      });
      acc = 0;
      ws.forEach(function (w, i) {
        acc += w;
        if (i < ws.length - 1) L(acc, 0, acc, s.h, "#C21F32", 1.5, ' stroke-dasharray="6 5"');
      });
    } else if (s.type === "wardrobe") wardrobe(s.a, s.h);
    else if (s.type === "sliding") sliding(s.a, s.h);
    else if (s.type === "tv") tvWall(s.a, s.h);
    else hall(s.a, s.h);
    if (s.type !== "kitchen" && s.type !== "tv") only(function () {
      out.push('<ellipse cx="' + (s.a * k / 2).toFixed(1) + '" cy="0" rx="' + (s.a * k * 0.6).toFixed(1) + '" ry="' + (s.h * k * 0.75).toFixed(1) + '" fill="url(#spot)"/>');
    });
    if (s.night) out = out.concat(['<rect class="ov" width="' + dw.toFixed(1) + '" height="' + dh.toFixed(1) + '" fill="#0B0A1C" opacity=".62"/>'], lit);

    g.push('<defs><pattern id="wood" width="46" height="90" patternUnits="userSpaceOnUse"><rect width="46" height="90" fill="#6E4D3A"/>' +
      '<path d="M5 0q4 22 0 45t0 45M15 0q-3 30 1 48t-1 42M25 0q5 25 0 50t0 40M36 0q-4 20 0 44t0 46" fill="none" stroke="#57392A" stroke-width="1.1"/>' +
      '<path d="M10 0q3 40 0 90M31 0q-3 40 0 90" fill="none" stroke="#805B45" stroke-width=".8"/></pattern>' +
      '<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9B565"/><stop offset=".5" stop-color="#C98A3C"/><stop offset="1" stop-color="#7C4F22"/></linearGradient>' +
      '<linearGradient id="under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".95"/><stop offset="1" stop-color="#FFE9B0" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD98A" stop-opacity=".75"/><stop offset=".45" stop-color="#FFC86A" stop-opacity=".28"/><stop offset="1" stop-color="#FFC86A" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="nglow" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#FFCF7A" stop-opacity=".55"/><stop offset="1" stop-color="#FFCF7A" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="spot"><stop offset="0" stop-color="#FFE2A6" stop-opacity=".5"/><stop offset="1" stop-color="#FFE2A6" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="mirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DCE4E8"/><stop offset=".5" stop-color="#B7C3CA"/><stop offset="1" stop-color="#D5DDE1"/></linearGradient></defs>');
    g.push('<g transform="translate(' + ox + " " + oy + ')">' + out.join("") +
      '<rect width="' + dw.toFixed(1) + '" height="' + dh.toFixed(1) + '" fill="none" stroke="#17152F" stroke-width="1.5"/></g>');
    var x = ox;
    g.push('<g class="dm">');
    ws.forEach(function (w) { g.push(dimH(x, x + w * k, oy + dh + 14, fmt(w / 10) + " см")); x += w * k; });
    g.push(dimV(ox - 16, oy, oy + dh, fmt(s.h / 10) + " см"));
    g.push("</g>");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = g.join("");
    svg.setAttribute("aria-label", "Чертёж: " + summary().join(", "));
  }

  /* ---------- цена и текст ---------- */
  function price() {
    var len = walls().reduce(function (p, c) { return p + c; }, 0) / 1000;
    var p = C.rates[s.type] * len;
    if (s.face === "frame" && s.type !== "sliding") p *= C.extra.frame;
    if (s.type === "kitchen") {
      if (s.ceil) p *= C.extra.ceiling;
      if (s.vitrine) p += C.extra.vitrine;
      if (s.tech) p += C.extra.techColumn;
    }
    return Math.round(p / 1000) * 1000;
  }
  function summary() {
    var t = TYPES[s.type], r = [], forms = { straight: "прямая", corner: "угловая", u: "П-образная" };
    r.push(s.type === "kitchen" ? "Кухня " + forms[s.form] : t.n);
    r.push(walls().map(metres).join(" + ") + " м, высота " + metres(s.h) + " м");
    r.push(t.topL.toLowerCase() + ": " + COLORS[s.top].n.toLowerCase() +
      (t.botL ? ", " + t.botL.toLowerCase() + ": " + COLORS[s.bottom].n.toLowerCase() : ""));
    if (s.type !== "sliding") r.push(s.face === "frame" ? "фасад с рамкой" : "фасад гладкий");
    if (s.type === "kitchen") {
      if (s.ceil) r.push("шкафы до потолка");
      if (s.vitrine) r.push("витрина с подсветкой");
      if (s.tech) r.push("высокий шкаф под духовку");
    }
    if (s.type === "sliding" && s.mirror) r.push("с зеркалом");
    return r;
  }
  window.AzizBuilder = {
    text: function () {
      var r = summary();
      var t = r[0] + ", " + r[1] + ".\n" + r.slice(2).map(function (q) { return "• " + q; }).join("\n");
      if (C.showPrices) t += "\nНа сайте вышло: от " + fmt(price()) + "\u00a0₽";
      return t;
    },
    choose: function (type) { if (TYPES[type]) setType(type); },
    preset: function (p) { for (var q in p) if (q in DEF) s[q] = p[q]; refresh(); anim(); },
    price: function () { return price(); }
  };

  /* ---------- управление ---------- */
  var sliders = {};
  root.querySelectorAll("[data-size]").forEach(function (box) {
    var id = box.dataset.size, range = box.querySelector("input[type=range]"), num = box.querySelector("input[type=number]");
    sliders[id] = { box: box, range: range, num: num };
    range.addEventListener("input", function () { s[id] = +range.value; refresh(); });
    num.addEventListener("change", function () {
      var min = +range.min, max = +range.max, v = parseFloat(String(num.value).replace(",", "."));
      s[id] = lim(isFinite(v) ? v * 10 : s[id], min, max); refresh();
    });
  });
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.name === "type") setType(t.value);
    else if (t.name === "form") { s.form = t.value; refresh(); anim(); }
    else if (t.name === "face") { s.face = t.value; refresh(); }
    else if (t.name === "top" || t.name === "bottom") { s[t.name] = t.value; refresh(); }
    else if (t.type === "checkbox" && t.name in s) { s[t.name] = t.checked; refresh(); }
  });
  var nb = document.getElementById("b-night");
  if (nb) nb.addEventListener("click", function () {
    s.night = !s.night; svg.classList.add("fade"); refresh();
    setTimeout(function () { svg.classList.remove("fade"); }, 700);
  });
  var reset = document.getElementById("b-reset");
  if (reset) reset.addEventListener("click", function () {
    for (var q in DEF) s[q] = DEF[q];
    refresh(); anim();
  });
  function setType(type) {
    if (s.type !== type) {
      s.type = type;
      s.a = TYPES[type].a[2]; s.h = TYPES[type].h[2];
      s.top = DEF_COL[type][0]; s.bottom = DEF_COL[type][1];
    }
    refresh(); anim();
  }
  function swatches(id) {
    var box = root.querySelector('[data-swatch="' + id + '"]');
    box.querySelector(".sw").innerHTML = Object.keys(COLORS).map(function (c) {
      return '<label title="' + COLORS[c].n + '"><input type="radio" name="' + id + '" value="' + c + '"><i style="background:' +
        COLORS[c].c + '"></i><span class="vh">' + COLORS[c].n + "</span></label>";
    }).join("");
  }
  swatches("top"); swatches("bottom");
  function show(sel, on) { root.querySelectorAll(sel).forEach(function (n) { n.hidden = !on; }); }

  function refresh() {
    clamp(s);
    var t = TYPES[s.type], kit = s.type === "kitchen";
    show("[data-for=kitchen]", kit);
    show("[data-for=sliding]", s.type === "sliding");
    show("[data-for=face]", s.type !== "sliding");
    show("[data-swatch=bottom]", !!t.botL);
    sliders.b.box.hidden = !kit || s.form === "straight";
    sliders.c.box.hidden = !kit || s.form !== "u";
    sliders.a.box.querySelector("label").textContent =
      !kit ? "Длина" : s.form === "straight" ? "Длина стены" : "Главная стена";
    root.querySelector("[data-swatch=top] .sw-n").textContent = t.topL + ": " + COLORS[s.top].n.toLowerCase();
    root.querySelector("[data-swatch=bottom] .sw-n").textContent = (t.botL || "") + ": " + COLORS[s.bottom].n.toLowerCase();
    sliders.a.range.min = t.a[0]; sliders.a.range.max = t.a[1];
    sliders.h.range.min = t.h[0]; sliders.h.range.max = t.h[1];
    ["a", "b", "c", "h"].forEach(function (id) {
      var q = sliders[id];
      q.range.value = s[id]; q.num.value = s[id] / 10;
      q.num.min = q.range.min / 10; q.num.max = q.range.max / 10;
      q.range.style.setProperty("--p", ((s[id] - q.range.min) / (q.range.max - q.range.min) * 100) + "%");
      q.range.setAttribute("aria-valuetext", s[id] / 10 + " см");
    });
    ["type", "form", "face", "top", "bottom"].forEach(function (nm) {
      var el = root.querySelector('input[name="' + nm + '"][value="' + s[nm] + '"]');
      if (el) el.checked = true;
    });
    ["ceil", "vitrine", "tech", "mirror"].forEach(function (nm) {
      var el = root.querySelector('input[name="' + nm + '"]'); if (el) el.checked = s[nm];
    });
    showPrice();
    if (nb) {
      nb.setAttribute("aria-pressed", s.night);
      nb.querySelector("span").textContent = s.night ? "Днём" : "Вечером";
      nb.querySelector("use").setAttribute("href", s.night ? "#i-sun" : "#i-moon");
      svg.parentNode.classList.toggle("dark", s.night);
    }
    document.getElementById("b-sum").textContent = summary().slice(0, 2).join(", ");
    draw(); save();
  }
  var shown = null, raf, live;
  function showPrice() {
    var pr = document.getElementById("b-price"), to = price();
    if (!C.showPrices) { pr.textContent = "Цена по запросу"; return; }
    var from = shown === null ? to : shown, t0 = performance.now();
    cancelAnimationFrame(raf);
    (function stepP(now) {
      var q = Math.min(1, (now - t0) / 450), e = 1 - Math.pow(1 - q, 3);
      shown = Math.round((from + (to - from) * e) / 1000) * 1000;
      pr.textContent = "от " + fmt(shown) + "\u00a0₽";
      if (q < 1) raf = requestAnimationFrame(stepP);
    })(t0);
    clearTimeout(live);
    live = setTimeout(function () { var l = document.getElementById("b-live"); if (l) l.textContent = "Цена: от " + fmt(to) + " рублей"; }, 800);
  }
  var at;
  function anim() {
    svg.classList.remove("draw"); void svg.getBoundingClientRect(); svg.classList.add("draw");
    clearTimeout(at); at = setTimeout(function () { svg.classList.remove("draw"); }, 1600);
  }
  if (window.IntersectionObserver) {
    var seen = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { anim(); seen.disconnect(); } }, { threshold: 0.4 });
    seen.observe(svg);
  }
  if (window.ResizeObserver) new ResizeObserver(function () { draw(); }).observe(svg);
  else window.addEventListener("resize", draw);
  refresh();
})();
