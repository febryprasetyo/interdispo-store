#!/usr/bin/env node
// Measures the content height of the "Tampilan Toko" CMS pages in the sandbox Admin (1440x900).
// Usage: node apps/e2e/scripts/measure-cms-pages.mjs [baseUrl]   (default http://192.168.10.23:9000)
// Logs in once through the demo "Masuk Cepat" Super Admin preset (rate-limited, 5/min) and reuses the context.
// Not run in CI. Never prints credentials. All list rows stay closed (default state, no clicks).
import { chromium } from "playwright"

const baseUrl = (process.argv[2] ?? "http://192.168.10.23:9000").replace(/\/+$/, "")
const VIEWPORT = { width: 1440, height: 900 }
const ALLOWED_HOSTS = new Set([new URL(baseUrl).host, "fonts.googleapis.com", "fonts.gstatic.com"])

// The SDD section 1 baseline has no numbers for top-utility-bar, featured-categories and category-showcases:
// their limits are the measured height (973 / 717 / 421 px) + 10%.
const PAGES = [
  { page: "top-utility-bar", path: "/app/cms/top-utility-bar", max: 1070 },
  { page: "hero-slider", path: "/app/cms/hero-slider", max: 1100 },
  { page: "trust-pillars", path: "/app/cms/trust-pillars", max: 1100 },
  { page: "featured-categories", path: "/app/cms/featured-categories", max: 789 },
  { page: "best-deals", path: "/app/cms/best-deals" },
  { page: "best-sellers", path: "/app/cms/best-sellers" },
  { page: "category-showcases", path: "/app/cms/category-showcases", max: 464 },
  ...["header", "gudang", "cs", "jaminan", "faq"].map((tab) => ({
    page: "store-location",
    tab,
    path: `/app/cms/store-location?bagian=${tab}`,
    max: 1400,
  })),
  // store-settings tabs are internal state (no ?bagian=), so only the default Brand tab is measured.
  { page: "store-settings", tab: "branding", path: "/app/cms/store-settings", max: 1217 },
]

/** Runs in the browser: returns { height, method } for the main content of the current page. */
function measureInPage() {
  const h1 = document.querySelector("h1")
  if (!h1) return { height: 0, method: "no-h1" }
  const scrollable = (el) => /(auto|scroll)/.test(getComputedStyle(el).overflowY)
  const label = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${typeof el.className === "string" && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : ""}`
  const hasSidebar = (el) => el.querySelector("nav, aside") !== null
  // Nearest scrollable ancestor is the container; never walk further out.
  let container = h1.parentElement
  while (container && container !== document.body && !scrollable(container)) container = container.parentElement
  if (!container || container === document.body) {
    // No scrollable ancestor: climb from the h1 only while the node stays free of the sidebar.
    container = h1.parentElement
    while (container.parentElement && container.parentElement !== document.body && !hasSidebar(container.parentElement)) {
      container = container.parentElement
    }
  }
  if (hasSidebar(container)) return { height: -1, method: `${label(container)} contains sidebar` }
  if (container.scrollHeight > container.clientHeight) {
    return { height: container.scrollHeight, method: `scrollHeight of ${label(container)}` }
  }
  let wrapper = container
  while (wrapper.children.length === 1) wrapper = wrapper.firstElementChild
  const last = wrapper.lastElementChild ?? wrapper
  const bottom = last.getBoundingClientRect().bottom - container.getBoundingClientRect().top
  return { height: Math.round(bottom), method: `lastChildBottom in ${label(container)}` }
}

const fmt = (n) => n.toLocaleString("id-ID")

const browser = await chromium.launch()

try {
  const context = await browser.newContext({ viewport: VIEWPORT })
  const page = await context.newPage()
  const hosts = new Set()
  page.on("request", (req) => {
    try { hosts.add(new URL(req.url()).host) } catch { /* ignore data: urls */ }
  })
  await page.goto(`${baseUrl}/app/login`, { waitUntil: "networkidle" })
  const foreign = [...hosts].filter((h) => h && !ALLOWED_HOSTS.has(h))
  if (foreign.length > 0) {
    console.error(`Abort: login page requested unexpected host(s): ${foreign.join(", ")}`)
    process.exitCode = 2
    throw new Error("host-check failed")
  }
  const preset = page.locator("button[data-demo-login-email]").filter({ hasText: "Super Admin" }).first()
  await preset.waitFor({ timeout: 15000 })
  await preset.click()
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30000 })

  const rows = []
  for (const entry of PAGES) {
    await page.goto(`${baseUrl}${entry.path}`, { waitUntil: "networkidle" })
    await page.waitForSelector("h1", { timeout: 20000 })
    if (!page.url().includes(entry.path.split("?")[0])) throw new Error(`Unexpected URL for ${entry.page}: ${new URL(page.url()).pathname}`)
    await page.waitForTimeout(600)
    const { height, method } = await page.evaluate(measureInPage)
    const status = entry.max === undefined ? "n/a" : height >= 0 && height <= entry.max ? "PASS" : "FAIL"
    if (status === "FAIL" || height < 0) process.exitCode ||= 3
    rows.push({ page: entry.page, tab: entry.tab ?? "-", height, method, status, max: entry.max })
  }

  console.log("page | tab | contentHeight | screens@900 | limit | status | method")
  for (const r of rows) {
    console.log(`${r.page} | ${r.tab} | ${fmt(r.height)} px | ${(r.height / VIEWPORT.height).toFixed(1)} | ${r.max ?? "-"} | ${r.status} | ${r.method}`)
  }
} catch (err) {
  if (process.exitCode !== 2) {
    console.error(`Measurement failed: ${err instanceof Error ? err.message : String(err)}`)
    process.exitCode = 1
  }
} finally {
  await browser.close()
}
