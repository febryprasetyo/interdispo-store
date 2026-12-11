/**
 * "Environment" section (Production / Sandbox) inside the store menu that opens from the Interdispo
 * logo, placed right below "Pengaturan toko". Super Admin only: admin-chrome.ts calls this for Super
 * Admins, and /admin/interdispo/environment only returns switch URLs to Super Admin.
 * Picking the other environment opens the same Admin page on that environment's origin.
 */
type AppEnvironment = "production" | "sandbox"

interface EnvironmentInfo {
  environment: AppEnvironment
  switchUrls: Partial<Record<AppEnvironment, string>>
  paymentLive: boolean
}

const SECTION_ATTR = "data-interdispo-env-section"
const LABELS: Record<AppEnvironment, string> = { production: "Production", sandbox: "Sandbox" }
const STORE_SETTINGS_LABELS = new Set(["pengaturan toko", "store settings"])

let info: EnvironmentInfo | null = null
let loading = false

async function loadEnvironmentInfo(onReady: () => void): Promise<void> {
  if (info || loading) return
  loading = true
  try {
    const res = await fetch("/admin/interdispo/environment", { credentials: "include", cache: "no-store" })
    if (res.ok) {
      info = (await res.json()) as EnvironmentInfo
      onReady()
    }
  } catch {
    // Switcher simply stays hidden when the environment endpoint is unavailable
  } finally {
    loading = false
  }
}

function switchTo(env: AppEnvironment): void {
  const target = info?.switchUrls[env]
  if (!target || env === info?.environment) return
  window.location.href = `${target}${window.location.pathname}${window.location.search}`
}

function buildRow(env: AppEnvironment): HTMLButtonElement {
  const active = env === info?.environment
  const available = active || Boolean(info?.switchUrls[env])
  const row = document.createElement("button")
  row.type = "button"
  row.disabled = !available
  row.setAttribute("aria-current", active ? "true" : "false")
  row.style.cssText = [
    "display:flex",
    "width:100%",
    "align-items:center",
    "gap:8px",
    "padding:6px 8px",
    "border-radius:6px",
    "font:500 13px/20px var(--id-font, system-ui, sans-serif)",
    "text-align:left",
    "border:none",
    "background:transparent",
    `color:${available ? "var(--fg-base)" : "var(--fg-disabled)"}`,
    `cursor:${available && !active ? "pointer" : "default"}`,
  ].join(";")

  const dot = document.createElement("span")
  dot.style.cssText = `width:8px;height:8px;border-radius:999px;flex-shrink:0;background:${
    env === "sandbox" ? "#F59E0B" : "#048987"
  }`
  const label = document.createElement("span")
  label.textContent = LABELS[env]
  label.style.flex = "1"
  row.append(dot, label)
  if (active) {
    const check = document.createElement("span")
    check.textContent = "Aktif"
    check.style.cssText = "font-size:11px;font-weight:600;color:var(--fg-interactive)"
    row.append(check)
  }

  if (available && !active) {
    row.addEventListener("mouseenter", () => (row.style.background = "var(--bg-base-hover)"))
    row.addEventListener("mouseleave", () => (row.style.background = "transparent"))
    row.addEventListener("click", () => switchTo(env))
  }
  return row
}

function buildSection(): HTMLDivElement {
  const section = document.createElement("div")
  section.setAttribute(SECTION_ATTR, "true")
  section.style.cssText = "padding:4px;border-top:1px solid var(--border-base);margin-top:4px"

  const title = document.createElement("div")
  title.textContent = "Environment"
  title.style.cssText =
    "padding:6px 8px 2px;font:600 11px/16px var(--id-font, system-ui, sans-serif);" +
    "letter-spacing:.04em;text-transform:uppercase;color:var(--fg-muted)"
  section.append(title, buildRow("production"), buildRow("sandbox"))

  if (info?.environment === "production" && !info.paymentLive) {
    const warn = document.createElement("div")
    warn.textContent = "Key live Midtrans belum diisi"
    warn.style.cssText =
      "margin:4px 8px 2px;padding:4px 8px;border-radius:6px;font-size:11px;" +
      "background:var(--id-warning-soft, #FEF3C7);color:var(--id-warning, #B45309)"
    section.append(warn)
  }
  return section
}

/** Inserts the Environment section below "Pengaturan toko" in an open store menu (Super Admin only). */
export function injectEnvironmentSection(menu: HTMLElement, rerun: () => void): void {
  if (menu.querySelector(`[${SECTION_ATTR}]`)) return
  if (!info) {
    void loadEnvironmentInfo(rerun)
    return
  }
  const storeSettings = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]')).find((item) =>
    STORE_SETTINGS_LABELS.has((item.textContent ?? "").trim().toLowerCase())
  )
  if (!storeSettings) return
  storeSettings.insertAdjacentElement("afterend", buildSection())
}
