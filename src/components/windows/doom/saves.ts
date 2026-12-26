import type { CommandInterface, InitFileEntry } from "emulators";

// Keep only the six vanilla save slots. Never restore executables or settings
// from writable site storage, and keep the keys stable across site releases.
const prefix = "doom-shareware-1.9/";
const slots = Array.from({ length: 6 }, (_, index) => `DOOMSAV${index}.DSG`);

function completeSave(data: Uint8Array) {
  // Vanilla DOOM writes a 24-byte description, version header and end marker.
  return (
    data.length > 40 &&
    String.fromCharCode(...data.subarray(24, 35)) === "version 109" &&
    data.at(-1) === 0x1d
  );
}

export function gameSaves(onError: () => void) {
  const known = new Map<string, string>();
  const files: InitFileEntry[] = [];
  for (const path of slots) {
    try {
      const saved = localStorage.getItem(prefix + path);
      if (saved === null) continue;
      const contents = Uint8Array.from(atob(saved), (c) => c.charCodeAt(0));
      if (!completeSave(contents)) {
        onError();
        continue;
      }
      known.set(path, saved);
      files.push({ path, contents });
    } catch {
      onError();
    }
  }

  // DOSBox accepts one outstanding read per file. Queue a final pass on
  // close, even if a save was still in progress when the user clicked X.
  let pending = Promise.resolve();
  function flush(dos: Pick<CommandInterface, "fsTree" | "fsReadFile">) {
    pending = pending
      .then(async () => {
        const root = await dos.fsTree();
        for (const { name } of root.nodes ?? []) {
          if (!slots.includes(name)) continue;
          const data = await dos.fsReadFile(name);
          if (!completeSave(data)) continue;
          const encoded = btoa(Array.from(data, (n) => String.fromCharCode(n)).join(""));
          if (known.get(name) === encoded) continue;
          localStorage.setItem(prefix + name, encoded);
          known.set(name, encoded);
        }
      })
      .catch(onError);
    return pending;
  }
  return { files, flush };
}
