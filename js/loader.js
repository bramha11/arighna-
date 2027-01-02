/* =====================================================================
   ARIGHNA PHARMA — HOMEPAGE INTRO POPUP ("Introducing Our New Identity")
   ---------------------------------------------------------------------
   Markup: #intro-popup at the top of <body> in index.html; the logo
   sequence itself is CSS (styles + keyframes in the <head> of index.html),
   so it runs on the compositor and stays smooth while the page builds
   behind it. This script is loaded right after the popup markup (before
   GSAP etc.) and only:
     1. starts the logo sequence once the page has painted and the logos
        are ready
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

  // 1. start the logo sequence (logos are preloaded in <head>; cap the wait)
  Promise.all([
    painted,
    Promise.race([
      Promise.all([ready(popup.querySelector(".ni-old")), ready(popup.querySelector(".ni-new-tall"))]),
      wait(1500)
    ])
  ]).then(function () {
    nextFrame(function () {
      if (closed) return;
      popup.classList.add("ni-play");
    });
  });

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
