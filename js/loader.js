/* =====================================================================
   ARIGHNA PHARMA — HOMEPAGE INTRO POPUP ("Introducing Our New Identity")
   ---------------------------------------------------------------------
   Markup: #intro-popup at the top of <body> in index.html (styles in its
   <head>). This script is loaded right after the popup markup (before
   GSAP etc.) and:
     1. plays the logo sequence (~4s) once the logos are ready, animating
        only transform + opacity so it runs on the GPU and stays smooth
        while the page loads behind it
     2. closes the popup (× button, click outside, or Esc) — possible at
        any time, so nobody is ever stuck behind it
     3. fires "arighna:loaded" on window when it closes, so the hero /
        navbar intros play as the site comes into view
   Shown once per browser session; add ?intro to the URL to see it again.
   ===================================================================== */
(function () {
  "use strict";
  var root = document.documentElement;
  var popup = document.getElementById("intro-popup");

  if (!popup || !root.classList.contains("is-loading")) { window.__arighnaLoaded = true; return; }

  var closed = false;
  var lastFocus = document.activeElement;

  function ready(img) {
    return new Promise(function (res) {
      if (!img || (img.complete && img.naturalWidth)) return res();
      img.addEventListener("load", res, { once: true });
      img.addEventListener("error", res, { once: true });
    });
  }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  // run on the next frame, or after `ms` if the browser skips frames
  function nextFrame(cb, ms) {
    var done = false;
    function go() { if (!done) { done = true; cb(); } }
    requestAnimationFrame(go);
    setTimeout(go, ms || 100);
  }

  // resolve once the browser has actually painted something, so the logo
  // sequence plays on screen instead of while the page is still blank
  var painted = new Promise(function (res) {
    var observing = false;
    try {
      if (performance.getEntriesByType("paint").length) return res();
      var po = new PerformanceObserver(function () { po.disconnect(); res(); });
      po.observe({ type: "paint", buffered: true });
      observing = true;
    } catch (e) {}
    if (!observing) nextFrame(function () { nextFrame(res); }, 300);
    setTimeout(res, 2000);   // hard cap
  });

  // 1. start the logo sequence once the logos are loaded AND decoded
  //    (decoding mid-animation is a classic cause of a first-frame hitch)
  function decoded(img) {
    return ready(img).then(function () {
      return img && img.decode ? img.decode().catch(function () {}) : null;
    });
  }
  Promise.all([
    painted,
    Promise.race([
      Promise.all([".ni-old", ".ni-new", ".ni-wide"].map(function (s) { return decoded(popup.querySelector(s)); })),
      wait(1500)
    ])
  ]).then(function () {
    nextFrame(function () { if (!closed) play(); });
  });

  // The sequence (ms). Only transform + opacity are animated, through the Web
  // Animations API, so the browser runs it on the GPU: the page loading its
  // scripts, video and 3D behind the popup cannot make it stutter.
  function play() {
    var q = function (s) { return popup.querySelector(s); };
    var stage = q(".ni-stage"), old = q(".ni-old"), arrow = q(".ni-arrow"),
        neu = q(".ni-new"), wide = q(".ni-wide"), layout = q(".ni-layout");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce || !neu.animate) {          // no motion: straight to the message
      stage.style.display = "none";
      layout.style.opacity = "1";
      return;
    }

    var mobile = window.matchMedia("(max-width: 767px)").matches;
    var D = mobile ? 130 : 200;            // distance of each logo from the centre
    var at = function (o) { return mobile ? "translate3d(0," + o + "px,0)" : "translate3d(" + o + "px,0,0)"; };
    var rot = mobile ? " rotate(90deg)" : "";

    // where the new logo has to fly to: the centre of the header logo
    var tx = wide.offsetLeft + wide.offsetWidth / 2 - stage.clientWidth / 2;
    var ty = wide.offsetTop + wide.offsetHeight / 2 - stage.clientHeight / 2;
    var sc = (wide.offsetHeight * 1.3) / neu.offsetHeight;

    var OUT = "cubic-bezier(.22,1,.36,1)", INOUT = "cubic-bezier(.65,0,.35,1)";
    // ONE animation per element: Chrome only runs an animation on the GPU if
    // no other animation on the same element touches the same property, so
    // each element's whole journey is a single keyframe list. Steps are
    // [time ms, properties, easing to the next step].
    function seq(el, steps) {
      var t0 = steps[0][0], t1 = steps[steps.length - 1][0];
      el.animate(steps.map(function (st) {
        var k = { offset: (st[0] - t0) / (t1 - t0), easing: st[2] || "linear" };
        for (var p in st[1]) k[p] = st[1][p];
        return k;
      }), { delay: t0, duration: t1 - t0, fill: "both" });
    }
    var fly = "translate3d(" + tx + "px," + ty + "px,0) scale(" + sc + ")";

    // old logo: in, hold, out
    seq(old, [
      [0,    { opacity: 0, transform: at(-D) + " scale(.9)" }, OUT],
      [550,  { opacity: 1, transform: at(-D) + " scale(1)" }],
      [1900, { opacity: 1, transform: at(-D) + " scale(1)" }, "ease"],
      [2300, { opacity: 0, transform: at(-D) + " scale(1)" }]
    ]);
    // arrow: slides in, hold, out
    seq(arrow, [
      [350,  { opacity: 0, transform: rot + " translate3d(-24px,0,0)" }, OUT],
      [800,  { opacity: 1, transform: rot + " translate3d(0,0,0)" }],
      [1900, { opacity: 1, transform: rot + " translate3d(0,0,0)" }, "ease"],
      [2200, { opacity: 0, transform: rot + " translate3d(0,0,0)" }]
    ]);
    // new logo: in, slides into the old logo's place, flies up into the header
    seq(neu, [
      [650,  { opacity: 0, transform: at(D - 50) + " scale(1)" }, OUT],
      [1300, { opacity: 1, transform: at(D) + " scale(1)" }],
      [1950, { opacity: 1, transform: at(D) + " scale(1)" }, INOUT],
      [2700, { opacity: 1, transform: at(-D) + " scale(1)" }],
      [2800, { opacity: 1, transform: at(-D) + " scale(1)" }, INOUT],
      [3000, { opacity: 1 }, "ease-in"],
      [3400, { opacity: 0 }],
      [3550, { opacity: 0, transform: fly }]
    ]);
    // the header logo takes over as the new logo arrives
    seq(wide, [
      [3300, { opacity: 0, transform: "scale(.92)" }, OUT],
      [3800, { opacity: 1, transform: "scale(1)" }]
    ]);
    // then the message
    seq(layout, [
      [3650, { opacity: 0 }, "ease"],
      [4150, { opacity: 1 }]
    ]);
  }

  // 2. closing
  popup.addEventListener("click", function (e) {
    if (e.target.closest("[data-ni-close]")) close();
  });
  document.addEventListener("keydown", onKey);
  function onKey(e) {
    if (e.key === "Escape" || e.key === "Esc") { close(); return; }
    if (e.key === "Tab" && !closed) {   // keyboard users land on the close button; focus stays in the popup
      e.preventDefault();
      var btn = popup.querySelector(".ni-close");
      if (btn) btn.focus();
    }
  }

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", onKey);
    popup.classList.add("ni-out");
    try { sessionStorage.setItem("arighnaIntroSeen", "1"); } catch (e) {}
    // start the hero intro while the popup fades, not after it
    setTimeout(reveal, 150);
    setTimeout(finish, 500);
  }

  // 3. hand over to the page
  function reveal() {
    if (window.__arighnaLoaded) return;
    root.classList.remove("is-loading");
    window.__arighnaLoaded = true;
    window.dispatchEvent(new Event("arighna:loaded"));
  }

  function finish() {
    reveal();
    root.classList.add("loader-done");
    if (popup.parentNode) popup.parentNode.removeChild(popup);
    if (lastFocus && lastFocus.focus && lastFocus !== document.body) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }
})();
