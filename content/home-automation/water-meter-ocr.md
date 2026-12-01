---
title: "Water Meter OCR"
summary: "Reading mechanical and digital water meters with an ESP32-S3 camera and Mac-side OCR, then publishing the readings to Home Assistant over MQTT."
date: 2025-11-02
tags:
  - ESP32
  - Water meter
  - OCR
fileName: "Water Meter OCR.md"
---

## Reading the meter with an ESP32 and a Mac

<p align="center">
  <img src="https://github.com/machadolucas/watermeter_ocr/raw/main/overlay_example.jpg" alt="Water meter overlay example" width="520">
</p>

I built a small system that reads a traditional water meter (five odometer digits + four red-pointer dials) using an **ESP32-S3 AI-on-the-Edge Cam** for image capture and my **Mac Mini** for the heavy lifting. The ESP32 (PoE) snaps a lit photo every few seconds; a Python service on the Mac handles alignment (so small camera shifts don’t break things), per-digit OCR with rolling-digit logic, dial detection, and publishes everything to **Home Assistant** over MQTT: total m³, m³/min, **L/min**, plus a live debug overlay image.

Why offload to the Mac? It’s faster and more reliable for OCR, while keeping the ESP32 simple.

With Apple Vision on the Mac I can read a new frame about every ten seconds in my setup. Keeping image capture on the ESP32 and moving OCR to the Mac made the flow readings much more responsive.

### Reading a digital display

*Updated 1 December 2026*

[Connect to the simulated meter in HyperTerminal](/?app=hyperterminal) to inspect sample frames and decide which readings to accept, retry, or hold.

The newer pipeline reads total consumption and instantaneous flow directly from a digital meter's LCD. The display cycles through diagnostic screens, so the service can retry within a capture cycle until the numeric view appears. It accepts plausible forward changes immediately and requires more evidence for questionable readings so one OCR mistake cannot push the running total permanently ahead. It also reports stale data when it stops getting reliable readings. If glare makes the flow line hard to read, it can calculate flow from changes in the total.

[Source code and setup](https://github.com/machadolucas/watermeter_ocr) · [LCD rotation and reading safeguards](https://github.com/machadolucas/watermeter_ocr/commit/f647cc7e4e086ff8063d6e6822f15052e786a07e)
