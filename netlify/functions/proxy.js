// Koura Live 2 — Xtream HLS proxy (Netlify Function)
// --------------------------------------------------------
// Same handler as worker.js. Env vars (dashboard → Site settings →
// Environment variables — NEVER in this file):
//   XTREAM_HOST, XTREAM_USER, XTREAM_PASS
// ALLOWLIST below is generated from allowed-ids.json — regenerate it
// if that file changes.
// Routes (via netlify.toml rewrites): /live/<id>.m3u8 and /seg/<b64>
import worker from "../../worker.js";

const ALLOWED = new Set(["1002129", "1002130", "1280", "1440468", "1440469", "1440478", "1440480", "1446988", "1447187", "1447188", "1447326", "1447328", "1458065", "1458066", "1461007", "1461008", "1461009", "1462095", "1462096", "1462097", "1462181", "1462182", "1478741", "1478742", "1478743", "1478744", "1478745", "1478746", "1478747", "1478748", "1478749", "1478753", "1478755", "1478757", "1478759", "1478761", "1478763", "1478765", "1478767", "1478769", "1478775", "1478776", "1478777", "1478778", "1478779", "1478780", "1591555", "1591556", "1591557", "1591580", "1591581", "1591582", "1805020", "1805023", "1805026", "1805029", "1805032", "1805035", "1829632", "1829633", "1829634", "2154", "421502", "647194", "653704", "653705", "711512", "711515", "711517", "711525", "711526", "713343", "897751", "897752", "897753", "897754", "897755", "897756", "897757", "897758", "897759", "897760", "897761", "897762", "968452", "968453", "968454", "968455", "968456", "968457", "968458", "968459", "968460", "968464", "968465", "968466"]);

export async function handler(event) {
  const env = {
    XTREAM_HOST: process.env.XTREAM_HOST,
    XTREAM_USER: process.env.XTREAM_USER,
    XTREAM_PASS: process.env.XTREAM_PASS,
  };
  if (!env.XTREAM_HOST || !env.XTREAM_USER || !env.XTREAM_PASS) {
    return { statusCode: 500, body: "missing env" };
  }
  let path = event.path || "/";
  const prefix = "/.netlify/functions/proxy";
  if (path.startsWith(prefix)) path = path.slice(prefix.length) || "/";
  const live = path.match(/^\/live\/(\d+)\.m3u8$/);
  if (live && !ALLOWED.has(live[1])) {
    return { statusCode: 403, headers: { "Access-Control-Allow-Origin": "*" }, body: "channel not allowed" };
  }
  const url = `https://koura-proxy.netlify.app${path}`;
  let res;
  try {
    res = await worker.fetch(new Request(url, { method: event.httpMethod || "GET" }), env);
  } catch (e) {
    return { statusCode: 500, body: "error" };
  }
  const headers = Object.fromEntries(res.headers.entries());
  const buf = Buffer.from(await res.arrayBuffer());
  const isText = (headers["content-type"] || "").includes("mpegurl") || path === "/";
  return {
    statusCode: res.status,
    headers,
    body: isText ? buf.toString("utf8") : buf.toString("base64"),
    isBase64Encoded: !isText,
  };
}
