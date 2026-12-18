![DeliveryMind AI — The next driver starts with what the last one learned.](docs/images/cover.svg)

# DeliveryMind AI

A courier delivers a parcel through Gate 2. On the next shift, will the dispatcher still send someone to Gate 3?

DeliveryMind uses **Hindsight** to retrieve past delivery attempts, scores the evidence to suggest a time and entrance, and lets the dispatcher ask **Groq** why. Each suggestion comes with the records behind it. The dispatcher decides whether to change the booking.

[Run locally](#run-locally) · [Replay the handoff](#replay-the-handoff) · [Architecture](#architecture) · [Verify live memory](docs/verification.md) · [Technical article](https://www.linkedin.com/pulse/why-our-hindsight-agent-kept-choosing-yesterdays-gate-baba-izwsf/)

![Dispatch board for order 1024 at Skyline Heights showing six Hindsight records, an evening delivery and Gate 3](docs/images/dispatch.png)

## One address, three plans

The prototype starts with **8 synthetic orders and 22 past attempts** in Hyderabad. Aarav missed two noon deliveries. Two evening handoffs succeeded, and the main gate once turned a courier away.

| What the dispatcher knows | Suggested window | Entrance | Inspect |
| --- | --- | --- | --- |
| Order #1024 with memory off | 12–2 PM | Main gate | [Original booking](docs/images/memory-off.png) |
| Previous attempts recalled | 6–8 PM | Gate 3 | [Evidence on the board](docs/images/dispatch.png) |
| A new successful handoff, recalled for #1032 | **3–5 PM** | **Gate 2** | [Updated recommendation](docs/images/next-order.png) |

**Why does the risk still say High?** The badge describes the scheduled noon window. The suggested afternoon visit is an alternative the dispatcher can confirm with Aarav.

## Run locally

Use **Node.js 24** with npm. No provider keys are needed to replay the example with the local ledger.

```sh
git clone https://github.com/babavilasagaram/DeliveryMind-AI.git
cd DeliveryMind-AI
npm ci
npm run build
npm test
npm start
```

Open [localhost on port 4173](http://127.0.0.1:4173) or the address printed by the server. On Windows, [Start-DeliveryMind.cmd](Start-DeliveryMind.cmd) starts the app after the initial build.

## Replay the handoff

1. Select **#1024 · Aarav Mehta**. Switch **Memory** off, then on. Inspect the two failed noon attempts under **Memory evidence**.
2. Choose **Log outcome**. Select **Delivered**, **Gate 2** and **3–5 PM**. Enter “Gate 2 now accepts deliveries. Ring once.” and save once.
3. Choose **New delivery**, select **Aarav Mehta** again and keep **12–2 PM**. Create the order. On a fresh ledger this is **#1032**.
4. Check the suggested gate and time. Open **Ask assistant** and ask “Which gate and time? Why did the earlier attempts fail?”

For the live path, follow the [provider setup and verification guide](docs/verification.md) before starting. Look for **Hindsight memory** and **Groq · Hindsight**. A **Local** result uses the ledger or built-in answers.

### Inspect the live results

| Hindsight recalled attempt #1024 | Groq explained the new plan |
| --- | --- |
| [![Raw recall for order 1032 includes the successful Gate 2 delivery](docs/images/recall.png)](docs/images/recall.png) | [![Assistant recommends Gate 2 between 3 and 5 PM and distinguishes absence from denied entry](docs/images/assistant.png)](docs/images/assistant.png) |

Open either screenshot at full size. The [mobile layout](docs/images/mobile.png) shows a separate offline rehearsal.

## Architecture

![React calls the Node.js API. SQLite stores orders, Hindsight retrieves prior attempts, local rules select a plan and Groq explains it on request.](docs/images/architecture.svg)

- **Time belongs to the recipient.** Only Aarav’s own successful handoffs and missed visits influence his delivery window.
- **Entrance evidence can cross apartments.** A neighbor’s successful entry can inform gate choice. Their preferred time and driver notes stay out of Aarav’s scoring inputs.
- **The plan is reproducible.** Given the same linked attempts, the scoring rules produce the same recommendation. Groq receives the chosen plan when the dispatcher asks a question.

[Follow the request sequence and check the scoring math →](docs/architecture.md)

## Scope

Built for **Hack With Hyderabad 4.0**. The repository runs a single dispatcher’s demo on loopback. The browser can read the full synthetic ledger. Use fictional data only. The route is illustrative and the app does not track drivers, contact customers or reschedule deliveries automatically.

[Application source](src.jsx) · [Scoring rules](model.js) · [Provider adapters](server.mjs) · [Tests](test.mjs) · [Inter font license](Inter-LICENSE.txt)
