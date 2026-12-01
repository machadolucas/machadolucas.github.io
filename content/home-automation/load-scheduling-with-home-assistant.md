---
title: "Scheduling flexible loads with Home Assistant"
summary: "Two custom integrations I built to run the hot-water heater, floor heating and dishwasher when electricity is cheapest — one decides when, the other how much, and now estimates what's left in the tank."
date: 2026-07-27
tags:
  - Home Assistant
  - Energy
  - Nord Pool
  - Solar
  - Python
fileName: "Load scheduling with Home Assistant.md"
---

## **Running the house when electricity is cheapest**

I live in Finland, where electricity is billed at the **Nord Pool** spot price — and increasingly in 15-minute slots rather than by the hour. On a windy night a kilowatt-hour can cost a fraction of what it does during the morning peak. Meanwhile, a surprising amount of what runs in my house doesn't actually care *when* it runs: the hot-water tank just has to be hot before the first shower, the electric floor heating has to reach temperature by morning, the dishwasher has to be finished by breakfast. They care about the deadline, not the clock.

So the idea writes itself — shift those loads into the cheap hours. Doing it *well*, though, turned out to be fiddly.

My first attempts were the usual pile of YAML and Jinja automations: find the cheapest hours, switch things on, switch them off. It worked until it didn't. Cheap windows that cross midnight, loads that can be paused and resumed versus ones that need an uninterrupted block, a price that updates four times an hour, daylight-saving days with 23 or 25 hours, and eventually solar on top — every special case meant another fragile template. I got tired of debugging Jinja near midnight.

So I stopped patching automations and split the problem into two clean questions, each as its own Home Assistant integration: **how much** does a load need to run today, and **when** should that run happen?

Try planning one night yourself in [Power Management](/?app=power-management). The desktop challenge uses an illustrative winter price curve and a simulated tank with a 07:00 deadline.

### **Load Scheduler — deciding _when_**

[ha-load-scheduler](https://github.com/machadolucas/ha-load-scheduler) is the part that owns the calendar. You point it at a price-forecast sensor (the buy price, and optionally a sell price and a solar-production forecast), then describe each load:

- a **mode** — *non-sequential* picks the N cheapest slots and suits anything that can pause and resume, like a water heater or floor heating; *sequential* reserves one or more uninterrupted blocks for loads that can't be chopped up, like a dishwasher cycle;
- a **target** — either a runtime in minutes or an amount of energy in kWh;
- a **window and deadline** — "done by 07:00", say;
- and **failsafes** for when the price or forecast goes missing.

It then exposes a tidy set of entities per load — a binary sensor for whether it's running, a sensor with the upcoming schedule, a writable target `number`, an enable switch, and a boost button — plus one shared **calendar** entity, which is my favourite part: I can see the next few days of runs laid out like appointments.

Solar changed the question more than I expected. With panels producing, "is it cheap" becomes "is using this kilowatt-hour worth more than selling it", so every slot is valued at its *effective* cost — the buy price when importing, the foregone sell price when running on my own excess. Diverting live surplus is the harder half. My first version watched the accumulated net energy for the current metering interval and engaged a load once it was clearly exporting, which is one step too late: with 15-minute net metering, by the time the export is visible part of the interval is already spent, and a load too big for the remaining surplus quietly leaked a small import almost every time. It now decides from the **predicted end-of-interval net**, and engages a load only if that load's own projected draw for the rest of the interval still leaves the interval closing in export. Priority still sets the order — engage the highest first, shed the lowest first — with deliberately asymmetric dwell: slow to engage, quick to shed. A smaller fix in the same corner pleased me more than it should: an idle diverted load is now left *powered* instead of switched off, because it draws nothing either way, the surplus still flows elsewhere, and the relay had been flickering for nothing.

Two design choices I appreciate every day. First, the scheduling engine is plain, testable Python with no Home Assistant dependency, so it has a real test suite behind it instead of living and dying inside automation traces. Second, it's deliberately polite about control: it only ever switches a load **on** for a good reason (cheap price, solar, or a safety floor) and only switches **off** the runs it started itself. That "coexist" behaviour means my normal thermostats and manual switches keep working — the scheduler doesn't fight them. It also gets daylight-saving right, which sounds boring until the one night a year it isn't.

### **Load Need Predictor — deciding _how much_**

The scheduler needs a target, and for most loads that's easy — floor heating and the dishwasher get fixed numbers. The hot-water tank is the awkward one: how many minutes of reheating does it actually need *today*? Heat too little and someone gets a cold shower; heat too much and I've paid to warm water nobody used.

I spent a while staring at a few months of data expecting temperature and season to matter. They barely do. The thing that actually moves daily hot-water demand is **how many people are home using water** — and that's mostly random from one day to the next. So instead of a clever model, [ha-load-need-predictor](https://github.com/machadolucas/ha-load-need-predictor) goes deliberately simple: a baseline energy estimate, scaled by occupancy (residents plus guests, weighted by how long they're around), converted into minutes using the heater's rated power, then clamped to a sensible range so it never asks for nothing or for the entire night.

The nice part is that it corrects itself. Every evening it reads how much energy the heater actually delivered, nudges a calibration factor, and after a couple of weeks it refits its own baseline parameters from my real numbers rather than my initial guesses. It surfaces all of this as sensors — predicted runtime and energy, last delivered, prediction error, a rolling mean-absolute-error, and how many days it has learned from — so I can watch it get less wrong over time.

What that loop couldn't see is that the scheduler is *allowed to skip*. Deferring an expensive day to a cheaper one is the right call, but the deferred runtime used to evaporate, because the next day's target was sized for the next day's occupancy alone. So the predictor now watches the actual relay the scheduler drives, measures how long the load really ran from the switch's on-time, and carries any shortfall forward as a backlog — bounded at twice the daily maximum, so a long outage can't become one absurd overnight run, and worked off across the following days. Anything that heats the tank counts against it, a manual boost included. The same change made the learning stricter: the calibration gain now only updates on **clean** days, with no backlog in play and the load having run roughly the full ask — otherwise a price-driven skip teaches the model that the house needs less hot water, which is precisely the wrong lesson. The `predicted_runtime` sensor reports the pushed *target* now, today's need plus backlog, with a `breakdown` attribute splitting the two.

### **Measuring the tank instead of predicting it**

The predictor's founding premise is that daily hot-water demand isn't predictable, so the model hedges. The way out of hedging is to stop predicting demand and measure the tank instead. I have no sensor inside the tank — but I do have a cumulative delivered-energy counter on the heater, a whole-house cold-water meter, and a detector that says whether the element is actually drawing power. That turns out to be enough.

`sensor.<load>_tank_charge` runs a minute-by-minute energy balance and reports a state of charge from 0 to 100 %. Energy **in** is the delivered-energy counter's deltas — cumulative matters, since restarts and downtime then lose nothing. Energy **out** comes from the water meter, which doesn't know which taps are hot: household liters first pass through a hot-flow attribution cap (around 8 L/min sustained, because hot water only leaves through taps and showers — a garden hose beyond the cap is attributed cold), and what survives is multiplied by a **learned hot fraction**. Add a **learned standing loss** in watts for the tank quietly cooling, and the balance closes.

Two learned parameters need something to learn against, and the anchor is my favourite trick in either repo: when the contactor is commanded **on** but the heating-active detector reads *idle*, nothing explains that except the tank's own thermostat having tripped. The tank is full. Snap to 100 %. Between two consecutive anchors the balance must close exactly, and that constraint self-calibrates the hot fraction (on big-draw cycles) and the standing loss (on quiet ones). Until the first anchor it honestly admits `calibrated: false`. The inverse holds too, which I only bothered enforcing after seeing an implausible 100 % mid-reheat: while the element is genuinely heating the tank is provably below setpoint, so the deficit is floored at about a kilowatt-hour and only a real thermostat trip can read full.

Once calibrated, the "how much" story inverts. The **measured** deficit replaces the bookkeeping backlog as the source of truth for what the tank needs — no ledger to keep, and it self-heals through manual boosts, early thermostat trips and skipped days alike. Below a threshold (20 % by default) an optional low-charge boost re-predicts and pushes a bigger target immediately, with hysteresis and a six-hour rate limit, so the scheduler can plan more heating *before* anyone discovers the problem in the shower. The attributes I actually read, though, are the friendly ones: `liters_40c` and `showers_left`.

### **Guessing the day after tomorrow**

Nord Pool only publishes prices through tomorrow, so the predictor fits a small regression to *estimate* the day after: daily price against wind and temperature, with a cold-weather interaction. Fit on roughly 356 days including a full winter, it behaves the way intuition says it should — more wind means a lower price (r ≈ −0.23 overall, −0.49 below −5 °C), colder means a higher one (r ≈ −0.45), jointly R² ≈ 0.37. Nowhere near precise, and it doesn't need to be: it only has to tell the scheduler whether tonight is "good enough" or worth holding out for. A pair of `_forecast_mae` / `_forecast_error` sensors keep score of how wrong it's been, which seems the honest way to ship a weak model.

The wind half of that became its own integration. [ha-wind-forecast-fi](https://github.com/machadolucas/ha-wind-forecast-fi) publishes Fingrid and FMI wind-generation forecasts in one canonical schema, which the predictor now reads natively, falling back to the legacy REST sensors I was scraping before.

### **How the two fit together**

The handoff is still just one number. The predictor writes its minutes into the scheduler's target `number` for the heater; the scheduler treats that as the goal and books it into the cheapest slots before the deadline. By default the predictor runs in the afternoon, but I'd rather it react the moment tomorrow's prices land, so a tiny automation re-triggers it then:

```yaml
automation:
  - alias: "Re-predict when tomorrow's prices publish"
    triggers:
      - trigger: state
        entity_id: binary_sensor.nordpool_tomorrow_prices_availability
        to: "on"
    actions:
      - action: button.press
        target:
          entity_id: button.water_heater_predict_now
```

### **Making them explain themselves**

Both integrations now bundle Lovelace cards whose main job is to justify their own numbers, because "why did it do that" was the last question I still had to answer by reading attributes.

The predictor's card walks the whole chain in plain language — occupancy, baseline, per-person draw, guests, calibration gain, clamp — and does the same for the price forecast, showing the wind and temperature coefficients and the prices they produced, with "Predict now" and "Update forecast now" buttons attached. It auto-registers itself as a dashboard resource on startup, so it simply appears in the card picker with a graphical editor.

The scheduler ended up with two. Its status card is now a responsive **tile grid** that follows whatever theme Home Assistant is wearing, each load carrying a 24-hour activity timeline — off, idle, heating, derived from the switch plus the power sensor — with tooltips on hover; it can host plain switches and lights too, so one card replaced an entities card on my dashboard. Alongside it, a **diagnostic card** lays out the targets arithmetic (target, done today, remaining, floor, price cap, scheduled), the planned periods with a cost each, and inline controls. The part I use most is the **scheduling rationale**: a plain-English explanation of why each load skipped or booked what it did and roughly what it will cost, generated by a small tested pure-Python layer rather than improvised in the frontend. The two integrations also meet in the UI now, not only through the target number — the scheduler's card can draw the predictor's tank-charge bar under a load's tile, filling red through green, shimmering while the element heats, showers-left in the tooltip.

### What restarts taught me

*Updated 1 December 2026*

I once saw an eight-second fallback run when the price sensor briefly went unavailable. Load Scheduler now keeps the last good prices for up to 15 minutes while those prices still cover the current time. On restart or reload it waits up to 15 minutes for the first prices and leaves the loads in their current state during that grace period.

Non-contiguous loads now use whole quarter-hours. Previously a fractional runtime target could leave a ten-second gap between slots, causing the relay to switch off and right back on. The scheduler now avoids that sort of short interruption and skips starting partway through a quarter when less than ten minutes are left. [Load Scheduler v0.20.1 changelog](https://github.com/machadolucas/ha-load-scheduler/blob/v0.20.1/CHANGELOG.md)

### **Living with it**

Day to day I mostly don't think about it, which is the whole point. The water heater's target is predicted and automatic; the floor heating and dishwasher run on fixed targets inside their windows; the shared calendar tells me what's scheduled when I'm curious; and when I want hot water *now*, regardless of price, there's a boost button. The one thing I check without meaning to is the tank-charge bar, mostly to see how many showers it thinks are left. The fragile pile of automations is gone.

Both integrations are open source and install through HACS. **Load Scheduler** ([github.com/machadolucas/ha-load-scheduler](https://github.com/machadolucas/ha-load-scheduler)) is in beta and backed by a solid test suite; **Load Need Predictor** ([github.com/machadolucas/ha-load-need-predictor](https://github.com/machadolucas/ha-load-need-predictor)) is still alpha and gets better as it learns. If you're on a spot-price tariff and tired of hand-written energy automations, they might save you the same late-night Jinja sessions they saved me.
