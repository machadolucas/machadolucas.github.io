export type MeterFrame = {
    seconds: number;
    lcdLitres: number | null;
    ocrLitres: number | null;
    glare?: boolean;
};

export const initialLitres = 48230;
export const meterFrames: readonly MeterFrame[] = [
    { seconds: 10, lcdLitres: 48232, ocrLitres: 48232 },
    { seconds: 20, lcdLitres: null, ocrLitres: null },
    { seconds: 30, lcdLitres: 48233, ocrLitres: 48233 },
    { seconds: 40, lcdLitres: 48235, ocrLitres: 48295, glare: true },
    { seconds: 50, lcdLitres: 48236, ocrLitres: 48236 },
    { seconds: 110, lcdLitres: 48268, ocrLitres: 48268 },
    { seconds: 130, lcdLitres: 48273, ocrLitres: 48273 },
];

export function totalText(litres: number) {
    return (litres / 1000).toFixed(3);
}

export function timestamp(seconds: number) {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
    const remainder = (seconds % 60).toString().padStart(2, "0");
    return `${minutes}:${remainder}`;
}

type Capture = { litres: number; seconds: number };
type Reference = {
    accepted: Capture;
    candidate: Capture | null;
    message: string;
};

const referenceAtStart: Reference = {
    accepted: { litres: initialLitres, seconds: 0 },
    candidate: null,
    message: "No pipeline decision yet.",
};

function rateAllowance(litresPerMinute: number, elapsedSeconds: number) {
    return litresPerMinute * elapsedSeconds / 60 + 1;
}

// Replay only the rules exercised by these forward-moving digital samples.
function referenceCapture(reference: Reference, frame: MeterFrame): Reference {
    if (frame.ocrLitres === null) {
        return { ...reference, message: "Diagnostic screen. Wait for the numeric view." };
    }

    const capture = { litres: frame.ocrLitres, seconds: frame.seconds };
    const elapsed = capture.seconds - reference.accepted.seconds;
    const increase = capture.litres - reference.accepted.litres;
    const immediateLimit = rateAllowance(25, Math.min(elapsed, 75));
    const hardLimit = rateAllowance(40, elapsed);
    if (increase <= immediateLimit) {
        return { accepted: capture, candidate: null, message: "Plausible increase. Published." };
    }
    if (increase > hardLimit) {
        return { ...reference, message: `+${increase} L in ${elapsed} s exceeds the flow limit. Kept the previous total.` };
    }

    const candidate = reference.candidate;
    if (candidate) {
        const gap = capture.seconds - candidate.seconds;
        const change = capture.litres - candidate.litres;
        if (gap >= 15 && gap <= 600 && change >= -1 && Math.abs(change) <= rateAllowance(40, gap)) {
            return { accepted: capture, candidate: null, message: `Independent capture ${gap} s later confirmed the increase. Published.` };
        }
    }

    return { ...reference, candidate: capture, message: `+${increase} L in ${elapsed} s needs an independent confirming capture.` };
}

type LogEntry = { channel: "Port" | "RX" | "Operator" | "Pipeline"; text: string };
export type TerminalState = {
    connected: boolean;
    held: boolean;
    frameIndex: number;
    operatorLitres: number;
    reference: Reference;
    lastDecisionAt: number | null;
    log: LogEntry[];
};
export type TerminalAction = "connect" | "disconnect" | "accept" | "retry" | "hold" | "receive" | "reset";

export function initialTerminal(): TerminalState {
    return {
        connected: false,
        held: false,
        frameIndex: -1,
        operatorLitres: initialLitres,
        reference: referenceAtStart,
        lastDecisionAt: null,
        log: [{ channel: "Port", text: "Ready. Connect to replay the sample capture." }],
    };
}

function append(state: TerminalState, ...entries: LogEntry[]): TerminalState {
    return { ...state, log: [...state.log, ...entries] };
}

function receive(state: TerminalState): TerminalState {
    const frameIndex = state.frameIndex + 1;
    const frame = meterFrames[frameIndex];
    if (!frame) {
        return append({ ...state, connected: false, held: false, frameIndex }, {
            channel: "Port",
            text: `Playback complete. Operator ${totalText(state.operatorLitres)} m³ · Reference ${totalText(state.reference.accepted.litres)} m³.`,
        });
    }

    const reading = frame.ocrLitres === null ? "diagnostic view" : `OCR ${totalText(frame.ocrLitres)} m³`;
    return append({ ...state, held: false, frameIndex }, {
        channel: "RX",
        text: `${timestamp(frame.seconds)} · ${reading}`,
    });
}

function judge(state: TerminalState, frame: MeterFrame, operatorMessage: string) {
    const reference = referenceCapture(state.reference, frame);
    const time = timestamp(frame.seconds);
    return append({ ...state, reference, lastDecisionAt: frame.seconds }, {
        channel: "Operator",
        text: `${time} · ${operatorMessage}`,
    }, {
        channel: "Pipeline",
        text: `${time} · ${reference.message}`,
    });
}

export function terminalReducer(state: TerminalState, action: TerminalAction): TerminalState {
    if (action === "reset") return initialTerminal();
    if (action === "connect") {
        if (state.connected) return state;
        const session = state.frameIndex >= meterFrames.length ? initialTerminal() : state;
        const connected = append({ ...session, connected: true }, { channel: "Port", text: "COM1 replay connected." });
        return connected.frameIndex === -1 ? receive(connected) : connected;
    }
    if (!state.connected) return state;
    if (action === "disconnect") {
        return append({ ...state, connected: false }, { channel: "Port", text: "COM1 replay disconnected." });
    }
    if (state.held) return action === "receive" ? receive(state) : state;

    const frame = meterFrames[state.frameIndex];
    if (!frame) return state;
    switch (action) {
        case "accept":
            if (frame.ocrLitres === null) {
                return append(state, { channel: "Operator", text: `${timestamp(frame.seconds)} · Accept skipped. The diagnostic frame has no total.` });
            }
            return receive(judge({ ...state, operatorLitres: frame.ocrLitres }, frame, `Accepted ${totalText(frame.ocrLitres)} m³.`));
        case "retry":
            return receive(judge(state, frame, "Retried the capture. Total unchanged."));
        case "hold":
            return judge({ ...state, held: true }, frame, "Held the current total and paused the replay.");
        default:
            return state;
    }
}
