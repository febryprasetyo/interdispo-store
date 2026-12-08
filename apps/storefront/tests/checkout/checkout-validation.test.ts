import { describe, expect, it } from "vitest"
import { validateCheckoutForm, type CheckoutValidationInput } from "@/components/checkout/checkout-validation"

const valid: CheckoutValidationInput = {
  customerName: "Budi Santoso",
  customerPhone: "0878-3492-8999",
  customerEmail: "budi@example.com",
  hasArea: true,
  streetAddress: "Jl. Rawagelam No. 1, dekat masjid",
  postalCode: "13930",
  hasRate: true,
  acceptedTerms: true,
}

describe("validateCheckoutForm", () => {
  it("accepts a complete form", () => {
    expect(validateCheckoutForm(valid)).toEqual({})
  })

  it("reports every missing field on an empty form", () => {
    const errors = validateCheckoutForm({
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      hasArea: false,
      streetAddress: "",
      postalCode: "",
      hasRate: false,
      acceptedTerms: false,
    })
    expect(Object.keys(errors).sort()).toEqual(
      ["acceptedTerms", "area", "customerEmail", "customerName", "customerPhone", "postalCode", "rate", "streetAddress"].sort()
    )
  })

  it.each<[keyof CheckoutValidationInput, unknown, string]>([
    ["customerName", " A ", "customerName"],
    ["customerPhone", "0812-345", "customerPhone"],
    ["customerPhone", "abcdefghijk", "customerPhone"],
    ["customerEmail", "budi.example.com", "customerEmail"],
    ["customerEmail", "   ", "customerEmail"],
    ["streetAddress", "  Jl. A  ", "streetAddress"],
    ["postalCode", "1393", "postalCode"],
    ["hasArea", false, "area"],
    ["hasRate", false, "rate"],
    ["acceptedTerms", false, "acceptedTerms"],
  ])("flags %s=%j as %s", (field, value, errorKey) => {
    const errors = validateCheckoutForm({ ...valid, [field]: value })
    expect(Object.keys(errors)).toEqual([errorKey])
  })

  it("counts only digits in the phone number", () => {
    expect(validateCheckoutForm({ ...valid, customerPhone: "+62 812 345 678" })).toEqual({})
  })
})
