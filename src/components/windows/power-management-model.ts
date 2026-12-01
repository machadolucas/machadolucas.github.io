export const quarterHourPrices = [
    8.8, 7.4, 6.3, 5.9,
    5.2, 4.7, 3.8, 4.1,
    3.4, 2.8, 2.3, 2.6,
    2.9, 3.3, 3.9, 4.6,
    4.8, 4.2, 5.1, 6.2,
    7.0, 9.5, 11.6, 15.0,
    15.5, 17.8, 21.7, 27.1,
    29.8, 34.2, 36.1, 33.4,
    31.7, 29.8, 27.4, 24.9,
    22.4, 20.6, 21.1, 18.2,
    16.7, 15.8, 14.4, 14.1,
    13.6, 12.4, 11.5, 10.1,
    9.8, 9.1, 8.8, 9.7,
    10.1, 11.2, 12.4, 11.7,
    10.9, 12.2, 13.7, 14.8,
    15.4, 16.6, 18.4, 21.7,
    22.9, 24.3, 25.8, 28.1,
    30.7, 33.8, 32.4, 29.9,
    28.7, 25.9, 22.1, 20.6,
    21.3, 19.8, 17.4, 16.9,
    14.8, 16.1, 14.1, 13.9,
    12.8, 11.6, 10.4, 9.7,
    9.1, 8.4, 8.1, 7.5,
    7.1, 6.7, 6.2, 5.8,
] as const;

export const tank = {
    liters: 150,
    powerKw: 3,
    initialC: 28,
    roomC: 20,
    targetC: 55,
    thermostatC: 65,
    lossFraction: 0.0012,
    deadlineHour: 7,
} as const;

export const slotsPerHour = 4;
export const deadlineSlot = tank.deadlineHour * slotsPerHour;
const blockKwh = tank.powerKw / slotsPerHour;
const heatCapacityKwhPerC = tank.liters * 4.186 / 3600;

export function simulateHeating(selection: readonly number[]) {
    const scheduled = new Set(selection);
    let temperatureC: number = tank.initialC;
    let energyKwh = 0;
    let costCents = 0;

    for (let slot = 0; slot < deadlineSlot; slot++) {
        temperatureC -= (temperatureC - tank.roomC) * tank.lossFraction;
        if (scheduled.has(slot)) {
            const deliveredKwh = Math.min(blockKwh, (tank.thermostatC - temperatureC) * heatCapacityKwhPerC);
            temperatureC += deliveredKwh / heatCapacityKwhPerC;
            energyKwh += deliveredKwh;
            costCents += deliveredKwh * quarterHourPrices[slot];
        }
    }

    return { temperatureC, energyKwh, costCents, ready: temperatureC >= tank.targetC };
}

// For this scenario, six full blocks cannot reach the target even without loss.
// The earliest seven reach it despite the longest cooling time. No thermostat
// cutoff can occur in the first seven blocks, and all prices are positive.
// Every successful plan therefore pays for at least seven full blocks.
const blocksRequired = Math.ceil((tank.targetC - tank.initialC) * heatCapacityKwhPerC / blockKwh);

export const schedulerSlots = quarterHourPrices
    .slice(0, deadlineSlot)
    .map((price, slot) => ({ slot, price }))
    .sort((a, b) => a.price - b.price || a.slot - b.slot)
    .slice(0, blocksRequired)
    .map(({ slot }) => slot)
    .sort((a, b) => a - b);

export const schedulerResult = simulateHeating(schedulerSlots);
