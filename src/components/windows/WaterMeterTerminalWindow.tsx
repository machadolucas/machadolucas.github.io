"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef } from "react";
import {
    initialTerminal,
    meterFrames,
    terminalReducer,
    timestamp,
    totalText,
} from "./water-meter-terminal-model";
import type { MeterFrame } from "./water-meter-terminal-model";
import styles from "./water-meter-terminal.module.css";

const segments = [
    "4,1 19,1 22,4 19,7 4,7 1,4",
    "20,8 23,5 26,8 26,21 23,24 20,21",
    "20,30 23,27 26,30 26,43 23,46 20,43",
    "4,44 19,44 22,47 19,50 4,50 1,47",
    "0,30 3,27 6,30 6,43 3,46 0,43",
    "0,8 3,5 6,8 6,21 3,24 0,21",
    "4,22 19,22 22,25 19,28 4,28 1,25",
];
const digits = [
    [0, 1, 2, 3, 4, 5],
    [1, 2],
    [0, 1, 6, 4, 3],
    [0, 1, 6, 2, 3],
    [5, 6, 1, 2],
    [0, 5, 6, 2, 3],
    [0, 5, 6, 4, 2, 3],
    [0, 1, 2],
    [0, 1, 2, 3, 4, 5, 6],
    [0, 1, 2, 3, 5, 6],
];

function MeterImage({ frame }: { frame: MeterFrame | undefined }) {
    const diagnostic = frame?.lcdLitres === null;
    const total = frame?.lcdLitres == null ? "" : totalText(frame.lcdLitres).padStart(7, "0");
    const reading = total.replace(".", "").split("");
    const description = !frame
        ? "Awaiting a meter capture."
        : frame.lcdLitres === null
            ? "LCD shows diagnostic code 042."
            : `LCD shows ${totalText(frame.lcdLitres)} m³.${frame.glare ? " A reflection crosses one digit." : ""}`;

    return (
        <figure className={styles.capture}>
            <svg className={styles.captureImage} viewBox="0 0 320 136" aria-hidden="true">
                <rect width="320" height="136" fill="#222825" />
                <path d="M5 8h310v120H5z" fill="#6c7068" stroke="#969c91" strokeWidth="2" />
                <circle cx="18" cy="21" r="4" fill="#3c4239" />
                <circle cx="301" cy="116" r="4" fill="#3c4239" />
                <rect x="27" y="23" width="264" height="92" rx="3" fill="#39433a" />
                <rect x="34" y="29" width="250" height="78" fill="#a5b68d" stroke="#313d31" />
                <path d="M37 33h244 M37 104h244" stroke="#bdc9a7" />
                {frame && !diagnostic ? (
                    <>
                        {reading.map((character, position) => (
                            <g key={position} transform={`translate(${48 + position * 34 + (position >= 3 ? 9 : 0)} 41)`}>
                                {segments.map((points, index) => (
                                    <polygon key={index} points={points} fill={digits[Number(character)].includes(index) ? "#213026" : "#95a681"} />
                                ))}
                            </g>
                        ))}
                        <circle cx="147" cy="88" r="3" fill="#213026" />
                        <text x="255" y="52" fill="#213026" fontSize="12" fontFamily="monospace">m³</text>
                        {frame.glare && <path d="M196 34h13l-17 68h-14z" fill="#f3f5d7" opacity=".53" />}
                    </>
                ) : (
                    <text
                        x="159"
                        y="76"
                        textAnchor="middle"
                        fill="#26362a"
                        fontSize="23"
                        letterSpacing="2"
                        fontFamily="monospace"
                    >
                        {diagnostic ? "DIAG 042" : "NO SIGNAL"}
                    </text>
                )}
            </svg>
            <figcaption>{description}</figcaption>
        </figure>
    );
}

export default function WaterMeterTerminalWindow() {
    const [state, dispatch] = useReducer(terminalReducer, undefined, initialTerminal);
    const terminalLog = useRef<HTMLDivElement>(null);
    const completed = state.frameIndex >= meterFrames.length;
    const frame = meterFrames[Math.min(state.frameIndex, meterFrames.length - 1)];
    const canDecide = state.connected && !state.held;
    const difference = state.operatorLitres - state.reference.accepted.litres;

    useEffect(() => {
        const log = terminalLog.current;
        if (log) log.scrollTop = log.scrollHeight;
    }, [state.log.length]);

    return (
        <section className={styles.terminal} aria-label="Water meter serial replay">
            <div className={styles.toolbar}>
                <button type="button" onClick={() => dispatch(state.connected ? "disconnect" : "connect")}>
                    {completed ? "Replay" : state.connected ? "Disconnect" : "Connect"}
                </button>
                <button type="button" disabled={state.frameIndex < 0} onClick={() => dispatch("reset")}>Reset</button>
                <span>Simulated COM1 replay</span>
            </div>

            <p className={styles.instructions}>
                Accept publishes the OCR total. Retry captures again. Hold pauses the replay.
            </p>

            <div className={styles.workspace}>
                <section className={styles.monitor} aria-label="Meter frame and controls">
                    <h2>Meter frame</h2>
                    <MeterImage frame={frame} />
                    <p className={styles.ocr} aria-live="polite">
                        {frame?.ocrLitres != null ? `OCR reading ${totalText(frame.ocrLitres)} m³`
                            : frame ? "OCR found no total." : "Connect to receive a frame."}
                    </p>
                    <div className={styles.actions}>
                        <button type="button" onClick={() => dispatch("accept")} disabled={!canDecide}>Accept</button>
                        <button type="button" onClick={() => dispatch("retry")} disabled={!canDecide}>Retry</button>
                        <button type="button" onClick={() => dispatch(state.held ? "receive" : "hold")} disabled={!state.connected}>
                            {state.held ? "Receive frame" : "Hold"}
                        </button>
                    </div>
                </section>

                <section className={styles.registers} aria-label="Recorded totals">
                    <h2>Recorded totals</h2>
                    <div className={styles.readout} aria-live="polite" aria-atomic="true">
                        <dl>
                            <div><dt>Operator</dt><dd>{totalText(state.operatorLitres)} m³</dd></div>
                            <div><dt>Reference pipeline</dt><dd>{totalText(state.reference.accepted.litres)} m³</dd></div>
                        </dl>
                        <p className={styles.difference} data-diverged={difference !== 0}>
                            {difference === 0 ? "Totals match."
                                : `Operator is ${Math.abs(difference)} L ${difference > 0 ? "above" : "below"} the reference.`}
                        </p>
                    </div>
                    <p className={styles.reference}>
                        {state.lastDecisionAt !== null && (
                            <>
                                <strong>Last pipeline decision · {timestamp(state.lastDecisionAt)}</strong><br />
                            </>
                        )}
                        {state.reference.message}
                    </p>
                </section>
            </div>

            <div className={styles.log} ref={terminalLog} role="log" tabIndex={0} aria-label="Serial capture log">
                <ol>
                    {state.log.map((entry, index) => (
                        <li key={index}>
                            <b data-channel={entry.channel}>{entry.channel}</b>{" "}{entry.text}
                        </li>
                    ))}
                </ol>
            </div>

            <p className={styles.sources}>
                Simulated frames and OCR. The reference follows the public digital gate.{" "}
                <Link href="/responsive/home-automation/water-meter-ocr" target="_blank" rel="noreferrer" prefetch={false}>Water Meter OCR case study</Link>
                {" · "}
                <a href="https://github.com/machadolucas/watermeter_ocr/blob/f647cc7e4e086ff8063d6e6822f15052e786a07e/watermeter.py#L998-L1121" target="_blank" rel="noreferrer">
                    Public ReadingGate source
                </a>
            </p>

            <footer className={styles.status} aria-live="polite">
                <span>{completed ? "Playback complete" : state.connected ? state.held ? "Paused by operator" : "COM1 connected" : "COM1 disconnected"}</span>
                <span>{frame ? `Frame ${Math.min(state.frameIndex + 1, meterFrames.length)} of ${meterFrames.length} · ${timestamp(frame.seconds)}` : "No frame"}</span>
            </footer>
        </section>
    );
}
