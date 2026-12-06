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
  var NS = ' vector-effect="non-scaling-stroke"';
  function F(x, y, w, h, id) {
    R(x, y, w, h, fillOf(id), ' stroke="' + edge(id) + '" stroke-width="1"' + NS);
    if (s.face === "frame" && w > 160 && h > 150) {
      var m = Math.min(70, w * 0.16, h * 0.2);
      R(x + m, y + m, w - 2 * m, h - 2 * m, "none", ' stroke="' + edge(id) + '" stroke-width="1"' + NS);
      R(x + m * 1.35, y + m * 1.35, w - 2.7 * m, h - 2.7 * m, "none", ' stroke="rgba(255,255,255,.35)" stroke-width="1"' + NS);
    }
  }
  function grip(x, y, w) { R(x, y, w, 22, "#1B1B1D"); }
  function bar(x, y, h) { R(x, y, 24, h, "#A98445"); }
  function E(cx, cy, rx, ry, fill, extra) {
    out.push('<ellipse style="--i:' + out.length + '" cx="' + (cx * k).toFixed(1) + '" cy="' + (cy * k).toFixed(1) + '" rx="' + Math.max(0, rx * k).toFixed(1) +
      '" ry="' + Math.max(0, ry * k).toFixed(1) + '" fill="' + fill + '"' + (extra || "") + "/>");
  }
  function P(pts, fill, extra) {
    var p = [];
    for (var i = 0; i < pts.length; i += 2) p.push((pts[i] * k).toFixed(1) + "," + (pts[i + 1] * k).toFixed(1));
    out.push('<polygon style="--i:' + out.length + '" points="' + p.join(" ") + '" fill="' + fill + '"' + (extra || "") + "/>");
  }
  function rr(mm) { return ' rx="' + Math.max(0.5, mm * k).toFixed(1) + '"'; }

  /* ---------- дверцы и ящики, которые открываются ---------- */
  var fr, nd, parts = [], opened = {}, focusN = 0;
  var LN = ' stroke="rgba(23,21,47,.28)" stroke-width="1"';
  var CLO = ["#1E1A4F", "#BFB3A3", "#C21F32", "#8E9492", "#F7F6F3", "#6E4D3A", "#4B4E50", "#D8C7AE"];
  function rn(i) { var t = Math.sin(i * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); }
  function pick(i) { return CLO[Math.floor(rn(i) * CLO.length)]; }
  /* вырезать нарисованное из общего списка, чтобы сложить в свою группу */
  function cap(fn) { var i = out.length; fn(); return out.splice(i).join(""); }
  /* kind: l и r — дверца на петлях слева или справа, d — ящик, s — дверь-купе; sh — насколько выезжает */
  /* что внутри рисуем, только когда дверцу открывают: так чертёж остаётся лёгким */
  function innerOf(n) {
    var p = parts[n], x = p[1], y = p[2], w = p[3], h = p[4];
    return cap(function () {
      if (p[0] === "d") tray(p[5], x, y, w, p[6], n * 13 + 5); else inside(p[5], x, y, w, h, n * 13 + 5);
      if (s.night) {
        R(x, y, w, h, "#0B0A1C", ' class="nsh"');
        out.push('<g class="led">');
        R(x, y, w, Math.min(h, 520), "url(#led)"); R(x + 34, y + 4, w - 68, 12, "#FFF1CF");
        out.push("</g>");
      }
    });
  }
  function part(kind, x, y, w, h, what, face, sh) {
    var n = nd++, open = !!opened[n];
    parts[n] = [kind, x, y, w, h, what, sh];
    var inner = open ? innerOf(n) : "";
    var pan = cap(function () {
      face();
      /* тень под выдвинутым ящиком, если она не уходит ниже пола */
      if (kind === "d" && y + h + sh + 60 <= s.h) R(x, y + h, w, 60, "url(#shd)", ' class="dsh"');
      R(x, y, w, h, "#000", ' class="dk"');
      if (s.night) R(x, y, w, h, "#0B0A1C", ' class="nt" opacity=".62"');
    });
    var name = kind === "d" ? "Ящик" : kind === "s" ? "Дверь-купе" : "Дверца";
    fr.push('<g class="lf ' + kind + (open ? " open" : "") + '" data-n="' + n + '"' + (open ? ' data-in=""' : "") + ' role="button" tabindex="' + (n === focusN ? 0 : -1) +
      '" aria-pressed="' + open + '" aria-label="' + name + " " + (n + 1) + '"' + (sh ? ' style="--s:' + (sh * k).toFixed(1) + 'px"' : "") + ">" +
      inner + '<g class="pan">' + pan + "</g></g>");
  }
  function door(hinge, x, y, w, h, id, what, withGrip) {
    part(hinge, x, y, w, h, what, function () { F(x, y, w, h, id); if (withGrip) grip(x + w * 0.3, y + 6, w * 0.4); });
  }
  function drw(x, y, w, h, id, what, most, handle) {
    part("d", x, y, w, h, what, function () {
      F(x, y, w, h, id);
      if (handle) handle(); else grip(x + w * 0.3, y + 6, w * 0.4);
    }, Math.min(h * 0.45, most || 1e9));
  }

  /* что внутри: полки, вещи, посуда */
  function shelf(x, y, w) { R(x, y, w, 20, "#F2EEE7", LN); R(x, y + 20, w, 50, "url(#shd)"); }
  function box(x, b, w, h, q) {
    R(x, b - h, w, h, rn(q) < 0.5 ? "#CDB894" : "#B9C2C4", LN);
    R(x + w * 0.3, b - h * 0.72, w * 0.4, Math.max(24, h * 0.16), "#F7F6F3", LN);
  }
  function folded(x0, b, iw, room, sd) {
    var n = Math.max(1, Math.floor((iw + 40) / 260)), sw = (iw - 40 * (n - 1)) / n;
    for (var i = 0; i < n; i++) {
      var sx = x0 + i * (sw + 40), q = sd * 7 + i;
      if (rn(q) < 0.28 && room > 160) { box(sx, b, sw, Math.min(room - 20, 150 + rn(q + 1) * 110), q); continue; }
      var m = Math.max(1, Math.min(Math.floor((room - 10) / 52), 2 + Math.floor(rn(q + 2) * 4)));
      for (var l = 0; l < m; l++) R(sx + (rn(q + l * 3) - 0.5) * 18, b - (l + 1) * 52, sw, 48, pick(q + l * 11), rr(14) + ' stroke="rgba(0,0,0,.16)"');
    }
  }
  function books(x0, b, iw, room, sd) {
    var cx = x0, end = x0 + iw * (0.45 + rn(sd) * 0.35), i = 0;
    while (cx < end) {
      var bw = 32 + rn(sd + i * 3) * 28, bh = Math.min(room - 10, 170 + rn(sd + i * 5) * 100);
      R(cx, b - bh, bw, bh, pick(sd + i * 7), ' stroke="rgba(0,0,0,.2)"');
      cx += bw + 4; i++;
    }
    var rest = x0 + iw - cx - 50;
    if (rest > 120) box(cx + 50, b, Math.min(rest, 260), Math.min(room - 20, 130 + rn(sd + 9) * 60), sd + 3);
  }
  function dishes(x0, b, iw, room, sd) {
    var pw = Math.min(230, iw * 0.42), cx = x0, m = Math.min(7, Math.floor(room / 24)), jar = sd % 2 && room > 230;
    for (var l = 0; l < m; l++) R(cx, b - (l + 1) * 20, pw, 15, "#FBFAF7", rr(7) + LN);
    cx += pw + 50;
    while (cx + (jar ? 125 : 105) <= x0 + iw) {
      if (jar) {
        R(cx, b - 190, 120, 190, "rgba(255,255,255,.45)", rr(12) + LN);
        R(cx + 10, b - 120, 100, 110, ["#C98A3C", "#E3C06A", "#6E4D3A"][Math.floor(rn(sd + cx) * 3)], rr(8));
        R(cx - 5, b - 212, 130, 26, "#6E4D3A", rr(6));
        cx += 165;
      } else {
        var c = pick(sd + cx);
        R(cx, b - 96, 80, 96, c, rr(12) + LN);
        R(cx + 80, b - 76, 22, 44, "none", rr(10) + ' stroke="' + c + '" stroke-width="' + Math.max(1, 12 * k).toFixed(1) + '"');
        cx += 135;
      }
    }
  }
  function pots(x0, b, iw, room, sd) {
    var cx = x0;
    if (iw > 340 && room > 230) {
      R(cx + 22, b - 180, 270, 180, "#A3A9AD", rr(16) + LN);
      R(cx + 12, b - 200, 290, 22, "#4B4E50", rr(8));
      R(cx + 137, b - 226, 40, 28, "#1B1B1D", rr(8));
      R(cx, b - 150, 24, 22, "#1B1B1D", rr(5)); R(cx + 290, b - 150, 24, 22, "#1B1B1D", rr(5));
      cx += 370;
    }
    for (; cx + 200 <= x0 + iw; cx += 240) P([cx, b - 100, cx + 200, b - 100, cx + 165, b, cx + 35, b], pick(sd + cx), LN);
  }
  function shoes(x0, b, iw, sd) {
    for (var cx = x0; cx + 230 <= x0 + iw; cx += 280) {
      var c = pick(sd + cx * 3);
      R(cx, b - 64, 110, 64, c, rr(22) + LN); R(cx + 120, b - 64, 110, 64, c, rr(22) + LN);
    }
  }
  /* высокое отделение: полка, штанга с одеждой, обувь внизу */
  function wear(x, y, w, h, sd) {
    var top = y + Math.min(440, h * 0.2), low = y + h - 340, ry = top + 120;
    folded(x + 50, top, w - 100, top - y - 40, sd);
    shelf(x + 12, top, w - 24);
    R(x + 34, ry, w - 68, 24, "#A9ABB0", rr(12));
    var n = Math.max(2, Math.floor((w - 120) / 90)), st = (w - 120) / n;
    for (var i = 0; i < n; i++) {
      var cx = x + 60 + st * (i + 0.5), len = Math.min(low - ry - 70, h * (0.3 + rn(sd + i) * 0.28));
      L(cx, ry + 4, cx, ry + 36, "#8B8E93", Math.max(1, 9 * k));
      P([cx - 16, ry + 36, cx + 16, ry + 36, cx + 56, ry + 62, cx + 60, ry + len, cx - 60, ry + len, cx - 56, ry + 62], pick(sd * 3 + i), ' stroke="rgba(0,0,0,.24)" stroke-width="1"');
    }
    shelf(x + 12, low, w - 24);
    shoes(x + 50, y + h - 22, w - 100, sd);
  }
  function inside(what, x, y, w, h, sd) {
    R(x, y, w, h, "url(#inr)");
    R(x, y, 26, h, "rgba(0,0,0,.07)"); R(x + w - 26, y, 26, h, "rgba(0,0,0,.07)");
    if (what === "wear" && h > 1300) wear(x, y, w, h, sd);
    else {
      var n = what === "dish" || what === "pot" ? 2 : Math.max(1, Math.round(h / 380)), ch = h / n,
          put = what === "dish" ? dishes : what === "pot" ? pots : what === "book" ? books : folded;
      for (var i = 0; i < n; i++) {
        var sy = y + i * ch, b = i === n - 1 ? y + h - 22 : sy + ch;
        if (i) shelf(x + 12, sy, w - 24);
        if (b - sy - 70 > 60) put(x + 50, b, w - 100, b - sy - 70, sd + i * 7);
      }
    }
    R(x + 12, y + h - 22, w - 24, 22, "#F2EEE7", LN);
  }
  /* выдвинутый ящик: видно, что лежит внутри */
  function tray(what, x, y, w, sh, sd) {
    var fy = y + sh * 0.2, fh = sh * 0.8, x0 = x + 70, iw = w - 140, cy = fy + fh * 0.5, j;
    R(x, y, w, sh + 40, "#3B3640");
    R(x + 24, y + sh * 0.1, w - 48, sh * 0.9 + 40, "#D3C9BA");
    R(x + 44, fy, w - 88, fh + 40, "#ECE7DF");
    if (what === "cut") {
      R(x0, fy + fh * 0.12, iw, fh * 0.8, "#DCCFBB", LN);
      var c = Math.max(2, Math.round(iw / 110)), cw = iw / c;
      for (j = 0; j < c; j++) {
        if (j) L(x0 + j * cw, fy + fh * 0.12, x0 + j * cw, fy + fh * 0.92, "#BCA986", Math.max(1, 8 * k));
        for (var u = 0; u < 2; u++) {
          var ux = x0 + j * cw + cw * (0.33 + u * 0.34);
          L(ux, fy + fh * 0.24, ux, fy + fh * 0.8, "#9AA0A6", Math.max(1, 9 * k));
        }
      }
    } else if (what === "plate") {
      for (j = x0; j + 220 <= x0 + iw; j += 260) { E(j + 110, cy, 110, fh * 0.36, "#FBFAF7", LN); E(j + 110, cy, 70, fh * 0.22, "none", LN); }
    } else if (what === "shoe") {
      for (j = x0; j + 200 <= x0 + iw; j += 250) { var sc = pick(sd + j); E(j + 50, cy, 42, fh * 0.38, sc, LN); E(j + 150, cy, 42, fh * 0.38, sc, LN); }
    } else {
      for (j = x0; j + 120 <= x0 + iw; j += 150) R(j, fy + fh * 0.15, 120, fh * 0.75, pick(sd + j), LN);
    }
  }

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
        /* нижний ящик рисуем раньше: верхний, выезжая, ложится поверх него */
        drw(x, top(LOW - hh), w, hh, s.bottom, "plate", PL + 40);
        drw(x, top(LOW), w, hh, s.bottom, "cut");
      } else {
        door(i % 4 === 1 ? "l" : "r", x, top(LOW), w, LOW - PL, s.bottom, "pot", true);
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
    for (var j = 0; j < m; j++) door(j % 2 ? "r" : "l", ux + j * uw, top(UPT), uw, UPT - UP, s.top, "dish");
    /* высокий шкаф под технику */
    if (col) {
      var cx = x0 + L0;
      door("r", cx, top(UPT), col, UPT - 1560, s.bottom, "dish");
      R(cx, top(1560), col, 420, "#18181A", ' stroke="#000"');
      R(cx + 60, top(1490), col - 120, 260, "#2B2E33");
      R(cx, top(1140), col, 560, "#18181A", ' stroke="#000"');
      R(cx + 60, top(980), col - 120, 320, "#2B2E33");
      L(cx + 70, top(1040), cx + col - 70, top(1040), "#8B8E93", 2);
      door("r", cx, top(580), col, 580 - PL, s.bottom, "pot", true);
    }
    /* до потолка */
    if (s.ceil && H - UPT > 120) {
      var t = Math.max(1, Math.round(len / 800)), tw = len / t;
      for (var z = 0; z < t; z++) door(z % 2 ? "r" : "l", x0 + z * tw, 0, tw, H - UPT, s.top, "fold");
    }
  }
  /* ряд дверей парами: у пары ручки посередине, петли по краям */
  function doorsRow(x, y, w, h, id, long, what) {
    var n = Math.max(1, Math.round(w / 480)); if (n > 1 && n % 2) n += (w / (n + 1) >= 360 ? 1 : -1);
    var d = w / n;
    for (var i = 0; i < n; i++) {
      var dx = x + i * d, odd = i % 2;
      part(odd ? "r" : "l", dx, y, d, h, typeof what === "function" ? what(i) : what, function () {
        F(dx, y, d, h, id);
        if (long) bar(odd ? dx + 34 : dx + d - 58, y + h * 0.44, Math.min(620, h * 0.3));
      });
    }
  }
  function wardrobe(len, H) {
    var A = H > 2350 ? Math.min(560, H - 2080) : 0;
    R(0, 0, len, H, "#F4F1EC");
    R(0, H - 80, len, 80, fillOf(s.top), ' stroke="' + edge(s.top) + '"');
    if (A) doorsRow(0, 0, len, A, s.top, false, "fold");
    doorsRow(0, A, len, H - 80 - A, s.top, true, function (i) { return i % 2 ? "fold" : "wear"; });
  }
  function sliding(len, H) {
    R(0, 0, len, H, "#33302E");
    var n = len <= 1900 ? 2 : len <= 3200 ? 3 : 4, d = (len - 60) / n;
    for (var i = 0; i < n; i++) {
      var x = 30 + i * d, mir = s.mirror && (n === 2 ? i === 1 : i === 1 || (n === 4 && i === 2));
      /* дверь-купе уезжает к соседней: первая вправо, остальные через одну влево */
      part("s", x, 50, d, H - 120, i % 2 ? "fold" : "wear", function () {
        if (mir) {
          R(x, 50, d, H - 120, "url(#mirror)", ' stroke="#33302E" stroke-width="2"' + NS);
          L(x + d * 0.2, 50 + H * 0.45, x + d * 0.55, 50 + H * 0.12, "rgba(255,255,255,.8)", 2);
          L(x + d * 0.32, 50 + H * 0.5, x + d * 0.62, 50 + H * 0.22, "rgba(255,255,255,.5)", 2);
        } else {
          F(x, 50, d, H - 120, s.top);
        }
        R(x + d - 26, 50, 26, H - 120, "#4A4643");
      }, (i % 2 || i === n - 1 ? -1 : 1) * d * 0.82);
    }
  }
  function tvWall(len, H) {
    var A = Math.max(380, Math.min(700, H * 0.22)), nw = Math.min(2200, Math.max(1200, len * 0.42));
    var side = (len - nw) / 2, B = 80, low = 780;
    R(0, 0, len, H, "#F4F1EC");
    R(0, H - B, len, B, fillOf(s.top), ' stroke="' + edge(s.top) + '"');
    doorsRow(0, 0, side, H - B, s.top, true, "book");
    doorsRow(side + nw, 0, side, H - B, s.top, true, "book");
    doorsRow(side, 0, nw, A, s.top, false, "fold");
    R(side, A, nw, H - B - A - low, fillOf(s.bottom), ' stroke="rgba(0,0,0,.5)"');
    R(side, A, nw, H - B - A - low, "rgba(0,0,0,.28)");
    L(side + 40, A + 260, side + nw - 40, A + 260, "rgba(255,255,255,.35)", 3);
    var tw = Math.min(nw - 200, 1450), th = Math.min(tw * 0.56, H - B - A - low - 360);
    only(function () { R(side, A, nw, H - B - A - low, "url(#nglow)"); });
    var it = out.length;
    R(side + (nw - tw) / 2, H - B - low - th - 60, tw, th, "#111214");
    R(side + nw / 2 - 200, H - B - low - 60, 400, 24, "#111214");
    keep(it);
    /* ящики снизу вверх: верхний, выезжая, ложится поверх нижнего */
    for (var r = 2; r >= 0; r--) for (var c = 0; c < 2; c++) {
      var dx = side + c * nw / 2, dy = H - B - low + r * low / 3;
      drw(dx, dy, nw / 2, low / 3, s.bottom, "box", r === 2 ? B + 40 : 0, function () { R(dx + nw * 0.06, dy + 70, nw * 0.38, 22, "#A98445"); });
    }
  }
  function hall(len, H) {
    var A = 420, ww = Math.max(700, len * 0.48), bw = len - ww;
    R(0, 0, len, H, "#F4F1EC");
    R(0, H - 80, len, 80, fillOf(s.top), ' stroke="' + edge(s.top) + '"');
    doorsRow(0, 0, len, A, s.top, false, "fold");
    doorsRow(0, A, ww, H - 80 - A, s.top, true, "wear");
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
      var qx = ww + q * bw / n, qy = H - 80 - bh + 110;
      drw(qx, qy, bw / n, bh - 110, s.top, "shoe", 120, function () { R(qx + 0.3 * bw / n, qy + 40, 0.4 * bw / n, 22, "#A98445"); });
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
    out = []; lit = []; fr = []; nd = 0;
    var g = [], sep = "";
    var acc = 0;
    if (s.type === "kitchen") {
      ws.forEach(function (w, i) {
        var main = ws.length === 1 || i === 1;
        kitchenWall(acc, w, s.h, main, i === ws.length - 1 && !main);
        acc += w;
      });
      acc = 0;
      sep = cap(function () {
        ws.forEach(function (w, i) {
          acc += w;
          if (i < ws.length - 1) L(acc, 0, acc, s.h, "#C21F32", 1.5, ' stroke-dasharray="6 5"');
        });
      });
    } else if (s.type === "wardrobe") wardrobe(s.a, s.h);
    else if (s.type === "sliding") sliding(s.a, s.h);
    else if (s.type === "tv") tvWall(s.a, s.h);
    else hall(s.a, s.h);
    if (s.type !== "kitchen" && s.type !== "tv") only(function () {
      out.push('<ellipse cx="' + (s.a * k / 2).toFixed(1) + '" cy="0" rx="' + (s.a * k * 0.6).toFixed(1) + '" ry="' + (s.h * k * 0.75).toFixed(1) + '" fill="url(#spot)"/>');
    });
    /* порядок слоёв: стены и техника, вечернее затемнение, дверцы (у них своё затемнение и свет внутри), подсветка */
    out = out.concat(s.night ? ['<rect class="ov" width="' + dw.toFixed(1) + '" height="' + dh.toFixed(1) + '" fill="#0B0A1C" opacity=".62"/>'] : [],
      fr, [sep], s.night ? lit : []);

    g.push('<defs><pattern id="wood" width="46" height="90" patternUnits="userSpaceOnUse"><rect width="46" height="90" fill="#6E4D3A"/>' +
      '<path d="M5 0q4 22 0 45t0 45M15 0q-3 30 1 48t-1 42M25 0q5 25 0 50t0 40M36 0q-4 20 0 44t0 46" fill="none" stroke="#57392A" stroke-width="1.1"/>' +
      '<path d="M10 0q3 40 0 90M31 0q-3 40 0 90" fill="none" stroke="#805B45" stroke-width=".8"/></pattern>' +
      '<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9B565"/><stop offset=".5" stop-color="#C98A3C"/><stop offset="1" stop-color="#7C4F22"/></linearGradient>' +
      '<linearGradient id="under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".95"/><stop offset="1" stop-color="#FFE9B0" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD98A" stop-opacity=".75"/><stop offset=".45" stop-color="#FFC86A" stop-opacity=".28"/><stop offset="1" stop-color="#FFC86A" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="nglow" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#FFCF7A" stop-opacity=".55"/><stop offset="1" stop-color="#FFCF7A" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="spot"><stop offset="0" stop-color="#FFE2A6" stop-opacity=".5"/><stop offset="1" stop-color="#FFE2A6" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="mirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DCE4E8"/><stop offset=".5" stop-color="#B7C3CA"/><stop offset="1" stop-color="#D5DDE1"/></linearGradient>' +
      '<linearGradient id="inr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A99F91"/><stop offset=".14" stop-color="#CBC3B6"/><stop offset="1" stop-color="#DDD6CB"/></linearGradient>' +
      '<linearGradient id="shd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="led" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7B3" stop-opacity=".95"/><stop offset=".55" stop-color="#FFD58A" stop-opacity=".35"/><stop offset="1" stop-color="#FFD58A" stop-opacity="0"/></linearGradient></defs>');
    g.push('<g transform="translate(' + ox + " " + oy + ')">' + out.join("") +
      '<rect width="' + dw.toFixed(1) + '" height="' + dh.toFixed(1) + '" fill="none" stroke="#17152F" stroke-width="1.5"/></g>');
    var x = ox;
    g.push('<g class="dm">');
    ws.forEach(function (w) { g.push(dimH(x, x + w * k, oy + dh + 14, fmt(w / 10) + " см")); x += w * k; });
    g.push(dimV(ox - 16, oy, oy + dh, fmt(s.h / 10) + " см"));
    g.push("</g>");
    var act = document.activeElement, back = act && act !== svg && svg.contains(act) ? act.getAttribute("data-n") : null;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = g.join("");
    svg.setAttribute("aria-label", "Чертёж: " + summary().join(", "));
    if (!svg.querySelector('.lf[tabindex="0"]')) { var f0 = svg.querySelector(".lf"); if (f0) f0.setAttribute("tabindex", "0"); }
    if (back !== null) { var bf = svg.querySelector('.lf[data-n="' + back + '"]'); if (bf) bf.focus({ preventScroll: true }); }
    syncOpen();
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
    preset: function (p) { for (var q in p) if (q in DEF) s[q] = p[q]; opened = {}; refresh(); anim(); },
    price: function () { return price(); },
    /* для корзины: [название, размеры, детали…] */
    summary: function () { return summary(); }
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
    else if (t.name === "form") { s.form = t.value; opened = {}; refresh(); anim(); }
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
    opened = {}; refresh(); anim();
  });

  /* дверцы и ящики: нажали — открылось, ещё раз — закрылось */
  function fill(g) {
    if (g.hasAttribute("data-in")) return;
    g.insertAdjacentHTML("afterbegin", innerOf(+g.getAttribute("data-n")));
    g.setAttribute("data-in", "");
  }
  function setOpen(g, on) {
    if (on) fill(g);
    g.classList.toggle("open", on); g.setAttribute("aria-pressed", on);
    if (on) opened[g.getAttribute("data-n")] = 1; else delete opened[g.getAttribute("data-n")];
  }
  function toggle(g) {
    var on = !g.classList.contains("open"), n = +g.getAttribute("data-n");
    /* купе: соседняя дверь стоит на пути, её закрываем */
    if (on && g.classList.contains("s")) [n - 1, n + 1].forEach(function (q) {
      var o = svg.querySelector('.lf[data-n="' + q + '"]'); if (o) setOpen(o, false);
    });
    setOpen(g, on); syncOpen();
  }
  function lf(e) { return e.target.closest ? e.target.closest(".lf") : null; }
  svg.addEventListener("click", function (e) { var g = lf(e); if (g) toggle(g); });
  /* при наведении дверца чуть приоткрывается, поэтому внутренность готовим заранее */
  svg.addEventListener("mouseover", function (e) { var g = lf(e); if (g) fill(g); });
  svg.addEventListener("keydown", function (e) {
    var g = lf(e); if (!g) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(g); return; }
    var all = [].slice.call(svg.querySelectorAll(".lf")), i = all.indexOf(g),
        j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (j === undefined || !all[j]) return;
    e.preventDefault();
    g.setAttribute("tabindex", "-1"); all[j].setAttribute("tabindex", "0"); focusN = +all[j].getAttribute("data-n");
    all[j].focus();
  });
  svg.addEventListener("focusin", function (e) {
    var g = lf(e); if (!g) return;
    [].forEach.call(svg.querySelectorAll(".lf"), function (o) { o.setAttribute("tabindex", o === g ? "0" : "-1"); });
    focusN = +g.getAttribute("data-n");
  });
  var ob = document.getElementById("b-open");
  function syncOpen() {
    if (ob) ob.querySelector("span").firstChild.nodeValue = svg.querySelector(".lf.open") ? "Закрыть" : "Открыть";
  }
  if (ob) ob.addEventListener("click", function () {
    var all = [].slice.call(svg.querySelectorAll(".lf")), on = !svg.querySelector(".lf.open");
    all.forEach(function (g, i) {
      g.style.setProperty("--d", Math.min(i, 24) * 35 + "ms");
      /* у купе открываем через одну: все сразу не открыть */
      setOpen(g, on && !(g.classList.contains("s") && i % 2));
    });
    syncOpen();
    setTimeout(function () { all.forEach(function (g) { g.style.removeProperty("--d"); }); }, 1700);
  });
  /* один раз чуть приоткрываем дверцу, чтобы было видно: её можно открыть */
  function peek() {
    setTimeout(function () {
      if (svg.querySelector(".lf.open")) return;
      var g = svg.querySelector(".lf.l") || svg.querySelector(".lf");
      if (!g) return;
      var list = [g], nx = g.nextElementSibling;
      if (nx && nx.classList.contains("r")) list.push(nx);
      list.forEach(function (q) { fill(q); q.classList.add("peek"); });
      setTimeout(function () { list.forEach(function (q) { q.classList.remove("peek"); }); }, 1400);
    }, 1800);
  }

  function setType(type) {
    if (s.type !== type) {
      opened = {};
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
    var seen = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { anim(); peek(); seen.disconnect(); } }, { threshold: 0.4 });
    seen.observe(svg);
  }
  if (window.ResizeObserver) new ResizeObserver(function () { draw(); }).observe(svg);
  else window.addEventListener("resize", draw);
  refresh();
})();
