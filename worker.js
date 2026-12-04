// Koura Live 2 — Xtream HLS proxy (Cloudflare Worker)
// ------------------------------------------------------
// Env vars (set as Worker Secrets — NEVER in this file):
//   XTREAM_HOST  e.g. line.rochdi-4k.pro:80
//   XTREAM_USER  Xtream username
//   XTREAM_PASS  Xtream password
//
// Routes (no credentials ever appear in any URL the browser sees):
//   GET /live/<channel-id>.m3u8   -> upstream playlist, segments rewritten to /seg/...
//   GET /seg/<base64url>          -> one .ts segment, streamed from the origin
//
// The page only ever talks HTTPS to this Worker. hls.js loads the .m3u8
// and the segments through it; the real Xtream host + login stay server-side.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': '*',
};

function b64urlEncode(str) {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return decodeURIComponent(escape(atob(str)));
}

// Only allow segment fetches to the Xtream host itself or a plain IP origin
// (the panel 302-redirects the playlist to its origin IP), and only to
// /live/ or /hlsr/ paths. Anything else is refused — this is not an open proxy.
function segmentTargetAllowed(target, env) {
  try {
    const u = new URL(target);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const host = env.XTREAM_HOST.split(':')[0];
    const isPanelHost = u.hostname === host;
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname);
    const okPath = u.pathname.startsWith('/live/') || u.pathname.startsWith('/hlsr/');
    return (isPanelHost || isIp) && okPath;
  } catch {
    return false;
  }
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    const live = url.pathname.match(/^\/live\/(\d+)\.m3u8$/);
    if (live) return this.playlist(live[1], env);

    const seg = url.pathname.match(/^\/seg\/([A-Za-z0-9_-]+)$/);
    if (seg) return this.segment(seg[1], env);

    return new Response('koura-live proxy ok', { status: 200, headers: CORS });
  },

  async playlist(id, env) {
    const upstream = `http://${env.XTREAM_HOST}/live/${env.XTREAM_USER}/${env.XTREAM_PASS}/${id}.m3u8`;
    let res;
    try {
      res = await fetch(upstream, {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36' },
      });
    } catch (e) {
      return new Response('upstream fetch failed', { status: 502, headers: CORS });
    }
    if (!res.ok) {
      return new Response('upstream error ' + res.status, { status: 502, headers: CORS });
    }
    const text = await res.text();
    // Segments in the playlist are relative paths; resolve them against the
    // FINAL url (after the panel's 302 to the origin IP), then hide the
    // whole absolute URL behind /seg/<base64url>.
    const base = new URL(res.url);
    const lines = text.split('\n').map((raw) => {
      const line = raw.trim();
      if (!line || line.startsWith('#')) return line;
      const abs = new URL(line, base).toString();
      return `/seg/${b64urlEncode(abs)}`;
    });
    return new Response(lines.join('\n'), {
      headers: {
        ...CORS,
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Cache-Control': 'no-cache, no-store',
      },
    });
  },

  async segment(b64, env) {
    let target;
    try {
      target = b64urlDecode(b64);
    } catch {
      return new Response('bad segment', { status: 400, headers: CORS });
    }
    if (!segmentTargetAllowed(target, env)) {
      return new Response('forbidden', { status: 403, headers: CORS });
    }
    let res;
    try {
      res = await fetch(target, {
        headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36' },
      });
    } catch (e) {
      return new Response('segment fetch failed', { status: 502, headers: CORS });
    }
    if (!res.ok) {
      return new Response('segment error ' + res.status, { status: 502, headers: CORS });
    }
    return new Response(res.body, {
      headers: {
        ...CORS,
        'Content-Type': 'video/MP2T',
        'Cache-Control': 'public, max-age=30',
      },
    });
  },
};

export default worker;
