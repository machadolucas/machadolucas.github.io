"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { FileText } from "@react95/icons/FileText";
import type { ExplorerFile } from "@/types/explorer";

type Props = {
  items: ExplorerFile[];
  onItemOpen: (item: ExplorerFile) => void;
  emptyMessage?: string;
};

export default function ExplorerWindow({
  items,
  onItemOpen,
  emptyMessage = "This folder is empty.",
}: Props) {
  const [details, setDetails] = useState(false);
  const [selected, setSelected] = useState("");
  const pointer = useRef("");
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent && event.key !== "Tab") return;
      if (menu.current?.open && !menu.current.contains(event.target as Node))
        menu.current.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keyup", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keyup", dismiss);
    };
  }, []);
  const files = useMemo(
    () =>
      [...items].sort(
        (a, b) =>
          (b.date ?? "").localeCompare(a.date ?? "") ||
          a.title.localeCompare(b.title),
      ),
    [items],
  );
  function view(value: boolean) {
    setDetails(value);
    if (menu.current) {
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
  }
  return (
    <div className="explorer">
      <details
        ref={menu}
        className="view-menu"
        onKeyDown={(e) => {
          if (e.key === "Escape") view(details);
        }}
      >
        <summary>
          <u>V</u>iew
        </summary>
        <div>
          <button aria-pressed={!details} onClick={() => view(false)}>
            Icons
          </button>
          <button aria-pressed={details} onClick={() => view(true)}>
            Details
          </button>
        </div>
      </details>
      <div
        className="explorer-files"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelected("");
        }}
      >
        {details && (
          <div className="details-heading">
            <span>Name</span>
            <span>Date</span>
          </div>
        )}
        <div className={details ? "files-details" : "files-icons"}>
          {files.map((item) => (
            <button
              key={item.slug}
              className={
                "projects-explorer-icon" +
                (item.slug === selected ? " is-selected" : "")
              }
              onFocus={() => setSelected(item.slug)}
              onPointerDown={(e) => {
                pointer.current = e.pointerType;
              }}
              onClick={(e) => {
                setSelected(item.slug);
                if (
                  e.detail === 0 ||
                  e.detail === 2 ||
                  pointer.current === "touch" ||
                  pointer.current === "pen"
                )
                  onItemOpen(item);
              }}
            >
              <FileText
                variant={details ? "16x16_4" : "32x32_4"}
                aria-hidden="true"
              />
              <span className="projects-explorer-icon__label">
                {item.title}
              </span>
              {details && <span>{item.date?.slice(0, 10) ?? "—"}</span>}
            </button>
          ))}
        </div>
        {!files.length && <p>{emptyMessage}</p>}
      </div>
      <div className="window-status-bar">{files.length} object(s)</div>
    </div>
  );
}
