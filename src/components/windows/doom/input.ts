// The js-dos command interface uses GLFW key numbers, not DOM key codes.
const keys: Record<string, number> = {
  Escape: 256,
  Enter: 257,
  Tab: 258,
  Backspace: 259,
  Space: 32,
  ArrowUp: 265,
  ArrowDown: 264,
  ArrowLeft: 263,
  ArrowRight: 262,
  ShiftLeft: 340,
  ShiftRight: 344,
  ControlLeft: 341,
  ControlRight: 345,
  AltLeft: 342,
  AltRight: 346,
  Pause: 284,
  CapsLock: 280,
  Comma: 44,
  Period: 46,
  Minus: 45,
  Equal: 61,
  Slash: 47,
  NumpadEnter: 257,
};

export function dosKey(code: string) {
  if (/^(Key[A-Z]|Digit[0-9])$/.test(code)) return code.charCodeAt(code.length - 1);
  if (/^F([1-9]|1[0-2])$/.test(code)) return 289 + Number(code.slice(1));
  return keys[code];
}

const movement: Record<string, string> = {
  KeyW: "ArrowUp",
  KeyA: "ArrowLeft",
  KeyS: "ArrowDown",
  KeyD: "ArrowRight",
};

type KeyPress = Pick<KeyboardEvent, "code" | "ctrlKey" | "altKey" | "metaKey" | "shiftKey">;

export function keyboardCodes({ code, ctrlKey, altKey, metaKey, shiftKey }: KeyPress) {
  if (!dosKey(code) || metaKey || (shiftKey && code === "Tab")) return;
  const direction = movement[code];
  if ((ctrlKey || altKey) && /^(Key|Digit)/.test(code)) {
    // Allow firing and strafing during movement. Leave other shortcuts alone.
    return direction ? [direction] : undefined;
  }
  // DOOM reads the direction during play and the letter in save names.
  // Only the physical keyboard gets aliases, never the on-screen keyboard.
  if (direction) return [direction, code];
  if (code === "KeyK") return ["ControlLeft", code];
  return [code];
}

// One finger can slide diagonally on the pad while another holds Fire.
// Releasing either pointer must not release another source's held keys.
export function gameInput(send: (key: number, down: boolean) => void) {
  const sources = new Map<string | number, string[]>();
  let held = new Set<number>();
  function update() {
    // While backing up, turning right moves the player toward their left.
    // Recompute on every change so holding A/D across S or Alt works too.
    const reverseSteering =
      sources.has("KeyS") &&
      !sources.has("KeyW") &&
      !sources.has("ArrowUp") &&
      !sources.has("AltLeft") &&
      !sources.has("AltRight");
    const next = new Set<number>();
    for (const [source, codes] of sources) {
      for (const code of codes) {
        if (reverseSteering && source === "KeyA" && code === "ArrowLeft")
          next.add(keys.ArrowRight);
        else if (reverseSteering && source === "KeyD" && code === "ArrowRight")
          next.add(keys.ArrowLeft);
        else next.add(dosKey(code));
      }
    }
    for (const key of held) if (!next.has(key)) send(key, false);
    for (const key of next) if (!held.has(key)) send(key, true);
    held = next;
  }
  return {
    set(source: string | number, codes: string[]) {
      if (codes.length) sources.set(source, codes);
      else sources.delete(source);
      update();
    },
    release() {
      sources.clear();
      update();
    },
  };
}

export function padDirections(x: number, y: number) {
  const codes: string[] = [];
  if (Math.abs(x) > 0.33) codes.push(x > 0 ? "ArrowRight" : "ArrowLeft");
  if (Math.abs(y) > 0.33) codes.push(y > 0 ? "ArrowDown" : "ArrowUp");
  return codes;
}
