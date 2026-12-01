import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { TitleBar } from "@react95/core/TitleBar";
import { Shdocvw257 } from "@react95/icons/Shdocvw257";
import type { AppInfo } from "./types";

type Rect = { x: number; y: number; width: number; height: number };
export type WorkArea = { width: number; height: number };
type Props = {
  info: AppInfo;
  id: string;
  area: WorkArea;
  cascade: number;
  layer: number;
  active: boolean;
  minimized: boolean;
  children: ReactNode;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
};

function fit(rect: Rect, area: WorkArea): Rect {
  const width = Math.min(rect.width, area.width);
  const height = Math.min(rect.height, area.height);
  return {
    width,
    height,
    x: Math.max(0, Math.min(rect.x, area.width - width)),
    y: Math.max(0, Math.min(rect.y, area.height - height)),
  };
}

export default function DesktopWindow({
  info,
  id,
  area,
  cascade,
  layer,
  active,
  minimized,
  children,
  onFocus,
  onMinimize,
  onClose,
}: Props) {
  const [normal, setNormal] = useState<Rect>(() => ({
    x: area.width < 600 ? 0 : 96 + cascade * 24,
    y: area.width < 600 ? 0 : 48 + cascade * 24,
    width: info.width,
    height: info.height,
  }));
  const [maximized, setMaximized] = useState(false);
  const frame = useRef<HTMLElement>(null);
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    start: Rect;
    resize: boolean;
  } | null>(null);
  const bounds = maximized ? { x: 0, y: 0, ...area } : fit(normal, area);
  const Icon = info.icon;
  useEffect(() => {
    if (active && !frame.current?.contains(document.activeElement))
      frame.current?.focus({ preventScroll: true });
  }, [active]);
  function begin(event: PointerEvent<HTMLElement>, resize: boolean) {
    if (
      maximized ||
      event.button !== 0 ||
      (!resize && (event.target as Element).closest("button,a"))
    )
      return;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      start: bounds,
      resize,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y;
    const start = drag.start;
    if (drag.resize) {
      setNormal({
        ...start,
        width: Math.min(area.width - start.x, Math.max(240, start.width + dx)),
        height: Math.min(
          area.height - start.y,
          Math.max(140, start.height + dy),
        ),
      });
    } else {
      setNormal(fit({ ...start, x: start.x + dx, y: start.y + dy }, area));
    }
  }
  const pointerHandlers = {
    onPointerMove: move,
    onLostPointerCapture: () => {
      gesture.current = null;
    },
  };
  return (
    <section
      ref={frame}
      role="dialog"
      aria-label={info.title}
      tabIndex={-1}
      hidden={minimized}
      className="desktop-window"
      data-window={id}
      data-active={active}
      data-maximized={maximized}
      onFocusCapture={onFocus}
      onPointerDownCapture={onFocus}
      style={{
        left: `clamp(0px, calc(100% - ${bounds.width}px), ${bounds.x}px)`,
        top: `clamp(0px, calc(100% - ${bounds.height}px), ${bounds.y}px)`,
        width: bounds.width,
        height: bounds.height,
        zIndex: layer,
      }}
    >
      <TitleBar
        active={active}
        title={info.title}
        icon={
          <Icon variant="32x32_4" width={16} height={16} aria-hidden="true" />
        }
        className="desktop-titlebar"
        onPointerDown={(event) => begin(event, false)}
        {...pointerHandlers}
        onDoubleClick={(event) => {
          if (
            info.resizable !== false &&
            !(event.target as Element).closest("button,a")
          )
            setMaximized(!maximized);
        }}
      >
        <TitleBar.OptionsBox>
          {info.web && (
            <a
              className="title-link"
              aria-label="Open web portfolio view"
              title="Open web portfolio view"
              href={info.web}
            >
              <Shdocvw257 variant="16x16_4" />
            </a>
          )}
          <TitleBar.Minimize aria-label="Minimize" onClick={onMinimize} />
          {info.resizable !== false &&
            (maximized ? (
              <TitleBar.Restore
                aria-label="Restore"
                onClick={() => setMaximized(false)}
              />
            ) : (
              <TitleBar.Maximize
                aria-label="Maximize"
                onClick={() => setMaximized(true)}
              />
            ))}
          <TitleBar.Close aria-label="Close" onClick={onClose} />
        </TitleBar.OptionsBox>
      </TitleBar>
      <div className="@container desktop-window-body">{children}</div>
      {info.resizable !== false && !maximized && (
        <div
          aria-hidden="true"
          className="window-grip"
          onPointerDown={(event) => begin(event, true)}
          {...pointerHandlers}
        />
      )}
    </section>
  );
}
