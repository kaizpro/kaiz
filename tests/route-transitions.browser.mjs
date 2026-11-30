// Run against a local production preview with the existing Chrome/Playwright setup.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const base = new URL(process.env.KAIZ_LEARNING_URL ?? "http://127.0.0.1:3129");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const { chromium } = await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch(process.env.KAIZ_CHROMIUM
  ? { executablePath: process.env.KAIZ_CHROMIUM } : { channel: "chrome" });

try {
  for (const [width, theme, reducedMotion] of [
    [1440, "light", "no-preference"], [1440, "dark", "no-preference"],
    [1440, "light", "reduce"], [390, "light", "no-preference"],
  ]) {
    const animate = width > 900 && reducedMotion === "no-preference";
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(base.href);
    await page.locator(".atlas-header").waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (theme === "dark") await page.getByRole("button", { name: "Toggle color theme" }).click();
    await page.waitForFunction(theme => document.documentElement.classList.contains(theme), theme);

    await page.evaluate(() => {
      window.routeCheck = { header: document.querySelector(".atlas-header"), arrivals: [], slides: [] };
      document.addEventListener("animationstart", event => {
        if (event.target.matches("main") && event.animationName === "atlas-page-enter") {
          window.routeCheck.arrivals.push(location.pathname);
        }
      });
      document.addEventListener("transitionrun", event => {
        if (event.target.matches(".atlas-nav-indicator") && event.propertyName === "transform") {
          window.routeCheck.slides.push(location.pathname);
        }
      });
    });
    const menu = page.getByLabel("More navigation");
    const nav = page.getByRole("navigation", { name: width > 1024 ? "Primary navigation" : "More destinations" });
    async function select(label) {
      if (width <= 1024) await menu.click();
      await nav.getByRole("link", { name: label }).click();
    }
    async function check(path, movesLine, action) {
      await page.evaluate(() => {
        window.routeCheck.arrivals.length = 0;
        window.routeCheck.slides.length = 0;
      });
      await action();
      await page.waitForURL(url => url.pathname === path);
      await page.locator("main h1").first().waitFor();
      // Sample after paint and after any actual CSS effects have settled.
      const result = await page.evaluate(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const main = document.querySelector("main");
        const line = document.querySelector(".atlas-nav-indicator");
        await Promise.allSettled([...main.getAnimations(), ...line.getAnimations()].map(a => a.finished));
        await new Promise(requestAnimationFrame);
        const active = document.querySelector('.atlas-primary a[aria-current="page"]');
        const linkBox = active.getBoundingClientRect(), lineBox = line.getBoundingClientRect();
        return {
          arrivals: window.routeCheck.arrivals, slides: window.routeCheck.slides,
          sameHeader: document.querySelector(".atlas-header") === window.routeCheck.header,
          top: window.routeCheck.header.getBoundingClientRect().top,
          aligned: Math.abs(linkBox.left - lineBox.left) < 1 && Math.abs(linkBox.right - lineBox.right) < 1,
          hidden: getComputedStyle(line).display === "none",
        };
      });
      assert.deepEqual(result.arrivals, animate ? [path] : [], path);
      assert.deepEqual(result.slides, movesLine && animate ? [path] : [], path);
      assert.ok(result.sameHeader && result.top === 0, "persistent sticky header");
      assert.ok(width > 900 ? result.aligned : result.hidden, "active indicator geometry");
    }

    await page.getByRole("link", { name: "KAIZ home" }).focus();
    if (width <= 1024) await menu.press("Enter");
    const learn = nav.getByRole("link", { name: "Learn" });
    for (let i = 0; i < 12 && !await learn.evaluate(a => a === document.activeElement); i++) {
      await page.keyboard.press("Tab");
    }
    assert.ok(await learn.evaluate(a => a.matches(":focus-visible") && getComputedStyle(a).outlineStyle !== "none"));
    await check("/learn", false, () => page.keyboard.press("Enter"));
    await check("/learn/topics", false, () => page.getByRole("link", { name: "AI Topics", exact: true }).click());

    const query = page.getByRole("textbox", { name: "Search topics" });
    await query.fill("NumPy");
    await query.press("Enter");
    await page.waitForURL(url => url.searchParams.get("q") === "NumPy");
    await page.goBack();
    await page.waitForURL(url => !url.search);
    assert.deepEqual(await page.evaluate(() => window.routeCheck.arrivals), animate ? ["/learn/topics"] : []);

    await check("/roadmaps", true, () => select("Roadmaps"));
    await check("/problems", true, () => select("Practice"));
    await check("/competitions", true, () => select("Olympiads"));
    await check("/discussions", true, () => select("Community"));
    await check("/competitions", true, () => page.goBack());
    await check("/discussions", true, () => page.goForward());
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}px / ${theme} / ${reducedMotion}: keyboard, sections, nested route, query, history`);
    await page.close();
  }
} finally {
  await browser.close();
}
