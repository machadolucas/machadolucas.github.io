---
title: "Sampolio"
summary: "A self-hosted personal finance planner with cash-flow projections, a shared mortgage ledger and optional read-only bank sync."
slug: "sampolio"
tags:
  - Finance
  - Web
  - Self-hosted
---

*Updated 1 December 2026*

I built Sampolio after outgrowing my budgeting spreadsheets. I wanted to project cash flow across accounts and currencies, model loans and investments, and see what would happen if I changed jobs or took on a new expense. Scenario changes stay separate from the real plan, so I can explore a decision before committing to it.

The shared mortgage ledger models co-ownership, Euribor resets, amortisation and each person's equity. I can reconcile projected payments against what the bank actually charged. The shared-expense ledger tracks who owes what, and I can link a synced bank transfer to a recorded repayment. When several goals draw from the same account, the planner allocates available funds by priority so each goal gets a realistic estimate.

Sampolio runs on my own server. One SQLCipher-encrypted SQLite database holds accounts, financial records and sign-in data. The app uses Better Auth for passwords and passkeys. The optional Enable Banking integration retrieves balances and transactions with explicit consent and read-only access.

[Source code](https://github.com/machadolucas/sampolio) · [Architecture](https://github.com/machadolucas/sampolio/blob/main/docs/architecture.md) · [Bank sync](https://github.com/machadolucas/sampolio/blob/main/docs/bank-sync.md)
