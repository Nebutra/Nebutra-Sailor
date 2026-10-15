// Thin wrapper over the Bailian CLI (`bl text chat`). Every call is logged with
// token usage so a run reports its real cost.
import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";

export const MODELS = {
  writer: "qwen3.8-max", // fact cards and extraction: recall quality matters most
  sampler: "qwen3.8-flash", // repeated typing samples; the judge is the cross-family check
  judge: "deepseek-v4-pro",
};

// ¥ per million tokens (bl model search, 2026-10-16).
const PRICE = {
  "qwen3.8-max": { in: 12, out: 36 },
  "deepseek-v4-pro": { in: 12, out: 24 },
  "qwen3.8-flash": { in: 0.8, out: 2.7 },
};

export const usage = { calls: 0, cny: 0 };

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn("bl", args, { env: { ...process.env, NO_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`bl exit ${code}: ${(out + err).slice(0, 500)}`))));
  });
}

function extractJson(text) {
  const t = text.replace(/```(?:json)?/g, "").trim();
  const start = t.search(/[[{]/);
  const end = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
  return JSON.parse(t.slice(start, end + 1));
}

/** One chat call that must return JSON. Retries twice on bad JSON or transport errors. */
export async function chatJson({ model, system, user, maxTokens = 4000, temperature, log, thinkingBudget = 1024 }) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const args = ["text", "chat", "--model", model, "--system", system, "--message", user, "--max-tokens", String(maxTokens), "--output", "json", "--timeout", "900"];
      // Qwen reasons by default and the CLI only honours a budget together with
      // --enable-thinking; uncapped it spent ~10k tokens and 3–5 min per call.
      if (model.startsWith("qwen")) args.push("--enable-thinking", "--thinking-budget", String(thinkingBudget));
      if (temperature !== undefined) args.push("--temperature", String(temperature));
      const raw = await run(args);
      const res = JSON.parse(raw.slice(raw.indexOf("{")));
      const u = res.usage ?? {};
      const price = PRICE[model] ?? { in: 0, out: 0 };
      const cny = ((u.prompt_tokens ?? 0) * price.in + (u.completion_tokens ?? 0) * price.out) / 1e6;
      usage.calls += 1;
      usage.cny += cny;
      if (log) appendFileSync(log, `${JSON.stringify({ at: new Date().toISOString(), model, in: u.prompt_tokens, out: u.completion_tokens, cny })}\n`);
      const choice = res.choices[0];
      if (choice.finish_reason === "length") throw new Error(`truncated at ${maxTokens} tokens (reasoning ${u.completion_tokens_details?.reasoning_tokens ?? "?"})`);
      return extractJson(choice.message.content);
    } catch (e) {
      lastErr = e;
      if (log) appendFileSync(log, `${JSON.stringify({ at: new Date().toISOString(), model, error: String(e.message).slice(0, 300) })}\n`);
    }
  }
  throw lastErr;
}

/** Run async jobs with bounded concurrency. */
export const failures = [];

export async function pool(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: limit }, async () => {
    while (i < items.length) {
      const idx = i++;
      try {
        results[idx] = await fn(items[idx], idx);
      } catch (e) {
        // One bad item must not abort a 200-item batch; it is retried on the next resumable run.
        failures.push({ index: idx, error: String(e?.message ?? e).slice(0, 200) });
      }
    }
  });
  await Promise.all(workers);
  return results;
}
