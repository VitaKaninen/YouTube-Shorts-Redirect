# YouTube Shorts Redirect

`YouTube-Shorts-Redirect.user.js`: on `/shorts/<id>`, try `https://www.youtube.com/watch?v=<id>` once
(sessionStorage guard, 15 s). If YouTube bounces back, remember it for 24 h (localStorage
`ytShortsRedirect:bouncedAt`) and instead turn the Shorts page into a full-window player: the
player element gets `position:fixed`, the `<video>` gets native `controls`.

**The user's Chrome Tampermonkey loads this file straight from disk** — every save is live in
their browser at once (no update check), so test the installed script in Chrome directly, and
never leave a half-edited file on disk.

## Gotchas (measured 2026-12-09)

- **YouTube's server 303s `/watch?v=<shortId>` to `http://www.youtube.com/shorts/<id>`** for
  some accounts/visitors (signed-in Chrome and signed-out pane both, here). Every watch variant
  and `m.youtube.com` redirect too; normal videos get 200. Widespread since ~2026-12-02 (GitHub:
  j127/youtube_shorts_normal_player #54, code-charity/youtube #4540). v1.0.0 looped forever —
  never drop the loop guard.
- **Dead ends:** `/embed/<id>` top-level → Error 153; iframed on youtube.com → 152-4 (even normal
  videos). `music.youtube.com/watch?v=<short>` answers 200 but the app refuses the Short and
  queues a song — and ignores the `yt-player-volume` mute entry (opened at volume 100).
- **Big player:** an ancestor (`#carousel-player-slide`) has `contain: layout`, which traps
  `position:fixed`; inline overrides get re-rendered away, so a `:has([data-ysr-player])
  {contain:none}` rule does it. YouTube resets `video.controls` on each new Short → re-set on
  `loadedmetadata`/`playing`. `yt-navigate-finish` did not fire on leaving a Short; the
  MutationObserver handles leaving instead.
- **YouTube Autoplay Blocker** (sibling script) pauses any play without click intent; before its
  v0.12.0 the Shorts player was not in its intent selector, so clicking the big player was paused
  too. A video paused at ~0.2 s on load is that script, not this one. Only this script loads from
  disk; Autoplay Blocker updates from GitHub.
- Testing in Chrome: set the mute entry first (`~/.claude/docs/MEDIA.md`). Open Links in New Tab
  swallows feed clicks into tabs outside the Claude tab group — have the user turn it off.
