import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTypescript } from "./helpers/load-typescript.mjs";

const load = loadTypescript();
const { firstOlympiadTask: task } = load("lib/learning/first-olympiad-task.ts");
const root = new URL("../public", import.meta.url);

test("a guest sees one concrete task, usable downloads, return navigation and a closed answer", () => {
  const Page = load("app/learn/challenges/bike-demand/page.tsx").default;
  const html = renderToStaticMarkup(Page());
  assert.match(html, /Try Your First Olympiad Task/);
  assert.match(html, /Olympiad-style/);
  assert.match(html, /Mean absolute error/);
  assert.ok(html.includes(`href="${task.notebookHref}" download=""`));
  assert.ok(html.includes(`href="${task.dataHref}" download=""`));
  assert.ok(html.includes(`href="${task.lessonHref}"`));
  assert.match(html, /<details[^>]*><summary>After your attempt/);
  assert.doesNotMatch(html, /<details[^>]*open/);
  assert.ok(!html.includes("Sign in"), "task does not gate downloads behind an account");
});

test("the shipped UCI daily CSV is unchanged and the starter contains no solution or fabricated scores", () => {
  const bytes = readFileSync(new URL(`.${task.dataHref}`, root.href + "/"));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "a6bcf826782d3c0fbfdcbeead17cd0884185a0dafe8ff10cd48a874ee7ba18be");
  assert.equal(bytes.toString().trim().split("\n").length - 1, 731);
  const notebook = JSON.parse(readFileSync(new URL(`.${task.notebookHref}`, root.href + "/")));
  assert.equal(notebook.nbformat, 4);
  const code = notebook.cells.filter(cell => cell.cell_type === "code");
  assert.ok(code.every(cell => cell.execution_count === null && cell.outputs.length === 0));
  assert.ok(code.some(cell => cell.source.join("").includes("candidate_max_depth = None")));
  assert.ok(!code.some(cell => /candidate_max_depth = 5/.test(cell.source.join(""))));
  const text = notebook.cells.map(cell => cell.source.join("")).join("\n");
  assert.match(text, /CC BY 4.0/);
  assert.match(text, /validation set/);
});
