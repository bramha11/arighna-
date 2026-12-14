/* =====================================================================
   ARIGHNA PHARMA — HOMEPAGE INTRO LOADER (old logo → new logo)
   ---------------------------------------------------------------------
   Markup: #site-loader at the top of <body> in index.html; the animation
   itself is CSS (styles + keyframes in the <head> of index.html), so it
   runs on the compositor and stays smooth while the page builds behind it.
   This script is loaded right after the loader markup (before GSAP etc.)
   and only:
     1. starts the logo animation as soon as both logos are ready
     2. lifts the loader away once the animation has played AND the page
        is ready (the progress line keeps creeping if the page is slow)
     3. fires "arighna:loaded" on window so the hero / navbar intros start
   Shown once per browser session; add ?intro to the URL to see it again.
   ===================================================================== */
(function () {
  "use strict";
  var root = document.documentElement;
  var loader = document.getElementById("site-loader");

  if (!loader || !root.classList.contains("is-loading")) { window.__arighnaLoaded = true; return; }

  var MIN_SHOW = 2550;   // ms: logo swap settles at ~2.2s, then a short hold
  var MAX_WAIT = 9000;   // ms: never keep visitors waiting longer than this
  var EXIT_MS = 1000;    // ms: matches the curtain transition in the CSS
  var exited = false;

  function ready(img) {
    return new Promise(function (res) {
      if (!img || (img.complete && img.naturalWidth)) return res();
      img.addEventListener("load", res, { once: true });
      img.addEventListener("error", res, { once: true });
    });
  }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  // run on the next frame, or after `ms` if the browser skips frames
  // (the intro must never get stuck waiting for one)
  function nextFrame(cb, ms) {
    var done = false;
    function go() { if (!done) { done = true; cb(); } }
    requestAnimationFrame(go);
    setTimeout(go, ms || 100);
  }

  // resolve once the browser has actually painted something, so the logo
  // animation plays on screen instead of while the page is still blank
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

  // 1. start the logo animation (logos are preloaded in <head>; cap the wait)
  Promise.all([
    painted,
    Promise.race([
      Promise.all([ready(loader.querySelector(".sl-old")), ready(loader.querySelector(".sl-new"))]),
      wait(1500)
    ])
  ]).then(function () {
    nextFrame(function () {
      loader.classList.add("sl-play");
      schedule();
    });
  });

  // 2. leave once the animation has played and the page is ready
  function schedule() {
    var domReady = new Promise(function (res) {
      if (document.readyState !== "loading") res();
      else document.addEventListener("DOMContentLoaded", res, { once: true });
    }).then(function () { return wait(120); });   // let the start-up scripts finish first

    Promise.race([
      Promise.all([wait(MIN_SHOW), domReady]),
      wait(MAX_WAIT)
    ]).then(exit);
  }

  function exit() {
    if (exited) return;
    exited = true;
    nextFrame(function () {
      loader.classList.add("sl-exit");
      // start the hero intro while the curtain is lifting, not after it
      setTimeout(reveal, 450);
      setTimeout(finish, EXIT_MS + 50);
    });
  }

  function reveal() {
    if (window.__arighnaLoaded) return;
    root.classList.remove("is-loading");
    try { sessionStorage.setItem("arighnaIntroSeen", "1"); } catch (e) {}
    window.__arighnaLoaded = true;
    window.dispatchEvent(new Event("arighna:loaded"));
  }

  function finish() {
    reveal();
    root.classList.add("loader-done");
    if (loader.parentNode) loader.parentNode.removeChild(loader);
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }
})();
