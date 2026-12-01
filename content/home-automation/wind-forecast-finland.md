---
title: "Wind Forecast Finland"
summary: "A Home Assistant integration that publishes Finland's wind-power generation forecast from Fingrid and the FMI in one canonical MW schema — with a cache that never goes empty and staleness you can actually see."
date: 2026-07-09
tags:
  - Home Assistant
  - Energy
  - Finland
  - Wind power
fileName: "Wind Forecast Finland.md"
---

## **Finland's wind forecast, in megawatts, without the sharp edges**

In Finland, wind is what makes electricity cheap. I'm billed at the **Nord Pool** spot price, and the relationship is blunt: a windy night is a cheap night, and a cheap night is when my load scheduler runs the hot-water tank, the floor heating and the dishwasher. So the national wind-power generation forecast is the input that decides when my house does its work.

Two places publish it for free: **Fingrid**, the Finnish TSO, as open-data dataset 245 in 15-minute buckets (free API key from [data.fingrid.fi](https://data.fingrid.fi)), and the **Finnish Meteorological Institute**, hourly, on a public CDN feed with no key at all. Both are just JSON over HTTP, so for a long time I read them with hand-rolled REST and template sensors. That worked — in the way such things work.

### **The three sharp edges**

**REST sensors have no cache.** A network blip or a restart at the wrong moment leaves the sensor empty until the next successful poll — precisely when a scheduler consuming the forecast most needs a number to plan around. So every source here persists its last-good snapshot to an HA `Store` and reloads it at startup; a failed fetch serves the cache rather than emptying the entity. That never-go-empty contract is the whole reason this is an integration and not three lines of YAML.

**No staleness visibility.** A quietly failing REST sensor looks exactly like a healthy one. Each source publishes a diagnostic `stale` binary sensor, deliberately decoupled from the main sensor's availability — it reports *health*, so it stays available and says `on` even with zero cached data, because "no data" is the failure it exists to surface. A repair issue is the step up in severity: raised only after 3× the stale threshold and at least one recorded failure, so a single missed poll doesn't page me but a genuinely dead key or endpoint does.

**Inconsistent units and shapes.** Fingrid publishes MW; FMI publishes GW and expects you to remember the ×1000. Both are normalised into one canonical `forecast` attribute — MW, tz-aware ISO 8601 half-open buckets — built in one place and contract-tested, so a consumer written against one source works unchanged against any of them:

```jsonc
{
  "forecast": [
    {"start": "2026-07-09T12:00:00+00:00", "end": "2026-07-09T12:15:00+00:00", "value": 900.0}
  ],
  "unit": "MW",
  "source": "fingrid",
  "stale": false
}
```

### **What you actually get**

A singleton hub — only one Finland per HA instance — with a subentry each for Fingrid, FMI, and an optional **Combined** view that takes one source as primary and fills true gaps from the other. Per source: a main sensor whose state is the current hour in MW (`device_class: power`, so proper long-term statistics) and a "next 24 h" sensor holding the average plus min/max and their times as attributes on one entity rather than four. The bulky `forecast` list stays out of the recorder.

The README also ships a **Plotly Graph Card** replacing the two-shape card this was built to retire — both traces read the same attribute through one identical filter function. No GW×1000 conversion, no per-source shape differences, just the entity swapped per trace.

And the consumer that started all this: my [ha-load-need-predictor](https://github.com/machadolucas/ha-load-need-predictor) reads the schema natively from v0.7.0, using wind plus temperature to estimate day-after-tomorrow prices — the days Nord Pool hasn't published yet.

Released as v1.0.0 in one sitting, with zero Python dependencies and pure parsers tested standalone behind a 90% coverage gate. It's beta, MIT, and installs as a HACS custom repository: **[github.com/machadolucas/ha-wind-forecast-fi](https://github.com/machadolucas/ha-wind-forecast-fi)**.
