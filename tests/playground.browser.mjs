// Run against a disposable production build. No signed-in account required.
import { createServer } from "node:http";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const { chromium } = await import(
  pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href
);
const baseURL = process.env.KAIZ_LEARNING_URL;
assert.equal(new URL(baseURL).hostname, "127.0.0.1");
const browser = await chromium.launch({
  executablePath: process.env.KAIZ_CHROMIUM,
});
await mkdir("work/playground", { recursive: true });
let hits = 0;
const canary = createServer((req, res) => {
  hits++;
  res.end("unexpected");
});
await new Promise((resolve) => canary.listen(0, "127.0.0.1", resolve));
try {
  for (const [id, answer, passed, width] of [
    [
      "python-basics",
      "def fahrenheit(celsius):\n    return celsius * 9 / 5 + 32\n\nprint(fahrenheit(20))",
      "4/4",
      1440,
    ],
    [
      "python-collections",
      "def evens(values):\n    return [v for v in values if v % 2 == 0]",
      "4/4",
      390,
    ],
    [
      "numpy-arrays",
      "import numpy as np\n\ndef center(x):\n    return x - x.mean(axis=0)",
      "3/3",
      1440,
    ],
  ]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 980 },
      reducedMotion: "reduce",
    });
    const requests = [],
      errors = [];
    page.on("request", (r) => requests.push(r.url()));
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 160));
    });
    await page.addInitScript((dark) => {
      if (window === top) {
        localStorage.setItem("theme", dark ? "dark" : "light");
        localStorage.setItem("private-canary", "test-secret");
        document.cookie = "canary=test-secret";
      }
    }, width === 390);
    const path =
      "/roadmaps/" +
      (id === "numpy-arrays" ? "beginner" : "foundation") +
      "/lessons/v2%3A" +
      id;
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const button = (name) => page.getByRole("button", { name, exact: true });
    const open = () => button("Open Python playground").press("Enter");
    const editor = page.getByRole("textbox", { name: "Python code" });
    const output = page.locator('section[aria-label="Interactive practice"] [role=status]');
    async function type(code) {
      await editor.press("Control+a");
      await page.keyboard.insertText(code);
    }
    async function run(name = "Run") {
      const start = Date.now();
      await button(name).click();
      await button("Stop").waitFor({ state: "hidden", timeout: 95000 });
      const text = await output.innerText();
      console.log(id, Date.now() - start, text.slice(-150));
      return text;
    }
    await open();
    await editor.waitFor();
    assert.equal(
      await editor.evaluate((e) => e === document.activeElement),
      true,
    );
    assert(!requests.some((url) => /\/python\/|youtube/.test(url)));
    await editor.press("Tab");
    assert.equal(
      await button("Run").evaluate((e) => e === document.activeElement),
      true,
    );
    if (id === "python-basics") {
      await page.route("**/python/**/pyodide.js", (route) => route.abort(), {
        times: 1,
      });
      assert.match(await run(), /could not start/);
      await page.unrouteAll();
    }
    assert.match(await run("Check"), /×/);
    console.log(
      await page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter((r) => r.name.includes("/python/"))
          .map((r) => [
            r.name.split("/").pop(),
            r.transferSize,
            r.decodedBodySize,
          ]),
      ),
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: "work/playground/" + id + "-lesson.png",
      fullPage: true,
    });
    await type(answer);
    assert.ok((await run("Check")).includes(passed));
    await editor.evaluate((e) =>
      window.scrollBy({
        top: e.getBoundingClientRect().top - 190,
        behavior: "instant",
      }),
    );
    await page.mouse.move(0, 0);
    await page.screenshot({ path: "work/playground/" + id + ".png" });
    if (id === "python-basics") {
      await page.reload();
      await open();
      await editor.waitFor();
      assert.match(await run(), /68/);
      page.once("dialog", (d) => d.dismiss());
      await button("Reset").click();
      assert.match(await run(), /68/);
      page.once("dialog", (d) => d.accept());
      await button("Reset").click();
      assert.match(await run(), /None/);
      await type("if :");
      assert.match(await run(), /SyntaxError/);
      await type("print('a'*12000)");
      assert.match(await run(), /Show full value/);
      await output.getByText("Show full value").click();
      assert.match(await output.innerText(), /Output limited/);
      await type("print('<b>plain text</b>')");
      assert.match(await run(), /<b>plain text<\/b>/);
      assert.equal(await output.locator("b").count(), 0);
      await type(`import js
print(js.origin)
print(hasattr(js, 'document'), hasattr(js, 'localStorage'), hasattr(js,'parent'))
try:
    js.indexedDB.open('canary')
except Exception:
    print("storage blocked")
try:
    req = js.XMLHttpRequest.new()
    req.open('GET', 'http://127.0.0.1:${canary.address().port}/private-canary', False)
    req.withCredentials = True
    req.send()
except Exception:
    print("network blocked")`);
      assert.match(
        await run(),
        /null\s+False False False\s+storage blocked\s+network blocked/,
      );
      assert.equal(hits, 0);
      await type("while True: pass");
      assert.match(await run(), /5 seconds/);
      await button("Run").click();
      await page.getByText("Running…", { exact: true }).waitFor();
      await button("Stop").click();
      assert.match(await output.innerText(), /stopped/);
      await button("Run").click();
      await page.getByText("Running…", { exact: true }).waitFor();
      await page
        .locator('a[href="/roadmaps/foundation"]:visible')
        .first()
        .click();
      await page.waitForURL("**/roadmaps/foundation");
      await page
        .locator("iframe[sandbox]")
        .waitFor({ state: "detached", timeout: 3000 });
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  canary.close();
  await browser.close();
}
