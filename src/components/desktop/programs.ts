import { Computer3 } from "@react95/icons/Computer3";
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
  display: {
    title: "Display Properties",
    icon: Desk100,
    width: 365,
    height: 342,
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
] as const;
