import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4173;
const server = spawn(
  "npm",
  ["run", "preview", "--", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
  { stdio: "inherit" },
);

try {
  await waitFor(`http://127.0.0.1:${port}/`);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`http://127.0.0.1:${port}/?og=1`);
  await page.locator("[data-og-ready='true']").waitFor({ timeout: 15000 });
  await page.waitForTimeout(600);
  await page.locator(".og-frame").screenshot({ path: "public/og.png" });
  await browser.close();
} finally {
  server.kill("SIGTERM");
}

function waitFor(url) {
  const deadline = Date.now() + 20000;
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const response = await fetch(url);
        if (response.ok) {
          resolve();
          return;
        }
      } catch {
        // Preview is still starting.
      }
      if (Date.now() > deadline) {
        reject(new Error(`Preview did not start at ${url}`));
        return;
      }
      setTimeout(tick, 200);
    };
    tick();
  });
}
