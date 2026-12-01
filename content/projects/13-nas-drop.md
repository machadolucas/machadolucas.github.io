---
title: "NAS Drop"
summary: "A macOS utility that verifies files copied to an SMB share before moving them into place."
slug: "nas-drop"
tags:
  - macOS
  - Storage
  - Reliability
---

I built NAS Drop after discovering that videos I had copied to my NAS were damaged. Finder had reported success and the files had the right sizes. The damaged ranges were filled with zeros, almost always starting on a 4 KiB boundary.

I copied the same six files on the same Mac, Wi-Fi and SMB session using two methods. All six Finder copies were corrupted. All six copies made with `cp -R` matched the source byte for byte. My first verification attempt also missed corruption because the Mac could read back its own cached bytes. A second machine reading from the same share helped expose that gap.

The macOS app copies each item to a temporary path, re-reads the bytes with the local cache bypassed, and compares SHA-256 digests before moving the copy into place. A failed verification leaves the existing destination untouched. The queue also shows where each file is going and lets me pause, retry or review filename matches before copying.

[Source code](https://github.com/machadolucas/nas-drop) · [Copy investigation and measurements](https://github.com/machadolucas/nas-drop/blob/main/docs/INVESTIGATION.md)
