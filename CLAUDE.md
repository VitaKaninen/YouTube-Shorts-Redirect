# YouTube Shorts Redirect

`YouTube-Shorts-Redirect.user.js`: on `/shorts/<id>`, try `https://www.youtube.com/watch?v=<id>` once
(sessionStorage guard, 15 s). If YouTube bounces back, remember it for 24 h (localStorage
`ytShortsRedirect:bouncedAt`, then one retry — so a YouTube-side fix is picked up unattended) and
leave the Shorts page as is, except: `video.loop` kept false, and wheel scrolls over the Shorts
carousel swallowed (nested scrollers such as the comments panel still scroll).

**The user's Chrome Tampermonkey loads this file straight from disk** — every save is live in
their browser at once, so test the installed script in Chrome directly and never leave a
half-edited file on disk. Their other browser (Violentmonkey) updates from GitHub.

## Gotchas (measured 2026-12-09)

- **YouTube's server 303s `/watch?v=<shortId>` to `http://www.youtube.com/shorts/<id>`** for
  some accounts/visitors (signed-in Chrome and signed-out pane both, here). Every watch variant
  and `m.youtube.com` redirect too; normal videos get 200. Widespread since ~2026-12-02 (GitHub:
  j127/youtube_shorts_normal_player #54, code-charity/youtube #4540). v1.0.0 looped forever —
  never drop the loop guard.
- **Dead ends:** `/embed/<id>` top-level → Error 153; iframed on youtube.com → 152-4 (even normal
  videos). `music.youtube.com/watch?v=<short>` answers 200 but the app refuses the Short and
  queues a song — and ignores the `yt-player-volume` mute entry (opened at volume 100).
- **Full-window player (v1.2–1.3) was rejected by the user:** it hides like/comments. The Shorts
  page already has a seek bar, play/pause, volume and fullscreen; native `controls` there sit
  under YouTube's own bar.
- **Looping:** `player.setLoop(false)` does nothing; YouTube sets `video.loop` and re-sets it,
  hence the attribute observer. With loop off the Short ends and stays (no auto-advance).
- **YouTube Autoplay Blocker** (sibling script) pauses any play without click intent; before its
  v0.12.0 the Shorts player was not in its intent selector, so clicks on a Short were paused too.
  A Short paused at ~0.2 s on load is that script, by design.
- Testing in Chrome: set the mute entry first (`~/.claude/docs/MEDIA.md`). Open Links in New Tab
  swallows feed clicks into tabs outside the Claude tab group — have the user turn it off.
