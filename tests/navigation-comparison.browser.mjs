// Run against production builds on loopback with one shared disposable backend.
// Seed a competition with slug kaiz-benchmark-0. Run without other QA jobs.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const origins = process.env.KAIZ_BENCHMARK_ORIGINS.split(",").map(value => new URL(value));
const runs = Number(process.env.KAIZ_BENCHMARK_RUNS ?? "20");
const stress = process.env.KAIZ_BENCHMARK_MODE === "delay";
for (const url of origins) assert.equal(url.hostname, "127.0.0.1");
assert.ok(Number.isInteger(runs) && runs > 0);
const { chromium } = await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({ executablePath: process.env.KAIZ_CHROMIUM });

const lesson = "/roadmaps/foundation/lessons/v2%3Apython-basics";
const cases = stress ? [
  { name: "roadmaps", from: "/", to: "/roadmaps", content: "AI Olympiad Roadmaps" },
  { name: "strategist-preparation", from: "/strategist", to: "/strategist/preparation", content: "Preparation Strategy" },
  { name: "strategist-olympiads", from: "/strategist", to: "/strategist/olympiads", content: "Strategy for Olympiads" },
] : [
  { name: "lesson", from: "/roadmaps/foundation", to: lesson, content: "Write and trace short programs" },
  { name: "olympiads", from: "/", to: "/competitions", content: "Competitions", edition: "/competitions/kaiz-benchmark-0" },
];

const clickProfile = {
  offline: false, latency: 40, downloadThroughput: 3_750_000, uploadThroughput: 1_250_000,
};
const unthrottled = {
  offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
};

async function trial(origin, scenario, run, holdMs = 0, sourceAttempts = 3) {
  const { name, from, to, content, edition } = scenario;
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const requests = [];
    await cdp.send("Network.enable");
    cdp.on("Network.requestWillBeSent", ({ request, wallTime, type }) => {
      if (new URL(request.url).origin !== origin.origin) return;
      const headers = new Set(Object.keys(request.headers).map(key => key.toLowerCase()));
      requests.push({
        path: new URL(request.url).pathname,
        at: wallTime * 1000,
        navigation: type === "Document" || headers.has("rsc"),
        prefetch: headers.has("next-router-prefetch") || headers.has("next-router-segment-prefetch"),
      });
    });
    let sourceStarted = Date.now();
    try {
      await page.goto(new URL(from, origin).href, { waitUntil: "commit" });
      // The server renders a neutral Account link. Sign in confirms that the
      // shared header hydrated without waiting on speculative requests.
      await page.getByRole("banner").getByRole("link", { name: "Sign in", exact: true }).waitFor();
    } catch (error) {
      if (error.name !== "TimeoutError" || sourceAttempts === 1) throw error;
      console.error(`Source setup timed out for ${origin.port} ${name}, run ${run}; restarting before the click`);
      await context.close();
      return trial(origin, scenario, run, holdMs, sourceAttempts - 1);
    }
    const sourceHeading = await page.locator("main h1").first().textContent();
    const holds = [];
    if (holdMs) {
      await page.route(url => url.origin === origin.origin && url.pathname === to, async route => {
        const start = Date.now();
        await delay(holdMs);
        holds.push({ start, release: Date.now() });
        await route.continue().catch(() => {});
      });
    }
    const observed = [];
    const phases = holdMs ? ["cold"] : ["cold", "warm"];
    for (const phase of phases) {
      if (phase === "warm") {
        await cdp.send("Network.emulateNetworkConditions", unthrottled);
        sourceStarted = Date.now();
        await page.goBack({ waitUntil: "commit" });
        await page.waitForURL(new URL(from, origin).href);
        await page.waitForFunction(heading => document.querySelector("main h1")?.textContent === heading, sourceHeading);
      }
      const link = page.locator(`a[href="${to}"]:visible`).first();
      await link.waitFor();
      await link.evaluate((anchor, options) => {
        window.kaizComparison = null;
        anchor.addEventListener("click", () => {
          const now = performance.now();
          const sample = { start: performance.timeOrigin + now, feedback: null, content: null, indicator: false };
          window.kaizComparison = sample;
          const onFrame = () => {
            const elapsed = performance.now() - now;
            const visible = selector => [...document.querySelectorAll(selector)].some(node =>
              node.getClientRects().length && Number(getComputedStyle(node).opacity) > 0);
            const heading = [...document.querySelectorAll("main h1")].some(node =>
              node.getClientRects().length && node.textContent.trim() === options.content);
            const finished = heading && (!options.edition ||
              visible(`main a[href="${options.edition}"]`));
            const pending = visible(".kaiz-navigation-pending, [data-route-loading]");
            if (sample.feedback === null && (pending || finished)) {
              sample.feedback = elapsed;
              sample.indicator = pending;
            }
            if (finished) sample.content = elapsed;
            else requestAnimationFrame(onFrame);
          };
          requestAnimationFrame(onFrame);
        }, { capture: true, once: true });
      }, { content, edition });
      // Condition the click itself. The source document has already hydrated.
      await cdp.send("Network.emulateNetworkConditions", clickProfile);
      if (holdMs) await link.press("Enter");
      else await link.click();
      await page.waitForFunction(() => window.kaizComparison?.content != null);
      await page.waitForURL(new URL(to, origin).href);
      const sample = await page.evaluate(() => window.kaizComparison);
      const before = requests.filter(request => request.at >= sourceStarted && request.at < sample.start - 2);
      const during = requests.filter(request => request.at >= sample.start - 2 && request.at <= sample.start + sample.content);
      if (holdMs) {
        assert.equal(holds.length, 1, "Exactly one target request was held");
        assert.ok(holds[0].start - sample.start >= -2, "The held request started after the click");
        assert.ok(sample.indicator, "The keyboard navigation showed pending feedback before content");
        assert.ok(sample.feedback <= 150, `Pending feedback took ${Math.round(sample.feedback)} ms`);
        await page.locator(".kaiz-navigation-pending").waitFor({ state: "hidden" });
      }
      observed.push({
        app: origin.port, name, phase, run, holdMs, ...sample,
        appRequests: during.length,
        navigationRequests: during.filter(request => request.navigation && !request.prefetch).length,
        sourcePrefetches: before.filter(request => request.prefetch).map(request => request.path),
        prefetched: during.filter(request => request.prefetch).map(request => request.path),
        ...(holdMs ? {
          actualHoldMs: holds[0].release - holds[0].start,
          requestStartMs: holds[0].start - sample.start,
          afterReleaseMs: sample.start + sample.content - holds[0].release,
        } : {}),
      });
    }
    for (const row of observed) console.log(JSON.stringify(row));
  } finally {
    await context.close();
  }
}

try {
  for (let run = 0; run < (stress ? 1 : runs); run++) {
    // Alternate which build is first to distribute any drift over the run.
    const order = run % 2 ? [...origins].reverse() : origins;
    for (const origin of order) {
      for (const scenario of cases) {
        for (const holdMs of stress ? [2_000, 5_000, 10_000] : [0]) {
          await trial(origin, scenario, run, holdMs);
        }
      }
    }
  }
} finally {
  await browser.close();
}
