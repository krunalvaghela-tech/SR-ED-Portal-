/* Effects: page transitions, the "dated and locked" stamp, a sliding sidebar highlight, cards that
   glow under the pointer and rise in as you scroll. All of it switches off for people who ask
   their device for reduced motion, and nothing here is needed to use the portal. */
(function () {
  "use strict";
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reduced() { return !!(mq && mq.matches); }

  /* ---------- page transitions (View Transitions API where the browser has it) ---------- */
  function transition(fn) {
    if (reduced() || !document.startViewTransition || document.body.classList.contains("drawer-open")) { fn(); return; }
    var t;
    try { t = document.startViewTransition(fn); } catch (e) { fn(); return; }
    // a quick second click skips the first transition; that is expected, not an error
    ["ready", "finished"].forEach(function (k) { if (t[k] && t[k].catch) t[k].catch(function () {}); });
  }

  /* ---------- the stamp: a record is dated and locked ---------- */
  var stampTimer = null;
  function stamp(dateText, label) {
    if (reduced()) return;
    var old = document.querySelector(".fx-stamp"); if (old) old.remove();
    clearTimeout(stampTimer);
    var el = document.createElement("div");
    el.className = "fx-stamp"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="fx-stamp-in"><span class="fx-burst"></span><b>' + (label || "Filed") + "</b><span>" + dateText + "</span><small>Dated and locked</small></div>";
    document.body.appendChild(el);
    stampTimer = setTimeout(function () { el.classList.add("out"); setTimeout(function () { el.remove(); }, 450); }, 1350);
  }

  /* ---------- sidebar: the highlight slides to the current page ---------- */
  var lastY = null;
  function navIndicator(nav) {
    if (!nav) return;
    var shell = document.getElementById("appShell"), cur = nav.querySelector('.tab[aria-current="page"]');
    var on = !!cur && shell && shell.getAttribute("data-side") !== "closed" && cur.offsetParent !== null;
    nav.classList.toggle("has-ind", on);
    var ind = nav.querySelector(".nav-ind");
    if (!on) { if (ind) ind.remove(); lastY = null; return; }
    if (!ind) { ind = document.createElement("span"); ind.className = "nav-ind"; ind.setAttribute("aria-hidden", "true"); nav.insertBefore(ind, nav.firstChild); }
    var y = cur.offsetTop, hgt = cur.offsetHeight;
    if (lastY == null || reduced()) { ind.style.transition = "none"; ind.style.transform = "translateY(" + y + "px)"; ind.style.height = hgt + "px"; }
    else {
      ind.style.transition = "none"; ind.style.transform = "translateY(" + lastY + "px)"; ind.style.height = hgt + "px";
      void ind.offsetWidth;
      ind.style.transition = ""; ind.style.transform = "translateY(" + y + "px)";
    }
    lastY = y;
  }

  /* ---------- cards glow under the pointer ---------- */
  var GLOW = ".card, .tile, .st, .pcard, .box, .tp-col, .plan, .kpi, .ib-item, .acc-steps li, .gl-col";
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    var c = e.target.closest && e.target.closest(GLOW); if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px");
    c.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
  }, {passive: true});

  /* ---------- cards rise in as they scroll into view ---------- */
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target, d = Number(el.getAttribute("data-rv-d") || 0);
      setTimeout(function () { el.classList.add("fx-in"); }, d);
      io.unobserve(el);
    });
  }, {rootMargin: "0px 0px -6% 0px", threshold: 0.06}) : null;
  var REVEAL = ".card, .tile, .box, .pcard, .tp-col, .ib-item, .plan, .myth, .cat";
  function reveal(root) {
    if (!io || reduced() || !root) return;
    var vh = window.innerHeight, n = 0;
    [].forEach.call(root.querySelectorAll(REVEAL), function (el) {
      if (el.closest(".drawer, [hidden], .fx-rv")) return;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 || r.height === 0) return;
      el.classList.add("fx-rv"); el.setAttribute("data-rv-d", String((n++ % 3) * 70));
      io.observe(el);
    });
  }

  var sweepQ = false;
  function sweep() {
    sweepQ = false;
    var vh = window.innerHeight;
    [].forEach.call(document.querySelectorAll(".fx-rv:not(.fx-in)"), function (el) {
      var r = el.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) el.classList.add("fx-in");
    });
  }
  window.addEventListener("scroll", function () { if (!sweepQ) { sweepQ = true; requestAnimationFrame(sweep); } }, {passive: true});
  setInterval(sweep, 1500);

  window.SRED_FX = {transition: transition, stamp: stamp, navIndicator: navIndicator, reveal: reveal, reduced: reduced};
})();
