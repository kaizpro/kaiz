// Run both production builds with the same loopback delay fixture. See the report.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

const origins = (process.env.KAIZ_PERFORMANCE_ORIGINS ?? "http://127.0.0.1:3000").split(",").map(value => new URL(value));
const api = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
for (const url of [...origins, api]) assert.equal(url.hostname, "127.0.0.1", "Disposable loopback QA only");
const { chromium } = await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const adminKey = process.env.KAIZ_LOCAL_SERVICE_KEY;
assert.ok(publicKey && adminKey, "Use the disposable API's keys");
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(api.origin, adminKey, options);
const fixture = new URL("/__kaiz_fixture", api);
const lessonPath = "/roadmaps/foundation/lessons/v2%3Apython-basics";
const lessonTitle = "Write and trace short programs";
const sourcePath = "/roadmaps/foundation";
const profiles = {
  loopback: null,
  good: { latency: 40, downloadThroughput: 3_750_000, uploadThroughput: 1_250_000 },
  mobile: { latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 },
  highLatency: { latency: 300, downloadThroughput: 500_000, uploadThroughput: 250_000 },
};
const screenshots = process.env.KAIZ_SCREENSHOTS;
const iterations = Number(process.env.KAIZ_PERFORMANCE_TRIALS ?? "5");
const regression = process.env.KAIZ_PERFORMANCE_ASSERT === "1";
const captureTrace = process.env.KAIZ_PERFORMANCE_TRACE === "1";
const users = [];
let browser;

async function control(plan) {
  const response = await fetch(fixture, plan ? { method: "POST", body: JSON.stringify(plan) } : {});
  assert.ok(response.ok);
  return response.json();
}

async function createUser(completeLesson) {
  const email = `navigation-${randomBytes(7).toString("hex")}@example.test`;
  const password = randomBytes(24).toString("base64url");
  const result = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(result.error);
  const user = { id: result.data.user.id, email, password };
  users.push(user);
  const client = createClient(api.origin, publicKey, options);
  const auth = await client.auth.signInWithPassword({ email, password });
  assert.ifError(auth.error);
  if (completeLesson) {
    // Seed two completions to make the difference between track and lesson reads visible.
    for (const lessonId of ["v2:python-basics", "v2:python-loops"]) {
      const saved = await client.rpc("set_learning_completion", {
        p_roadmap_id: "foundation", p_lesson_id: lessonId, p_completed: true,
      });
      assert.ifError(saved.error);
    }
  }
  const cookies = new Map();
  const ssr = createServerClient(api.origin, publicKey, {
    cookies: { getAll: () => [...cookies.values()], setAll: entries => entries.forEach(entry => cookies.set(entry.name, entry)) },
  });
  assert.ifError((await ssr.auth.setSession(auth.data.session)).error);
  user.cookies = [...cookies.values()].filter(entry => entry.value).map(({ name, value }) => ({ name, value }));
  return user;
}

async function instrument(context, page, profile) {
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Performance.enable");
  if (profile) await cdp.send("Network.emulateNetworkConditions", { offline: false, ...profile });
  const requests = new Map();
  cdp.on("Network.requestWillBeSent", event => {
    const headers = new Set(Object.keys(event.request.headers).map(key => key.toLowerCase()));
    requests.set(event.requestId, {
      startedAt: event.timestamp,
      kind: event.type,
      nextRsc: headers.has("rsc"),
      prefetch: headers.has("next-router-prefetch") || headers.has("next-router-segment-prefetch"),
      initiator: event.initiator.type,
      fromDisk: false,
      redirect: Boolean(event.redirectResponse),
      url: event.request.url,
    });
  });
  cdp.on("Network.responseReceived", event => {
    const request = requests.get(event.requestId);
    if (!request) return;
    request.kind = event.type;
    request.status = event.response.status;
    request.fromDisk = event.response.fromDiskCache;
    request.cache = event.response.headers["Cache-Control"] ?? event.response.headers["cache-control"];
    request.ttfbMs = (event.timestamp - request.startedAt) * 1000;
  });
  cdp.on("Network.loadingFinished", event => {
    const request = requests.get(event.requestId);
    if (!request) return;
    request.bytes = event.encodedDataLength;
    request.durationMs = (event.timestamp - request.startedAt) * 1000;
  });
  await page.addInitScript(() => {
    const stats = { lcp: 0, cls: 0, interactionMs: 0 };
    window.kaizMetrics = stats;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) stats.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) stats.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (entry.interactionId) stats.interactionMs = Math.max(stats.interactionMs, entry.duration);
      }
    }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  });
  return {
    requests,
    async scriptMs() {
      const { metrics } = await cdp.send("Performance.getMetrics");
      return (metrics.find(metric => metric.name === "ScriptDuration")?.value ?? 0) * 1000;
    },
  };
}

function summarizeNetwork(requests) {
  const entries = [...requests.values()].filter(item => item.url.startsWith("http"));
  const rsc = entries.filter(item => item.nextRsc || new URL(item.url).searchParams.has("_rsc"));
  const sum = (items) => items.reduce((total, item) => total + (item.bytes ?? 0), 0);
  return {
    requests: entries.length, transferBytes: sum(entries),
    jsBytes: sum(entries.filter(item => item.kind === "Script")),
    cached: entries.filter(item => item.fromDisk || item.bytes === 0).length,
    redirects: entries.filter(item => item.redirect).length,
    rscRequests: rsc.length,
    rscDestinations: rsc.map(({ url, prefetch, initiator, status }) => ({
      path: new URL(url).pathname, prefetch, initiator, status,
    })),
    lessonRscRequests: rsc.filter(item => item.url.includes("/lessons/")).length,
    lessonRsc: rsc.filter(item => item.url.includes("/lessons/")).map(({ ttfbMs, durationMs, cache }) => ({ ttfbMs, durationMs, cache })),
  };
}

async function trackClick(page, heading, privateControl) {
  await page.evaluate(({ heading, privateControl }) => {
    const lesson = () => [...document.querySelectorAll("main h1")].some(node =>
      node.textContent.trim() === heading && node.getClientRects().length > 0);
    const hint = () => [...document.querySelectorAll(".kaiz-navigation-pending, [data-route-loading]")].some(node =>
      node.getClientRects().length > 0 && Number(getComputedStyle(node).opacity) > 0);
    const settled = () => {
      const area = document.querySelector('section[aria-label="Lesson completion"]');
      return area && [...area.querySelectorAll(privateControl ? "button" : "a")].some(node =>
        /completion|Mark completed|Sign in to save progress|Retry saved progress/i.test(node.getAttribute("aria-label") ?? node.textContent) &&
        node.getClientRects().length > 0);
    };
    const stats = { feedback: null, content: null, complete: null };
    window.kaizClick = stats;
    window.addEventListener("click", () => {
      const start = performance.now();
      const read = () => {
        // The frame timestamp can precede the click in the same frame.
        const elapsed = performance.now() - start;
        if (stats.feedback === null && (hint() || lesson())) stats.feedback = elapsed;
        if (stats.content === null && lesson()) stats.content = elapsed;
        if (stats.content !== null && settled()) stats.complete = elapsed;
        if (stats.complete === null && elapsed < 40_000) requestAnimationFrame(read);
      };
      requestAnimationFrame(read);
    }, { capture: true, once: true });
  }, { heading, privateControl });
}

async function trial(origin, profileName, user, plan, { warm = false, trace = false, screenshot, expectedFailure = false } = {}) {
  await control({});
  const context = await browser.newContext({
    viewport: profileName === "mobile" ? { width: 390, height: 840 } : { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  if (user) await context.addCookies(user.cookies.map(cookie => ({ ...cookie, url: origin.origin })));
  if (trace) await context.tracing.start({ screenshots: true });
  const page = await context.newPage();
  const metrics = await instrument(context, page, profiles[profileName]);
  try {
    await page.goto(new URL(sourcePath, origin).href, { waitUntil: "load" });
    const title = page.getByRole("heading", { level: 1, name: "Foundation AI Olympiad Roadmap" });
    await title.waitFor();
    const link = page.locator(`main a[href="${lessonPath}"]`).first();
    if (user) {
      // The owner has finished the first lesson, so open it from its module.
      await page.getByText(lessonTitle, { exact: true }).first().click();
    }
    await link.waitFor();
    if (warm) {
      await link.click();
      await page.getByRole("heading", { level: 1, name: lessonTitle }).waitFor();
      await page.getByRole("region", { name: "Lesson completion" }).locator(user ? "button" : "a").first().waitFor();
      await page.goBack();
      await title.waitFor();
      if (user && !(await link.isVisible())) await page.getByText(lessonTitle, { exact: true }).first().click();
    }
    // Finish source activity before starting the synthetic backend delay.
    await page.waitForLoadState("networkidle");
    const initial = await page.evaluate(() => {
      const timing = performance.getEntriesByType("navigation")[0];
      return { ttfb: timing.responseStart, load: timing.loadEventEnd, ...window.kaizMetrics };
    });
    metrics.requests.clear();
    const scriptBefore = await metrics.scriptMs();
    await control(plan);
    await trackClick(page, lessonTitle, Boolean(user));
    await link.click();
    await page.getByRole("heading", { level: 1, name: lessonTitle }).waitFor({ timeout: 35_000 });
    if (screenshot) {
      const area = page.getByRole("region", { name: "Lesson completion" });
      await area.getByRole("status").waitFor();
      assert.equal(await area.getByRole("button").count(), 0);
      assert.equal(await area.getByRole("link", { name: /Sign in/ }).count(), 0);
      await page.screenshot({ path: join(screenshots, screenshot), fullPage: true, animations: "disabled" });
    }
    await page.waitForFunction(() => window.kaizClick?.complete !== null, { timeout: 35_000 });
    // Snapshot the click before recovery runs another navigation on purpose.
    const network = summarizeNetwork(metrics.requests);
    const backend = await control();
    const click = await page.evaluate(() => window.kaizClick);
    if (expectedFailure) {
      const area = page.getByRole("region", { name: "Lesson completion" });
      await area.getByRole("alert").waitFor();
      assert.equal(await area.getByRole("button", { name: /Mark completed|Undo completion/ }).count(), 0);
      await control({});
      await area.getByRole("button", { name: "Retry saved progress" }).click();
      await area.getByRole("button", { name: /Undo completion/ }).waitFor();
    }
    if (regression && (plan.auth?.ms || plan.progress?.ms) >= 2_000) {
      const injected = Math.max(plan.auth?.ms ?? 0, plan.progress?.ms ?? 0);
      assert.ok(click.content < injected * 0.7, `Public content waited on the backend: ${JSON.stringify(click)}`);
      assert.ok(click.feedback !== null && click.feedback >= 0 && click.feedback <= 150, `Delayed feedback: ${JSON.stringify(click)}`);
      assert.ok(click.complete > click.content, "Private controls must settle after public content");
    }
    if (regression && user && !warm) {
      const destinations = network.rscDestinations.filter(({ path }) => path !== "/learn");
      assert.deepEqual(destinations.map(({ path, prefetch }) => [path, prefetch]), [[lessonPath, false]],
        `Only the clicked lesson can trigger an Auth-bound RSC request: ${JSON.stringify(destinations)}`);
      assert.equal(backend.filter(call => call.endpoint === "auth" && !call.browser).length, 1,
        `One server verification for the lesson: ${JSON.stringify({ destinations, backend })}`);
      assert.equal(backend.filter(call => call.endpoint === "progress" && call.scopedRoadmap && call.scopedLesson).length, plan.auth?.fail ? 0 : 1);
    }
    return { initial, ...click, ...network, scriptMs: (await metrics.scriptMs()) - scriptBefore, backend };
  } finally {
    if (trace) await context.tracing.stop({ path: join(screenshots, "slow-lesson-trace.zip") });
    await context.close();
  }
}

async function sessionRegressions(origin) {
  await control({});
  const owner = await createUser(true);
  const other = await createUser(false);
  const context = await browser.newContext();
  const page = await context.newPage();
  const area = page.getByRole("region", { name: "Lesson completion" });
  const lesson = new URL(lessonPath, origin).href;

  function changeCookie(change) {
    return owner.cookies.map(cookie => {
      if (!cookie.value.startsWith("base64-")) return { ...cookie, url: origin.origin };
      const session = JSON.parse(Buffer.from(cookie.value.slice(7), "base64url").toString());
      const value = "base64-" + Buffer.from(JSON.stringify(change(session))).toString("base64url");
      return { ...cookie, value, url: origin.origin };
    });
  }

  try {
    await context.addCookies(changeCookie(session => ({ ...session, expires_at: 1 })));
    const refreshed = await page.goto(lesson);
    assert.match(refreshed.headers()["cache-control"], /private/);
    assert.doesNotMatch(refreshed.headers()["cache-control"], /s-maxage/);
    assert.ok(await refreshed.headerValue("set-cookie"), "Proxy forwards refreshed cookies");
    assert.ok((await control()).some(call => call.endpoint === "token" && call.status === 200));
    await area.getByRole("button", { name: /Undo completion/ }).waitFor();

    // Save the rotated cookie before testing a separate invalid browser session.
    const rotated = await context.cookies(origin.origin);
    const invalid = await browser.newContext();
    try {
      await invalid.addCookies(changeCookie(session => ({ ...session, access_token: "invalid-fixture-session" })));
      const anonymous = await invalid.newPage();
      await anonymous.goto(lesson);
      await anonymous.getByRole("heading", { name: lessonTitle, exact: true }).waitFor();
      const invalidProgress = anonymous.getByRole("region", { name: "Lesson completion" });
      await invalidProgress.getByRole("alert").or(invalidProgress.getByRole("link", { name: "Sign in to save progress" })).waitFor();
      assert.equal(await invalidProgress.getByRole("button", { name: /Mark completed|Undo completion/ }).count(), 0);
    } finally {
      await invalid.close();
    }

    const rsc = await page.request.get(lesson, { headers: { RSC: "1" } });
    assert.match(rsc.headers()["cache-control"], /private/);
    assert.doesNotMatch(rsc.headers()["cache-control"], /s-maxage/);
    assert.doesNotMatch(await rsc.text(), new RegExp(owner.id));

    await context.addCookies(rotated);
    await page.goto(new URL("/dashboard", origin).href);
    const resume = page.getByRole("link", { name: /Continue learning/ });
    const resumeHref = await resume.getAttribute("href");
    assert.ok(resumeHref?.startsWith("/roadmaps/foundation/lessons/"));
    await resume.click();
    await page.waitForURL(url => decodeURIComponent(url.pathname) === decodeURIComponent(resumeHref));
    await page.getByRole("region", { name: "Lesson completion" }).getByRole("button", { name: /Mark completed/ }).waitFor();
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("link", { name: "Sign in", exact: true }).first().waitFor();
    await page.goto(new URL(`/auth/login?next=${encodeURIComponent(lessonPath)}`, origin).href);
    await page.getByLabel("Email").fill(other.email);
    await page.getByLabel("Password", { exact: true }).fill(other.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByRole("heading", { name: lessonTitle, exact: true }).waitFor();
    await area.getByRole("button", { name: /Mark completed/ }).waitFor();
    assert.equal(await area.getByRole("button", { name: /Undo completion/ }).count(), 0);

    await page.goto(new URL(sourcePath, origin).href);
    const roadmap = page.getByRole("heading", { level: 1, name: "Foundation AI Olympiad Roadmap" });
    await roadmap.waitFor();
    const start = page.getByRole("link", { name: /Start learning.*Write and trace/ });
    await start.waitFor();
    await control({ progress: { ms: 5_000 } });
    await start.dblclick();
    await page.getByRole("heading", { name: lessonTitle, exact: true }).waitFor();
    await area.getByRole("status").waitFor();
    const next = page.getByRole("navigation", { name: "Lesson sequence" }).getByRole("link").last();
    const nextHref = await next.getAttribute("href");
    await next.click();
    await page.waitForURL(url => decodeURIComponent(url.pathname) === decodeURIComponent(nextHref));
    await page.goBack();
    await page.getByRole("heading", { name: lessonTitle, exact: true }).waitFor();
    await page.goForward();
    await page.waitForURL(url => decodeURIComponent(url.pathname) === decodeURIComponent(nextHref));
    await page.getByRole("region", { name: "Lesson completion" }).getByRole("button", { name: /Mark completed/ }).waitFor();
    assert.equal(await page.locator(".kaiz-navigation-pending").count(), 0);
  } finally {
    await context.close();
  }
}

try {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  await control({});
  browser = await chromium.launch({ executablePath: process.env.KAIZ_CHROMIUM });
  const owner = await createUser(true);
  for (const origin of origins) {
    const cases = [
      ["guest-good-cold", "good", null, {}, false],
      ["guest-good-warm", "good", null, {}, true],
      ["guest-mobile-cold", "mobile", null, {}, false],
      ["member-good-cold", "good", owner, {}, false],
      ["member-good-warm", "good", owner, {}, true],
      ["member-mobile-cold", "mobile", owner, {}, false],
      ["member-high-latency-cold", "highLatency", owner, {}, false],
      ["member-mobile-slow-progress", "mobile", owner, { progress: { ms: 2_000 } }, false],
      ["member-good-slow-auth", "good", owner, { auth: { ms: 2_000 } }, false],
    ];
    for (const [name, profile, user, plan, warm] of (process.env.KAIZ_PERFORMANCE_CASES === "regression" ? [] : cases)) {
      for (let run = 0; run < iterations; run++) {
        const result = await trial(origin, profile, user, plan, { warm });
        console.log(JSON.stringify({ app: origin.port, scenario: name, run, ...result }));
      }
    }
    if (regression) {
      await sessionRegressions(origin);
      console.log(JSON.stringify({ app: origin.port, sessionRegressions: "PASS" }));
      for (const endpoint of ["auth", "progress"]) {
        for (const ms of [500, 2_000, 5_000, 10_000]) {
          const screenshot = screenshots && endpoint === "progress" && ms >= 5_000
            ? `lesson-pending-${ms === 5_000 ? "desktop" : "mobile"}.png` : undefined;
          const result = await trial(origin, ms === 10_000 ? "mobile" : "good", owner, { [endpoint]: { ms } }, {
            screenshot, trace: Boolean(screenshot && ms === 10_000 && captureTrace),
          });
          console.log(JSON.stringify({ app: origin.port, scenario: `regression-${endpoint}-${ms}`, ...result }));
        }
        const result = await trial(origin, "good", owner, { [endpoint]: { ms: 500, fail: true } }, { expectedFailure: true });
        console.log(JSON.stringify({ app: origin.port, scenario: `regression-${endpoint}-failure`, ...result }));
      }
    }
  }
} finally {
  if (browser) await browser.close();
  await control({});
  for (const user of users) assert.ifError((await admin.auth.admin.deleteUser(user.id)).error);
}
