# Reproduce the live memory check

[Quick start](../README.md#run-locally) · [Architecture](architecture.md)

Use Node.js 24 and install dependencies with `npm ci`. Run `npm run build` for the browser app. The offline tests and the provider check are separate so a reviewer can exercise the scoring logic without credentials.

## Choose a check

| Command | What it exercises | Resources |
| --- | --- | --- |
| `npm test` | Seeded recommendations, building scope, corrections, invalid and duplicate writes, restart persistence, mocked retrieval and outages | Temporary data and mocks on port 4198 |
| `npm run verify` | Live Groq completion, Hindsight recall, a new delivery, retrieval on the next order and Groq’s Gate 2 answer | Provider quota, a verification bank and in-memory SQLite on port 4196 |
| `npm run demo` | Desktop and mobile interface with providers disabled | Installed Chrome, port 4197, local `demo.mp4` and regenerated `preview.png` |

The [offline recording script](../record.mjs) replaces the local preview image. The [live verifier](../verify-live.mjs) does not write to your dispatcher database. It leaves synthetic memories in its verification bank.

## Connect providers

1. Create a fresh bank in your [Hindsight](https://hindsight.ai/oss/developer/api/retain) instance. For the automated check, create a separate bank with `-verification` appended to that ID. For example, use `my-demo` and `my-demo-verification`.
2. Copy [the settings template](../.env.example) to `.env` in the repository root. Use `cp .env.example .env` on macOS or Linux, or `Copy-Item .env.example .env` in PowerShell. Preserve any existing settings.
3. Fill in the values locally. Restart the server after edits. Existing shell environment variables take precedence over the file.

| Variable | Value |
| --- | --- |
| `HINDSIGHT_URL` | API root from your connection settings, without `/v1/default`. A local example is `http://127.0.0.1:8888`. |
| `HINDSIGHT_API_KEY` | Token for the cloud instance. A loopback development instance may run without one. |
| `HINDSIGHT_BANK` | Exact primary bank ID. The verifier adds the suffix itself. |
| `GROQ_API_KEY` | Server-side key for [Groq chat completions](https://console.groq.com/docs/openai). Required for the full live check. |
| `GROQ_MODEL` | A chat model available to your account. The template defaults to `openai/gpt-oss-120b`. |
| `DB_FILE` | Optional local ledger path. Defaults to `delivery.db`. |
| `PORT` | Optional browser app port. Defaults to `4173`. |

Use synthetic notes only. The app sends outcomes and notes to Hindsight and can send evidence and questions to Groq. Keep credentials, local databases and private screenshots out of Git, shared folders and recordings.

## Verify the result

Run `npm run verify` or [Verify-Live.cmd](../Verify-Live.cmd) on Windows. A successful run checks both providers and exits with status zero. Missing providers, fallback results or failed assertions make the full check fail.

For the visual path, start the app with `npm start` and [replay the handoff](../README.md#replay-the-handoff). In the recorded run, the next order was #1032. Use the actual new ID if your ledger has other orders.

- Look for **Hindsight memory** on the delivery plan. Expand **Raw Hindsight recall** and locate the successful #1024 attempt. [View the recorded evidence](images/recall.png).
- Check that the proposed window and entrance changed to **3–5 PM through Gate 2**. [View the new order](images/next-order.png).
- Ask which entrance to use and check the **Groq · Hindsight** label on the answer. [View the response](images/assistant.png).

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Only local history appears | Confirm the API root, bank permissions and token. Initial sync can take 90 seconds. Retry the plan after indexing without saving the outcome again. |
| Configuration says connected but the new visit is missing | Configuration only checks for settings. Inspect raw recall and the linked attempts. Retry after indexing and check for a retrieval warning. |
| Groq falls back to local rules | Check model availability, credentials and quota. Hindsight can still return evidence independently. |
| #1024 is already complete | Stop the server and choose both a new `DB_FILE` and a fresh bank. Keep the old files for reference. |
| Port in use | Stop the conflicting process or change `PORT` for the app. The verification, test and recording scripts use fixed ports. |

Run only one server per ledger. The default app binds to loopback and has no built-in login or tenant isolation.
