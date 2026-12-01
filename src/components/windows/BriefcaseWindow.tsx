"use client";

import { useEffect, useState } from "react";
import { Button } from "@react95/core/Button";
import { Checkbox } from "@react95/core/Checkbox";
import {
  briefcaseFolders,
  briefcasePapers,
  buildBriefcase,
  floppyCapacity,
  floppyClusterSize,
  floppyDataCapacity,
  type BriefcaseSelection,
} from "./briefcaseDocument";
import styles from "./BriefcaseWindow.module.css";

const initialSelection: BriefcaseSelection = {
  resume: true,
  pictures: true,
  articles: new Set(["projects-diagnosys"]),
  papers: new Set(),
};
const formatBytes = new Intl.NumberFormat("en-US");
const filename = "lucas-machado-briefcase.html";

type Preparation = {
  selection: BriefcaseSelection;
  attempt: number;
  result: Awaited<ReturnType<typeof buildBriefcase>> | null;
};

export default function BriefcaseWindow() {
  const [selection, setSelection] = useState(initialSelection);
  const [preparation, setPreparation] = useState<Preparation>();
  const [attempt, setAttempt] = useState(0);
  const [lastDownload, setLastDownload] = useState<Blob>();
  const hasDocuments = selection.resume || selection.articles.size > 0;

  useEffect(() => {
    if (!hasDocuments) return;
    const controller = new AbortController();
    void buildBriefcase(selection, controller.signal).then(
      (result) => {
        if (!controller.signal.aborted) setPreparation({ selection, attempt, result });
      },
      () => {
        if (!controller.signal.aborted) setPreparation({ selection, attempt, result: null });
      },
    );
    return () => controller.abort();
  }, [selection, hasDocuments, attempt]);

  const current = preparation?.selection === selection && preparation.attempt === attempt
    ? preparation
    : undefined;
  const blob = current?.result?.blob;
  const bytes = blob?.size;
  const diskBytes = bytes == null ? null : Math.ceil(bytes / floppyClusterSize) * floppyClusterSize;
  const missing = current?.result?.missing ?? 0;
  const remaining = diskBytes == null ? null : floppyDataCapacity - diskBytes;
  const overCapacity = remaining != null && remaining < 0;

  function updateCheckbox(field: "resume" | "pictures", checked: boolean) {
    setSelection((currentSelection) => ({ ...currentSelection, [field]: checked }));
  }

  function updateFiles(field: "articles" | "papers", ids: string[], checked: boolean) {
    setSelection((currentSelection) => {
      const files = new Set(currentSelection[field]);
      for (const id of ids) {
        if (checked) files.add(id);
        else files.delete(id);
      }
      return { ...currentSelection, [field]: files };
    });
  }

  function copyToDisk() {
    if (!blob || overCapacity) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    // Give mobile browsers time to finish queuing the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setLastDownload(blob);
  }

  return (
    <div className={styles.briefcase}>
      <p className={styles.intro}>Choose what to take with you. The copy opens in a browser without internet.</p>
      <div className={styles.workspace}>
        <section className={styles.documents} aria-label="Documents to copy">
          <Checkbox className={styles.choice} label="Résumé and career history" checked={selection.resume} onChange={(event) => updateCheckbox("resume", event.currentTarget.checked)} />
          {briefcaseFolders.map(({ name, articles }, index) => {
            const selectedCount = articles.filter(({ id }) => selection.articles.has(id)).length;
            const allSelected = selectedCount === articles.length;
            return (
              <details key={name} open={index === 0 || undefined} className={styles.folder}>
                <summary>{name} <span>{selectedCount} of {articles.length} selected</span></summary>
                <div className={styles.folderContents}>
                  <Button
                    type="button"
                    onClick={() => updateFiles("articles", articles.map(({ id }) => id), !allSelected)}
                  >
                    {allSelected ? "Clear selection" : "Select all"}
                  </Button>
                  <div className={styles.fileList} role="group" aria-label={`${name} write-ups`}>
                    {articles.map(({ id, item }) => (
                      <Checkbox key={id} className={styles.choice} label={item.title} checked={selection.articles.has(id)} onChange={(event) => updateFiles("articles", [id], event.currentTarget.checked)} />
                    ))}
                  </div>
                </div>
              </details>
            );
          })}
        </section>
        <section className={styles.disk} aria-label="Floppy disk capacity">
          <fieldset>
            <legend>Copy options</legend>
            <Checkbox className={styles.choice} label="Include pictures" checked={selection.pictures} onChange={(event) => updateCheckbox("pictures", event.currentTarget.checked)} />
            {selection.resume && briefcasePapers.length > 0 && (
              <details className={styles.attachments}>
                <summary>Publication PDFs</summary>
                {briefcasePapers.map(({ path, title }) => (
                  <Checkbox key={path} className={styles.choice} label={title} checked={selection.papers.has(path)} onChange={(event) => updateFiles("papers", [path], event.currentTarget.checked)} />
                ))}
              </details>
            )}
          </fieldset>
          <div className={styles.storage}>
            <div className={styles.driveLabel}>3½-inch floppy (A:)</div>
            <meter aria-label="Floppy disk space used" value={Math.min(diskBytes ?? 0, floppyDataCapacity)} max={floppyDataCapacity} data-overflow={overCapacity} />
            <dl className={styles.figures}>
              <dt>Download size</dt><dd>{bytes == null ? "—" : `${formatBytes.format(bytes)} bytes`}</dd>
              <dt>Disk space used</dt><dd>{diskBytes == null ? "—" : `${formatBytes.format(diskBytes)} bytes`}</dd>
              <dt>Usable disk space</dt><dd>{formatBytes.format(floppyDataCapacity)} bytes</dd>
            </dl>
            <p className={styles.diskNote}>{formatBytes.format(floppyCapacity)} bytes before FAT12 overhead.</p>
          </div>
        </section>
      </div>
      <div className={styles.footer}>
        <div className={styles.status} role="status" aria-atomic="true">
          {!hasDocuments ? "Select the résumé or a write-up to copy."
            : !current ? "Preparing your offline copy…"
            : remaining == null ? "The copy could not be prepared. Try again."
            : remaining < 0 ? `${formatBytes.format(-remaining)} bytes over capacity. Remove files or pictures to fit the disk.`
            : lastDownload === blob ? "Download started. Open the HTML file from your downloads."
            : `${formatBytes.format(remaining)} bytes free.`}
          {missing > 0 && (
            <p>{missing === 1 ? "One file could not be loaded" : `${missing} files could not be loaded`}. The copy links to the originals online.</p>
          )}
        </div>
        {current && (!blob || missing > 0) && (
          <Button type="button" onClick={() => setAttempt((previous) => previous + 1)}>Retry</Button>
        )}
        <Button type="button" onClick={copyToDisk} disabled={!blob || overCapacity}>Copy to A:</Button>
      </div>
    </div>
  );
}
