# YouTube Shorts Redirect

Rewrites `/shorts/<id>` to `https://www.youtube.com/watch?v=<id>` (`YouTube-Shorts-Redirect.user.js`),
at most once per id per 15 s (sessionStorage guard).

## Gotchas (measured 2026-12-09, Chrome, signed in)

- **YouTube's server redirects `/watch?v=<shortId>` back to `http://www.youtube.com/shorts/<id>`**
  (HSTS upgrades it). Every variant tried redirects too (`&app=desktop`, `&feature=`, `&list=`,
  `m.youtube.com`). Normal videos still get 200. v1.0.0 looped forever (black page, hundreds of
  requests) — never drop the loop guard.
- **`/embed/<id>` is no way out:** top-level → Error 153; iframed on a youtube.com page → 152-4,
  even for a normal video.
- **`music.youtube.com/watch?v=<shortId>` answers 200** — the only working target found; its UI is
  YouTube Music, not checked visually.
- Testing in Chrome: set the mute entry first (`~/.claude/docs/MEDIA.md`). Open Links in New Tab
  swallows feed clicks into tabs outside the Claude tab group — have the user turn it off.
