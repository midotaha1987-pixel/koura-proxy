# Koura proxy on Deno Deploy (free, no card)

- Entry point: `deno.js` (imports `worker.js`, env from `Deno.env`).
- Env vars (dashboard → project → Settings → Environment Variables):
  `XTREAM_HOST`, `XTREAM_USER`, `XTREAM_PASS` (same values as Render).
- Allowlist: embedded in `deno.js`, generated from `allowed-ids.json`.
  Regenerate after changing that file: re-run the python snippet that
  writes `deno.js` (it reads `allowed-ids.json`), then commit + push.
- Free tier: 20 GiB egress/month ≈ 28 SD-S3 matches or ~13 HD matches.
  Project sunsets April 2027 (Deno joining Cloudflare) — move then.
- Deploy: Deno dashboard → New Project → from GitHub repo
  `midotaha1987-pixel/koura-proxy`, entrypoint `deno.js`.
