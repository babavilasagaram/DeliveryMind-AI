import { chromium } from "playwright";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { once } from "node:events";
const server = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    DB_FILE: ":memory:",
    PORT: 4197,
    HINDSIGHT_URL: "",
    GROQ_API_KEY: "",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  p.setDefaultTimeout(6000);
  await p.goto("http://127.0.0.1:4197");
  await p.waitForSelector(".metrics");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "preview.png" });
  mkdirSync(".frames", { recursive: true });
  let n = 0,
    script = "";
  async function shot(caption, seconds = 5) {
    await p.evaluate((c) => {
      let bar = document.createElement("div");
      bar.id = "caption";
      bar.textContent = c;
      bar.style =
        "position:fixed;inset:auto 0 0;background:#102b32;color:white;padding:21px;text-align:center;font-size:23px;font-weight:600;z-index:99";
      document.body.append(bar);
    }, caption);
    await p.screenshot({ path: ".frames/" + n + ".png" });
    await p.locator("#caption").evaluate((e) => e.remove());
    script += "file " + n + ".png\nduration " + seconds + "\n";
    n++;
  }
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const check = async (text) => {
    await p.locator(".metrics").getByText(text, { exact: true }).waitFor();
  };
  await p.getByRole("switch").click();
  await check("12–2 PM");
  await shot(
    "Aarav is scheduled for noon. With memory off, the driver gets the main gate.",
  );
  await p.getByRole("switch").click();
  await check("6–8 PM");
  await shot(
    "Local demo • DeliveryMind recommends 6–8 PM and Gate 3 based on past attempts.",
  );
  await p.evaluate(() => scrollTo(0, 460));
  await shot(
    "Two failed noon attempts and a rejected entrance explain the change.",
  );
  await p.evaluate(() => scrollTo(0, 0));
  await click("Log outcome");
  await p.getByLabel("Delivery window").selectOption("2");
  await p.getByLabel("Entrance").selectOption("1");
  await p
    .getByLabel("Driver note")
    .fill("Gate 2 now accepts couriers. Ring once.");
  await shot(
    "Today the driver succeeds earlier, at Gate 2. Save the new evidence.",
  );
  await click("Save outcome");
  await p.getByText("DELIVERY #1025").waitFor();
  await click("New delivery");
  await p.getByLabel("Recipient").selectOption("0");
  await shot("Another driver gets a new order for the same recipient.", 4);
  await click("Create delivery");
  await check("3–5 PM");
  await check("Gate 2");
  await p.reload();
  await p.locator(".order").filter({ hasText: "#1032" }).click();
  await check("3–5 PM");
  await shot(
    "Even after reload, the new plan remembers the earlier window, Gate 2 and the driver note.",
    6,
  );
  await click("Analytics");
  await shot(
    "Track actual outcomes in the demo ledger. No projected savings are counted.",
    4,
  );
  await click("Dispatch");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForSelector(".metrics");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.screenshot({ path: ".frames/mobile.png", fullPage: true });
  await click("Ask assistant");
  await p.locator("form input").fill("Which gate?");
  await click("Ask");
  await p.getByText(/Local rules/).waitFor();
  writeFileSync(".frames/list.txt", script + "file " + (n - 1) + ".png\n");
  execFileSync(ffmpeg.path, [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "concat",
    "-i",
    ".frames/list.txt",
    "-vf",
    "fps=24,format=yuv420p",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-movflags",
    "+faststart",
    "demo.mp4",
  ]);
} finally {
  await browser?.close();
  server.kill();
}
