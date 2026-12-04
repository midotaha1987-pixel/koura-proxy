# Koura proxy on Deno Deploy (free to sign up — full quotas need a card link)

- Entry point: `deno.js` (imports `worker.js`, env from `Deno.env`).
- Env vars (dashboard → project → Settings → Environment Variables):
  `XTREAM_HOST`, `XTREAM_USER`, `XTREAM_PASS` (same values as Render).
- Allowlist: embedded in `deno.js`, generated from `allowed-ids.json`.
  Regenerate after changing that file: re-run the python snippet that
  writes `deno.js` (it reads `allowed-ids.json`), then commit + push.
- Free tier: 1M requests, 20 GiB egress, 10 active CPU hr/month.
  SD math per full 105-min match: S2 0.70 GB → ~28 matches; S3 1.55 GB →
  ~13 matches; HD 3.38 GB → ~6 matches (20 GiB each).
- ⚠️ CARD CAVEAT (Deno's own docs, verified 2026-12-04): "Organizations
  can only make use of restricted Free plan limits until they verify
  their organization by linking a credit card." Sign-up and deploy need
  NO card, but the full 20 GiB unlocks only after linking a card for
  verification — without one the limits are restricted and Deno does not
  publish by how much. The card is NOT charged on Free and apps pause
  instead of billing overages — but it IS a card on file, the same thing
  Rony already refused twice (Render, Northflank). Do NOT promise
  "no card, 20 GiB / 28 matches". Honest card-free pool total is
  Vercel ~14 + Netlify ~21 + Deno-restricted (unknown) ≈ ~35 SD
  viewer-matches/month, not 64. (Vercel note: Hobby is non-commercial
  only and counts ads as commercial — Rony's page plans direct ads,
  so Vercel is a ToS risk if ads go live.)
- Project sunsets April 2027 (Deno joining Cloudflare) — move then.
- Deploy: Deno dashboard → New Project → from GitHub repo
  `midotaha1987-pixel/koura-proxy`, entrypoint `deno.js`.
- Still untested: whether the panel accepts Deno/Google egress (test
  `/live/1461007.m3u8` after deploy — 403 means blocked like Cloudflare).
- Verified locally 2026-12-04 (Node 24, Deno stub): `GET /` → 200
  "koura-live proxy ok"; non-allowlisted id → 403; allowlisted SD S2
  beIN 1 (968452) → 502 "upstream fetch failed" only because this
  sandbox blocks egress to the real panel.
