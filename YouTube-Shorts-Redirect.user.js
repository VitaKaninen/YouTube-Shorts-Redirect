// ==UserScript==
// @name         YouTube Shorts Redirect
// @namespace    https://github.com/VitaKaninen
// @version      1.0.0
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

  // If the current URL is a Short, swap it for the equivalent watch URL.
  // location.replace (not assignment) keeps the Short out of session history,
  // so Back doesn't land on it and bounce straight back here.
  function shortsToWatch() {
    const match = location.pathname.match(/^\/shorts\/([\w-]+)/);
    if (!match) return;
    const target = location.origin + "/watch?v=" + match[1];
    if (location.href !== target) location.replace(target);
  }

  // YouTube navigates as a single-page app: most clicks change the URL through
  // the History API with no full page load, so a one-time check misses them.
  // Wrap pushState/replaceState and listen for popstate, re-checking on every
  // URL change.
  ["pushState", "replaceState"].forEach((name) => {
    const original = history[name];
    history[name] = function () {
      const result = original.apply(this, arguments);
      shortsToWatch();
      return result;
    };
  });
  window.addEventListener("popstate", shortsToWatch);

  // Handle a Short opened directly via a full page load.
  shortsToWatch();
})();