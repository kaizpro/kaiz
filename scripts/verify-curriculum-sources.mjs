import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const [sourceA, sourceB] = process.argv.slice(2);
assert.ok(sourceA, "Supply a private normalized snapshot or two Google Sheets spreadsheets.get JSON files");
const readJson = path => JSON.parse(readFileSync(path, "utf8"));
const content = name => readJson(new URL(`../content/learning/curriculum-v2/${name}.json`, import.meta.url));
const index = content("source-index");
const resources = new Map(content("resources").map(resource => [resource.id, resource]));

function columnName(index) {
  let column = "";
  for (let n = index + 1; n; n = Math.floor((n - 1) / 26)) {
    column = String.fromCharCode(65 + (n - 1) % 26) + column;
  }
  return column;
}

function normalize(sheet, plan) {
  const tab = sheet.sheets.find(tab => tab.properties.title === plan.sheet);
  assert.ok(tab, `Missing tab for plan ${plan.key}`);
  const cells = tab.data.flatMap(grid => (grid.rowData ?? []).flatMap((row, i) => (row.values ?? []).flatMap((cell, j) => {
    const urls = [...new Set([
      cell.hyperlink, cell.userEnteredFormat?.textFormat?.link?.uri,
      ...((cell.textFormatRuns ?? []).map(run => run.format?.link?.uri)),
      ...((cell.formattedValue ?? "").match(/https?:\/\/[^\s<>]+/g) ?? []),
    ].filter(Boolean))];
    if (!cell.formattedValue && !cell.userEnteredValue && !urls.length) return [];
    return [{ coordinate: columnName((grid.startColumn ?? 0) + j) + ((grid.startRow ?? 0) + i + 1), urls }];
  })));
  return {id: sheet.spreadsheetId, sheet: tab.properties.title, cells};
}

const originals = sourceB ? [sourceA, sourceB].map((file, i) => normalize(readJson(file), index[i])) : readJson(sourceA);
assert.equal(originals.length, index.length);
const totalUrls = new Set();
for (const [i, plan] of index.entries()) {
  const raw = originals[i];
  assert.ok(raw.id === plan.id && raw.sheet === plan.sheet, `Source identity changed for ${plan.key}`);
  const cells = new Map(raw.cells.map(cell => [cell.coordinate, new Set(cell.urls)]));
  assert.equal(cells.size, plan.populatedCells, `Populated cell count in ${plan.key}`);
  const urls = new Set([...cells.values()].flatMap(links => [...links]));
  assert.equal(urls.size, plan.uniqueOriginalUrls, `URL count in ${plan.key}`);
  for (const [coordinate, assignment] of Object.entries(plan.assignments)) {
    const actual = cells.get(coordinate);
    assert.ok(actual, `Missing assignment cell ${plan.key}:${coordinate}`);
    const expected = new Set(assignment.resources.map(id => resources.get(id).url));
    assert.ok(actual.size === expected.size && [...actual].every(url => expected.has(url)), `Original links changed at ${plan.key}:${coordinate}`);
  }
  for (const [coordinate, actual] of cells) {
    assert.ok(actual.size === 0 || plan.assignments[coordinate], `Unmapped link at ${plan.key}:${coordinate}`);
  }
  for (const url of urls) totalUrls.add(url);
  console.log(`${plan.key}: ${cells.size} populated cells, ${Object.keys(plan.assignments).length} mapped cells, ${urls.size} original URLs`);
}
console.log(`Verified ${totalUrls.size} distinct original URLs across both sources.`);
