import {
  DEFAULT_SHIPPING_LABEL_SETTINGS,
  normalizeShippingLabelSettings,
  validateShippingLabelSettingsPayload,
} from "../../src/lib/checkout/shipping-label-settings-store"

describe("shipping-label-settings-store", () => {
  it("merges partial or empty stored payloads with defaults", () => {
    expect(normalizeShippingLabelSettings(null)).toEqual(DEFAULT_SHIPPING_LABEL_SETTINGS)
    expect(normalizeShippingLabelSettings(undefined)).toEqual(DEFAULT_SHIPPING_LABEL_SETTINGS)
    expect(
      normalizeShippingLabelSettings({
        showShippingFee: false,
        maskRecipientPhone: true,
        defaultPaperSize: "a4",
      })
    ).toEqual({
      ...DEFAULT_SHIPPING_LABEL_SETTINGS,
      showShippingFee: false,
      maskRecipientPhone: true,
      defaultPaperSize: "a4",
    })
  })

  it("falls back to defaults for malformed field types in stored payloads", () => {
    expect(
      normalizeShippingLabelSettings({
        showInsurance: "invalid",
        defaultPaperSize: "letter",
      })
    ).toEqual(DEFAULT_SHIPPING_LABEL_SETTINGS)
  })

  it("validates valid root and wrapped payloads", () => {
    const valid = {
      ...DEFAULT_SHIPPING_LABEL_SETTINGS,
      showInsuranceNominal: false,
      maskRecipientName: true,
    }
    const r1 = validateShippingLabelSettingsPayload(valid)
    expect(r1.success).toBe(true)
    if (r1.success) expect(r1.data).toEqual(valid)

    const r2 = validateShippingLabelSettingsPayload({ settings: valid })
    expect(r2.success).toBe(true)
    if (r2.success) expect(r2.data).toEqual(valid)
  })

  it("rejects invalid paper size or non-boolean flags", () => {
    const res = validateShippingLabelSettingsPayload({
      ...DEFAULT_SHIPPING_LABEL_SETTINGS,
      defaultPaperSize: "letter",
      showInsurance: "yes",
    })
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.issues.length).toBeGreaterThanOrEqual(2)
    }
  })
})
