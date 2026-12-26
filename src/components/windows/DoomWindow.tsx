"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { dosKey } from "./doom/input";
import { startGame } from "./doom/session";
import type { Phase } from "./doom/session";
import TouchControls from "./doom/TouchControls";
import "./doom/doom.css";

function DoomPlayer({ active, retry }: { active: boolean; retry: () => void }) {
  const screen = useRef<HTMLCanvasElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const session = useRef<ReturnType<typeof startGame> | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [sound, setSound] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [help, setHelp] = useState(false);
  const [paused, setPaused] = useState(false);
  const [background, setBackground] = useState(false);
  const playing = active && !background && !paused && !help;

  useEffect(() => {
    const canvas = screen.current!;
    const game = startGame(canvas, setPhase, () => setSaveError(true), setSound);
    session.current = game;
    const frame = canvas.closest("[data-window]")!;
    const check = () =>
      setBackground(
        document.hidden || !document.hasFocus() || !frame.contains(document.activeElement),
      );
    const blur = () => setBackground(true);
    // Maximize and Restore replace the focused button in the window frame.
    const resize = new MutationObserver(() => {
      if (document.activeElement === document.body) canvas.focus({ preventScroll: true });
    });
    resize.observe(frame, { attributeFilter: ["data-maximized"] });
    if (document.hidden) blur();
    window.addEventListener("blur", blur);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    document.addEventListener("focusin", check);
    return () => {
      resize.disconnect();
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
      document.removeEventListener("focusin", check);
      session.current = null;
      game.shutdown();
    };
  }, []);

  useEffect(() => {
    if (active && help) helpButton.current?.focus();
    else if (active && !paused && !background)
      screen.current?.focus({ preventScroll: true });
  }, [active, paused, help, background]);
  useEffect(() => session.current?.setActive(playing), [playing]);

  function keyboard(event: KeyboardEvent<HTMLCanvasElement>) {
    if (!playing || !dosKey(event.code)) return;
    if (event.type === "keyup") {
      session.current?.setKeys(event.code, []);
      return;
    }
    // Leave browser shortcuts and a keyboard path back to the window frame.
    if (
      event.metaKey ||
      (event.shiftKey && event.code === "Tab") ||
      ((event.ctrlKey || event.altKey) && /^(Key|Digit)/.test(event.code))
    )
      return;
    event.preventDefault();
    if (!event.repeat) session.current?.setKeys(event.code, [event.code]);
  }

  function focusGame() {
    screen.current?.focus({ preventScroll: true });
  }

  const ready = phase === "running";
  return (
    <div className="doom-player">
      <div className="doom-layout">
        <div className="doom-display">
          <canvas
            ref={screen}
            tabIndex={0}
            aria-label="DOOM game"
            aria-describedby="doom-hint"
            onKeyDown={keyboard}
            onKeyUp={keyboard}
            onBlur={() => session.current?.release()}
            onPointerDown={focusGame}
          />
          {!ready && (
            <div className="doom-message" role="status">
              {phase === "loading" && "Loading DOOM…"}
              {phase === "starting" && "Starting DOSBox…"}
              {phase === "failed" && (
                <>
                  Could not load DOOM.
                  <button className="win-button" onClick={retry}>
                    Retry
                  </button>
                </>
              )}
              {phase === "exited" && (
                <>
                  DOOM has ended.
                  <button className="win-button" onClick={retry}>
                    Play again
                  </button>
                </>
              )}
            </div>
          )}
          {ready && !playing && !help && (
            <button
              type="button"
              className="doom-message"
              onClick={() => {
                setPaused(false);
                focusGame();
              }}
            >
              Resume game
            </button>
          )}
        </div>
        {ready && (
          <TouchControls
            send={(pointer, codes) => {
              if (codes.length) focusGame();
              session.current?.setKeys(pointer, codes);
            }}
          />
        )}
      </div>
      {help && (
        <div
          className="doom-help"
          onKeyDown={(e) => {
            if (e.key === "Escape") setHelp(false);
          }}
        >
          <strong>DOOM · Knee-Deep in the Dead</strong>
          <p>
            Press Esc for the menu. Use the arrows and Enter to start a new game or load a
            save.
          </p>
          <dl>
            <dt>Arrow keys</dt>
            <dd>Move and turn</dd>
            <dt>Ctrl / Space</dt>
            <dd>Fire / open doors</dd>
            <dt>Shift / Alt</dt>
            <dd>Run / strafe</dd>
            <dt>1–7 / Tab</dt>
            <dd>Weapon / map</dd>
            <dt>F2 / F3</dt>
            <dd>Save / load</dd>
            <dt>Shift + Tab</dt>
            <dd>Leave game controls</dd>
          </dl>
          <p>
            On touchscreens use Keys to choose weapons or name a save. Use Enter to confirm.
          </p>
          <p>
            Use Save Game before closing. Saves stay in this browser until its site data is
            cleared.
          </p>
          <p>
            DOOM shareware v1.9 © id Software.{" "}
            <a href="/doom/README.txt" target="_blank" rel="noopener noreferrer">
              Credits
            </a>
            <br />
            DOSBox via js-dos ·{" "}
            <a href="/doom/runtime/LICENSE.txt" target="_blank" rel="noopener noreferrer">
              License
            </a>{" "}
            ·{" "}
            <a href="/doom/emulators-source.tar.gz" download>
              Emulator source
            </a>
          </p>
          <button
            ref={helpButton}
            type="button"
            className="win-button"
            onClick={() => setHelp(false)}
          >
            OK
          </button>
        </div>
      )}
      {saveError && (
        <p className="doom-warning" role="alert">
          Browser storage unavailable or damaged. Saves may not survive closing.
        </p>
      )}
      <div className="doom-bar">
        <button
          type="button"
          className="win-button"
          aria-expanded={help}
          onClick={() => setHelp(!help)}
        >
          Controls
        </button>
        <button
          type="button"
          className="win-button"
          disabled={!ready || help}
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          className="win-button"
          disabled={!ready || help || paused}
          onClick={() => {
            session.current?.toggleSound();
            focusGame();
          }}
        >
          {sound ? "Mute" : "Enable sound"}
        </button>
        <span className="window-status-bar" id="doom-hint">
          Esc Menu · Ctrl Fire · Space Use · F2 Save
        </span>
      </div>
    </div>
  );
}

export default function DoomWindow({ active }: { active: boolean }) {
  const [attempt, setAttempt] = useState(0);
  return <DoomPlayer key={attempt} active={active} retry={() => setAttempt(attempt + 1)} />;
}
