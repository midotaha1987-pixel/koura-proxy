# Koura Live 2 — Xtream HLS proxy

Small Node proxy that lets the «كورة لايف 2» page play beIN / AD Sports /
AlKass / Dubai / ON / Sharjah channels from an Xtream server, without
ever exposing the server login in the public page.

## Why not Cloudflare Workers?

The Xtream panel answers Cloudflare's network with HTTP 403 (wrong
credentials give 401, so the login is fine — the panel simply refuses
Cloudflare egress). Normal datacenter IPs play fine, so the proxy runs
here on Render instead.

## Routes

- `GET /` — health check, returns `koura-live proxy ok`
- `GET /live/<channel-id>.m3u8` — playlist, segments rewritten to `/seg/...`
  (only the 66 stream ids in `allowed-ids.json` are served)
- `GET /seg/<base64url>` — one `.ts` segment, streamed from the origin
  (SSRF-guarded: panel host or plain IP, `/live/` or `/hlsr/` paths only)

## Deploy (Render, free tier)

1. Create the service from this repo (Blueprint via `render.yaml`, or a
   manual Node Web Service with start command `node server.js`).
2. In the Render dashboard, set the three environment variables
   (all secret — never commit them):
   - `XTREAM_HOST` — e.g. `line.rochdi-4k.pro:80`
   - `XTREAM_USER`
   - `XTREAM_PASS`
3. Copy the service URL (`https://koura-proxy.onrender.com`) into the
   Koura page as `PROXY_BASE` and re-publish the page.

Free-tier notes: 100 GB/month egress included (about 50 full matches
across all viewers), and the service sleeps after ~15 minutes idle —
the first viewer waits ~30s for it to wake up; the page retries
automatically.
