import assert from "node:assert/strict";
import test from "node:test";
import { COLUMNS, HEIGHT, gameReducer, initialGame, randomObstacleRow } from "./line-scroller-model.ts";

function singleStarAt(column) {
    // Choose a one-star row, then the center of this column's sampling interval.
    const draws = [0.25, (column + 0.5) / COLUMNS];
    return randomObstacleRow(() => draws.shift() ?? 0);
}

test("a falling star can occupy every playable column", () => {
    for (let column = 0; column < COLUMNS; column++) {
        const row = singleStarAt(column);
        assert.equal(row.length, COLUMNS);
        assert.equal(row.trim(), "*");
        assert.equal(row.indexOf("*"), column);
    }
});

test("a dense row keeps all its stars even when the same random value repeats", () => {
    let first = true;
    const row = randomObstacleRow(() => {
        if (!first) return 0;
        first = false;
        return 0.99;
    });
    assert.equal(row.length, COLUMNS);
    assert.equal(row.match(/\*/g)?.length, 4);
    assert.equal(randomObstacleRow(() => 0), " ".repeat(COLUMNS));
});

test("one row can have separate obstacles on the left, in the center, and on the right", () => {
    const draws = [0.7, 0, 0.5, 0.999];
    const row = randomObstacleRow(() => draws.shift() ?? 0);
    const columns = [...row.matchAll(/\*/g)].map(star => star.index);
    assert.deepEqual(columns, [0, COLUMNS / 2, COLUMNS - 1]);
});

test("a center-lane star ends an idle run and can be dodged on the final tick", () => {
    let game = gameReducer(initialGame(), { type: "toggle" });
    const tick = { type: "tick", row: singleStarAt(game.player) };
    // The first obstacle enters on tick 3, then falls one row per tick.
    for (let i = 0; i < HEIGHT + 1; i++) game = gameReducer(game, tick);
    assert.equal(game.status, "running");
    assert.equal(game.rows[HEIGHT - 2][game.player], "*");
    assert.equal(gameReducer(game, tick).status, "finished");

    const dodge = gameReducer(game, { type: "move", direction: -1 });
    const safe = gameReducer(dodge, tick);
    assert.equal(safe.status, "running");
    assert.equal(safe.score, game.score + 1);
    assert.equal(gameReducer(safe, { type: "move", direction: 1 }).status, "finished");
});
