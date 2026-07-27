---
title: "Matchflix"
summary: "A couples' movie-matching PWA for a self-hosted Plex library — swipe together, match in real time, skip the nightly argument over what to watch."
slug: "matchflix"
tags:
  - Web
  - PWA
  - Self-hosted
---

[Matchflix](https://github.com/machadolucas/matchflix "Click to access Matchflix code") is a couples' movie-matching PWA for a self-hosted **Plex** library. Everyone opens it on their own phone and swipes through a shared deck of what's actually in the Plex library; the moment everyone active likes the same movie, it's a match, celebrated in real time on both devices within about a second. No streaming, no accounts, no push notifications — just picking what to watch tonight without the argument.

It's a single **Next.js 16** process — no separate worker, no queue. SQLite (via better-sqlite3, raw-SQL migrations) holds everything, and an in-process Plex reconcile loop runs every 5 minutes, backed by a webhook that triggers an immediate sync so newly added movies show up within seconds. Real-time delivery is **Server-Sent Events with replay**: iOS freezes backgrounded PWAs, so the stream supports Last-Event-ID replay, meaning a phone that fell asleep mid-swipe catches up on everything it missed and never misses a match. The Plex token itself never reaches the client — posters are proxied server-side with a disk cache.

On top of the core swipe-and-match loop there's a decent amount of texture: shared filters (unwatched-only, genre exclusions) that apply to everyone's deck instantly, a history where you can change your mind and flip a pass into a like — which can itself trigger a match — and a full match lifecycle from active, to a watched trophy list, to dismissed or removed. The whole thing is wrapped in a dark-only "Cinema Edition" liquid-glass design, with a physical swipe-card deck and ambient accent colours pulled from each poster.

It installs to the home screen like a native app and runs on my own server as a launchd service behind a reverse proxy. Code's here: **[github.com/machadolucas/matchflix](https://github.com/machadolucas/matchflix)**.
