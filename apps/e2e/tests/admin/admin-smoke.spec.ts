import { expect, test } from "@playwright/test"
import { ADMIN_CREDS, ADMIN_URL, trackPageErrors } from "../support"
import { loginAdminUi } from "./admin-helpers"

/** Read-only admin smoke: login and the custom Interdispo pages render without crashing. */
test.describe("admin smoke", () => {
  test.skip(!ADMIN_CREDS, "Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD in apps/e2e/.env")
  test.skip(({ isMobile }) => isMobile, "Admin is a desktop tool")

  test("wrong password stays on the login page", async ({ page }) => {
    await page.goto(`${ADMIN_URL}/login`)
    await page.locator("#interdispo-login-email").fill(ADMIN_CREDS!.email)
    await page.locator("#interdispo-login-password").fill(`${ADMIN_CREDS!.password}-wrong`)
    await page.locator("form", { has: page.locator("#interdispo-login-email") }).locator('button[type="submit"]').click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  for (const route of ["overview", "catalog-products", "interdispo-orders", "shipping", "returns", "opname", "master-akd"]) {
    test(`custom page /app/${route} renders`, async ({ page }) => {
      const errors = trackPageErrors(page)
      await loginAdminUi(page, ADMIN_CREDS!)
      const res = await page.goto(`${ADMIN_URL}/${route}`)
      expect(res?.status() ?? 200).toBeLessThan(400)
      await expect(page.locator("main, [role='main']").first()).toBeVisible()
      await expect(page.getByText(/something went wrong|terjadi kesalahan/i)).toHaveCount(0)
      expect(errors).toEqual([])
    })
  }
})
