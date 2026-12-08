import { expect, test } from "@playwright/test"
import { ADMIN_CREDS, BACKEND_URL, LIMITED_ADMIN_CREDS } from "../support"
import { adminToken } from "./admin-helpers"

/** RBAC through the real API: team access is open to a super admin and closed (403) to a limited role. */
test.describe("admin RBAC", () => {
  test.skip(({ isMobile }) => isMobile, "API checks run once, on desktop")

  test("unauthenticated admin API calls are rejected", async ({ request }) => {
    const res = await request.get(`${BACKEND_URL}/admin/rbac/users`)
    expect([401, 403]).toContain(res.status())
  })

  test("super admin can read team access", async ({ request }) => {
    test.skip(!ADMIN_CREDS, "Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD in apps/e2e/.env")
    const token = await adminToken(request, ADMIN_CREDS!)
    const headers = { Authorization: `Bearer ${token}` }
    expect((await request.get(`${BACKEND_URL}/admin/rbac/me`, { headers })).status()).toBe(200)
    expect((await request.get(`${BACKEND_URL}/admin/rbac/users`, { headers })).status()).toBe(200)
  })

  test("limited role gets 403 on team access but can read its own access", async ({ request }) => {
    test.skip(!LIMITED_ADMIN_CREDS, "Set E2E_ADMIN_LIMITED_EMAIL / E2E_ADMIN_LIMITED_PASSWORD in apps/e2e/.env")
    const token = await adminToken(request, LIMITED_ADMIN_CREDS!)
    const headers = { Authorization: `Bearer ${token}` }
    expect((await request.get(`${BACKEND_URL}/admin/rbac/me`, { headers })).status()).toBe(200)
    expect((await request.get(`${BACKEND_URL}/admin/rbac/users`, { headers })).status()).toBe(403)
    expect((await request.get(`${BACKEND_URL}/admin/rbac/audit-logs`, { headers })).status()).toBe(403)
  })
})
