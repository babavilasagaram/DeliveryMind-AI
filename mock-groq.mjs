import assert from "node:assert/strict";
const localFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (String(url).startsWith("http://127.0.0.1:"))
    return localFetch(url, options);
  assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(options.headers.Authorization, "Bearer mock-key");
  const request = JSON.parse(options.body);
  const data = JSON.parse(request.messages[1].content);
  assert.equal(request.model, "openai/gpt-oss-120b");
  if (data.question === "Outage") return new Response("", { status: 429 });
  if (data.question === "Empty") return Response.json({ choices: [] });
  assert.deepEqual(data.facts, ["Gate 3", "noon"]);
  assert.match(data.summary, /Gate 3/);
  return Response.json({ choices: [{ message: { content: "Use Gate 3." } }] });
};
