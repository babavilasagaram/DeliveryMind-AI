# DeliveryMind AI

A dispatcher can turn a failed handoff into a better plan for the next driver. This local HackWithHyderabad 4.0 prototype uses synthetic orders in Hyderabad.

![Dispatch board](preview.png)

## Run from source

Use Node.js 24. From the repository root, run

```sh
npm ci
npm run build
npm test
npm start
```

Open the printed URL (default http://127.0.0.1:4173). Stop with Ctrl+C. On Windows, Start-DeliveryMind.cmd starts the server after the first build. The app works offline with a local ledger. Live retrieval and AI responses require the provider setup below.

Try order **#1024**. With memory off, the driver sees noon and the main gate. Turn memory on to see which attempts support a 6–8 PM delivery through Gate 3. Log a successful 3–5 PM visit at Gate 2, then create a new noon order for Aarav. Inspect the changed plan and its evidence.

The first run creates delivery.db with eight orders and 22 attempts. Use a new DB_FILE and a new HINDSIGHT_BANK for a clean rehearsal. The demo recording uses a separate temporary in-memory database. Keep the .env file and SQLite files private.

## Live hackathon setup

1. Create a dedicated memory bank in [Hindsight](https://hindsight.ai/oss/developer/api/retain). Copy .env.example to .env in the project folder. Enter HINDSIGHT_URL as your instance's API root without /v1/default, HINDSIGHT_BANK as the exact bank ID and HINDSIGHT_API_KEY as its token. For a local service use its base URL, for example http://127.0.0.1:8888. Start with a fresh bank.
2. Optionally enter a Groq key in GROQ_API_KEY and an available chat model in GROQ_MODEL. The assistant uses [Groq chat completions](https://console.groq.com/docs/openai) when configured. No keys are bundled.
3. Restart. Opening a plan with memory enabled sends synthetic attempts and driver notes to Hindsight. First ingestion can take up to 90 seconds. Switch the plan off and on after indexing. Check for **Hindsight memory** and expand **Raw Hindsight recall**. A configured connection alone does not prove successful recall. A Local label indicates a rehearsal or fallback. Retry failed calls using the warning button. Verify a new outcome appears in the bank and affects a later order before recording the live submission.

## How it works

React renders the queue, assistant, evidence and outcome form. Node serves the built client on loopback and persists a single dispatcher ledger in SQLite. The server sends each unseen event as a document with a stable attempt ID, time and building tag to the [Hindsight HTTP API](https://hindsight.ai/oss/api-reference). [Recall](https://hindsight.ai/oss/developer/api/recall) uses a strict building filter. The server joins returned document IDs or attempt tags to saved outcomes. Only matching evidence feeds the live plan. Local queue badges always use the ledger when enabled, so they can differ from a plan with partial recall. Memory off bypasses retrieval for planning. Logging still preserves outcomes.

Recipient history determines delivery time. Building successes and denied entries inform gate choice across residents. A success earns one point and a relevant failure costs 1.5 points. Each earlier observation is weighted by another factor of 0.55. The highest score wins, with the original choice preferred on ties. An untried alternative can outrank a failed option. Scheduled risk is high for two or more failures in the original slot, medium for one or a denied main gate, otherwise low. These are heuristics, not calibrated probabilities. No model is retrained.

Ask assistant submits a question with retrieved evidence to Groq if configured. Without it, simple keyword rules summarize times, gates and failures. The dashboard shows recorded attempts only. The route is an illustration. There is no live GPS, automated dispatch, customer messaging, authentication or multi-tenant isolation. Use synthetic notes only. This single-user prototype exposes its entire demo ledger to the local browser.

## Verification

- npm test checks scope, scoring, invalid and duplicate writes, restart persistence, mock Hindsight retention, recall and outages.
- npm run demo requires installed Google Chrome and npm dependencies. It exercises the built interface at desktop and mobile sizes and regenerates demo.mp4 and preview.png with local data. Ports 4197 and 4198 are reserved during recording and tests.
- server.mjs contains the API and provider adapters. model.js contains fixtures and decision rules. src.jsx and style.css contain the client. API POST routes under /api are state, plan, add and outcome.


## Verify the two live providers

Node 24 reads .env at startup. The standard Hindsight Cloud root is https://api.hindsight.ai (verify against your Connect screen). Use the bank ID deliverymind-demo. Check that the separate deliverymind-demo-verification bank is accessible or create it in your account if required. Run Verify-Live.cmd or npm run verify. This uses real provider quota and synthetic fixtures in a separate verification bank with an in-memory SQLite database. The test leaves the verification memories there for inspection. It bypasses the current delivery.db and never prints API keys. A local fallback, missing key or failed assertion returns a nonzero exit code. Run npm test separately for offline tests with simulated provider responses.

Restart the app after changing the configuration. Use the address printed by the launcher. Do not run two servers against the same database at once. Never include .env in a submission. The Git ignore file covers this file but does not prevent cloud backup of the folder.

