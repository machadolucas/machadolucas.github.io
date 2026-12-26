import type { CommandInterface, Emulators } from "emulators";
import { gameInput } from "./input";
import { gameSaves } from "./saves";

type DosWindow = Window & {
  emulators?: Emulators;
  compiled?: { WDOSBOX?: Promise<unknown> };
};
const runtime = "/doom/runtime/";
let loading: Promise<Emulators> | undefined;
let closing = Promise.resolve();

function loadEmulator() {
  // The upstream browser build registers a global and loads a matching
  // worker and WASM binary. Keep all three out of the initial page load.
  loading ??= new Promise<Emulators>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = runtime + "emulators.js";
    script.onload = () => {
      script.remove();
      const engine = (window as DosWindow).emulators;
      if (!engine) return reject(new Error("DOSBox unavailable"));
      engine.pathPrefix = runtime;
      resolve(engine);
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("DOSBox download failed"));
    };
    document.head.append(script);
  });
  return loading;
}

export type Phase = "loading" | "starting" | "running" | "failed" | "exited";

export function startGame(
  canvas: HTMLCanvasElement,
  onPhase: (phase: Phase) => void,
  onStorageError: () => void,
  onSound: (enabled: boolean) => void,
) {
  const abort = new AbortController();
  const screen = canvas.getContext("2d", { alpha: false });
  let dos: CommandInterface | undefined;
  let saves: ReturnType<typeof gameSaves>;
  let active = false;
  let muted = false;
  let audio: AudioContext | undefined;
  let playAt = 0;
  let saveTimer: number | undefined;

  function enableSound() {
    if (!active || muted || !dos || !window.AudioContext) return;
    if (!audio) {
      try {
        audio = new AudioContext({ latencyHint: "interactive" });
      } catch {
        return; // A blocked audio device must not prevent play.
      }
      audio.onstatechange = () => onSound(audio?.state === "running");
      onSound(audio.state === "running");
    }
    if (audio.state !== "running") void audio.resume().catch(() => onSound(false));
  }

  const input = gameInput((key, down) => {
    dos?.sendKeyEvent(key, down);
    // Saving a named slot and confirming a quicksave both change files
    // shortly after the game processes Enter or Y.
    if (down && (key === 257 || key === 89)) {
      clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        if (dos) void saves.flush(dos);
      }, 200);
    }
  });

  function pause() {
    input.release();
    dos?.pause();
    if (audio) void audio.suspend();
    clearTimeout(saveTimer);
    if (dos) void saves.flush(dos);
  }

  function stopAudio() {
    clearTimeout(saveTimer);
    if (audio) {
      audio.onstatechange = null;
      void audio.close();
      audio = undefined;
    }
  }

  function shutdown() {
    abort.abort();
    input.release();
    stopAudio();
    const current = dos;
    if (current) {
      dos = undefined;
      current.pause();
      closing = saves.flush(current).then(() => current.exit());
    }
  }

  async function boot() {
    if (!screen) throw new Error("Canvas unavailable");
    const [engine, game] = await Promise.all([
      loadEmulator(),
      fetch("/doom/doom.jsdos", { signal: abort.signal }).then((response) => {
        if (!response.ok) throw new Error("Game download failed");
        return response.arrayBuffer();
      }),
      closing,
    ]);
    if (abort.signal.aborted) return;
    onPhase("starting");
    saves = gameSaves(onStorageError);
    const ci = await engine.dosboxWorker([new Uint8Array(game), ...saves.files]);
    if (abort.signal.aborted) return ci.exit();
    dos = ci;
    if (!active) ci.pause();
    else enableSound();
    const events = ci.events();
    let playing = false;
    events.onFrame(async () => {
      if (!active || !dos) return;
      const frame = await ci.screenshot();
      if (canvas.width !== frame.width || canvas.height !== frame.height) {
        canvas.width = frame.width;
        canvas.height = frame.height;
      }
      screen!.putImageData(frame, 0, 0);
      if (!playing && frame.width === 320 && frame.height === 200) {
        playing = true;
        onPhase("running");
      }
    });
    // The mixer pushes short mono buffers. Schedule them in order and
    // bound the queue so a stutter cannot add permanent input/audio lag.
    events.onSoundPush((samples) => {
      if (!active || muted || audio?.state !== "running" || !samples.length) return;
      const now = audio.currentTime;
      if (playAt > now + 0.15) return;
      const buffer = audio.createBuffer(1, samples.length, ci.soundFrequency());
      buffer.getChannelData(0).set(samples);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      if (playAt < now) playAt = now + 0.03;
      source.start(playAt);
      playAt += buffer.duration;
    });
    // The standard DOSBox worker terminates itself on the last autoexec
    // command. It only emits onExit for a host-initiated shutdown.
    events.onStdout((line) => {
      if (!dos || !line.trim().toLowerCase().endsWith(">exit")) return;
      dos = undefined;
      stopAudio();
      onSound(false);
      onPhase("exited");
    });
  }

  void boot().catch((error) => {
    if (abort.signal.aborted) return;
    console.error("Could not start DOOM", error);
    // The loader caches even failed WASM downloads across script reloads.
    delete (window as DosWindow).compiled?.WDOSBOX;
    loading = undefined;
    onPhase("failed");
  });
  return {
    setActive(next: boolean) {
      if (active === next) return;
      active = next;
      if (next) {
        dos?.resume();
        enableSound();
      } else pause();
    },
    toggleSound() {
      muted = audio?.state === "running";
      if (muted && audio) void audio.suspend();
      else enableSound();
    },
    setKeys(source: string | number, keys: string[]) {
      if (!active || !dos) return;
      if (keys.length) enableSound();
      input.set(source, keys);
    },
    release: input.release,
    shutdown,
  };
}
