import { PointsAdjustError, validateAdjustInput } from "../../src/lib/loyalty/admin-service"

describe("validateAdjustInput", () => {
  test("accepts a signed whole number and a trimmed reason", () => {
    expect(validateAdjustInput({ points: -25, reason: "  Koreksi input  " })).toEqual({
      points: -25,
      reason: "Koreksi input",
    })
  })

  test.each([
    [{ points: 0, reason: "Alasan valid" }, "INVALID_POINTS"],
    [{ points: 1.5, reason: "Alasan valid" }, "INVALID_POINTS"],
    [{ points: 1_000_001, reason: "Alasan valid" }, "INVALID_POINTS"],
    [{ points: "abc", reason: "Alasan valid" }, "INVALID_POINTS"],
    [{ points: 10, reason: "abc" }, "INVALID_REASON"],
    [{ points: 10, reason: "x".repeat(301) }, "INVALID_REASON"],
    [{ points: 10 }, "INVALID_REASON"],
  ])("rejects %j", (body, code) => {
    let caught: unknown
    try {
      validateAdjustInput(body)
    } catch (err) {
      caught = err
    }
    expect(caught).toBeInstanceOf(PointsAdjustError)
    expect(caught).toMatchObject({ status: 400, code })
  })
})
