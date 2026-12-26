import { Computer3 } from "@react95/icons/Computer3";
import { Conflnk102 } from "@react95/icons/Conflnk102";
import { Hypertrm100 } from "@react95/icons/Hypertrm100";
import { Mspaint } from "@react95/icons/Mspaint";
import { Desk100 } from "@react95/icons/Desk100";
import { FolderSettings } from "@react95/icons/FolderSettings";
import { Main600 } from "@react95/icons/Main600";
import { RecycleFull } from "@react95/icons/RecycleFull";
import { Syncui120 } from "@react95/icons/Syncui120";
import { FileFind } from "@react95/icons/FileFind";
import { Folder } from "@react95/icons/Folder";
import { MediaCd } from "@react95/icons/MediaCd";
import { Progman14 } from "@react95/icons/Progman14";
import { Progman24 } from "@react95/icons/Progman24";
import { Wab321016 } from "@react95/icons/Wab321016";
import { Wmsui323926 } from "@react95/icons/Wmsui323926";
import type { AppInfo } from "./types";
import DoomIcon from "./DoomIcon";

export const programs = {
  about: {
    title: "About Lucas",
    icon: Progman24,
    width: 740,
    height: 565,
    web: "/responsive/about",
  },
  experience: {
    title: "Professional",
    icon: Desk100,
    width: 760,
    height: 540,
    web: "/responsive/professional",
  },
  projects: {
    title: "Projects",
    icon: Folder,
    width: 640,
    height: 380,
    web: "/responsive/projects",
  },
  "home-automation": {
    title: "Home Automation",
    icon: Wab321016,
    width: 620,
    height: 380,
    web: "/responsive/home-automation",
  },
  contact: {
    title: "Contact",
    icon: Wmsui323926,
    width: 415,
    height: 330,
    resizable: false,
    web: "/responsive/contact",
  },
  "favorite-songs": {
    title: "Favorite songs",
    icon: MediaCd,
    width: 360,
    height: 540,
  },
  "line-scroller": {
    title: "Line Scroller",
    icon: Progman14,
    width: 565,
    height: 600,
    web: "/responsive/projects/line-scroller",
  },
  doom: {
    title: "DOOM",
    icon: DoomIcon,
    width: 650,
    height: 542,
  },
  paint: {
    title: "Paint",
    icon: Mspaint,
    width: 680,
    height: 545,
    web: "/responsive/projects/k-means-simulator",
  },
  "team-wizard": {
    title: "New Team Wizard",
    icon: Conflnk102,
    width: 740,
    height: 575,
    web: "/responsive/professional#publications",
  },
  hyperterminal: {
    title: "HyperTerminal",
    icon: Hypertrm100,
    width: 690,
    height: 560,
    web: "/responsive/home-automation/water-meter-ocr",
  },
  display: {
    title: "Display Properties",
    icon: Desk100,
    width: 365,
    height: 430,
    resizable: false,
  },
  "recycle-bin": {
    title: "Recycle Bin",
    icon: RecycleFull,
    width: 610,
    height: 450,
  },
  briefcase: {
    title: "My Briefcase",
    icon: Syncui120,
    width: 690,
    height: 565,
  },
  "control-panel": {
    title: "Control Panel",
    icon: FolderSettings,
    width: 400,
    height: 220,
  },
  "power-management": {
    title: "Power Management",
    icon: Main600,
    width: 740,
    height: 615,
    web: "/responsive/home-automation/load-scheduling-with-home-assistant",
  },
  find: {
    title: "Find Files or Folders",
    icon: FileFind,
    width: 540,
    height: 415,
  },
  shutdown: {
    title: "Shut Down...",
    icon: Computer3,
    width: 365,
    height: 225,
    resizable: false,
  },
} satisfies Record<string, AppInfo>;
export type Program = keyof typeof programs;
export const shortcuts = [
  "about",
  "contact",
  "experience",
  "favorite-songs",
  "projects",
  "web",
  "home-automation",
  "recycle-bin",
  "briefcase",
  "doom",
] as const;
