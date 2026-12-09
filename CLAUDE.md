# YouTube Shorts Redirect

Rewrites `/shorts/<id>` to `/watch?v=<id>` (`YouTube-Shorts-Redirect.user.js`).

## Gotchas

- **YouTube redirects `/watch?v=<shortId>` back to `/shorts/<id>` (seen 2026-12-09, Chrome, signed in).**
  The server answers the watch URL with a redirect to `http://www.youtube.com/shorts/<id>` (HSTS
  upgrades it to https), so v1.0.0 loops forever: blank black page, hundreds of requests, `http://`
  visible in the URL. Any fix needs a loop guard (one redirect per id per session) — never a bare
  `location.replace` to the watch URL.
