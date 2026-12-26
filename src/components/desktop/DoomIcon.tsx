import type { IconComponent } from "./types";

const DoomIcon: IconComponent = ({ width = 32, height = 32 }) => (
  <svg width={width} height={height} viewBox="0 0 32 32" aria-hidden="true">
    <image href="/doom/face.png" x="4" y="1" width="24" height="29" />
  </svg>
);

export default DoomIcon;
