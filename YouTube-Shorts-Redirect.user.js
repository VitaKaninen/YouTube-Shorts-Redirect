// ==UserScript==
// @name         YouTube Shorts Redirect
// @namespace    https://github.com/VitaKaninen
// @version      1.1.0
// @description  Sends any YouTube Shorts URL to the standard watch page, so Shorts open in the normal full-size player instead of the vertical Shorts viewer. Covers both directly opened Shorts and in-app navigation.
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
  const GUARD_MS = 15000;

  // Redirects a Short to its watch page, at most once per id per 15 s (YouTube may bounce it back).
  function shortsToPlayer() {
    const match = location.pathname.match(/^\/shorts\/([\w-]+)/);
    if (!match) return;
    const id = match[1];
    let last = null;
    try { last = JSON.parse(sessionStorage.getItem(GUARD_KEY)); } catch (e) {}
    if (last && last.id === id && Date.now() - last.at < GUARD_MS) return;
    try { sessionStorage.setItem(GUARD_KEY, JSON.stringify({ id, at: Date.now() })); } catch (e) {}
    location.replace("https://www.youtube.com/watch?v=" + id);
  }

  // ---- SPA navigation: re-check on every History API change
  ["pushState", "replaceState"].forEach((name) => {
    const original = history[name];
    history[name] = function () {
      const result = original.apply(this, arguments);
      shortsToPlayer();
      return result;
    };
  });
  window.addEventListener("popstate", shortsToPlayer);

  shortsToPlayer();
})();
