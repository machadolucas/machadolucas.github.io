import assert from "node:assert/strict";
import test from "node:test";
import { dosKey, gameInput, keyboardCodes, padDirections } from "./input.ts";
import { gameSaves } from "./saves.ts";

const prefix = "doom-shareware-1.9/";
const slots = Array.from({ length: 6 }, (_, index) => `DOOMSAV${index}.DSG`);

function saveBytes(value = 0, version = "version 109", marker = 0x1d) {
  const data = new Uint8Array(64);
  data.set(Buffer.from("Test slot"));
  data.set(Buffer.from(version), 24);
  data[42] = value;
  data[data.length - 1] = marker;
  return data;
}

function encode(data) {
  return Buffer.from(data).toString("base64");
}

function mockStorage(t, entries = [], write) {
  const data = new Map(entries);
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => data.get(key) ?? null,
      setItem(key, value) {
        write?.(key, value);
        data.set(key, value);
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  return data;
}

function dosFiles(files, onRead) {
  return {
    fsTree: async () => ({ nodes: [...files.keys()].map((name) => ({ name })) }),
    fsReadFile: async (name) => {
      onRead?.(name);
      return files.get(name);
    },
  };
}

test("keyboard codes map to the DOSBox command interface", () => {
  const expected = {
    Escape: 256,
    Enter: 257,
    NumpadEnter: 257,
    Tab: 258,
    Backspace: 259,
    ArrowRight: 262,
    ArrowLeft: 263,
    ArrowDown: 264,
    ArrowUp: 265,
    KeyA: 65,
    KeyY: 89,
    Digit1: 49,
    Digit9: 57,
    Space: 32,
    F1: 290,
    F2: 291,
    F3: 292,
    F12: 301,
    ShiftLeft: 340,
    ShiftRight: 344,
    ControlLeft: 341,
    ControlRight: 345,
    AltLeft: 342,
    AltRight: 346,
  };
  for (const [code, key] of Object.entries(expected)) {
    assert.equal(dosKey(code), key, code);
  }
  assert.equal(dosKey("F13"), undefined);
  assert.equal(dosKey("Unidentified"), undefined);
});

test("WASD moves while firing, running or strafing and still types save names", () => {
  for (const [letter, arrow] of Object.entries({
    KeyW: "ArrowUp",
    KeyA: "ArrowLeft",
    KeyS: "ArrowDown",
    KeyD: "ArrowRight",
  })) {
    assert.deepEqual(keyboardCodes({ code: letter }), [arrow, letter]);
    assert.deepEqual(keyboardCodes({ code: letter, shiftKey: true }), [arrow, letter]);
    assert.deepEqual(keyboardCodes({ code: letter, ctrlKey: true }), [arrow]);
    assert.deepEqual(keyboardCodes({ code: letter, altKey: true }), [arrow]);
    assert.deepEqual(keyboardCodes({ code: arrow }), [arrow]);
    assert.equal(keyboardCodes({ code: letter, metaKey: true }), undefined);
  }
  assert.deepEqual(keyboardCodes({ code: "KeyK" }), ["ControlLeft", "KeyK"]);
  assert.equal(keyboardCodes({ code: "KeyR", ctrlKey: true }), undefined);
  assert.equal(keyboardCodes({ code: "Tab", shiftKey: true }), undefined);
});

test("backing up steers toward A or D regardless of press and release order", () => {
  for (const [letter, turn, reverse] of [
    ["KeyA", 263, 262],
    ["KeyD", 262, 263],
  ]) {
    const held = new Set();
    const input = gameInput((key, down) => (down ? held.add(key) : held.delete(key)));
    const press = (code) => input.set(code, keyboardCodes({ code }));
    press("KeyS");
    press(letter);
    assert.deepEqual(held, new Set([264, 83, reverse, dosKey(letter)]));
    input.set("KeyS", []);
    assert.deepEqual(held, new Set([turn, dosKey(letter)]));
    press("KeyW");
    assert(held.has(turn));
    input.set("KeyW", []);
    press("KeyS");
    assert.deepEqual(held, new Set([264, 83, reverse, dosKey(letter)]));
    input.set(letter, []);
    assert.deepEqual(held, new Set([264, 83]));
    input.release();
    assert.equal(held.size, 0);
  }
});

test("reverse steering preserves fire, strafe and independent arrow and touch inputs", () => {
  const held = new Set();
  const input = gameInput((key, down) => (down ? held.add(key) : held.delete(key)));
  for (const code of ["ControlLeft", "KeyA", "KeyS"]) {
    input.set(code, keyboardCodes({ code, ctrlKey: true }));
  }
  assert.deepEqual(held, new Set([341, 264, 262]));
  input.set("AltLeft", ["AltLeft"]);
  assert.deepEqual(held, new Set([341, 264, 342, 263]));
  input.set("AltLeft", []);
  input.set("ArrowLeft", ["ArrowLeft"]);
  input.set(1, ["ArrowRight"]);
  input.set("KeyA", []);
  assert.deepEqual(held, new Set([341, 264, 263, 262]));
  input.set(1, []);
  assert.deepEqual(held, new Set([341, 264, 263]));
});

test("fire and movement aliases stay held until the last physical source releases", () => {
  const events = [];
  const input = gameInput((key, down) => events.push([key, down]));
  for (const code of ["KeyK", "ControlLeft", "KeyW", "ArrowUp"]) {
    input.set(code, keyboardCodes({ code, ctrlKey: code === "KeyW" }));
  }
  input.set("ControlLeft", []);
  input.set("KeyW", []);
  assert.deepEqual(events, [
    [341, true],
    [75, true],
    [265, true],
  ]);
  input.release();
  assert.deepEqual(events.slice(3), [
    [341, false],
    [75, false],
    [265, false],
  ]);
});

test("releasing one input preserves other held keys and clearing releases them once", () => {
  const events = [];
  const input = gameInput((key, down) => events.push([key, down]));
  input.set("keyboard", ["ArrowUp"]);
  input.set(1, ["ArrowUp", "ArrowRight"]);
  input.set(2, ["ControlLeft"]);
  input.set(1, ["ArrowRight"]);
  input.set("keyboard", []);
  input.set(1, []);
  input.release();
  input.release();
  assert.deepEqual(events, [
    [265, true],
    [262, true],
    [341, true],
    [265, false],
    [262, false],
    [341, false],
  ]);
});

test("keyboard aliases keep the shared DOS key down until both are released", () => {
  const events = [];
  const input = gameInput((key, down) => events.push([key, down]));
  input.set("enter", ["Enter"]);
  input.set("numpad", ["NumpadEnter"]);
  input.set("enter", []);
  assert.deepEqual(events, [[257, true]]);
  input.set("numpad", []);
  assert.deepEqual(events, [
    [257, true],
    [257, false],
  ]);
});

test("the pad returns diagonals and ignores movement inside its dead zone", () => {
  assert.deepEqual(padDirections(0.33, -0.33), []);
  assert.deepEqual(padDirections(0.8, 0), ["ArrowRight"]);
  assert.deepEqual(padDirections(0.5, -0.5), ["ArrowRight", "ArrowUp"]);
  assert.deepEqual(padDirections(-1, 0.6), ["ArrowLeft", "ArrowDown"]);
});

test("only the six DOS 1.9 slot files round-trip through storage", async (t) => {
  const writes = [];
  const storage = mockStorage(
    t,
    [
      [prefix + "DOOMSAV6.DSG", encode(saveBytes())],
      [prefix + "DOOM.EXE", encode(saveBytes())],
    ],
    (key) => writes.push(key),
  );
  const reads = [];
  const files = new Map(slots.map((name, index) => [name, saveBytes(0xfa + index)]));
  const evidence = dosFiles(
    new Map([
      ...files,
      ["DOOMSAV6.DSG", saveBytes()],
      ["ALT/DOOMSAV0.DSG", saveBytes()],
      ["DOOM.EXE", saveBytes()],
      ["DEFAULT.CFG", saveBytes()],
    ]),
    (name) => reads.push(name),
  );
  const saves = gameSaves(assert.fail);
  assert.deepEqual(saves.files, []);
  await saves.flush(evidence);
  assert.deepEqual(reads, slots);
  assert.deepEqual(
    writes,
    slots.map((name) => prefix + name),
  );
  for (const [name, contents] of files) {
    assert.equal(storage.get(prefix + name), encode(contents));
  }

  const restored = gameSaves(assert.fail);
  assert.deepEqual(
    restored.files,
    [...files].map(([path, contents]) => ({ path, contents })),
  );
  await restored.flush(evidence);
  assert.equal(writes.length, slots.length);
});

test("restoring skips invalid base64, version, truncation and end markers", (t) => {
  mockStorage(t, [
    [prefix + slots[0], "%invalid%"],
    [prefix + slots[1], encode(saveBytes(0, "version 108"))],
    [prefix + slots[2], encode(saveBytes().subarray(0, 40))],
    [prefix + slots[3], encode(saveBytes(0, "version 109", 0x00))],
    [prefix + slots[4], encode(saveBytes(17))],
  ]);
  let errors = 0;
  const saves = gameSaves(() => errors++);
  assert.equal(errors, 4);
  assert.deepEqual(saves.files, [{ path: slots[4], contents: saveBytes(17) }]);
});

test("flush skips an incomplete slot and retries a failed storage write", async (t) => {
  let failed = false;
  const storage = mockStorage(t, [], () => {
    if (failed) return;
    failed = true;
    throw new Error("quota exceeded");
  });
  let errors = 0;
  const saves = gameSaves(() => errors++);
  const valid = saveBytes(99);
  const evidence = dosFiles(
    new Map([
      [slots[0], saveBytes(0, "version 109", 0x00)],
      [slots[1], valid],
    ]),
  );
  await saves.flush(evidence);
  assert.equal(errors, 1);
  assert.equal(storage.size, 0);
  await saves.flush(evidence);
  assert.equal(errors, 1);
  assert.deepEqual(storage, new Map([[prefix + slots[1], encode(valid)]]));
});

test("concurrent flushes finish sequentially and persist the last save", async (t) => {
  const storage = mockStorage(t);
  const readStarted = Promise.withResolvers();
  const firstRead = Promise.withResolvers();
  const events = [];
  const dos = {
    async fsTree() {
      events.push("list");
      return { nodes: [{ name: slots[0] }] };
    },
    async fsReadFile() {
      events.push("read");
      if (events.length === 2) {
        readStarted.resolve();
        return firstRead.promise;
      }
      return saveBytes(2);
    },
  };
  const saves = gameSaves(assert.fail);
  const first = saves.flush(dos);
  await readStarted.promise;
  const second = saves.flush(dos);
  await Promise.resolve();
  try {
    assert.deepEqual(events, ["list", "read"]);
  } finally {
    firstRead.resolve(saveBytes(1));
    await Promise.all([first, second]);
  }
  assert.deepEqual(events, ["list", "read", "list", "read"]);
  assert.equal(storage.get(prefix + slots[0]), encode(saveBytes(2)));
});
