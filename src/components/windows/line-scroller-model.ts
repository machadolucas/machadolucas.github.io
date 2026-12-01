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

export const COLUMNS = 48;
export const HEIGHT = 25;
const EMPTY_ROW = " ".repeat(COLUMNS);

export function initialGame(): Game {
    return {
        rows: Array<string>(HEIGHT).fill(EMPTY_ROW),
        player: COLUMNS / 2,
        score: 0,
        status: "ready",
    };
}

export function randomObstacleRow(random = Math.random) {
    const count = Math.floor(random() * COLUMNS * 0.1);
    const cells = Array<string>(COLUMNS).fill(" ");
    const availableColumns = Array.from({ length: COLUMNS }, (_, column) => column);
    for (let placed = 0; placed < count; placed++) {
        const index = Math.floor(random() * availableColumns.length);
        const [column] = availableColumns.splice(index, 1);
        cells[column] = "*";
    }

    return cells.join("");
}

export function gameReducer(game: Game, action: GameAction): Game {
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
