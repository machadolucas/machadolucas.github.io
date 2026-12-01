import type { ComponentType, SVGProps } from "react";
import type { ExplorerFile } from "@/types/explorer";

export type IconComponent = ComponentType<
  SVGProps<SVGSVGElement> & { variant?: "32x32_4" }
>;
export type AppInfo = {
  title: string;
  icon: IconComponent;
  width: number;
  height: number;
  resizable?: boolean;
  web?: string;
};
export type Article = {
  collection: "projects" | "home-automation";
  item: ExplorerFile;
};
