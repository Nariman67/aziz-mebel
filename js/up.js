/* Кнопка «Наверх»: стеклянный круг в правом нижнем углу, появляется, когда пролистали больше экрана.
   Один файл для всех страниц, стиль внутри, ничего больше не нужно. */
(function () {
  "use strict";
  var d = document;
  var css = ".totop{position:fixed;right:max(20px,env(safe-area-inset-right,0px));bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:45;" +
    "width:52px;height:52px;padding:0;display:grid;place-items:center;border-radius:50%;color:#fff;cursor:pointer;" +
    "background:rgba(255,255,255,.14);-webkit-backdrop-filter:blur(18px) saturate(1.8);backdrop-filter:blur(18px) saturate(1.8);" +
    "border:1px solid rgba(255,255,255,.32);box-shadow:inset 0 1px 0 rgba(255,255,255,.42),0 12px 30px -8px rgba(0,0,0,.6);" +
    "opacity:0;transform:translateY(16px) scale(.85);pointer-events:none;" +
    "transition:opacity .3s,transform .35s cubic-bezier(.2,.7,.2,1),bottom .35s cubic-bezier(.2,.7,.2,1),background-color .25s}" +
    ".totop.on{opacity:1;transform:none;pointer-events:auto}" +
    ".totop svg{width:22px;height:22px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}" +
    ".totop:active{transform:scale(.92)}" +
    ".totop:focus-visible{outline:2px solid #D8B06A;outline-offset:3px}" +
    "@media(hover:hover){.totop:hover{background:rgba(255,255,255,.24)}}" +
    /* на телефоне справа внизу кнопка связи: встаём над ней, а когда она спрятана, опускаемся на её место */
    "@media(max-width:760px){.totop{width:46px;height:46px;right:max(20px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px))}" +
    "body:not(.p3d) .bar.js:not(.away)~.totop{bottom:calc(88px + env(safe-area-inset-bottom,0px))}}" +
    "@media print{.totop{display:none}}";
  var st = d.createElement("style"); st.textContent = css; d.head.appendChild(st);

  var b = d.createElement("button");
  b.type = "button"; b.className = "totop"; b.setAttribute("aria-label", "Наверх"); b.title = "Наверх";
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  b.tabIndex = -1;
  d.body.appendChild(b);

  var on = false;
  function upd() {
    var v = window.scrollY > Math.max(500, window.innerHeight * 0.9);
    if (v !== on) { on = v; b.classList.toggle("on", v); b.tabIndex = v ? 0 : -1; }
  }
  window.addEventListener("scroll", upd, { passive: true }); window.addEventListener("resize", upd); upd();

  b.addEventListener("click", function () {
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    var t = d.querySelector(".logo, h1");
    if (t) { if (!t.hasAttribute("tabindex") && !/^(A|BUTTON)$/.test(t.tagName)) t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); }
  });
})();
