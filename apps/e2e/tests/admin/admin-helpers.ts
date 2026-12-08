import { expect, type APIRequestContext, type Page } from "@playwright/test"
import { ADMIN_URL, BACKEND_URL, type AdminCredentials } from "../support"

/** Logs in through the Medusa admin login form and waits for the dashboard shell. */
export async function loginAdminUi(page: Page, creds: AdminCredentials): Promise<void> {
  await page.goto(`${ADMIN_URL}/login`)
  await page.locator("#interdispo-login-email").fill(creds.email)
  await page.locator("#interdispo-login-password").fill(creds.password)
  await page.locator("form", { has: page.locator("#interdispo-login-email") }).locator('button[type="submit"]').click()
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 })
}

/** Returns an admin bearer token from the email/password provider. */
export async function adminToken(request: APIRequestContext, creds: AdminCredentials): Promise<string> {
  const res = await request.post(`${BACKEND_URL}/auth/user/emailpass`, { data: creds })
  expect(res.ok(), `admin login failed with ${res.status()}`).toBeTruthy()
  const body = (await res.json()) as { token?: string }
  expect(body.token).toBeTruthy()
  return body.token as string
}
