"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
    deadlineSlot,
    quarterHourPrices,
    schedulerResult,
    schedulerSlots,
    simulateHeating,
    slotsPerHour,
    tank,
} from "./power-management-model";
import styles from "./power-management.module.css";

const quarterLabels = [":00", ":15", ":30", ":45"];
const dayHours = Array.from({ length: quarterHourPrices.length / slotsPerHour }, (_, hour) => hour);
const deadlineHours = dayHours.slice(0, tank.deadlineHour);
const priceCeiling = Math.max(...quarterHourPrices);
const schedulerSlotSet = new Set(schedulerSlots);
const keyboardOffsets: Partial<Record<string, number>> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -slotsPerHour,
    ArrowDown: slotsPerHour,
};

function slotTime(slot: number) {
    const hour = String(Math.floor(slot / slotsPerHour)).padStart(2, "0");
    return hour + quarterLabels[slot % slotsPerHour];
}

function priceText(cents: number) {
    return cents.toFixed(1);
}

function costText(cents: number) {
    return `${cents.toFixed(2)} c`;
}

export default function PowerManagementWindow() {
    const [history, setHistory] = useState<number[][]>([[]]);
    const [showScheduler, setShowScheduler] = useState(false);
    const slotButtons = useRef<(HTMLButtonElement | null)[]>([]);
    const resultId = useId();
    const instructionsId = useId();
    const selection = history[history.length - 1];
    const selected = new Set(selection);
    const result = simulateHeating(selection);
    const extraCost = result.costCents - schedulerResult.costCents;
    const comparison = result.ready
        ? extraCost < 0.00001
            ? "You matched the lowest cost."
            : `The scheduler saves ${costText(extraCost)}.`
        : "Bring your tank to the target to compare costs.";

    function toggleSlot(slot: number) {
        setHistory((previous) => {
            const current = previous[previous.length - 1];
            const changed = current.includes(slot)
                ? current.filter((entry) => entry !== slot)
                : [...current, slot];
            return [...previous, changed];
        });
    }

    function reset() {
        setHistory([[]]);
        setShowScheduler(false);
    }

    function moveSlotFocus(event: KeyboardEvent<HTMLButtonElement>, slot: number) {
        const offset = keyboardOffsets[event.key];
        if (offset === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
        const target = slotButtons.current[slot + offset];
        if (target) {
            event.preventDefault();
            target.focus();
        }
    }

    return (
        <section className={styles.challenge} aria-label="Hot water scheduling challenge">
            <header className={styles.heading}>
                <h2>Have hot water ready by 07:00</h2>
                <p>Reach {tank.targetC} °C and keep your electricity cost low.</p>
            </header>

            <section className={styles.day} aria-label="Illustrative day prices">
                <div className={styles.dayHeading}>
                    <h3>Illustrative Finnish winter day</h3>
                    <span>c/kWh</span>
                </div>
                <div className={styles.chart} aria-hidden="true">
                    {quarterHourPrices.map((price, slot) => (
                        <span
                            key={slot}
                            style={{ height: `${100 * price / priceCeiling}%` }}
                            data-before-deadline={slot < deadlineSlot}
                            data-selected={selected.has(slot)}
                        />
                    ))}
                </div>
                <div className={styles.axis} aria-hidden="true">
                    {[0, 7, 12, 18, 24].map((hour) => (
                        <span key={hour} style={{ left: `${100 * hour / dayHours.length}%` }}>
                            {slotTime(hour * slotsPerHour)}
                        </span>
                    ))}
                </div>
                <details className={styles.details}>
                    <summary>See all 96 prices</summary>
                    <table className={styles.prices}>
                        <caption>Illustrative quarter-hour prices (c/kWh), Finnish local time</caption>
                        <thead>
                            <tr>
                                <th scope="col">Hour</th>
                                {quarterLabels.map((label) => <th scope="col" key={label}>{label}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {dayHours.map((hour) => (
                                <tr key={hour}>
                                    <th scope="row">{slotTime(hour * slotsPerHour)}</th>
                                    {quarterLabels.map((label, quarter) => (
                                        <td key={label}>{priceText(quarterHourPrices[hour * slotsPerHour + quarter])}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </details>
            </section>

            <div className={styles.planLayout}>
                <section className={styles.planner} aria-label="Your heating plan">
                    <p id={instructionsId}>Select 15-minute heating blocks before 07:00. Select again to remove a block. Arrow keys move between blocks.</p>
                    <table className={styles.schedule} aria-label="Heating blocks and their electricity price" aria-describedby={instructionsId}>
                        <thead>
                            <tr>
                                <th scope="col">Hour</th>
                                {quarterLabels.map((label) => <th scope="col" key={label}>{label}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {deadlineHours.map((hour) => (
                                <tr key={hour}>
                                    <th scope="row">{slotTime(hour * slotsPerHour)}</th>
                                    {quarterLabels.map((label, quarter) => {
                                        const slot = hour * slotsPerHour + quarter;
                                        const price = priceText(quarterHourPrices[slot]);
                                        const isSchedulerSlot = showScheduler && schedulerSlotSet.has(slot);
                                        return (
                                            <td key={label}>
                                                <button
                                                    type="button"
                                                    className={styles.slot}
                                                    ref={(element) => { slotButtons.current[slot] = element; }}
                                                    aria-pressed={selected.has(slot)}
                                                    aria-label={`${slotTime(slot)} to ${slotTime(slot + 1)}, ${price} cents per kilowatt-hour${isSchedulerSlot ? ", in scheduler plan" : ""}`}
                                                    onClick={() => toggleSlot(slot)}
                                                    onKeyDown={(event) => moveSlotFocus(event, slot)}
                                                >
                                                    {price}
                                                    {isSchedulerSlot && <span className={styles.schedulerMark} aria-hidden="true">S</span>}
                                                </button>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>

                <div className={styles.readout}>
                    <div className={styles.result} role="status" aria-atomic="true">
                        <p className={styles.resultStatus} data-ready={result.ready}>
                            {result.ready ? "Ready by 07:00" : "Below the target at 07:00"}
                        </p>
                        <dl>
                            <div><dt>Tank at 07:00</dt><dd>{result.temperatureC.toFixed(1)} °C</dd></div>
                            <div><dt>Energy</dt><dd>{result.energyKwh.toFixed(2)} kWh</dd></div>
                            <div><dt>Spot cost</dt><dd>{costText(result.costCents)}</dd></div>
                        </dl>
                    </div>

                    <div className={styles.actions}>
                        <button
                            type="button"
                            aria-expanded={showScheduler}
                            aria-controls={resultId}
                            onClick={() => setShowScheduler((shown) => !shown)}
                        >
                            {showScheduler ? "Hide scheduler" : "Compare with scheduler"}
                        </button>
                        <button
                            type="button"
                            disabled={history.length < 2}
                            onClick={() => setHistory((previous) => previous.slice(0, -1))}
                        >
                            Undo
                        </button>
                        <button type="button" disabled={history.length === 1 && !showScheduler} onClick={reset}>Reset</button>
                    </div>

                    <section id={resultId} className={styles.comparison} hidden={!showScheduler} aria-label="Scheduler comparison" aria-live="polite">
                        <h3>Cheapest successful plan</h3>
                        <p>The simulated scheduler uses the same prices and tank model. Its blocks are marked <strong>S</strong> in the grid.</p>
                        <p>
                            {schedulerSlots.length} blocks, {schedulerResult.temperatureC.toFixed(1)} °C at 07:00, {costText(schedulerResult.costCents)}.
                            {" "}{comparison}
                        </p>
                    </section>
                </div>
            </div>

            <details className={styles.details}>
                <summary>Tank and pricing assumptions</summary>
                <p>
                    The model starts with {tank.liters} L at {tank.initialC} °C in a {tank.roomC} °C room.
                    The tank loses {(tank.lossFraction * 100).toFixed(2)}% of its heat above room temperature every 15 minutes.
                    The {tank.powerKw} kW heater uses up to 0.75 kWh per block and cuts out at {tank.thermostatC} °C.
                    No water is drawn before 07:00. Spot costs exclude taxes and network fees.
                </p>
            </details>
            <p className={styles.source}>
                This simulation uses example prices and a simplified tank.{" "}
                <Link
                    href="/responsive/home-automation/load-scheduling-with-home-assistant"
                    target="_blank"
                    rel="noreferrer"
                >
                    Read about the real Home Assistant integration
                </Link>.
            </p>
        </section>
    );
}
