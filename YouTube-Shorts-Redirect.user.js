// ==UserScript==
// @name         YouTube Shorts Redirect
// @namespace    https://github.com/VitaKaninen
// @version      1.3.0
// @description  Opens YouTube Shorts in the standard watch page; when YouTube refuses that, turns the Shorts page into a full-window player with normal controls.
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

  // ---- big player on the Shorts page
  const CSS = `
html[data-ysr-big] [data-ysr-player]{position:fixed!important;top:var(--ysr-top,56px)!important;left:0!important;
  width:100vw!important;height:calc(100vh - var(--ysr-top,56px))!important;z-index:2100!important;background:#000!important;border-radius:0!important}
html[data-ysr-big] :has([data-ysr-player]){contain:none!important}
html[data-ysr-big] [data-ysr-box]{position:absolute!important;inset:0!important;width:100%!important;height:100%!important}
html[data-ysr-big] [data-ysr-video]{position:absolute!important;inset:0!important;left:0!important;top:0!important;
  width:100%!important;height:100%!important;object-fit:contain!important}
html[data-ysr-big] [data-ysr-player] .ytp-chrome-top,html[data-ysr-big] [data-ysr-player] .ytp-chrome-bottom,
html[data-ysr-big] [data-ysr-player] .ytp-gradient-top,html[data-ysr-big] [data-ysr-player] .ytp-gradient-bottom{display:none!important}`;
  let styleEl = null;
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

  // Puts the native controls back whenever YouTube removes them.
  const controlsWatch = new MutationObserver(() => {
    if (current && !current.video.controls) current.video.controls = true;
  });

  // Enlarges the Short's player to fill the window and gives it the browser's native controls.
  function bigPlayerOn() {
    const video = mainVideo();
    if (!video || (current && current.video === video)) return;
    bigPlayerOff();
    const player = video.closest(".html5-video-player") || video.parentElement.parentElement;
    const box = video.parentElement;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.textContent = CSS;
    }
    if (!styleEl.isConnected) (document.head || document.documentElement).appendChild(styleEl);
    const head = document.querySelector("#masthead-container, ytd-masthead");
    const top = head ? Math.round(head.getBoundingClientRect().bottom) : 56;
    document.documentElement.style.setProperty("--ysr-top", top + "px");
    player.setAttribute("data-ysr-player", "");
    box.setAttribute("data-ysr-box", "");
    video.setAttribute("data-ysr-video", "");
    video.controls = true;
    controlsWatch.observe(video, { attributes: true, attributeFilter: ["controls"] });
    if (typeof player.setLoop === "function") player.setLoop(false);
    document.documentElement.setAttribute("data-ysr-big", "");
    current = { video, player, box };
  }

  // Undoes bigPlayerOn.
  function bigPlayerOff() {
    document.documentElement.removeAttribute("data-ysr-big");
    if (!current) return;
    current.player.removeAttribute("data-ysr-player");
    current.box.removeAttribute("data-ysr-box");
    current.video.removeAttribute("data-ysr-video");
    controlsWatch.disconnect();
    current.video.controls = false;
    current = null;
  }

  // Re-evaluates the page after any URL or DOM change.
  function check() {
    const id = shortId();
    if (!id) { bigPlayerOff(); return; }
    if (tryWatchPage(id)) return;
    bigPlayerOn();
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
    if (!shortId()) { if (current) bigPlayerOff(); }
    else if (!current) bigPlayerOn();
  })
    .observe(document.documentElement, { childList: true, subtree: true });

  check();
})();
