import { useRef } from "react";
import type { MouseEvent } from "react";
import type { IconComponent } from "./types";

type Props = {
  label: string;
  icon: IconComponent;
  href?: string;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
};

export default function DesktopIcon({
  label,
  icon: Icon,
  href,
  selected,
  onSelect,
  onOpen,
}: Props) {
  const pointer = useRef("");
  const content = (
    <>
      <Icon variant="32x32_4" aria-hidden="true" />
      <span>{label}</span>
    </>
  );
  const common = {
    className: "desktop-icon" + (selected ? " selected" : ""),
    onFocus: onSelect,
    onPointerDown: (event: React.PointerEvent) => {
      pointer.current = event.pointerType;
    },
  };
  if (href)
    return (
      <a {...common} href={href}>
        {content}
      </a>
    );
  function click(event: MouseEvent) {
    onSelect();
    if (
      event.detail === 0 ||
      event.detail === 2 ||
      pointer.current === "touch" ||
      pointer.current === "pen"
    )
      onOpen();
  }
  return (
    <button type="button" {...common} onClick={click}>
      {content}
    </button>
  );
}
