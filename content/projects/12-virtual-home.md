---
title: "Virtual Home"
summary: "A self-hosted household maintenance app that links equipment, plans, supplies and live Home Assistant state to a 3D model."
slug: "virtual-home"
tags:
  - 3D
  - Home Assistant
  - Self-hosted
---

I built Virtual Home to answer questions that a folder of manuals and a home automation dashboard couldn't answer on their own. Where is the equipment? When was it last serviced? What parts do I need, and which steps did I follow last time?

The app connects equipment and infrastructure in a 3D workspace to maintenance plans, step-by-step procedures, inventory and documents. Home Assistant supplies live state and sends actionable reminders. A separate worker handles recurring work and notification delivery. Completing a procedure can record the work and deduct the supplies used in one transaction.

I separated the application from the house data early in the design. The app loads a versioned model package with stable IDs for floors, rooms and surfaces. It can update the model package while keeping equipment and annotations tied to those IDs. The public repository includes a synthetic house that exercises the same model-loading and picking code. It contains no household records or real floor plans.

![The synthetic test house assembled and with its roof and floors separated](/projects/virtual-home.webp)

*Rendered from the public test fixture.*

For a walk through the fixture, open [Display Properties](/?app=display), choose **3D Maze**, and select **Preview**.

Virtual Home runs locally with Next.js, TypeScript, SQLite and React Three Fiber. The optional MCP connection has separately scoped, revocable credentials. It can prepare consequential changes for a household member to review and approve in the app.

[Source code](https://github.com/machadolucas/virtual-home) · [Architecture](https://github.com/machadolucas/virtual-home/blob/main/docs/architecture.md) · [Public synthetic house fixture](https://github.com/machadolucas/virtual-home/tree/main/tests/fixtures/model/house-model)
