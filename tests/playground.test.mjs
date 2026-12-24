import test from "node:test";
import assert from "node:assert/strict";
import { loadTypescript } from "./helpers/load-typescript.mjs";

const { readResult } = loadTypescript()("components/learning/playground/runtime.ts");

test("practice accepts bounded text and the requested number of typed public checks", () => {
  const row = { passed: false, actual: "<b>text</b>" };
  const data = { output: "hello", error: "", report: JSON.stringify([row]) };
  assert.equal(readResult(data, 1).rows[0].actual, row.actual);
  for (const message of [null, "ready", {}, { ...data, output: "x".repeat(8501) },
    { ...data, error: "conflicting result" }, { ...data, report: "{" },
    { ...data, report: JSON.stringify([{ passed: "true", actual: "" }]) },
    { ...data, report: JSON.stringify([{ ...row, actual: "x".repeat(501) }]) }]) {
    assert.equal(readResult(message, 1), null);
  }
  assert.equal(readResult(data, 0), null);
  assert.equal(readResult(data, 2), null);
  assert.equal(readResult({ output: "ok", error: "", report: "" }, 0).output, "ok");
});
