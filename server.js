// Koura Live 2 — Xtream HLS proxy (Node service for Render free tier)
// ----------------------------------------------------------------------
// Same logic as worker.js (Cloudflare Worker), running on a plain Node
// server because the Xtream panel refuses requests from Cloudflare's
// network (403) while it serves normal datacenter IPs fine.
//
// Env vars (set in the Render dashboard — NEVER in this repo):
//   XTREAM_HOST  e.g. line.rochdi-4k.pro:80
//   XTREAM_USER  Xtream username
//   XTREAM_PASS  Xtream password
//
// Routes (no credentials ever appear in any URL the browser sees):
//   GET /                        -> "koura-live proxy ok" (health check)
//   GET /live/<channel-id>.m3u8 -> upstream playlist, segments rewritten
//                                  to /seg/... (only allowlisted ids)
//   GET /seg/<base64url>        -> one .ts segment, streamed from origin
//
// The page only ever talks HTTPS to this service. hls.js loads the .m3u8
// and the segments through it; the real Xtream host + login stay server-side.
import http from 'node:http';
import fs from 'node:fs';
import worker from './worker.js';

const env = {
  XTREAM_HOST: process.env.XTREAM_HOST,
  XTREAM_USER: process.env.XTREAM_USER,
  XTREAM_PASS: process.env.XTREAM_PASS,
};
if (!env.XTREAM_HOST || !env.XTREAM_USER || !env.XTREAM_PASS) {
  console.error('missing XTREAM_HOST/XTREAM_USER/XTREAM_PASS env');
  process.exit(1);
}

// Only the stream ids the Koura page actually uses (30 channels, 66 ids).
// This stops anyone from using the proxy as a general-purpose streamer.
const ALLOWED = new Set(
  JSON.parse(fs.readFileSync(new URL('./allowed-ids.json', import.meta.url), 'utf8')),
);

const server = http.createServer(async (req, res) => {
  try {
    const live = req.url.match(/^\/live\/(\d+)\.m3u8(\?.*)?$/);
    if (live && !ALLOWED.has(live[1])) {
      res.writeHead(403, { 'Access-Control-Allow-Origin': '*' });
      res.end('channel not allowed');
      return;
    }
    const url = `http://localhost:${process.env.PORT || 8787}${req.url}`;
    const response = await worker.fetch(new Request(url, { method: req.method }), env);
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    if (response.body) {
      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
    }
    res.end();
  } catch (e) {
    console.error('handler error', e);
    res.writeHead(500);
    res.end('error');
  }
});

const port = Number(process.env.PORT || 8787);
server.listen(port, () => console.log(`koura proxy on :${port}`));
