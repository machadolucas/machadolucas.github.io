---
title: "Tapo Camera Manager"
summary: "A local web app for browsing live streams and downloading microSD recordings from TP-Link Tapo cameras, with no cloud in the loop."
slug: "tapo-browser"
tags:
  - Python
  - Cameras
  - Self-hosted
---

[Tapo Camera Manager](https://github.com/machadolucas/tapo-browser "Click to access Tapo Camera Manager code") is a small local web app for managing TP-Link Tapo cameras: add multiple cameras, watch their live streams in the browser, and browse and download the recordings sitting on each camera's microSD card as normal `.mp4` files — all without the Tapo cloud app. It runs entirely on your own machine, reachable only from localhost (`http://127.0.0.1:8077`); nothing is sent to the cloud.

Under the hood it's a **FastAPI** backend with a plain HTML/JS frontend. **pytapo** talks to the cameras for control, recordings and downloads, **go2rtc** bridges each camera's stream into a browser-playable WebRTC/HLS feed (I've verified live view at full 2K on a Tapo C520WS), **ffmpeg** converts downloads into `.mp4`, and the camera list and download history live in SQLite. Bootstrapping is effectively zero-config: install `uv` once, then run `./run.sh` (or `run.bat` on Windows), and it downloads Python, the dependencies, and the ffmpeg and go2rtc binaries into a local `bin/` folder on first launch before opening the browser. Internet is only needed that first time.

Below the live view sits a comprehensive, capability-gated controls panel — night vision, HDR, flip, LED, speaker/mic volume, motion/person/vehicle/pet detections, pan-tilt on PTZ models, privacy mode, siren, reboot — showing only the controls your specific camera actually supports, each with a tooltip explaining what it does.

It was inspired by JurajNyiri's [HomeAssistant-Tapo-Control](https://github.com/JurajNyiri/HomeAssistant-Tapo-Control) and built on the same pytapo library. Code's here: **[github.com/machadolucas/tapo-browser](https://github.com/machadolucas/tapo-browser)**.
