import { trustPillarSummary } from "../../src/admin/components/cms/trust-pillars/trust-pillars-summary"

describe("trustPillarSummary", () => {
  it("maps title, one-line description, icon and active", () =>
    expect(trustPillarSummary({ id: "1", title: " Resmi AKD ", description: "100% produk\nterdaftar", iconName: "ShieldCheck", iconBg: "", iconColor: "", isActive: false, sortOrder: 1 }))
      .toEqual({ title: "Resmi AKD", subtitle: "100% produk terdaftar", iconName: "ShieldCheck", active: false }))
})
