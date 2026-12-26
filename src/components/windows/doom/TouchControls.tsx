import { useState } from "react";
import type { PointerEvent } from "react";
import { padDirections } from "./input";

type Props = {
  send: (pointer: number, codes: string[]) => void;
};

export default function TouchControls({ send }: Props) {
  const [typing, setTyping] = useState(false);
  const [direction, setDirection] = useState<string[]>([]);

  function steer(event: PointerEvent<HTMLDivElement>) {
    const pad = event.currentTarget;
    if (!pad.hasPointerCapture(event.pointerId)) return;
    const rect = pad.getBoundingClientRect();
    const keys = padDirections(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      ((event.clientY - rect.top) / rect.height) * 2 - 1,
    );
    setDirection(keys);
    send(event.pointerId, keys);
  }

  function button(label: string, key: string, title?: string) {
    return (
      <button
        key={key}
        type="button"
        className="win-button"
        aria-label={title}
        data-key={key}
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          send(event.pointerId, [key]);
        }}
        onLostPointerCapture={(event) => send(event.pointerId, [])}
        onClick={(event) => {
          if (event.detail === 0) {
            send(-1, [key]);
            send(-1, []);
          }
        }}
      >
        {label}
      </button>
    );
  }

  const toggle = (
    <button type="button" className="win-button" onClick={() => setTyping(!typing)}>
      {typing ? "Gamepad" : "Keys"}
    </button>
  );
  if (typing) {
    return (
      <div className="doom-keys" aria-label="On-screen keyboard">
        {["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((row, i) => (
          <div key={row}>
            {[...row].map((c) => button(c, (i ? "Key" : "Digit") + c))}
            {i === 2 && button("⌫", "Backspace", "Backspace")}
            {i === 3 && button("Space", "Space")}
            {i === 3 && button("Map", "Tab")}
          </div>
        ))}
        <div>
          {toggle}
          {button("Esc", "Escape")}
          {button("▲", "ArrowUp", "Up")}
          {button("▼", "ArrowDown", "Down")}
          {button("Save", "F2")}
          {button("Load", "F3")}
          {button("Enter", "Enter")}
        </div>
      </div>
    );
  }
  return (
    <>
      <div
        className="doom-pad"
        role="group"
        aria-label="Move and turn"
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          steer(event);
        }}
        onPointerMove={steer}
        onLostPointerCapture={(event) => {
          setDirection([]);
          send(event.pointerId, []);
        }}
      >
        {["Up", "Left", "Right", "Down"].map((dir, i) => (
          <button
            type="button"
            className="win-button"
            key={dir}
            aria-label={dir}
            aria-pressed={direction.includes("Arrow" + dir)}
            onClick={(event) => {
              if (!event.detail) {
                send(-1, ["Arrow" + dir]);
                send(-1, []);
              }
            }}
          >
            {["▲", "◀", "▶", "▼"][i]}
          </button>
        ))}
      </div>
      <div className="doom-actions">
        {button("Esc", "Escape", "Menu / Back")}
        {button("Enter", "Enter")}
        {button("Use", "Space")}
        {button("Fire", "ControlLeft")}
        {toggle}
        {button("Run", "ShiftRight")}
      </div>
    </>
  );
}
