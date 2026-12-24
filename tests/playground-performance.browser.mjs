// Linux / Chromium local measurement. Uses a private browser with one page.
// Sample renderer RSS (including shared pages) during a cold and a warm check.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { chromium } = await import(
  pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href
);
const baseURL = process.env.KAIZ_LEARNING_URL;
assert.equal(new URL(baseURL).hostname, "127.0.0.1");
for (const path of [
  "foundation/lessons/v2%3Apython-basics",
  "beginner/lessons/v2%3Anumpy-arrays",
]) {
  const browser = await chromium.launch({
    executablePath: process.env.KAIZ_CHROMIUM,
  });
  try {
    const page = await browser.newPage({ baseURL });
    const cdp = await browser.newBrowserCDPSession();
    await page.goto("/roadmaps/" + path);
    await page.waitForLoadState("networkidle");
    await page.getByText("Open Python playground").click();
    await page.getByRole("textbox", { name: "Python code" }).waitFor();
    await page.waitForLoadState("networkidle");
    const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
    const renderers = processInfo.filter((p) => p.type === "renderer");
    function rss() {
      return renderers.reduce((total, p) => {
        try {
          return (
            total +
            Number(
              readFileSync("/proc/" + p.id + "/status", "utf8").match(
                /VmRSS:\s+(\d+)/,
              )[1],
            )
          );
        } catch {
          return total;
        }
      }, 0);
    }
    const start = rss();
    let peak = start;
    const sample = setInterval(() => (peak = Math.max(peak, rss())), 50);
    try {
      for (let i = 0; i < 2; i++) {
        const metrics = await page.evaluate(
          () =>
            new Promise((resolve) => {
              const out = document.querySelector('section[aria-label="Interactive practice"] [role="status"]');
              performance.clearResourceTimings();
              const start = performance.now();
              let ready;
              const observer = new MutationObserver(() => {
                if (out.textContent === "Running…") ready = performance.now();
                if (out.textContent.includes("passed")) {
                  observer.disconnect();
                  const end = performance.now();
                  resolve({
                    startup: Math.round(ready - start),
                    executeAndDisplay: Math.round(end - ready),
                    total: Math.round(end - start),
                    bytes: performance
                      .getEntriesByType("resource")
                      .filter((r) => r.name.includes("/python/"))
                      .reduce((a, r) => a + r.transferSize, 0),
                  });
                }
              });
              observer.observe(out, {
                subtree: true,
                childList: true,
                characterData: true,
              });
              Array.from(document.querySelectorAll("button"))
                .find((b) => b.textContent.trim() === "Check")
                .click();
            }),
        );
        console.log(path, metrics, {
          baselineKiB: start,
          peakDeltaKiB: peak - start,
        });
      }
    } finally {
      clearInterval(sample);
    }
  } finally {
    await browser.close();
  }
}
