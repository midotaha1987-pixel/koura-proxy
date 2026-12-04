// Koura Live 2 — Xtream HLS proxy (Deno Deploy)
// ------------------------------------------------
// Same handler as worker.js (Cloudflare Worker) + server.js (Render).
// Env vars (set in the Deno dashboard — NEVER in this file):
//   XTREAM_HOST  e.g. line.rochdi-4k.pro:80
//   XTREAM_USER  Xtream username
//   XTREAM_PASS  Xtream password
// ALLOWLIST below is generated from allowed-ids.json — regenerate it
// if that file changes (see README-DENO.md).
import worker from "./worker.js";

const env = {
  XTREAM_HOST: Deno.env.get("XTREAM_HOST"),
  XTREAM_USER: Deno.env.get("XTREAM_USER"),
  XTREAM_PASS: Deno.env.get("XTREAM_PASS"),
};

const ALLOWED = new Set(["1002129", "1002130", "1280", "1440468", "1440469", "1440478", "1440480", "1446988", "1447187", "1447188", "1447326", "1447328", "1458065", "1458066", "1461007", "1461008", "1461009", "1462095", "1462096", "1462097", "1462181", "1462182", "1478741", "1478742", "1478743", "1478744", "1478745", "1478746", "1478747", "1478748", "1478749", "1478753", "1478755", "1478757", "1478759", "1478761", "1478763", "1478765", "1478767", "1478769", "1478775", "1478776", "1478777", "1478778", "1478779", "1478780", "1591555", "1591556", "1591557", "1591580", "1591581", "1591582", "1805020", "1805023", "1805026", "1805029", "1805032", "1805035", "1829632", "1829633", "1829634", "2154", "421502", "647194", "653704", "653705", "711512", "711515", "711517", "711525", "711526", "713343", "897751", "897752", "897753", "897754", "897755", "897756", "897757", "897758", "897759", "897760", "897761", "897762", "968452", "968453", "968454", "968455", "968456", "968457", "968458", "968459", "968460", "968464", "968465", "968466"]);

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const live = url.pathname.match(/^\/live\/(\d+)\.m3u8$/);
  if (live && !ALLOWED.has(live[1])) {
    return new Response("channel not allowed", {
      status: 403,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
  return worker.fetch(req, env);
});
