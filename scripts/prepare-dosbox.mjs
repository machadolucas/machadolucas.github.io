import { copyFile, mkdir } from "node:fs/promises";

// Keep the worker, its matching WASM and the browser loader on the same origin.
const dist = new URL(".", import.meta.resolve("emulators"));
const output = new URL("../public/doom/runtime/", import.meta.url);
await mkdir(output, { recursive: true });
for (const file of ["emulators.js", "wdosbox.js", "wdosbox.wasm"]) {
  await copyFile(new URL(file, dist), new URL(file, output));
}
await copyFile(new URL("../LICENSE", dist), new URL("LICENSE.txt", output));
