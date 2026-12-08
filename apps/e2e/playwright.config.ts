import { existsSync } from "node:fs"
import { join } from "node:path"
import { defineConfig, devices } from "@playwright/test"

// Local credentials and switches live in apps/e2e/.env (gitignored, see .env.example).
const envFile = join(__dirname, ".env")
if (existsSync(envFile)) process.loadEnvFile(envFile)

/**
 * A5 end-to-end tests. Targets a running stack (default: local sandbox, storefront :3000 / Medusa :9000).
 *
 * - Read-only specs are safe against any environment.
 * - Specs tagged `@write` create orders/customers and trigger real Midtrans sandbox transactions,
 *   e-mail (Resend) and WhatsApp (WAHA) messages. They are skipped unless E2E_ALLOW_WRITES=1.
 * - WebKit projects need system libraries; enable with E2E_WEBKIT=1 (CI installs them with --with-deps).
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000"
const withWebkit = process.env.E2E_WEBKIT === "1"
const mobile375 = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }

export default defineConfig({
  testDir: "./tests",
  outputDir: "./reports/artifacts",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [
    ["list"],
    ["html", { outputFolder: "reports/html", open: "never" }],
    ["junit", { outputFile: "reports/junit/e2e.xml" }],
  ],
  use: {
    baseURL,
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
    trace: "retain-on-failure",
    video: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-mobile-375", use: { ...devices["Desktop Chrome"], ...mobile375 } },
    ...(withWebkit
      ? [
          { name: "webkit-desktop", use: { ...devices["Desktop Safari"] } },
          { name: "webkit-iphone", use: { ...devices["iPhone 13"] } },
        ]
      : []),
  ],
})
