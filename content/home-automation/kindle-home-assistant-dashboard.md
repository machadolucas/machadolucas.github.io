---
title: "A Kindle dashboard for Home Assistant"
summary: "An old Kindle Paperwhite shows weather, electricity prices and when to run the dishwasher, then goes back to sleep."
date: 2026-11-11
tags:
  - Kindle
  - Home Assistant
  - E-ink
fileName: "Kindle Home Assistant Dashboard.md"
---

## A dashboard that spends most of its time asleep

I wanted to see the next few hours of electricity prices and the cheapest time to run the dishwasher without opening my phone. An old Kindle Paperwhite already had the right screen for it. E-ink keeps the page visible while the device sleeps.

### Rendering the page in Home Assistant

The integration draws a grayscale PNG from Home Assistant's weather and electricity-price entities. The dishwasher recommendation comes from [Load Scheduler](/responsive/home-automation/load-scheduling-with-home-assistant), the same integration I use to plan other flexible loads. Home Assistant also returns the time of the next refresh, so I can change the update schedule without editing anything on the Kindle.

### Letting the Kindle sleep

I tested the client on a jailbroken seventh-generation Paperwhite. A real-time clock alarm wakes it, it turns on Wi-Fi long enough to fetch the image, and it updates the screen before suspending again. The Kindle reports its battery level and charging status at each check-in. Home Assistant can flag a missed check-in or alert me when the battery runs low.

[Source code, dashboard preview and setup instructions](https://github.com/machadolucas/kindle-ha-dash)
