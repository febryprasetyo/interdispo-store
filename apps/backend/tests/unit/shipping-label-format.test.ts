import {
  DEFAULT_SHIPPING_LABEL_SETTINGS,
  formatLabelInsuranceValue,
  formatLabelItemLine,
  maskRecipientNameValue,
  maskRecipientPhoneValue,
} from "../../src/admin/components/shipping/shipping-label-format"

describe("shipping-label-format", () => {
  it("exposes expected default settings", () => {
    expect(DEFAULT_SHIPPING_LABEL_SETTINGS).toEqual({
      showInsurance: true,
      showInsuranceNominal: true,
      showShippingFee: true,
      showItemList: true,
      showItemDescription: true,
      showItemSku: true,
      showSenderPhone: true,
      showSenderAddress: true,
      maskRecipientPhone: false,
      maskRecipientName: false,
      defaultPaperSize: "thermal",
    })
  })

  it("masks Indonesian phone numbers keeping first 4 and last 2 chars", () => {
    expect(maskRecipientPhoneValue("081234567890")).toBe("0812******90")
    expect(maskRecipientPhoneValue("  081234567890  ")).toBe("0812******90")
    expect(maskRecipientPhoneValue("081234")).toBe("08****")
    expect(maskRecipientPhoneValue("123")).toBe("12****")
    expect(maskRecipientPhoneValue("12")).toBe("****")
    expect(maskRecipientPhoneValue("")).toBe("-")
    expect(maskRecipientPhoneValue("   ")).toBe("-")
  })

  it("masks recipient names per word keeping initial letter", () => {
    expect(maskRecipientNameValue("John Doe")).toBe("J****** D******")
    expect(maskRecipientNameValue("dr. Siti   Aminah")).toBe("d****** S****** A******")
    expect(maskRecipientNameValue("Budi")).toBe("B******")
    expect(maskRecipientNameValue("   ")).toBe("-")
  })

  it("formats insurance as nominal Rupiah or Ya/Tidak", () => {
    expect(formatLabelInsuranceValue(2000, true)).toBe("Rp 2.000")
    expect(formatLabelInsuranceValue(0, true)).toBe("Rp 0")
    expect(formatLabelInsuranceValue(2000, false)).toBe("Ya")
    expect(formatLabelInsuranceValue(0, false)).toBe("Tidak")
  })

  it("formats item lines according to description and SKU toggles", () => {
    const item = { title: "Sarung Tangan Nitril", sku: "SRG-001", quantity: 2 }
    expect(
      formatLabelItemLine(item, { showItemDescription: true, showItemSku: true })
    ).toBe("[SRG-001] 2x Sarung Tangan Nitril")
    expect(
      formatLabelItemLine(item, { showItemDescription: true, showItemSku: false })
    ).toBe("2x Sarung Tangan Nitril")
    expect(
      formatLabelItemLine(item, { showItemDescription: false, showItemSku: true })
    ).toBe("[SRG-001] 2x")
    expect(
      formatLabelItemLine(item, { showItemDescription: false, showItemSku: false })
    ).toBe("2x Item")
    expect(
      formatLabelItemLine(
        { title: "Kasa Steril", sku: null, quantity: 3 },
        { showItemDescription: true, showItemSku: true }
      )
    ).toBe("3x Kasa Steril")
    expect(
      formatLabelItemLine(
        { title: "Kasa Steril", sku: null, quantity: 3 },
        { showItemDescription: false, showItemSku: true }
      )
    ).toBe("3x Item")
  })
})
