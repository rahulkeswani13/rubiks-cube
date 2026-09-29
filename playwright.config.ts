import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:4173",
  },
  webServer: {
    command: "npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    {
      name: "chromium-desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
      testIgnore: /visual\.spec\.ts/,
    },
    {
      name: "chromium-mobile",
      use: { ...devices["Pixel 7"] },
      testIgnore: [/visual\.spec\.ts/, /gestures\.spec\.ts/],
    },
    {
      name: "webkit-mobile",
      use: { ...devices["iPhone 14"] },
      testIgnore: [/visual\.spec\.ts/, /gestures\.spec\.ts/],
    },
    {
      name: "visual",
      use: {
        browserName: "chromium",
        viewport: { width: 1440, height: 900 },
      },
      testMatch: /visual\.spec\.ts/,
    },
  ],
});
