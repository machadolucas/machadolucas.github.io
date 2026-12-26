import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Logo } from "@react95/icons/Logo";
import { Folder } from "@react95/icons/Folder";
import { programs, type Program } from "./programs";
import type { AppInfo } from "./types";

type Item = { program: Program } | { label: string; entries: Item[] };
const submenuDelayMs = 300;
const items: Item[] = [
  {
    label: "Programs",
    entries: [
      {
        label: "Accessories",
        entries: [
          {
            label: "Games",
            entries: [{ program: "line-scroller" }, { program: "doom" }],
          },
          { program: "favorite-songs" },
          { program: "paint" },
          { program: "hyperterminal" },
        ],
      },
      { program: "briefcase" },
      { program: "team-wizard" },
    ],
  },
  { program: "about" },
  { program: "experience" },
  { program: "projects" },
  { program: "home-automation" },
  { program: "contact" },
  { program: "find" },
  { program: "control-panel" },
  { program: "display" },
  { program: "shutdown" },
];
type Task = { id: string; info: AppInfo };
type Props = {
  windows: Task[];
  active?: string;
  launch: (id: Program) => void;
  toggle: (id: string) => void;
};

function Clock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    update();
    const timer = window.setInterval(update, 10000);
    return () => clearInterval(timer);
  }, []);
  return <time className="tray-clock">{time}</time>;
}

export default function DesktopTaskbar({
  windows,
  active,
  launch,
  toggle,
}: Props) {
  const [path, setPath] = useState<number[] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<number | null>(null);
  const isOpen = path !== null;

  function cancelHover() {
    if (hoverTimer.current !== null) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    const dismiss = (event: PointerEvent | FocusEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        cancelHover();
        setPath(null);
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      cancelHover();
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [isOpen]);
  function focusItem(level: number, index = 0) {
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLButtonElement>(
          `[data-level="${level}"] > li > button[data-index="${index}"]`,
        )
        ?.focus(),
    );
  }
  function show(next: number[]) {
    setPath(next);
    focusItem(next.length);
  }
  function back(level: number) {
    if (level && path) {
      setPath(path.slice(0, level - 1));
      focusItem(level - 1, path[level - 1]);
    } else {
      setPath(null);
      start.current?.focus();
    }
  }
  function menu(entries: Item[], level: number, label: string) {
    function key(event: KeyboardEvent<HTMLUListElement>) {
      const current = event.target as HTMLButtonElement;
      if (current.closest("ul") !== event.currentTarget) return;
      const index = Number(current.dataset.index);
      const dir =
        event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
      if (dir) {
        setPath(path?.slice(0, level) ?? null);
        focusItem(level, (index + dir + entries.length) % entries.length);
      } else if (event.key === "Home" || event.key === "End") {
        setPath(path?.slice(0, level) ?? null);
        focusItem(level, event.key === "Home" ? 0 : entries.length - 1);
      } else if (event.key === "Escape" || event.key === "ArrowLeft")
        back(level);
      else if (
        event.key === "ArrowRight" &&
        entries[index] &&
        "entries" in entries[index]
      )
        show([...(path ?? []).slice(0, level), index]);
      else return;
      event.stopPropagation();
      event.preventDefault();
    }
    return (
      <ul
        role="menu"
        aria-label={label}
        data-level={level}
        className="start-menu"
        onKeyDown={key}
      >
        {level > 0 && (
          <li className="menu-back" role="none">
            <button role="menuitem" onClick={() => back(level)}>
              ◂ Back
            </button>
          </li>
        )}
        {entries.map((item, index) => {
          const branch = "entries" in item;
          const title = branch ? item.label : programs[item.program].title;
          const Icon = branch ? Folder : programs[item.program].icon;
          const expanded = branch && path?.[level] === index;
          return (
            <li key={title} role="none">
              <button
                role="menuitem"
                data-index={index}
                aria-haspopup={branch ? "menu" : undefined}
                aria-expanded={branch ? expanded : undefined}
                onPointerMove={(event) => {
                  if (event.pointerType !== "mouse" || event.buttons || !path)
                    return;
                  event.currentTarget.focus({ preventScroll: true });
                  if (
                    hoverTimer.current !== null ||
                    expanded ||
                    (!branch && path.length === level)
                  )
                    return;
                  const parent = path.slice(0, level);
                  hoverTimer.current = window.setTimeout(() => {
                    hoverTimer.current = null;
                    if (branch) show([...parent, index]);
                    else setPath(parent);
                  }, submenuDelayMs);
                }}
                onPointerLeave={cancelHover}
                onClick={() => {
                  if (branch) show([...(path ?? []).slice(0, level), index]);
                  else {
                    setPath(null);
                    launch(item.program);
                  }
                }}
              >
                <Icon variant="32x32_4" aria-hidden="true" />
                <span>{title}</span>
                {branch && <span className="submenu-arrow">▸</span>}
              </button>
              {expanded && menu(item.entries, level + 1, title)}
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <footer className="desktop-taskbar">
      <div
        ref={root}
        className="start-area"
        onKeyDownCapture={cancelHover}
        onPointerDownCapture={cancelHover}
      >
        <button
          ref={start}
          className="win-button start-button"
          aria-expanded={!!path}
          aria-haspopup="menu"
          onClick={() => (path ? setPath(null) : show([]))}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              show([]);
            }
          }}
        >
          <Logo variant="32x32_4" width={18} height={18} aria-hidden="true" />
          Start
        </button>
        {path && menu(items, 0, "Start")}
      </div>
      <div className="task-buttons">
        {windows.map(({ id, info }) => (
          <button
            key={id}
            className="win-button task-button"
            aria-pressed={id === active}
            title={info.title}
            onClick={() => toggle(id)}
          >
            <info.icon variant="32x32_4" aria-hidden="true" />
            <span>{info.title}</span>
          </button>
        ))}
      </div>
      <Clock />
    </footer>
  );
}
