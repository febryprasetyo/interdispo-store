import { buildConsentRecord } from "../../src/lib/compliance/consent"

describe("buildConsentRecord (provable consent, UU PDP)", () => {
  const now = new Date("2026-12-08T03:00:00.000Z")

  it("records when consent was given and which policy texts were shown", async () => {
    const query = jest.fn().mockResolvedValue({
      rows: [
        { slug: "kebijakan-privasi", updated_at: "2026-12-07T02:58:47.544Z" },
        { slug: "syarat-ketentuan", updated_at: new Date("2026-12-01T00:00:00.000Z") },
      ],
    })
    await expect(buildConsentRecord("checkout", { query } as never, now)).resolves.toEqual({
      privacy_consent_at: "2026-12-08T03:00:00.000Z",
      privacy_policy_version: "2026-12-07T02:58:47.544Z",
      terms_version: "2026-12-01T00:00:00.000Z",
      consent_source: "checkout",
    })
    expect(query.mock.calls[0][1]).toEqual([["kebijakan-privasi", "syarat-ketentuan"]])
  })

  it("marks a missing page as unpublished instead of failing the order", async () => {
    const query = jest.fn().mockResolvedValue({ rows: [] })
    const record = await buildConsentRecord("register", { query } as never, now)
    expect(record).toMatchObject({ privacy_policy_version: "unpublished", terms_version: "unpublished", consent_source: "register" })
  })
})
