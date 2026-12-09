// ==UserScript==
// @name         YouTube Shorts Redirect
// @namespace    https://github.com/VitaKaninen
// @version      1.4.0
// @description  Opens YouTube Shorts in the standard watch page; when YouTube refuses that, keeps the Shorts page but stops looping and scroll-wheel jumps to the next Short.
// @author       VitaKaninen
// @match        *://*.youtube.com/*
// @run-at       document-start
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/VitaKaninen/YouTube-Shorts-Redirect/main/YouTube-Shorts-Redirect.user.js
// @updateURL    https://raw.githubusercontent.com/VitaKaninen/YouTube-Shorts-Redirect/main/YouTube-Shorts-Redirect.user.js
// ==/UserScript==

(function () {
  "use strict";

  const GUARD_KEY = "ytShortsRedirect:last";
  const BOUNCE_KEY = "ytShortsRedirect:bouncedAt";
  const GUARD_MS = 15000;
  const RETRY_MS = 24 * 3600 * 1000;

  // Returns the Short id in the current URL, or null.
  function shortId() {
    const m = location.pathname.match(/^\/shorts\/([\w-]+)/);
    return m ? m[1] : null;
  }

  // Reads a JSON value from a storage, null on any failure.
  function readJson(store, key) {
    try { return JSON.parse(store.getItem(key)); } catch (e) { return null; }
  }

  // Writes a JSON value to a storage, ignoring failures.
  function writeJson(store, key, value) {
    try { store.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  // Tries the watch page once per id; a bounce back is remembered for 24 h so later Shorts skip the round trip.
  function tryWatchPage(id) {
    const now = Date.now();
    const last = readJson(sessionStorage, GUARD_KEY);
    if (last && last.id === id && now - last.at < GUARD_MS) {
      writeJson(localStorage, BOUNCE_KEY, now);
      return false;
    }
    const bounced = readJson(localStorage, BOUNCE_KEY);
    if (bounced && now - bounced < RETRY_MS) return false;
    writeJson(sessionStorage, GUARD_KEY, { id, at: now });
    location.replace("https://www.youtube.com/watch?v=" + id);
    return true;
  }

  // ---- Shorts page tweaks: no looping, no scroll-wheel jump to the next Short
  let current = null;

  // Picks the largest <video> on the page: the Short being shown.
  function mainVideo() {
    let best = null, bestArea = 0;
    for (const v of document.querySelectorAll("video")) {
      const r = v.getBoundingClientRect();
      const area = r.width * Math.max(r.height, 1);
      if (v.src && area > bestArea) { best = v; bestArea = area; }
    }
    return best;
  }

  // Nearest ancestor of el that scrolls vertically, below stop.
  function scrollerOf(el, stop) {
    for (let e = el; e && e !== stop; e = e.parentElement) {
      const oy = getComputedStyle(e).overflowY;
      if ((oy === "auto" || oy === "scroll") && e.scrollHeight > e.clientHeight) return e;
    }
    return null;
  }

  // Turns looping off whenever YouTube turns it back on.
  const loopWatch = new MutationObserver(() => {
    if (current && current.video.loop) current.video.loop = false;
  });

  // Applies the tweaks to the Short being shown.
  function tweaksOn() {
    const video = mainVideo();
    if (!video || (current && current.video === video)) return;
    tweaksOff();
    video.loop = false;
    loopWatch.observe(video, { attributes: true, attributeFilter: ["loop"] });
    current = { video };
  }

  // Undoes tweaksOn.
  function tweaksOff() {
    if (!current) return;
    loopWatch.disconnect();
    current = null;
  }

  // Swallows wheel scrolls over the Short; scrollable panels inside it (comments) still scroll.
  window.addEventListener("wheel", (e) => {
    if (!current || !shortId()) return;
    const carousel = scrollerOf(current.video.parentElement, null);
    if (!carousel || !carousel.contains(e.target) || scrollerOf(e.target, carousel)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, { capture: true, passive: false });

  // Re-evaluates the page after any URL or DOM change.
  function check() {
    const id = shortId();
    if (!id) { tweaksOff(); return; }
    if (tryWatchPage(id)) return;
    tweaksOn();
  }

  // ---- SPA navigation: re-check on every History API change
  ["pushState", "replaceState"].forEach((name) => {
    const original = history[name];
    history[name] = function () {
      const result = original.apply(this, arguments);
      check();
      return result;
    };
  });
  window.addEventListener("popstate", check);

  // The player appears after load, and some navigations bypass the hooks: follow the DOM.
  new MutationObserver(() => {
    if (!shortId()) { if (current) tweaksOff(); }
    else if (!current) tweaksOn();
  })
    .observe(document.documentElement, { childList: true, subtree: true });

  check();
})();
