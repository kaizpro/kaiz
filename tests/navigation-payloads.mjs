// Supplemental byte measurement. Request the full RSC tree, without router
// state or speculative requests. No cookie, payload or user ID is logged.
import assert from "node:assert/strict";
import { get } from "node:http";
import { gunzipSync } from "node:zlib";
import { createServerClient } from "@supabase/ssr";

const env = process.env;
const origins = env.KAIZ_BENCHMARK_ORIGINS.split(",").map(value => new URL(value));
const api = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
for (const url of [...origins,api]) assert.equal(url.hostname,"127.0.0.1");
const cookies = new Map();
const client = createServerClient(api.origin,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{
  cookies:{ getAll:()=>[...cookies.values()], setAll:rows=>rows.forEach(row=>cookies.set(row.name,row)) },
});
const user = await client.auth.signInWithPassword({ email:env.KAIZ_TEST_EMAIL,password:env.KAIZ_TEST_PASSWORD });
assert.ifError(user.error);
const post = await client.from("posts").select("id").eq("slug","qa-post").single();
assert.ifError(post.error);
const lesson = "/roadmaps/foundation/lessons/v2%3A";
const destinations = [
  "/roadmaps", "/roadmaps/foundation", lesson+"python-basics", lesson+"python-loops", lesson+"practice-io",
  "/learn/python-fundamentals", "/problems", "/problems/qa-baseline", "/competitions",
  "/competitions/kaiz-benchmark-0", "/discussions/"+post.data.id, "/dashboard", "/strategist",
];
const fixture = new URL("/__kaiz_fixture",api);
const delay = Number(env.KAIZ_BACKEND_MS ?? 0);
const runs = Number(env.KAIZ_BENCHMARK_RUNS ?? 1);
const configure = async plan => {
  const result = await fetch(fixture,{method:"POST",body:JSON.stringify(plan)});
  assert.ok(result.ok);
};
async function measure(origin,path,member,run) {
  await configure(delay ? {auth:{ms:delay},db:{ms:delay},progress:{ms:delay}} : {});
  const headers = { RSC:"1", "Accept-Encoding":"gzip" };
  if (member) headers.Cookie = [...cookies.values()].map(row=>row.name+"="+row.value).join("; ");
  const start = performance.now();
  const res = await new Promise((resolve,reject)=>get(new URL(path+"?_rsc",origin),{headers},resolve).on("error",reject));
  const headersMs = Math.round(performance.now()-start);
  assert.equal(res.statusCode,200);
  assert.match(res.headers["content-type"],/text\/x-component/);
  const chunks = [];
  for await (const chunk of res) chunks.push(chunk);
  const elapsedMs = Math.round(performance.now()-start);
  const encoded = Buffer.concat(chunks);
  const body = res.headers["content-encoding"]==="gzip"?gunzipSync(encoded):encoded;
  if (path.startsWith(lesson)) {
    assert.match(res.headers["cache-control"],/private/);
    assert.ok(!body.includes(user.data.user.id));
    assert.ok(!body.includes("v2:micrograd-graphs"));
  }
  const calls = (await (await fetch(fixture)).json()).filter(c=>!c.browser);
  const first = Math.min(...calls.map(c=>c.started));
  const trace = calls.map(c=>[c.relation??c.endpoint,c.started-first,c.elapsedMs,c.status]);
  console.log(JSON.stringify({run,headersMs,elapsedMs,delay,trace,app:origin.port,member,path:path.replace(post.data.id,"[id]"),
    encoding:res.headers["content-encoding"]??"identity",bytes:encoded.length,decoded:body.length}));
}

try {
  for (let run=0; run<runs; run++) for (const path of destinations) {
    if (delay && !/^\/(problems|competitions|discussions|dashboard|strategist)/.test(path)) continue;
    for (const member of (delay || path==="/dashboard") ? [true] : [false,true]) {
      for (const origin of run%2 ? [...origins].reverse() : origins) await measure(origin,path,member,run);
    }
  }
} finally {
  await configure({});
}
