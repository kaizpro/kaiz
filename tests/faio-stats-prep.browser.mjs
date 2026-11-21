import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const base = new URL(process.env.KAIZ_LEARNING_URL ?? "http://127.0.0.1:3295");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
assert.ok(process.env.KAIZ_PLAYWRIGHT_MODULE, "Provide an existing Playwright module");
const { chromium } = await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const source = "https://github.com/BeksultanSagyndyk/faio-tasks/blob/main/faio-2025/qualification/task1_stats_101.md";
const title = "Prepare for FAIO: Stats 101";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [], external = [];

try {
  for (const [width, theme] of [[390, "light"], [1365, "dark"]]) {
    const page = await browser.newPage({ viewport: { width, height: 920 }, colorScheme: theme });
    await page.route("**/*", route => {
      if (new URL(route.request().url()).origin === base.origin) return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    page.on("pageerror", error => errors.push(error.message));
    const archive = await page.goto(new URL("/problems", base).href);
    assert.equal(archive.status(), 200);
    await page.getByRole("heading", { name: "Practice Archive", exact: true }).waitFor();
    await page.getByText(/No individual KAIZ tasks are published yet/).waitFor();
    await page.getByRole("link", { name: title }).click();
    await page.getByRole("heading", { name: title, level: 1 }).waitFor();
    await page.getByText(/FAIO 2025 · Online qualification · Problem 1/).waitFor();
    const original = page.getByRole("link", { name: "Open the original FAIO problem" });
    assert.equal(await original.getAttribute("href"), source, "the exact original is reachable before the warm-up");
    const mean = page.getByLabel("Mean", { exact: true });
    const median = page.getByLabel("Median", { exact: true });
    const mode = page.getByLabel("Mode", { exact: true });
    for (const input of [mean, median, mode]) {
      assert.equal(await input.inputValue(), "");
      await input.fill("9");
    }
    const check = page.getByRole("button", { name: "Check answers", exact: true });
    await check.focus();
    await page.keyboard.press("Enter");
    const next = page.getByRole("status");
    await next.getByText("Review the mean first.", { exact: true }).waitFor();
    await page.getByText(/add every value, including repeats/i).waitFor();
    await page.getByText(/sort the values, then take the middle one/i).waitFor();
    await page.getByText(/count how often each value appears/i).waitFor();
    await mean.fill("6");
    await check.click();
    await next.getByText("Review the median first.", { exact: true }).waitFor();
    await median.fill("4");
    await check.click();
    await next.getByText("Review the mode first.", { exact: true }).waitFor();
    await mode.fill("2");
    await check.click();
    await next.getByText("Next step: try the original FAIO problem.", { exact: true }).waitFor();
    assert.equal(await original.getAttribute("href"), source);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "warm-up fits the viewport");
    await page.getByRole("link", { name: "Back to Practice Archive" }).click();
    await page.getByRole("heading", { name: "Practice Archive", exact: true }).waitFor();
    console.log(`PASS ${width}px ${theme}: guest archive, three specific hints, changing first gap, successful retry and original link`);
    await page.close();
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, [], "the guest warm-up makes no external requests");
} finally {
  await browser.close();
}
