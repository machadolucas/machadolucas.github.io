import assert from "node:assert/strict";
import test from "node:test";
import {
    deadlineSlot,
    quarterHourPrices,
    schedulerResult,
    schedulerSlots,
    simulateHeating,
    tank,
} from "./power-management-model.ts";

test("the day contains 96 positive prices but heating stops at the deadline", () => {
    assert.equal(quarterHourPrices.length, 96);
    assert(quarterHourPrices.every((price) => price > 0));
    const idle = simulateHeating([]);
    assert.equal(idle.energyKwh, 0);
    assert.equal(idle.costCents, 0);
    assert(idle.temperatureC < tank.initialC && idle.temperatureC > tank.roomC);
    assert.deepEqual(simulateHeating([deadlineSlot, 90]), idle);
});

test("a full quarter-hour consumes 0.75 kWh and prices that energy by its slot", () => {
    const result = simulateHeating([0, 0]);
    assert.equal(result.energyKwh, 0.75);
    assert.equal(result.costCents, 0.75 * quarterHourPrices[0]);
    assert(result.temperatureC > tank.initialC);
    assert(simulateHeating([deadlineSlot - 1]).temperatureC > result.temperatureC);
});

test("even the latest six quarters fall short, and even the earliest seven succeed", () => {
    const lastSix = Array.from({ length: 6 }, (_, index) => deadlineSlot - 6 + index);
    const firstSeven = Array.from({ length: 7 }, (_, index) => index);
    assert.equal(simulateHeating(lastSix).ready, false);
    assert.equal(simulateHeating(firstSeven).ready, true);
    assert.equal(simulateHeating(firstSeven).energyKwh, 5.25);
});

test("the cheapest seven full blocks reach the target at the lowest possible cost", () => {
    const sortedPrices = quarterHourPrices.slice(0, deadlineSlot).sort((a, b) => a - b);
    const lowerBound = sortedPrices.slice(0, 7).reduce((total, price) => total + price * 0.75, 0);
    assert.deepEqual(schedulerSlots, [6, 8, 9, 10, 11, 12, 13]);
    assert.equal(schedulerResult.ready, true);
    assert.equal(schedulerResult.energyKwh, 5.25);
    assert(Math.abs(schedulerResult.costCents - lowerBound) < 1e-10);
    assert(Math.abs(schedulerResult.temperatureC - 57.22) < 0.01);
    const lastSeven = Array.from({ length: 7 }, (_, index) => deadlineSlot - 7 + index);
    assert(simulateHeating(lastSeven).costCents > schedulerResult.costCents);
});

test("the thermostat cuts out before a fully scheduled night can overheat the tank", () => {
    const slots = Array.from({ length: deadlineSlot }, (_, index) => index);
    const eightFull = simulateHeating(slots.slice(0, 8));
    assert.equal(eightFull.energyKwh, 6);
    const result = simulateHeating(slots);
    assert.equal(result.temperatureC, tank.thermostatC);
    assert(result.energyKwh < slots.length * 0.75);
    assert(result.costCents > schedulerResult.costCents);
});
