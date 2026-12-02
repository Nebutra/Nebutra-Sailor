/**
 * Capture the /home and /investors workstation shots from the real built multi-tab product UI
 * (`apps/kcq/dist/app`), backed by live read-only market routes on `kcq.nebutra.com`, in both
 * light and dark modes. Opens three multi-market tabs (`600519`, `BTCUSDT`, `AAPL`), adds BOLL and
 * MACD, draws a trend line, opens the Agent panel, and writes the responsive WebP files used by
 * `src/public/components/workstation-shot.vue`.
 */
import { mkdtempSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const distRoot = resolve(root, "dist");
const out = resolve(root, "src/public/home/workstation");
const remoteOrigin = process.argv[2] ?? "https://kcq.nebutra.com";
const scratch = mkdtempSync(join(tmpdir(), "kcq-workstation-"));

const sseClients = new Set();
const server = createServer(async (req, res) => {
  const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
  const { pathname } = reqUrl;
  if (pathname.endsWith("/stream") || pathname.endsWith("/quotes")) {
    const instruments = (reqUrl.searchParams.get("instruments") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const period = reqUrl.searchParams.get("period");
    const adjustment = reqUrl.searchParams.get("adjustment");
    const barAggregation = reqUrl.searchParams.get("barAggregation");
    const hello = {
      type: "hello",
      seq: 1,
      ts: Date.now(),
      instruments,
      snapshotSize: 0,
      ...(period && adjustment && barAggregation ? { period, adjustment, barAggregation } : {}),
    };
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
      "access-control-allow-origin": "*",
    });
    res.write(`data: ${JSON.stringify(hello)}\n\n`);
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
    return;
  }
  const file = ["/app", "/settings/profile"].includes(pathname) ? "/index.html" : pathname;
  const target = resolve(distRoot, `.${decodeURIComponent(file)}`);
  if (!target.startsWith(`${distRoot}/`)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(target);
    const ext = file.split(".").at(-1) ?? "";
    const contentType =
      {
        html: "text/html",
        js: "text/javascript",
        css: "text/css",
        json: "application/json",
        svg: "image/svg+xml",
        woff2: "font/woff2",
        webp: "image/webp",
        png: "image/png",
      }[ext] ?? "application/octet-stream";
    res.writeHead(200, { "content-type": contentType }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise((accept, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", accept);
});
const address = server.address();
const localOrigin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 3199}`;

async function capture(theme) {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 852 },
    deviceScaleFactor: 2,
    colorScheme: theme,
    locale: "zh-CN",
  });
  const page = await context.newPage();

  await page.route("https://auth.nebutra.com/**", (route) =>
    route.fulfill({
      status: 200,
      json: null,
      headers: {
        "access-control-allow-origin": localOrigin,
        "access-control-allow-credentials": "true",
      },
    }),
  );
  await page.route(`${localOrigin}/market/**`, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith("/market/byok/")) {
      return route.fulfill({ status: 200, json: { connections: [], canManage: false } });
    }
    if (url.pathname.endsWith("/stream") || url.pathname.endsWith("/quotes")) {
      return route.continue();
    }
    try {
      const upstream = await route.fetch({
        url: remoteOrigin + url.pathname + url.search,
        timeout: 20_000,
      });
      return route.fulfill({ response: upstream });
    } catch {
      return route.fulfill({ status: 503, body: "" });
    }
  });

  await page.goto(`${localOrigin}/app`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "选择商品", exact: true }).waitFor({ timeout: 30_000 });

  // Tab 1: 600519 · 贵州茅台
  await page.getByRole("button", { name: /贵州茅台/ }).click();
  await page.locator(".tab-bar__label", { hasText: "600519" }).waitFor({ timeout: 20_000 });
  await page.waitForTimeout(1500);

  // Tab 2: BTCUSDT · BTC / USDT
  await page.getByRole("button", { name: "新建标签页", exact: true }).click();
  await page.getByRole("button", { name: /BTC \/ USDT/ }).waitFor({ timeout: 15_000 });
  await page.getByRole("button", { name: /BTC \/ USDT/ }).click();
  await page.locator(".tab-bar__label", { hasText: "BTCUSDT" }).waitFor({ timeout: 20_000 });

  // Tab 3: AAPL · Apple
  await page.getByRole("button", { name: "新建标签页", exact: true }).click();
  await page.getByRole("button", { name: /Apple/ }).waitFor({ timeout: 15_000 });
  await page.getByRole("button", { name: /Apple/ }).click();
  await page.locator(".tab-bar__label", { hasText: "AAPL" }).waitFor({ timeout: 20_000 });

  // Return to Tab 1 (600519 · 贵州茅台)
  await page.locator(".tab-bar__tab", { hasText: "600519" }).first().click();
  await page.waitForTimeout(1500);

  // Add BOLL and MACD indicators
  await page.getByRole("button", { name: "指标", exact: true }).click();
  const indDialog = page.getByRole("dialog");
  await indDialog.waitFor();
  const indSearch = indDialog.locator(".search-field input").first();
  for (const name of ["BOLL", "MACD"]) {
    await indSearch.fill(name);
    await page.waitForTimeout(300);
    await indDialog.getByText(new RegExp(name)).first().click();
    await page.waitForTimeout(200);
  }
  await page.keyboard.press("Escape");
  await indDialog.waitFor({ state: "hidden" });
  await page.waitForTimeout(1500);

  // Open Agent panel on the right
  await page.getByRole("button", { name: "Agent", exact: true }).click();
  await page.getByRole("complementary", { name: "Agent", exact: true }).waitFor();
  await page.waitForTimeout(1200);

  // Draw one clean trend line across the main candlestick pane
  const trendTool = page.locator('[aria-label="线段"]').first();
  if (await trendTool.count()) {
    await trendTool.click();
    await page.mouse.click(290, 560);
    await page.mouse.click(790, 390);
    const cursorTool = page.locator('[aria-label="光标"]').first();
    if (await cursorTool.count()) await cursorTool.click();
  }
  await page.mouse.move(1220, 260);
  await page
    .waitForFunction(
      () =>
        Array.from(document.querySelectorAll('.symbol-avatar img[src*="moutai.svg"]')).some(
          (img) => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0,
        ),
      { timeout: 10_000 },
    )
    .catch(() => {});
  await page.waitForTimeout(800);

  const png = join(scratch, `${theme}.png`);
  await page.screenshot({ path: png });
  await browser.close();

  for (const width of [1200, 2400]) {
    await sharp(png)
      .resize({ width })
      .webp({ quality: width > 1500 ? 76 : 82, effort: 6 })
      .toFile(join(out, `workstation-${theme}-${width}.webp`));
  }
}

try {
  for (const theme of ["dark", "light"]) {
    await capture(theme);
  }
  console.log(`wrote multi-tab workstation shots to ${out}`);
} finally {
  for (const res of sseClients) {
    res.end();
  }
  sseClients.clear();
  server.close();
}
