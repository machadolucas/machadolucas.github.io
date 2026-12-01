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

function verdicts(state) {
    return state.log.filter(({ channel }) => channel === "Pipeline").map(({ text }) => text);
}

test("receiving a frame reveals no reference verdict until the operator decides", () => {
    const connected = actions("connect");
    assert.equal(connected.frameIndex, 0);
    assert.equal(connected.operatorLitres, initialLitres);
    assert.equal(connected.reference.accepted.litres, initialLitres);
    assert.equal(connected.lastDecisionAt, null);
    assert.deepEqual(verdicts(connected), []);
    const accepted = terminalReducer(connected, "accept");
    assert.equal(accepted.frameIndex, 1);
    assert.equal(accepted.operatorLitres, 48232);
    assert.equal(accepted.reference.accepted.litres, 48232);
    assert.equal(accepted.lastDecisionAt, 10);
    assert.deepEqual(accepted.log.slice(-3).map(({ channel }) => channel), ["Operator", "Pipeline", "RX"]);
    assert.deepEqual(verdicts(accepted), ["00:10 · Plausible increase. Published."]);
});

test("the diagnostic frame has no total, and Retry requests the next capture", () => {
    const diagnostic = actions("connect", "accept");
    assert.equal(diagnostic.reference.accepted.litres, 48232);
    const invalidAccept = terminalReducer(diagnostic, "accept");
    assert.equal(invalidAccept.frameIndex, 1);
    assert.match(invalidAccept.log.at(-1).text, /no total/);
    assert.deepEqual(verdicts(invalidAccept), verdicts(diagnostic));
    const afterRetry = terminalReducer(invalidAccept, "retry");
    assert.equal(afterRetry.frameIndex, 2);
    assert.equal(afterRetry.operatorLitres, 48232);
    assert.equal(afterRetry.reference.accepted.litres, 48232);
    assert.equal(afterRetry.lastDecisionAt, 20);
    assert.match(verdicts(afterRetry).at(-1), /^00:20 · Diagnostic screen/);
});

test("Hold judges exactly once across a disconnect until the operator explicitly receives", () => {
    const held = actions("connect", "hold");
    const heldVerdicts = verdicts(held);
    assert.equal(held.frameIndex, 0);
    assert.equal(held.reference.accepted.litres, 48232);
    assert.equal(heldVerdicts.length, 1);
    assert.equal(terminalReducer(held, "accept"), held);
    assert.equal(terminalReducer(held, "retry"), held);
    assert.equal(terminalReducer(held, "hold"), held);
    const offline = terminalReducer(held, "disconnect");
    assert.equal(terminalReducer(offline, "receive"), offline);
    const reconnected = terminalReducer(offline, "connect");
    assert.equal(reconnected.held, true);
    const resumed = terminalReducer(reconnected, "receive");
    assert.equal(resumed.frameIndex, 1);
    assert.equal(resumed.held, false);
    assert.equal(resumed.operatorLitres, initialLitres);
    assert.equal(resumed.lastDecisionAt, 10);
    assert.deepEqual(verdicts(offline), heldVerdicts);
    assert.deepEqual(verdicts(reconnected), heldVerdicts);
    assert.deepEqual(verdicts(resumed), heldVerdicts);
});

test("an operator can accept the misread and correct the total using the clear recapture", () => {
    const spike = actions("connect", "accept", "retry", "accept");
    assert.equal(spike.frameIndex, 3);
    assert.equal(spike.reference.accepted.litres, 48233);
    assert.equal(spike.lastDecisionAt, 30);
    assert.doesNotMatch(spike.reference.message, /exceeds the flow limit/);
    const corrupted = terminalReducer(spike, "accept");
    assert.equal(corrupted.operatorLitres, 48295);
    assert.equal(corrupted.reference.accepted.litres, 48233);
    assert.equal(corrupted.lastDecisionAt, 40);
    assert.match(verdicts(corrupted).at(-1), /^00:40 · \+62 L in 10 s exceeds the flow limit/);
    const corrected = terminalReducer(corrupted, "accept");
    assert.equal(corrected.operatorLitres, 48236);
    assert.equal(corrected.reference.accepted.litres, 48236);
});

test("the genuine high-flow candidate publishes only after a corroborating capture", () => {
    const candidate = actions("connect", "accept", "retry", "accept", "retry", "accept");
    assert.equal(candidate.frameIndex, 5);
    assert.equal(candidate.reference.accepted.litres, 48236);
    assert.equal(candidate.reference.candidate, null);
    const afterRetry = terminalReducer(candidate, "retry");
    assert.equal(afterRetry.operatorLitres, 48236);
    assert.equal(afterRetry.reference.candidate.litres, 48268);
    assert.equal(afterRetry.reference.accepted.litres, 48236);
    assert.match(verdicts(afterRetry).at(-1), /^01:50 · \+32 L in 60 s needs an independent confirming capture/);
    const complete = terminalReducer(afterRetry, "accept");
    assert.equal(complete.frameIndex, meterFrames.length);
    assert.equal(complete.connected, false);
    assert.equal(complete.operatorLitres, 48273);
    assert.equal(complete.reference.accepted.litres, 48273);
    const completedVerdicts = verdicts(complete);
    assert.equal(completedVerdicts.length, meterFrames.length);
    assert.match(completedVerdicts.at(-1), /^02:10 · Independent capture 20 s later confirmed/);
    assert.match(complete.log.at(-1).text, /Operator 48\.273 m³ · Reference 48\.273 m³/);
    assert.deepEqual(terminalReducer(complete, "connect"), actions("connect"));
    assert.deepEqual(terminalReducer(complete, "reset"), initialTerminal());
});
