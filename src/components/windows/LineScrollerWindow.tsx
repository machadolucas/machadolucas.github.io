"use client";

import { useCallback, useEffect, useId, useReducer, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { Button } from "@react95/core";

type LineScrollerWindowProps = {
    active: boolean;
};

type Game = {
    rows: string[];
    player: number;
    score: number;
    status: "ready" | "running" | "paused" | "finished";
};

type GameAction =
    | { type: "toggle" | "pause" | "restart" }
    | { type: "move"; direction: -1 | 1 }
    | { type: "tick"; row: string };

const COLUMNS = 48;
const HEIGHT = 25;
const EMPTY_ROW = " ".repeat(COLUMNS);

function initialGame(): Game {
    return {
        rows: Array<string>(HEIGHT).fill(EMPTY_ROW),
        player: COLUMNS / 2,
        score: 0,
        status: "ready",
    };
}

function randomObstacleRow() {
    const count = Math.floor(Math.random() * COLUMNS * 0.1);
    const cells = Array<string>(COLUMNS).fill(" ");

    for (let i = 0; i < count; i++) {
        const column = Math.floor(Math.random() * (COLUMNS - i));
        cells[column] = cells[COLUMNS - 1 - i];
        cells[COLUMNS - 1 - i] = "*";
    }

    return cells.join("");
}

function gameReducer(game: Game, action: GameAction): Game {
    switch (action.type) {
        case "toggle":
            if (game.status === "running") return { ...game, status: "paused" };
            if (game.status === "finished") return { ...initialGame(), status: "running" };
            return { ...game, status: "running" };
        case "pause":
            return game.status === "running" ? { ...game, status: "paused" } : game;
        case "restart":
            return { ...initialGame(), status: "running" };
        case "move": {
            if (game.status !== "running") return game;
            const player = Math.max(0, Math.min(COLUMNS - 1, game.player + action.direction));
            const status = game.rows[HEIGHT - 1][player] === "*" ? "finished" : game.status;
            return { ...game, player, status };
        }
        case "tick": {
            if (game.status !== "running") return game;
            // Each obstacle line is preceded by two empty lines.
            const row = game.score % 3 === 2 ? action.row : EMPTY_ROW;
            const rows = [row, ...game.rows.slice(0, -1)];

            if (rows[HEIGHT - 1][game.player] === "*") {
                return { ...game, rows, status: "finished" };
            }

            return { ...game, rows, score: game.score + 1 };
        }
    }
}

const LineScrollerWindow = ({ active }: LineScrollerWindowProps) => {
    const [game, dispatch] = useReducer(gameReducer, undefined, initialGame);
    const [previousActive, setPreviousActive] = useState(active);
    const holdTimer = useRef<number | null>(null);
    const instructionsId = useId();
    const level = Math.floor(game.score / 200) + 1;
    const running = game.status === "running";
    const speed = 100 * 0.75 ** Math.min(level - 1, 9);
    const stopMoving = useCallback(() => {
        if (holdTimer.current !== null) {
            window.clearInterval(holdTimer.current);
            holdTimer.current = null;
        }
    }, []);

    // Desktop activation changes are synchronous with the shell render. Keep manual
    // resume required after minimizing or switching windows.
    if (previousActive !== active) {
        setPreviousActive(active);
        if (!active && running) dispatch({ type: "pause" });
    }

    useEffect(() => {
        if (!active) return;

        const pause = () => {
            stopMoving();
            dispatch({ type: "pause" });
        };
        const handleVisibility = () => {
            if (document.hidden) pause();
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || document.hidden) return;
            if (event.target instanceof HTMLElement &&
                (event.target.isContentEditable || event.target.matches("input, textarea, select"))) return;

            switch (event.key.toLowerCase()) {
                case "arrowleft":
                case "arrowright":
                    if (!running) return;
                    event.preventDefault();
                    dispatch({ type: "move", direction: event.key === "ArrowLeft" ? -1 : 1 });
                    break;
                case "p":
                    event.preventDefault();
                    if (!event.repeat) dispatch({ type: "toggle" });
                    break;
                case "r":
                    event.preventDefault();
                    if (!event.repeat) dispatch({ type: "restart" });
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("blur", pause);
        document.addEventListener("visibilitychange", handleVisibility);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("blur", pause);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, [active, running, stopMoving]);

    useEffect(() => {
        if (!active || !running || document.hidden) return;

        const timer = window.setInterval(() => {
            if (!document.hidden) dispatch({ type: "tick", row: randomObstacleRow() });
        }, speed);

        return () => window.clearInterval(timer);
    }, [active, running, speed]);

    useEffect(() => stopMoving, [active, running, stopMoving]);

    const beginMoving = (event: PointerEvent<HTMLButtonElement>, direction: -1 | 1) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        stopMoving();
        dispatch({ type: "move", direction });
        holdTimer.current = window.setInterval(() => dispatch({ type: "move", direction }), 75);
    };

    const moveWithoutPointer = (event: MouseEvent<HTMLButtonElement>, direction: -1 | 1) => {
        if (event.detail === 0) dispatch({ type: "move", direction });
    };

    const playLabel = { ready: "Play", running: "Pause", paused: "Resume", finished: "Play again" }[game.status];
    const gameMessage = {
        ready: "Ready to play",
        running: "Playing",
        paused: "Paused",
        finished: `Game over. Final score: ${game.score}.`,
    }[game.status];
    const bottomRow = game.rows[HEIGHT - 1];

    return (
        <section aria-label="Line Scroller game" aria-describedby={instructionsId} className="mx-auto flex w-full max-w-[34rem] flex-col gap-3 p-3">
            <div className="flex items-center justify-between gap-3 font-mono text-sm font-bold">
                <span>Score {game.score}</span>
                <span>Level {level}</span>
            </div>

            <div className="@container overflow-hidden bg-[#101c16] px-2 py-2 text-[#a3f7ae] shadow-[inset_1px_1px_0_#111,inset_-1px_-1px_0_#eee]" aria-hidden="true">
                <pre className="mx-auto w-fit border-x-2 border-[#498c59] px-1 font-mono text-[3.1cqw] leading-[0.86]">
                    {game.rows.slice(0, -1).join("\n") + "\n"}
                    {bottomRow.slice(0, game.player)}
                    <span className={game.status === "finished" ? "text-[#ffab96]" : "text-white"}>
                        {game.status === "finished" ? "X" : "A"}
                    </span>
                    {bottomRow.slice(game.player + 1)}
                </pre>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                    <Button disabled={!active} onClick={() => dispatch({ type: "toggle" })} aria-keyshortcuts="P" className="min-h-11">
                        {playLabel}
                    </Button>
                    <Button disabled={!active} onClick={() => dispatch({ type: "restart" })} aria-keyshortcuts="R" className="min-h-11">
                        Restart
                    </Button>
                </div>
                <div className="flex gap-2">
                    {([-1, 1] as const).map((direction) => (
                        <Button
                            key={direction}
                            disabled={!active || !running}
                            aria-label={direction === -1 ? "Move left" : "Move right"}
                            aria-keyshortcuts={direction === -1 ? "ArrowLeft" : "ArrowRight"}
                            className="min-h-11 min-w-11 touch-none"
                            onPointerDown={(event: PointerEvent<HTMLButtonElement>) => beginMoving(event, direction)}
                            onPointerUp={stopMoving}
                            onPointerCancel={stopMoving}
                            onLostPointerCapture={stopMoving}
                            onClick={(event: MouseEvent<HTMLButtonElement>) => moveWithoutPointer(event, direction)}
                        >
                            {direction === -1 ? "←" : "→"}
                        </Button>
                    ))}
                </div>
            </div>

            <p role="status" className="min-h-5 text-sm font-bold">{gameMessage}</p>
            <p id={instructionsId} className="text-sm">
                Dodge the falling stars with ← and → or the on-screen arrows. P plays or pauses. R restarts.
            </p>
        </section>
    );
};

export default LineScrollerWindow;
