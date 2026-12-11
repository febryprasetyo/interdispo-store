import {
  generateTemporaryPassword,
  getStaffPasswordPolicyError,
  readAdminAccountState,
  withAccountState,
} from "../../src/lib/rbac-account/account-state"
import { buildActivationUrl } from "../../src/lib/rbac-account/staff-account-service"

describe("Staff account lifecycle state", () => {
  test("accounts without lifecycle metadata are treated as active (legacy staff)", () => {
    expect(readAdminAccountState(null).status).toBe("active")
    expect(readAdminAccountState({ interdispo_access: {} }).status).toBe("active")
  })

  test("reads pending / disabled state and ignores invalid status values", () => {
    expect(
      readAdminAccountState({ interdispo_account: { status: "pending_activation" } }).status
    ).toBe("pending_activation")
    const disabled = readAdminAccountState({
      interdispo_account: {
        status: "disabled",
        status_before_disable: "active",
        disabled_reason: "resign",
      },
    })
    expect(disabled.status).toBe("disabled")
    expect(disabled.status_before_disable).toBe("active")
    expect(disabled.disabled_reason).toBe("resign")
    expect(readAdminAccountState({ interdispo_account: { status: "root" } }).status).toBe("active")
  })

  test("withAccountState preserves other metadata keys", () => {
    const next = withAccountState(
      { interdispo_access: { role: "admin_cs" }, other: 1 },
      { status: "disabled" }
    )
    expect(next.other).toBe(1)
    expect(next.interdispo_access).toEqual({ role: "admin_cs" })
    expect(next.interdispo_account).toEqual({ status: "disabled" })
  })
})

describe("Staff password policy", () => {
  test.each([
    ["short1", "minimal 10"],
    ["abcdefghijkl", "huruf dan angka"],
    ["123456789012", "huruf dan angka"],
  ])("rejects %s", (password, expected) => {
    expect(getStaffPasswordPolicyError(password)).toContain(expected)
  })

  test("rejects password equal to email and accepts a strong password", () => {
    expect(getStaffPasswordPolicyError("staf1234@x.id", "STAF1234@x.id")).toContain("email")
    expect(getStaffPasswordPolicyError("StafBaru2026x", "staf@x.id")).toBeNull()
  })

  test("generated temporary passwords satisfy the policy and are unique", () => {
    const seen = new Set<string>()
    for (let i = 0; i < 200; i += 1) {
      const pw = generateTemporaryPassword()
      expect(pw).toMatch(/^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/)
      expect(getStaffPasswordPolicyError(pw)).toBeNull()
      seen.add(pw)
    }
    expect(seen.size).toBe(200)
  })

  test("activation URL points to the Admin login screen", () => {
    expect(buildActivationUrl("https://api.interdispo.co.id/", "abc_123")).toBe(
      "https://api.interdispo.co.id/app/login?aktivasi=abc_123"
    )
  })
})
