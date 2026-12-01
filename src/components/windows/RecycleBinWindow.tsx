"use client";

import { useState } from "react";
import { Excel257 } from "@react95/icons/Excel257";
import { FileText } from "@react95/icons/FileText";
import { FileSettings } from "@react95/icons/FileSettings";
import { getProjectBySlug } from "@/data/projects";
import { getHomeAutomationBySlug } from "@/data/homeAutomation";
import type { Article } from "../desktop/types";
import styles from "./recycle-bin.module.css";

const files = [
  {
    name: "Heating is free.xls",
    icon: Excel257,
    collection: "home-automation",
    slug: "live-heating-costs",
    project: "Live Heating Costs",
    title: "The bargain heat pump was switched off",
    assumption:
      "Divide modeled heat output by measured electrical power to estimate efficiency. A small floor on the denominator keeps the calculation running when the pump idles.",
    evidence:
      "The dashboard quoted about 0.24 cents per kWh of heat one evening. The pump was off. Dividing by the tiny power floor made its efficiency look extraordinary.",
    replacement:
      "Use the temperature-based efficiency curve while the pump is idle. Give measured efficiency weight only for the part of the sampling window when it actually heated.",
  },
  {
    name: "Trust the cached copy.txt",
    icon: FileText,
    collection: "projects",
    slug: "nas-drop",
    project: "NAS Drop",
    title: "The Mac verified the bytes it remembered",
    assumption:
      "A successful Finder copy, a matching file size and a read from the destination all looked like good evidence that a video had reached the NAS intact.",
    evidence:
      "On the same Mac, Wi-Fi and SMB session, all six Finder copies contained damaged ranges. All six copies made with cp -R matched. Reading the share from another machine exposed corruption the first check had missed.",
    replacement:
      "Copy to a temporary path, bypass the local cache when reading it back, and compare SHA-256 digests before moving the verified file into place.",
  },
  {
    name: "Accept every reading.ini",
    icon: FileSettings,
    collection: "home-automation",
    slug: "water-meter-ocr",
    project: "Water Meter OCR",
    title: "One bad digit can outlive the camera frame",
    assumption:
      "A digital meter already prints the total. Read the digits from each camera frame and keep the latest increasing number.",
    evidence:
      "The LCD also cycles through diagnostic screens. A single high OCR reading can put the running total ahead of the actual meter, and glare can obscure the flow line.",
    replacement:
      "Retry until the numeric view appears, check suspicious jumps against more readings, and flag stale data when the camera stops producing a trustworthy total.",
  },
] as const;

export default function RecycleBinWindow({
  onOpen,
}: {
  onOpen: (article: Article) => void;
}) {
  const [selected, setSelected] = useState(0);
  const file = files[selected];
  const article =
    file.collection === "projects"
      ? getProjectBySlug(file.slug)
      : getHomeAutomationBySlug(file.slug);

  return (
    <div className={styles.bin}>
      <div className={styles.files} role="group" aria-label="Discarded ideas">
        <div className={styles.columns} aria-hidden="true">
          <span>Name</span>
          <span>Original project</span>
        </div>
        {files.map((entry, index) => (
          <button
            key={entry.name}
            type="button"
            className={styles.row}
            aria-pressed={selected === index}
            aria-controls="discarded-idea"
            onClick={() => setSelected(index)}
          >
            <span>
              <entry.icon variant="16x16_4" aria-hidden="true" />
              {entry.name}
            </span>
            <span>{entry.project}</span>
          </button>
        ))}
      </div>
      <article
        id="discarded-idea"
        className={styles.preview}
        aria-label={file.name}
      >
        <header>
          <file.icon variant="32x32_4" aria-hidden="true" />
          <h2>{file.title}</h2>
        </header>
        <dl>
          <dt>The assumption</dt>
          <dd>{file.assumption}</dd>
          <dt>What broke it</dt>
          <dd>{file.evidence}</dd>
          <dt>What shipped</dt>
          <dd>{file.replacement}</dd>
        </dl>
        {article && (
          <button
            className="win-button"
            onClick={() =>
              onOpen({ collection: file.collection, item: article })
            }
          >
            Open {file.project}
          </button>
        )}
      </article>
      <div className="window-status-bar">{files.length} discarded ideas</div>
    </div>
  );
}
