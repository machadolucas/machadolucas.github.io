import assert from "node:assert/strict";
import test from "node:test";
import {
    initialLitres,
    initialTerminal,
    meterFrames,
    terminalReducer,
} from "./water-meter-terminal-model.ts";

function actions(...steps) {
    return steps.reduce(terminalReducer, initialTerminal());
}

test("the first normal frame publishes in the reference and can be accepted by the operator", () => {
    const connected = actions("connect");
    assert.equal(connected.frameIndex, 0);
    assert.equal(connected.operatorLitres, initialLitres);
    assert.equal(connected.reference.accepted.litres, 48232);
    const accepted = terminalReducer(connected, "accept");
    assert.equal(accepted.frameIndex, 1);
    assert.equal(accepted.operatorLitres, 48232);
});

test("the diagnostic frame has no total, and Retry requests the next capture", () => {
    const diagnostic = actions("connect", "accept");
    assert.equal(diagnostic.reference.accepted.litres, 48232);
    const invalidAccept = terminalReducer(diagnostic, "accept");
    assert.equal(invalidAccept.frameIndex, 1);
    assert.match(invalidAccept.log.at(-1).text, /no total/);
    const afterRetry = terminalReducer(invalidAccept, "retry");
    assert.equal(afterRetry.frameIndex, 2);
    assert.equal(afterRetry.operatorLitres, 48232);
    assert.equal(afterRetry.reference.accepted.litres, 48233);
});

test("Hold pauses the frame across a disconnect until the operator explicitly receives", () => {
    const held = actions("connect", "hold");
    assert.equal(terminalReducer(held, "accept"), held);
    assert.equal(terminalReducer(held, "retry"), held);
    const offline = terminalReducer(held, "disconnect");
    assert.equal(terminalReducer(offline, "receive"), offline);
    const reconnected = terminalReducer(offline, "connect");
    assert.equal(reconnected.held, true);
    const resumed = terminalReducer(reconnected, "receive");
    assert.equal(resumed.frameIndex, 1);
    assert.equal(resumed.held, false);
    assert.equal(resumed.operatorLitres, initialLitres);
});

test("an operator can accept the misread and correct the total using the clear recapture", () => {
    const spike = actions("connect", "accept", "retry", "accept");
    assert.equal(spike.frameIndex, 3);
    assert.equal(spike.reference.accepted.litres, 48233);
    assert.match(spike.reference.message, /exceeds the flow limit/);
    const corrupted = terminalReducer(spike, "accept");
    assert.equal(corrupted.operatorLitres, 48295);
    assert.equal(corrupted.reference.accepted.litres, 48236);
    const corrected = terminalReducer(corrupted, "accept");
    assert.equal(corrected.operatorLitres, 48236);
    assert.equal(corrected.reference.accepted.litres, 48236);
});

test("the genuine high-flow candidate publishes only after a corroborating capture", () => {
    const candidate = actions("connect", "accept", "retry", "accept", "retry", "accept");
    assert.equal(candidate.frameIndex, 5);
    assert.equal(candidate.reference.accepted.litres, 48236);
    assert.equal(candidate.reference.candidate.litres, 48268);
    const confirmed = terminalReducer(candidate, "retry");
    assert.equal(confirmed.operatorLitres, 48236);
    assert.equal(confirmed.reference.accepted.litres, 48273);
    assert.match(confirmed.reference.message, /20 s later confirmed/);
    const complete = terminalReducer(confirmed, "accept");
    assert.equal(complete.frameIndex, meterFrames.length);
    assert.equal(complete.connected, false);
    assert.deepEqual(terminalReducer(complete, "connect"), initialTerminalAfterConnect());
    assert.deepEqual(terminalReducer(complete, "reset"), initialTerminal());
});

function initialTerminalAfterConnect() {
    return terminalReducer(initialTerminal(), "connect");
}
