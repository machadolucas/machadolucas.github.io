---
title: "Parmair ventilation in Home Assistant"
summary: "A Home Assistant custom integration for Parmair MAC heat-recovery ventilation over Modbus TCP — a real fan entity, an animated airflow card, and cooking detection that boosts the unit before anyone opens a window."
date: 2026-07-19
tags:
  - Home Assistant
  - Ventilation
  - Modbus
  - Python
fileName: "Parmair Ventilation.md"
---

## **Talking Modbus to my ventilation unit**

Every Finnish house has one appliance that never switches off: the heat-recovery ventilation unit. Mine is a **Parmair REXO 120 MAC** with a Multi24 controller, and it speaks Modbus TCP, which is the good news. The bad news is everything after that.

My first integration was the usual one: Home Assistant's built-in `modbus:` YAML, hand-copied register definitions, a template fan pretending to have speeds, and automations writing raw numbers into raw addresses. It did what I told it, and it meant that changing the boost behaviour required remembering what register 1185 was for.

The controller has opinions, too. The on-wire address is the spec register number plus 1000, the unit id is 0, and it's slow enough that hammering it makes it stop answering. Best of all, its TCP stack misbehaves with two Modbus clients connected at once — responses leak between connections, so you get a perfectly plausible temperature that answers a different question.

### **A proper integration instead**

So I wrote one. `ha-parmair` is a custom integration with a UI config flow: give it a host and a port, and it probes the unit, validates the v1.87 register map, and **refuses** hardware it doesn't recognise rather than cheerfully creating seventy-five garbage entities. It then detects what's actually fitted — CO₂ sensor, wet-room humidity sensor, water or electric post-heater — because absent sensors read `-1` over Modbus, and I'd rather they didn't exist than exist and lie.

What comes out is a real **`fan`** entity (speeds 1–5, presets Home / Away / Boost / Fireplace), two **`climate`** entities for the supply and summer-extract setpoints, and switches, numbers and selects for the settings I actually touch — boost duration, CO₂ and humidity limits, defrost tuning, filter interval. Filter changes, alarms and lost connections surface as HA **Repairs**. Underneath, transactions are serialised, paced 0.3 s apart, retried with reconnects and bulk-read every 10 s — every accommodation the Multi24 demands, in one place.

### **The card**

The integration also serves its own Lovelace card: dependency-free vanilla JS, auto-registered, no resource setup. A chromeless split panel with live chips for fan power, humidity and CO₂, status chips for summer mode and defrosting, a −/+ speed stepper, and Boost/Fireplace buttons with a countdown and draining progress bar.

```yaml
type: custom:parmair-card
title: Ventilation
show_airflow: true
compact: false
```

The fun bit is the airflow panel: an animated SVG cross-flow diagram of Fresh→Supply and Extract→Waste crossing through the exchanger core, where each channel's blue↔amber gradient follows the *measured* temperatures — so it flips itself around between winter and summer — and the dash animation speed tracks the current fan speed. Turning the unit off needs a second tap on a red "Turn off?" pill, because muscle memory is a real hazard.

### **Cooking detection**

This is the newest piece, and the one I'm most pleased with. CO₂-triggered boost is fine for people breathing and completely blind to a pan of frying onions. So point the integration at a couple of fast-updating kitchen air-quality sensors — an ESPHome SEN55 works beautifully — and it learns each sensor's baseline and noise level online, persisted across restarts, scoring every sample as a deviation from baseline and fusing them: one strong spike triggers alone, two moderate ones together. The baseline freezes while cooking is detected, so a long roast can't quietly become the new normal.

You get a `binary_sensor.*_cooking_detected` and a graphable "Cooking score" sensor, plus an optional automation that raises the unit's Boost preset while cooking and restores Home or Away afterwards. It never steals a boost it didn't start: a manual or CO₂ boost is left alone, and a manual boost-off is respected. Sensitivity (1–10), off delay and minimum boost time are the three knobs.

*Updated 1 December 2026*

One thing living with the detector taught me was that a slow rise in background particles can look like cooking. v0.7.0 added a fast-rise check before starting a detection and raised the minimum noise estimate for particulate sensors. When I replayed a week of recorded kitchen data, false starts in the empty kitchen fell from 44 to 22 and their total duration fell by 65%. The detector still picked up every recorded cooking event in that week. [Detection change and regression tests](https://github.com/machadolucas/ha-parmair/commit/94361d41b6ef6e5ed757da892a82b8de1d046cf1)

The independent integration is MIT-licensed and installs through HACS as a custom repository. [Source code and setup](https://github.com/machadolucas/ha-parmair)
