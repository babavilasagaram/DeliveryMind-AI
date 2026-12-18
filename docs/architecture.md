# How a delivery changes the next plan

[Back to the README](../README.md) · [Run the live check](verification.md)

A saved outcome and a recalled outcome are two different observations. SQLite confirms the write first. To verify that memory affected the next order, look for the saved attempt in that order’s **Raw Hindsight recall** and check the resulting plan.

## From order #1024 to #1032

```mermaid
sequenceDiagram
    participant UI as Dispatch board
    participant API as Node.js
    participant DB as SQLite
    participant H as Hindsight
    participant G as Groq
    UI->>API: Save successful handoff at Gate 2
    API->>DB: Persist attempt 1024 and complete order
    API-->>H: Start syncing unsent attempts
    API-->>UI: Confirm local save
    UI->>API: Create another noon order for Aarav
    API->>DB: Save order 1032
    UI->>API: Request plan with memory on
    API->>API: Wait for sync and retry pending writes
    API->>H: Recall with a strict building filter
    H-->>API: Return facts and document references
    API->>API: Link attempts and score time and gate
    API-->>UI: Return plan and evidence
    opt Dispatcher asks a question
        UI->>API: Ask which gate to use
        API->>H: Recall with the question
        H-->>API: Return matching facts
        API->>API: Recompute plan from linked attempts
        API->>G: Send question, plan and evidence
        G-->>API: Explain the selected plan
        API-->>UI: Show answer, engine and memory source
    end
```

The sequence shows a successful live run. The browser never calls either provider directly. A follow-up question can return a different evidence set because the server includes the question in the recall query.

## What counts as evidence?

[The server](../server.mjs) retains each attempt under a stable document ID such as `dm-1024`, tags it with its building and attempt number, and tracks synced IDs per bank in SQLite. A retrieved document ID or attempt tag must match a known, relevant ledger record before it can affect the score. Multiple facts about one attempt count once.

| Signal | Included in the ranking | Excluded |
| --- | --- | --- |
| Delivery window | This recipient’s successes and unavailable outcomes | Other residents’ schedules and denied entry |
| Entrance | Same-building successes and access denials | Unavailable recipients, wrong addresses and unrelated buildings |
| Scheduled risk | Failures in the original slot and main-gate denials | Any assumption that a suggested new slot is guaranteed safe |

The assistant gets a reduced record for shared building events. The full ledger remains available through the local state endpoint, so this filtering is a recommendation rule, not an access-control boundary.

## Why Gate 2 wins

[The scorer](../model.js) orders relevant events newest first, breaking equal timestamps by descending attempt ID. It filters separately for time and entrance, then adds `outcome × 0.55^rank` to each candidate. Rank starts at zero within each filtered list. Success contributes +1 and a relevant failure contributes −1.5.

With the full seeded history and the new successful visit, the gate ranking uses five observations. The two missed noon visits are irrelevant to access.

| Rank | Attempt | Gate evidence | Contribution |
| ---: | ---: | --- | ---: |
| 0 | 1024 | Gate 2 accepted | +1.0000 |
| 1 | 904 | Gate 3 accepted | +0.5500 |
| 2 | 903 | Gate 3 accepted | +0.3025 |
| 3 | 902 | Main gate denied | −0.2496 |
| 4 | 916 | Neighbor entered through Gate 3 | +0.0915 |

**Gate 2 scores 1.0000. Gate 3 scores 0.9440.** One recent success narrowly outweighs three older ones. A temporary exception can therefore influence the next recommendation. The dispatcher should confirm a change before acting.

An untried option scores zero and can beat a failed option. The original slot or main gate wins a tie for first if it is among the leaders. These are heuristics, not calibrated probabilities. No model parameters change.

## API and failure behavior

The React client uses JSON `POST` requests to four routes. See [src.jsx](../src.jsx) and [server.mjs](../server.mjs).

| Route | Purpose |
| --- | --- |
| `/api/state` | Read orders, attempt history and provider configuration flags |
| `/api/add` | Create an order from a seeded recipient and scheduled slot |
| `/api/outcome` | Validate a single outcome, persist it and start synchronization |
| `/api/plan` | Return a plan, evidence, source and optional assistant answer |

With memory disabled the plan bypasses retrieval, but new outcomes are still saved and can sync. With memory enabled, missing or unavailable Hindsight can yield a local plan. Partial recall can differ from local queue badges, which use the ledger. If Groq fails, the assistant labels the fallback. See [verification and troubleshooting](verification.md).
