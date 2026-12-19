![DeliveryMind AI — The next driver starts with what the last one learned.](docs/images/cover.svg)

# DeliveryMind AI

![Hindsight memory](https://img.shields.io/badge/Hindsight-memory-0F766E?style=flat-square)
![Groq explanations](https://img.shields.io/badge/Groq-explanations-B94317?style=flat-square)
![React 19](https://img.shields.io/badge/React-19-146785?style=flat-square&logo=react&logoColor=white)
![Node.js 24](https://img.shields.io/badge/Node.js-24-327344?style=flat-square&logo=nodedotjs&logoColor=white)

**Aarav’s next parcel is booked for noon at the main gate. The last courier got through Gate 2 during the 3–5 PM window. Who tells the next driver?**

DeliveryMind brings earlier delivery attempts into the dispatch board. **Hindsight** retrieves the records, local rules score the entrance and time separately, and **Groq** explains the recommendation on request. The dispatcher can inspect the evidence before calling Aarav to confirm a change.

<p align="center">
  <a href="https://youtu.be/Er1UFDzATaM"><img src="https://i.ytimg.com/vi/Er1UFDzATaM/maxresdefault.jpg" width="640" alt="Watch the DeliveryMind AI demo on YouTube. One successful delivery changes the next driver’s plan."></a>
  <br>
  <strong><a href="https://youtu.be/Er1UFDzATaM">▶ Watch the demo · 3:35</a></strong> &nbsp; · &nbsp; <a href="https://youtu.be/Er1UFDzATaM?t=75">1:15 Inspect recall</a> &nbsp; · &nbsp; <a href="https://youtu.be/Er1UFDzATaM?t=140">2:20 Open the next order</a>
</p>

[Run locally](#run-locally) · [Replay the handoff](#replay-the-handoff) · [Architecture](#architecture) · [Tests and limitations](#tests-and-limitations) · [Meet the team](#meet-the-team)

## One address, three plans

The demo starts with **8 synthetic orders and 22 past attempts** in Hyderabad. Aarav missed two noon deliveries. Two evening handoffs succeeded, and the main gate once turned a courier away. Then a courier records a successful afternoon visit through Gate 2.

| Before · #1024 with memory off | After · #1032 with the new visit recalled |
| --- | --- |
| [![Original noon booking at the main gate](docs/images/memory-off.png)](docs/images/memory-off.png) | [![New order with the Gate 2 recommendation for 3–5 PM](docs/images/next-order.png)](docs/images/next-order.png) |
| **12–2 PM · Main gate** | **3–5 PM · Gate 2** |

The middle step matters. Switch memory on **before** logging the new visit and the older records favor Gate 3. That gives you a baseline for checking what the new record changed.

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

## Tests and limitations

**4 of 4 tests passed** on Node.js 24.13.0 with `node --test test.mjs`. The [test suite](test.mjs) checks the following behavior.

| Check | Expected result |
| --- | --- |
| Memory scope | A neighbor’s delivery can inform the entrance while Aarav’s history determines his time window. |
| New evidence | The latest successful handoff changes both the suggested gate and delivery window in the demo. |
| Data integrity | Invalid and duplicate outcomes are rejected. Saved outcomes survive a restart. |
| Provider fallback | A simulated Hindsight service exercises recall, memory bypass and recovery to local evidence during an outage. |

**Verify live providers separately.** Follow the [live verification guide](docs/verification.md) to check an actual Hindsight bank and Groq response. Indexing can take time. If the assistant cites the wrong visit, compare its answer with **Raw Hindsight recall** and the linked order numbers before acting.

**Use fictional data only.** This single-dispatcher demo runs on loopback without built-in login or tenant isolation. The browser can read the full synthetic ledger. The route is illustrative. The app does not track drivers, contact customers or automatically reschedule deliveries.

## Meet the team

**Team Sushanth** built DeliveryMind AI for **Hack With Hyderabad 4.0**. Each article below explores a different part of the same delivery.

| Team member | Contribution | Read or watch |
| --- | --- | --- |
| Sailla Sai Sushanth | Team lead · Backend and memory testing | [How Hindsight remembers delivery outcomes across orders](https://medium.com/@saisushanth777/how-hindsight-remembers-delivery-outcomes-across-orders-0e46550fa369) |
| Vilasagaram Baba | Application development · Hindsight and Groq integration | [Why the agent kept choosing yesterday’s gate](https://www.linkedin.com/pulse/why-our-hindsight-agent-kept-choosing-yesterdays-gate-baba-izwsf/) |
| Singireddy Siddartha Reddy | Recall and assistant citation testing · Demo video | [Hindsight found the delivery. Groq cited the wrong one.](https://dev.to/siddarthareddy7/hindsight-found-the-delivery-groq-cited-the-wrong-one-h2a) |
| Chigurupalli Surya Tej | Dispatch board usability · Mobile and desktop evaluation | [Making Hindsight memory visible to dispatchers](https://www.linkedin.com/pulse/making-hindsight-memory-visible-delivery-dispatchers-chigurupalli-eoshf/) |
| Buridi Pavan Adithya | Band AI Desktop walkthrough · Demo preparation | [Watch the testing workflow at 3:00](https://youtu.be/Er1UFDzATaM?t=180) |

[Application source](src.jsx) · [Scoring rules](model.js) · [Provider adapters](server.mjs) · [Tests](test.mjs) · [Inter font license](Inter-LICENSE.txt)
