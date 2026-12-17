import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
const env = process.env;
const cloud = !!(
  env.HINDSIGHT_URL &&
  (env.HINDSIGHT_API_KEY ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(env.HINDSIGHT_URL))
);
const ai = !!env.GROQ_API_KEY;
if (!cloud) console.error("BLOCKED: set HINDSIGHT_API_KEY and HINDSIGHT_URL.");
if (!ai) console.error("BLOCKED: set GROQ_API_KEY.");
if (!cloud && !ai) process.exit(1);
const port = 4196;
const child = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...env,
    PORT: port,
    DB_FILE: ":memory:",
    HINDSIGHT_BANK:
      (env.HINDSIGHT_BANK || "deliverymind-demo") + "-verification",
    HINDSIGHT_URL: cloud ? env.HINDSIGHT_URL : "",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
async function api(name, b) {
  const res = await fetch("http://127.0.0.1:" + port + "/api/" + name, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
    signal: AbortSignal.timeout(150000),
  });
  if (!res.ok) throw Error("API HTTP " + res.status);
  return res.json();
}
const ask = (id, memory, question = "") =>
  api("plan", { id, memory, question });
function check(ok, text) {
  if (!ok) throw Error(text);
  console.log("PASS", text);
}
try {
  await Promise.race([
    once(child.stdout, "data"),
    once(child, "exit").then(() => {
      throw Error("Server exited before start");
    }),
  ]);
  const baseline = await ask(1024, false);
  check(
    baseline.source === "Off" &&
      !baseline.events.length &&
      baseline.p.slot === 1,
    "Memory off bypasses recall",
  );
  if (ai) {
    const r = await ask(1024, false, "Which gate is in the plan?");
    if (r.engine !== "Groq") {
      console.error("FAIL", r.engine);
      process.exitCode = 1;
    } else console.log("PASS Groq returned a completion");
  }
  if (cloud) {
    async function recall(id, expected) {
      for (let i = 0; i < 5; i++) {
        const r = await ask(id, true);
        if (
          r.source === "Hindsight" &&
          r.facts?.length &&
          r.events.some((e) => e.id === expected)
        )
          return r;
        if (r.warning && !r.warning.includes("No linked"))
          throw Error(r.warning);
        await sleep(3000);
      }
      throw Error("No linked Hindsight evidence for attempt " + expected);
    }
    const original = await recall(1024, 904);
    check(
      original.p.gate === 2 && original.p.slot === 3,
      "Hindsight recall changed noon to evening and Gate 3",
    );
    await api("outcome", {
      id: 1024,
      ok: true,
      gate: 1,
      slot: 2,
      note: "Gate 2 accepts deliveries after 3 PM.",
    });
    const next = await api("add", { i: 0, slot: 1 });
    const latest = await recall(next.id, 1024);
    check(
      latest.p.gate === 1 && latest.p.slot === 2,
      "New attempt retained and recalled for a new order",
    );
    if (ai) {
      const r = await ask(
        next.id,
        true,
        "Which gate should I use? Include its number.",
      );
      check(
        r.source === "Hindsight" &&
          r.engine === "Groq" &&
          r.events.some((e) => e.id === 1024) &&
          /gate\s*2/i.test(r.answer),
        "Groq answered Gate 2 from Hindsight evidence",
      );
    }
  }
  if (!cloud || !ai) process.exitCode = 1;
} catch (e) {
  console.error("FAIL", e.message);
  process.exitCode = 1;
} finally {
  child.kill();
}
