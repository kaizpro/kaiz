// Loopback-only passthrough for a disposable Supabase instance.
// Delay or fail only named endpoints. Measurements never contain URLs, tokens,
// request bodies, account identifiers, or payloads.
import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import { performance } from "node:perf_hooks";
import { setTimeout as delay } from "node:timers/promises";

const upstream = new URL(process.env.KAIZ_FIXTURE_SUPABASE ?? "http://127.0.0.1:54321");
const port = Number(process.env.KAIZ_DELAY_PORT ?? "54325");
assert.equal(upstream.protocol, "http:");
assert.equal(upstream.hostname, "127.0.0.1");
assert.equal(upstream.pathname, "/");
assert.notEqual(Number(upstream.port), port);

const endpoint = {
  "/auth/v1/user": "auth",
  "/auth/v1/token": "token",
  "/rest/v1/learning_progress": "progress",
  "/rest/v1/rpc/set_learning_completion": "save",
};
let settings = {};
let samples = [];

createServer(async (req, res) => {
  const url = new URL(req.url, upstream);
  const origin = req.headers.origin;
  if (url.origin !== upstream.origin || req.headers.host !== `127.0.0.1:${port}` ||
    (origin && !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))) {
    res.writeHead(400).end();
    return;
  }
  if (url.pathname === "/__kaiz_fixture") {
    if (req.method === "POST" && !req.headers.origin) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      settings = JSON.parse(Buffer.concat(chunks).toString());
      samples = [];
    }
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(samples));
    return;
  }
  const cors = origin ? {
    "access-control-allow-origin": origin,
    "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
    "access-control-allow-methods": "GET, HEAD, POST, PATCH, DELETE, OPTIONS",
    "access-control-expose-headers": "content-range",
    vary: "Origin",
  } : {};
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors).end();
    return;
  }

  // Only include static relation names, never query strings, identifiers or payloads.
  const relation = url.pathname.match(/^\/rest\/v1\/([a-z_]+)$/)?.[1];
  const name = endpoint[url.pathname] ?? (relation ? "db" : undefined);
  const plan = settings[name];
  const calls = samples;
  const startedAt = Date.now();
  const begin = performance.now();
  const sample = (status, bytes) => {
    if (!name) return;
    calls.push({
      endpoint: name, relation, browser: Boolean(origin), status, bytes, started: startedAt,
      elapsedMs: Math.round(performance.now() - begin),
      scopedRoadmap: url.searchParams.has("roadmap_id"),
      scopedLesson: url.searchParams.has("lesson_id"),
    });
  };
  if (plan?.ms) await delay(plan.ms);
  if (res.destroyed) return;
  if (plan?.fail) {
    sample(503, 0);
    res.writeHead(503, { "content-type": "application/json", ...cors }).end('{"message":"Fixture unavailable"}');
    return;
  }
  const remote = request(url, { method: req.method, headers: req.headers }, (response) => {
    let bytes = 0;
    response.on("data", (chunk) => { bytes += chunk.length; });
    response.on("end", () => sample(response.statusCode, bytes));
    if (name === "save" && plan?.loseResponse) {
      // Simulate a gateway timeout after the upstream RPC has committed.
      response.on("end", () => res.writeHead(504, { "content-type": "application/json", ...cors }).end("{}"));
      return;
    }
    res.writeHead(response.statusCode, { ...response.headers, ...cors });
    response.pipe(res);
  });
  remote.on("error", () => res.writeHead(502).end());
  req.pipe(remote);
}).listen(port, "127.0.0.1", () => console.log(`Delay fixture ready on loopback port ${port}`));
