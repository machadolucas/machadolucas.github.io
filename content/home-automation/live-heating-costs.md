---
title: "Live Heating Costs"
summary: "A Home Assistant integration that ranks wood, resistive electric and heat pumps by the cost of the heat they actually deliver — born from a dashboard card that claimed heating was nearly free while the pump was switched off."
date: 2026-07-09
tags:
  - Home Assistant
  - Energy
  - Heat pump
  - Python
fileName: "Live Heating Costs.md"
---

## **The card that told me heating was free**

I have a dashboard card whose only job is to answer one question: which of my heat sources is cheapest right now? One evening it announced that my air-source heat pump was delivering heat at about **0.24 c/kWh** — cheaper than doing nothing at all. The pump wasn't running.

The bug is the sort you write on purpose. A heat pump's delivered-heat cost is the buy price divided by its COP, and the tempting way to get a live COP is `instant_cop = modeled_capacity / max(power, floor)`. Fine while the pump works. The moment it idles, power collapses towards zero, the `max()` floor becomes the denominator, and COP gets pinned around 20–22. Divide the spot price by 22 and heating looks free. So I stopped patching the card and wrote the thing properly.

### **Honest numbers, or none at all**

COP now always comes from a COP(T) curve — manufacturer or measured — and a *measured* COP is blended in only in proportion to how much of the sampling window the pump was actually heating. Idle means pure modeled COP; flat out means pure measured.

The same rule runs through everything. An electric source's cost is buy price ÷ COP, and if either side is unknown the cost is **unknown** — never quietly treated as COP = 1. A pump too cold to run, a dead price sensor, a missing outdoor temperature: each gets an explicit `unavailable_reason` rather than a plausible-looking number. Forecast slots beyond the weather horizon are skipped, not extrapolated.

### **Ranking, and who covers what**

Everything is compared on one axis: the cost of the heat it actually delivers, in c/kWh. Three source types cover my house — fixed-cost fuel (wood stove, fuel sauna), electric with a fixed COP (resistive), and heat pumps modeled by COP(T)/capacity(T) curves. They rank cheapest first, then current demand is filled cheapest-first across whatever can dispatch it — merit order, with a demand-weighted blended cost for the mix.

Demand needs a number for how leaky the house is. It starts at a seed (140 W/°C) and learns: each night at 00:05 the day's delivered kWh per degree-hour folds into a quality-gated EWMA, clamped so one strange day can't run away with the model. First setup replays 60 days of recorder history so it doesn't start cold, and a rolling mean-absolute-error says how much to trust it yet.

### **Tomorrow, and a curve with a pedigree**

Each electric source also gets a 24–48 h cost forecast: day-ahead prices in 15-minute slots (Nord Pool or ENTSO-e, format auto-detected) crossed with hourly forecast temperatures through the same curves, cheapest source marked per slot.

The curves matter more than I expected. The bundled Mitsubishi MSZ-FD25VA preset comes from **VTT**, the Finnish state research institute, measuring that exact unit in real operation *including defrost* (report VTT-S-09606-08). It's deliberately non-monotone — it dips above +10 °C, where the unit cycles at mild-weather part load. A tidy datasheet curve would have smoothed that away. The MSZ-RW35VG preset uses Eurovent's EN 14825 declared points, or paste your own `temp:value` pairs.

### **The wood the model can't see**

A wood stove has no energy counter, so to the learner a burn night looks like a night the house barely needed heating. Hence a `log_wood` service, in kWh or in fuel units converted through the source's energy density and efficiency (birch defaults: 1700 kWh/m³ stacked, 1000 kWh/m³ loose):

```yaml
service: live_heating_costs.log_wood
data:
  units: 0.05 # m³ of stacked wood
```

It can also detect activity itself: *duration* mode integrates output while a switch is on, *event* mode credits a fixed amount per firing, which suits a sauna heated in discrete sessions. Fuel price is an editable `number` per source.

### **It doesn't touch a thing**

It's **advisory only** — never a `climate` or `switch` call. It tells me what's cheapest; my automations decide what to do about it. A bundled dependency-free Lovelace card shows the ranking, the allocation bar and the excluded sources with their reasons, plus an SVG forecast timeline that hatches estimated slots so I can't mistake them for real prices. Runtime state lives in a `Store`, so it rides along in HA backups.

Built in a day around a pure-Python engine with no Home Assistant imports and 300-odd tests behind it. Early development, installed as a HACS custom repository, and open source here: **[github.com/machadolucas/live-heating-costs](https://github.com/machadolucas/live-heating-costs)**.
