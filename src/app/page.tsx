"use client";

import "@react95/core/GlobalStyle";
import "@react95/core/themes/win95.css";
import "./desktop.css";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Checkbox } from "@react95/core/Checkbox";
import { Dropdown } from "@react95/core/Dropdown";
import { RadioButton } from "@react95/core/RadioButton";
import { FileText } from "@react95/icons/FileText";
import { Shdocvw257 } from "@react95/icons/Shdocvw257";
import DesktopIcon from "@/components/desktop/DesktopIcon";
import DesktopWindow, {
  type WorkArea,
} from "@/components/desktop/DesktopWindow";
import DesktopTaskbar from "@/components/desktop/DesktopTaskbar";
import {
  programs,
  shortcuts,
  type Program,
} from "@/components/desktop/programs";
import type { AppInfo, Article } from "@/components/desktop/types";
import DesktopScreensaver from "@/components/screensaver/DesktopScreensaver";
import { useDisplayPreferences } from "@/components/desktop/useDisplayPreferences";

const About = dynamic(() => import("@/components/windows/AboutWindow"));
const Professional = dynamic(
  () => import("@/components/windows/ExperienceWindow"),
);
const Projects = dynamic(() => import("@/components/windows/ProjectsWindow"));
const HomeAutomation = dynamic(
  () => import("@/components/windows/HomeAutomationWindow"),
);
const Contact = dynamic(() => import("@/components/windows/ContactWindow"));
const Songs = dynamic(() => import("@/components/windows/FavoriteSongsWindow"));
const Reader = dynamic(
  () => import("@/components/windows/ExplorerDetailModal"),
);
const Game = dynamic(() => import("@/components/windows/LineScrollerWindow"));
const Doom = dynamic(() => import("@/components/windows/DoomWindow"));
const Find = dynamic(() => import("@/components/windows/FindWindow"));
const RecycleBin = dynamic(
  () => import("@/components/windows/RecycleBinWindow"),
);
const Briefcase = dynamic(() => import("@/components/windows/BriefcaseWindow"));
const ControlPanel = dynamic(
  () => import("@/components/windows/ControlPanelWindow"),
);
const PowerManagement = dynamic(
  () => import("@/components/windows/PowerManagementWindow"),
);
const Paint = dynamic(() => import("@/components/windows/ClusterBrushWindow"));
const TeamWizard = dynamic(
  () => import("@/components/windows/TeamWizardWindow"),
);
const HyperTerminal = dynamic(
  () => import("@/components/windows/WaterMeterTerminalWindow"),
);

type Task = {
  id: string;
  info: AppInfo;
  article?: Article;
  layer: number;
  minimized: boolean;
};
const topLayer = (tasks: Task[]) =>
  Math.max(0, ...tasks.map((task) => task.layer)) + 1;

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selected, setSelected] = useState("");
  const [off, setOff] = useState(false);
  const [standby, setStandby] = useState(false);
  const [shutdownOption, setShutdownOption] = useState("shutdown");
  const [area, setArea] = useState<WorkArea>({ width: 800, height: 565 });
  const workspace = useRef<HTMLDivElement>(null);
  const preferences = useDisplayPreferences();
  const front = tasks
    .filter((task) => !task.minimized)
    .reduce<Task | undefined>(
      (top, task) => (!top || task.layer > top.layer ? task : top),
      undefined,
    );

  const raise = useCallback((id: string, info: AppInfo, article?: Article) => {
    setTasks((current) => {
      const existing = current.find((task) => task.id === id);
      const layer = topLayer(current);
      if (existing && !existing.minimized && existing.layer === layer - 1)
        return current;
      if (existing)
        return current.map((task) =>
          task.id === id ? { ...task, layer, minimized: false } : task,
        );
      return [...current, { id, info, layer, minimized: false, article }];
    });
  }, []);
  const launch = (id: Program) => {
    if (!tasks.some((task) => task.id === id)) {
      if (id === "shutdown") setShutdownOption("shutdown");
      const sound =
        id === "about"
          ? "/TADA.wav"
          : id === "shutdown"
            ? "/CHORD.wav"
            : undefined;
      if (preferences.sound && sound)
        void new Audio(sound).play().catch(() => {});
    }
    raise(id, programs[id]);
  };
  function openArticle(article: Article) {
    const { item, collection } = article;
    raise(
      collection + "/" + item.slug,
      {
        title: item.title,
        icon: FileText,
        width: 720,
        height: 550,
        web: "/responsive/" + collection + "/" + item.slug,
      },
      article,
    );
  }
  function hide(id: string, close = false) {
    setTasks((current) =>
      close
        ? current.filter((task) => task.id !== id)
        : current.map((task) =>
            task.id === id ? { ...task, minimized: true } : task,
          ),
    );
    if (!tasks.some((task) => task.id !== id && !task.minimized)) {
      requestAnimationFrame(() =>
        (
          (document.getElementById("shortcut-" + id)
            ?.firstElementChild as HTMLElement) ??
          document.querySelector<HTMLElement>(".start-button")
        )?.focus(),
      );
    }
  }
  useEffect(() => {
    const app = new URLSearchParams(location.search).get("app");
    if (!app || !Object.hasOwn(programs, app)) return;
    const frame = requestAnimationFrame(() =>
      raise(app, programs[app as Program]),
    );
    return () => cancelAnimationFrame(frame);
  }, [raise]);
  useEffect(() => {
    const node = workspace.current;
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setArea({ width: node.clientWidth, height: node.clientHeight }),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [off]);
  function content(task: Task) {
    if (task.article) return <Reader article={task.article} />;
    switch (task.id) {
      case "about":
        return (
          <About
            onOpenProfessional={() => launch("experience")}
            onOpenProjects={() => launch("projects")}
            onOpenContact={() => launch("contact")}
          />
        );
      case "experience":
        return <Professional onOpenProgram={launch} />;
      case "projects":
        return (
          <Projects
            onProjectOpen={(item) =>
              openArticle({ collection: "projects", item })
            }
          />
        );
      case "home-automation":
        return (
          <HomeAutomation
            onEntryOpen={(item) =>
              openArticle({ collection: "home-automation", item })
            }
          />
        );
      case "contact":
        return <Contact />;
      case "favorite-songs":
        return <Songs />;
      case "line-scroller":
        return <Game active={front?.id === task.id && !standby} />;
      case "doom":
        return <Doom active={front?.id === task.id && !standby} />;
      case "find":
        return <Find onOpen={openArticle} />;
      case "recycle-bin":
        return <RecycleBin onOpen={openArticle} />;
      case "briefcase":
        return <Briefcase />;
      case "control-panel":
        return <ControlPanel onOpen={launch} />;
      case "power-management":
        return <PowerManagement />;
      case "paint":
        return <Paint onSetWallpaper={preferences.setWallpaper} />;
      case "team-wizard":
        return <TeamWizard />;
      case "hyperterminal":
        return <HyperTerminal />;
      case "display":
        return (
          <div className="settings-panel">
            <fieldset>
              <legend>Wallpaper</legend>
              <p>
                {preferences.wallpaper ? "Cluster Brush painting" : "Tampere"}
              </p>
              <button
                type="button"
                className="win-button"
                onClick={() => launch("paint")}
              >
                Open Paint
              </button>
              {preferences.wallpaper && (
                <button
                  type="button"
                  className="win-button ml-2"
                  onClick={() => preferences.setWallpaper(null)}
                >
                  Restore Tampere wallpaper
                </button>
              )}
            </fieldset>
            <fieldset>
              <legend>Desktop sounds</legend>
              <Checkbox
                checked={preferences.sound}
                onChange={(e) =>
                  preferences.save("sound", e.currentTarget.checked)
                }
              >
                Play system sounds
              </Checkbox>
            </fieldset>
            <fieldset>
              <legend>Screen saver</legend>
              <label htmlFor="screen-saver-style">Animation</label>
              <Dropdown
                id="screen-saver-style"
                options={["Starfield", "3D Maze"]}
                value={preferences.saverStyle}
                onChange={(event) =>
                  preferences.setSaverStyle(
                    event.currentTarget.value === "3D Maze"
                      ? "3D Maze"
                      : "Starfield",
                  )
                }
              />
              <Checkbox
                checked={preferences.saver}
                onChange={(e) =>
                  preferences.save("saver", e.currentTarget.checked)
                }
              >
                {`${preferences.saverStyle} after 5 minutes idle`}
              </Checkbox>
              <p>Paused while a window is open.</p>
              <button className="win-button" onClick={() => setStandby(true)}>
                Preview
              </button>
              {preferences.saverStyle === "3D Maze" && (
                <Link
                  className="win-button ml-2"
                  href="/responsive/projects/virtual-home"
                  prefetch={false}
                >
                  About Virtual Home
                </Link>
              )}
            </fieldset>
            <button
              className="win-button self-end"
              onClick={() => hide(task.id, true)}
            >
              OK
            </button>
          </div>
        );
      case "shutdown":
        return (
          <form
            className="settings-panel"
            onSubmit={(e) => {
              e.preventDefault();
              hide("shutdown", true);
              if (shutdownOption === "standby") setStandby(true);
              else {
                setTasks([]);
                setOff(true);
              }
            }}
          >
            <fieldset>
              <legend>What do you want the computer to do?</legend>
              {["shutdown", "standby"].map((value) => (
                <RadioButton
                  key={value}
                  name="power"
                  value={value}
                  checked={shutdownOption === value}
                  onChange={() => setShutdownOption(value)}
                >
                  {value === "shutdown" ? "Shut down" : "Stand by"}
                </RadioButton>
              ))}
            </fieldset>
            <div className="dialog-actions">
              <button className="win-button">OK</button>
              <button
                type="button"
                className="win-button"
                onClick={() => hide("shutdown", true)}
              >
                Cancel
              </button>
            </div>
          </form>
        );
    }
  }
  if (off)
    return (
      <main className="power-off">
        <p>It’s now safe to turn off your computer.</p>
        <button
          className="win-button"
          onClick={() => {
            setOff(false);
            setSelected("");
          }}
        >
          Restart
        </button>
      </main>
    );
  return (
    <main className="desktop-shell">
      <div
        className="desktop-workarea desktop-wallpaper"
        data-wallpaper={preferences.wallpaper ? "cluster-brush" : "tampere"}
        style={
          preferences.wallpaper
            ? { backgroundImage: `url("${preferences.wallpaper}")` }
            : undefined
        }
        ref={workspace}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelected("");
        }}
      >
        <nav
          aria-label="Desktop shortcuts"
          className="desktop-shortcuts"
          onKeyDown={(e) => {
            const offsets: Record<string, number> = {
              ArrowRight: 1,
              ArrowLeft: -1,
              ArrowUp: -2,
              ArrowDown: 2,
            };
            const steps = offsets[e.key];
            if (!steps) return;
            const buttons = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>(".desktop-icon"),
            );
            const index = buttons.indexOf(
              document.activeElement as HTMLElement,
            );
            if (index >= 0) {
              e.preventDefault();
              buttons[
                Math.min(buttons.length - 1, Math.max(0, index + steps))
              ].focus();
            }
          }}
        >
          {shortcuts.map((id) => (
            <div key={id} id={"shortcut-" + id}>
              <DesktopIcon
                label={id === "web" ? "Web portfolio" : programs[id].title}
                icon={id === "web" ? Shdocvw257 : programs[id].icon}
                selected={id === selected}
                onSelect={() => setSelected(id)}
                href={id === "web" ? "/responsive" : undefined}
                onOpen={() => {
                  if (id !== "web") launch(id);
                }}
              />
            </div>
          ))}
        </nav>
        {tasks.map((task, index) => (
          <DesktopWindow
            key={task.id}
            info={task.info}
            id={task.id}
            area={area}
            cascade={index % 5}
            layer={task.layer}
            active={front?.id === task.id}
            minimized={task.minimized}
            onFocus={() => {
              if (front?.id !== task.id) raise(task.id, task.info);
            }}
            onMinimize={() => hide(task.id)}
            onClose={() => hide(task.id, true)}
          >
            {content(task)}
          </DesktopWindow>
        ))}
      </div>
      <DesktopTaskbar
        windows={tasks}
        active={front?.id}
        launch={launch}
        toggle={(id) => {
          const task = tasks.find((t) => t.id === id);
          if (task) {
            if (front?.id === id) hide(id);
            else raise(id, task.info);
          }
        }}
      />
      <DesktopScreensaver
        enabled={preferences.saver && !front}
        active={standby}
        style={preferences.saverStyle}
        onChange={setStandby}
      />
    </main>
  );
}
