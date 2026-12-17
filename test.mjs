import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdtempSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { plan, seed, relevant } from "./model.js";
const { orders, events } = seed();
test("baseline, preferred gate and time, shared building scope", () => {
  const o = orders[0];
  assert.equal(plan(o, []).slot, 1);
  const p = plan(o, events);
  assert.equal(p.slot, 3);
  assert.equal(p.gate, 2);
  assert.equal(p.failed, 2);
  assert.equal(p.risk, "High");
  assert.equal(relevant(events, 1).length, 3);
  assert.ok(!plan(orders[5], events).instruction.includes("10 minutes"));
});
test("a recent success can change both choices", () => {
  const p = plan(orders[0], [
    ...events,
    {
      i: 0,
      id: 1024,
      date: new Date().toISOString(),
      ok: true,
      slot: 2,
      gate: 1,
    },
  ]);
  assert.equal(p.slot, 2);
  assert.equal(p.gate, 1);
});
const url = "http://127.0.0.1:4198/api/";
async function call(path, b = {}) {
  const r = await fetch(url + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
  return r.ok ? r.json() : r.status;
}
const req = { id: 1024, memory: true, question: "" };
async function app(DB_FILE, HINDSIGHT_URL = "") {
  const proc = spawn(
    process.execPath,
    ["--import", "./mock-groq.mjs", "server.mjs"],
    {
      env: {
        ...process.env,
        PORT: 4198,
        DB_FILE,
        HINDSIGHT_URL,
        HINDSIGHT_API_KEY: "test",
        HINDSIGHT_BANK: "test",
        GROQ_API_KEY: "mock-key",
        GROQ_MODEL: "openai/gpt-oss-120b",
      },
    },
  );
  await once(proc.stdout, "data");
  return async () => {
    proc.kill();
    await once(proc, "exit");
  };
}
test("reject invalid data and duplicates, persist after restart", async () => {
  const dir = mkdtempSync(join(tmpdir(), "dm-")),
    file = join(dir, "test.db");
  let stop = await app(file);
  try {
    const log = { id: 1024, ok: true, slot: 2, gate: 1, note: "New entrance" };
    assert.equal(await call("outcome", { ...log, slot: -1 }), 400);
    assert.equal((await call("outcome", log)).saved, true);
    assert.equal(await call("outcome", log), 400);
    const order = await call("add", { i: 0, slot: 1 });
    await stop();
    stop = await app(file);
    const r = await call("plan", { ...req, id: order.id });
    assert.equal(r.p.gate, 1);
    assert.equal(r.p.slot, 2);
    assert.equal(r.events[0].note, "New entrance");
    assert.ok(
      r.events.filter((x) => x.shared).every((x) => !x.note && !x.slot),
    );
  } finally {
    await stop();
    unlinkSync(file);
    rmdirSync(dir);
  }
});
test("Hindsight mock controls evidence, bypass and outage fallback", async () => {
  let retained = [],
    recalls = [],
    broken = false;
  const mock = createServer(async (q, r) => {
    let body = "";
    for await (const c of q) body += c;
    const b = JSON.parse(body);
    if (q.headers.authorization !== "Bearer test" || broken) {
      r.writeHead(503);
      r.end();
      return;
    }
    if (q.url === "/v1/default/banks/test/memories") {
      retained.push(...b.items);
      r.end('{"success":true}');
    } else if (q.url === "/v1/default/banks/test/memories/recall") {
      recalls.push(b);
      r.end(
        JSON.stringify({
          results: [
            { text: "Gate 3", tags: ["attempt:904"] },
            { text: "noon", document_id: "dm-900" },
            { text: "unrelated", document_id: "dm-905" },
          ],
        }),
      );
    } else {
      r.writeHead(404);
      r.end();
    }
  });
  mock.listen(0, "127.0.0.1");
  await once(mock, "listening");
  const stop = await app(":memory:", "http://127.0.0.1:" + mock.address().port);
  try {
    assert.equal((await call("plan", { ...req, memory: false })).source, "Off");
    assert.equal(retained.length, 0);
    const r = await call("plan", req);
    assert.equal(r.source, "Hindsight");
    assert.equal(r.p.failed, 1);
    assert.equal(r.p.gate, 2);
    assert.equal(r.events.length, 2);
    assert.equal(retained.length, events.length);
    assert.deepEqual(recalls[0].tags, ["building:Skyline-Heights"]);
    await call("plan", req);
    assert.equal(retained.length, events.length);
    const chat = await call("plan", { ...req, question: "Which gate?" });
    assert.equal(chat.engine, "Groq");
    assert.equal(chat.answer, "Use Gate 3.");
    assert.equal(chat.source, "Hindsight");
    for (const question of ["Outage", "Empty"]) {
      const fallback = await call("plan", { ...req, question });
      assert.match(fallback.engine, /Local rules/);
      assert.ok(fallback.answer);
    }
    broken = true;
    const fallback = await call("plan", req);
    assert.equal(fallback.source, "Local");
    assert.match(fallback.warning, /503/);
  } finally {
    await stop();
    mock.close();
  }
});
