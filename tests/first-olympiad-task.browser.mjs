// Guest-only localhost check. Reuses an existing Playwright installation.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { loadTypescript } from "./helpers/load-typescript.mjs";

const base = new URL(process.env.KAIZ_LEARNING_URL ?? "http://127.0.0.1:3294");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
assert.ok(process.env.KAIZ_PLAYWRIGHT_MODULE, "Point to an existing Playwright module");
const { chromium } = await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const { firstOlympiadTask: task } = loadTypescript()("lib/learning/first-olympiad-task.ts");
const output = process.env.KAIZ_SCREENSHOTS ?? "/tmp/kaiz-first-olympiad-browser";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [], external = [];
try {
  for (const width of [320, 375, 390, 768, 1365, 1440]) for (const theme of ["light", "dark"]) {
    const viewport = { width, height: width === 390 || width === 1365 ? 920 : 1000 };
    const context = await browser.newContext({ viewport, colorScheme: theme, acceptDownloads: true });
    await context.addInitScript(value => localStorage.setItem("theme", value), theme);
    await context.route("**/*", route => {
      if (new URL(route.request().url()).origin !== base.origin) {
        external.push(route.request().url());
        return route.abort();
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    const response = await page.goto(new URL(task.lessonHref, base).href);
    assert.equal(response.status(), 200);
    await page.getByRole("heading", { level: 1, name: /Model Evaluation/ }).waitFor();
    const next = page.getByRole("link", { name: "Next: Try Your First Olympiad Task →", exact: true });
    await next.scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => scrollY) > 0, "the lesson is scrolled before navigation");
    await next.click();
    const title = page.getByRole("heading", { level: 1, name: task.title, exact: true });
    await title.waitFor();
    assert.equal(new URL(page.url()).pathname, task.href);
    await page.waitForLoadState("load");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(value => document.documentElement.classList.contains(value), theme);
    const landingScroll = await page.evaluate(() => scrollY);
    assert.equal(landingScroll, 0, `${width}/${theme}: task opens at the top of the page`);
    const banner = await page.getByRole("banner").boundingBox();
    const brief = page.getByRole("heading", { name: "The challenge", exact: true });
    const notebookLink = page.getByRole("link", { name: "Download starter notebook", exact: true });
    for (const element of [title, brief, notebookLink]) {
      const box = await element.boundingBox();
      assert.ok(box && box.y >= banner.y + banner.height && box.y + box.height <= viewport.height,
        `${width}/${theme}: ${await element.textContent()} is fully in the viewport below the site header`);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${width}/${theme} overflow`);
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(await page.locator("footer").count(), 1);
    const answer = page.locator("details").filter({ has: page.locator("summary", { hasText: "After your attempt" }) });
    assert.equal(await answer.getAttribute("open"), null);
    await page.screenshot({ path: join(output, `task-${width}-${theme}.png`), fullPage: true });
    for (const label of ["First time opening a notebook?", "Need a hint about tree depth?", "Fair evaluation & task limits", "After your attempt · reveal a reference experiment"]) {
      await page.getByText(label, { exact: true }).click();
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `expanded ${width}/${theme} overflow`);
    if (theme === "light" && [375, 390, 1365].includes(width)) {
      for (const [name, filename] of [["Download starter notebook", "bike-demand-starter.ipynb"], ["Download day.csv", "day.csv"]]) {
        const pending = page.waitForEvent("download");
        await page.getByRole("link", { name, exact: true }).click();
        const download = await pending;
        assert.equal(download.suggestedFilename(), filename);
        await download.saveAs(join(output, filename));
        assert.equal(await download.failure(), null);
      }
      const notebook = JSON.parse(await readFile(join(output, "bike-demand-starter.ipynb"), "utf8"));
      assert.equal(notebook.nbformat, 4);
      const csv = await readFile(join(output, "day.csv"));
      assert.equal(createHash("sha256").update(csv).digest("hex"), "a6bcf826782d3c0fbfdcbeead17cd0884185a0dafe8ff10cd48a874ee7ba18be");
    }
    await page.getByRole("link", { name: "Return to Model Evaluation", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: /Model Evaluation/ }).waitFor();
    if (width === 390 || width === 1365) {
      await next.click();
      const quiz = page.getByRole("region", { name: "Spot the leak" });
      const first = quiz.getByRole("group", { name: /Which input would leak/ });
      const second = quiz.getByRole("group", { name: /Which input is available/ });
      const reviewLesson = quiz.getByRole("link", { name: "Review Model Evaluation" });
      await first.waitFor();
      assert.equal(await first.getByRole("radio").count(), 3);
      assert.equal(await first.getByRole("radio", { checked: true }).count(), 0);
      assert.equal(await second.count(), 0);
      assert.equal(await reviewLesson.count(), 0);
      const past = first.getByRole("radio", { name: "Yesterday’s lunch count", exact: true });
      await past.focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      const feedback = quiz.getByRole("status").filter({ hasText: /already known by 08:00/ });
      await feedback.waitFor();
      const feedbackBox = await feedback.boundingBox();
      assert.ok(feedbackBox && feedbackBox.y >= banner.y + banner.height && feedbackBox.y + feedbackBox.height <= viewport.height,
        "feedback is fully in view after keyboard submission");
      assert.equal(await second.count(), 0, "a wrong answer leaves question 2 locked");
      await first.getByRole("radio", { name: /Seven-day average/ }).check();
      await quiz.getByRole("button", { name: "Check", exact: true }).click();
      await quiz.getByRole("status").filter({ hasText: /includes today’s answer/ }).waitFor();
      await second.waitFor();
      assert.equal(await second.getByRole("radio").count(), 3);
      assert.equal(await second.getByRole("radio", { checked: true }).count(), 0);
      assert.equal(await reviewLesson.count(), 0);
      const checkTransfer = quiz.getByRole("button", { name: "Check", exact: true }).last();
      await second.getByRole("radio", { name: /Average wind speed measured tomorrow/ }).check();
      await checkTransfer.click();
      await quiz.getByRole("status").filter({ hasText: /Its average is unavailable at 20:00 today/ }).waitFor();
      await second.getByRole("radio", { name: /Tomorrow’s weather forecast/ }).check();
      await checkTransfer.click();
      await quiz.getByRole("status").filter({ hasText: /published before 20:00/ }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "quiz fits the viewport");
      assert.equal(await reviewLesson.getAttribute("href"), task.lessonHref);
      await reviewLesson.click();
      await page.getByRole("heading", { level: 1, name: /Model Evaluation/ }).waitFor();
      assert.equal(new URL(page.url()).pathname, task.lessonHref);
      console.log(`PASS ${width}px ${theme}: keyboard feedback, retry, transfer question and lesson return`);
    }
    // A copied direct URL must also work in a guest context.
    assert.equal((await page.goto(new URL(task.href, base).href)).status(), 200);
    await page.getByRole("heading", { level: 1, name: task.title, exact: true }).waitFor();
    const downloadLink = page.getByRole("link", { name: "Download starter notebook", exact: true });
    await downloadLink.focus();
    assert.ok(await downloadLink.evaluate(element => getComputedStyle(element).outlineStyle !== "none"), "visible keyboard focus");
    console.log(`PASS ${width}px ${theme}: task opened at scrollY=${landingScroll}, return and direct URL work, no overflow`);
    await context.close();
  }
  assert.deepEqual(errors, [], "browser errors");
  assert.deepEqual(external, [], "guest flow must not depend on external services");
  console.log(`Screenshots and browser-downloaded files: ${output}`);
} finally { await browser.close(); }
