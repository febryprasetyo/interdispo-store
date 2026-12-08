import { expect, type Page } from "@playwright/test"

export const ADMIN_URL = process.env.E2E_ADMIN_URL ?? "http://127.0.0.1:9000/app"
export const ALLOW_WRITES = process.env.E2E_ALLOW_WRITES === "1"
export const BACKEND_URL = process.env.E2E_BACKEND_URL ?? new URL(ADMIN_URL).origin

export interface AdminCredentials {
  email: string
  password: string
}

function credentials(emailVar: string, passwordVar: string): AdminCredentials | null {
  const email = process.env[emailVar]
  const password = process.env[passwordVar]
  return email && password ? { email, password } : null
}

export const ADMIN_CREDS = credentials("E2E_ADMIN_EMAIL", "E2E_ADMIN_PASSWORD")
export const LIMITED_ADMIN_CREDS = credentials("E2E_ADMIN_LIMITED_EMAIL", "E2E_ADMIN_LIMITED_PASSWORD")

/** First product that is in stock, taken from the public catalog API through the storefront proxy. */
export async function firstInStockProduct(page: Page): Promise<{ slug: string; title: string; price: number }> {
  const res = await page.request.get("/api/store/interdispo/products?inStock=true&limit=20")
  expect(res.ok()).toBeTruthy()
  const body = (await res.json()) as { products: Array<{ slug: string; title: string; price: number; stock: number }> }
  const product = body.products.find((p) => p.stock >= 3)
  if (!product) throw new Error("No product with stock >= 3 in this environment")
  return product
}

/** Parses "Rp 1.250.000" into 1250000. */
export function rupiahToNumber(text: string): number {
  return Number(text.replace(/[^\d]/g, ""))
}

/** Collects uncaught page errors so a spec can assert the page rendered without crashing. */
export function trackPageErrors(page: Page): string[] {
  const errors: string[] = []
  page.on("pageerror", (err) => errors.push(err.message))
  return errors
}
