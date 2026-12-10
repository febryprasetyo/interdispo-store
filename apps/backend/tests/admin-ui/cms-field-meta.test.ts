import { charCounter } from "../../src/admin/components/cms/shared/cms-field-meta"

describe("charCounter", () => {
  it("null without max", () => expect(charCounter(5)).toBeNull())
  it("muted below 90%", () => expect(charCounter(53, 60)).toEqual({ text: "53/60", tone: "muted" }))
  it("warning at 90%", () => expect(charCounter(54, 60)).toEqual({ text: "54/60", tone: "warning" }))
  it("warning at the limit", () => expect(charCounter(60, 60)).toEqual({ text: "60/60", tone: "warning" }))
  it("danger above the limit", () => expect(charCounter(61, 60)).toEqual({ text: "61/60", tone: "danger" }))
})
