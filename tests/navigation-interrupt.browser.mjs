// Requires the seeded loopback practice task and the delay fixture. Run alone.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const base = new URL(process.env.KAIZ_LEARNING_URL);
const fixture = new URL("/__kaiz_fixture",process.env.NEXT_PUBLIC_SUPABASE_URL);
for (const url of [base,fixture]) assert.equal(url.hostname,"127.0.0.1");
async function configure(plan) {
  const res = await fetch(fixture,{method:"POST",body:JSON.stringify(plan)});
  assert.ok(res.ok);
}
const {chromium} = await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({executablePath:process.env.KAIZ_CHROMIUM});
try {
  await configure({});
  const page = await browser.newPage({baseURL:base.href,reducedMotion:"reduce"});
  page.setDefaultTimeout(15000);
  const pending = page.locator(".kaiz-navigation-pending");
  const archive = page.locator('main a[href="/problems/qa-baseline"]').first();
  const ready = () => page.getByRole("banner").getByRole("link",{name:"Sign in",exact:true}).waitFor();

  await page.goto("/learn?track=coding-ai&open=programming,python");
  await ready();
  const wait = Promise.withResolvers();
  await page.route("**/learn/python-fundamentals?*", async route => {
    await wait.promise;
    await route.continue().catch(()=>{ /* the router can abort the interrupted request */ });
  });
  try {
    await page.locator("#node-python-fundamentals").press("Enter");
    await pending.waitFor();
    await page.locator('header a[href="/problems"]:visible').first().click();
    await archive.waitFor();
    await pending.waitFor({state:"hidden"});
  } finally {
    wait.resolve();
  }
  await page.unrouteAll({behavior:"wait"});
  await page.waitForURL(url=>url.pathname==="/problems");
  await ready();

  // Exercise the real server error boundary, then recover on a clean reload.
  await configure({db:{fail:true,ms:200}});
  await archive.press("Enter");
  await pending.waitFor();
  await page.getByRole("heading",{name:"We couldn’t load this page"}).waitFor();
  await pending.waitFor({state:"hidden"});
  await configure({});
  await page.reload();
  await page.getByRole("heading",{name:"Local benchmark problem"}).waitFor();
  await page.goBack();
  await archive.waitFor();
  await page.goForward();
  await page.getByRole("heading",{name:"Local benchmark problem"}).waitFor();
  assert.equal(await pending.count(),0);
  console.log("PASS keyboard, interruption, error boundary, reload, back and forward");
} finally {
  await configure({});
  await browser.close();
}
