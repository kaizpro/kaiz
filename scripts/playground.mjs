// Ship the npm-locked runtime and only the one extra wheel used by the pilots.
import { mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const src = "node_modules/pyodide/";
const { version } = JSON.parse(await readFile(src + "package.json"));
const dest = "public/python/" + version + "/";
await mkdir(dest, { recursive: true });
for (const file of [
  "pyodide.js",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
])
  await copyFile(src + file, dest + file);

const { file_name, sha256 } = JSON.parse(
  await readFile(src + "pyodide-lock.json"),
).packages.numpy;
const valid = (data) =>
  createHash("sha256").update(data).digest("hex") === sha256;
if (!valid(await readFile(dest + file_name).catch(() => ""))) {
  const response = await fetch(
    "https://cdn.jsdelivr.net/pyodide/v" + version + "/full/" + file_name,
  );
  const wheel = new Uint8Array(await response.arrayBuffer());
  if (!response.ok || !valid(wheel))
    throw Error("Could not verify NumPy wheel");
  await writeFile(dest + file_name, wheel);
}
