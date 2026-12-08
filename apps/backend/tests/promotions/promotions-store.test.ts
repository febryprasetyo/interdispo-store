const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
  }),
}))

import {
  listActivePublicPromotions,
  validatePromotionCode,
} from "../../src/lib/promotions"

describe("promotions-store (DB lookup & evaluation)", () => {
  beforeEach(() => jest.clearAllMocks())

  test("listActivePublicPromotions maps rows and extracts min_subtotal from rules & metadata", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            id: "promo_1",
            code: "MEDIS10",
            type: "standard",
            status: "active",
            is_automatic: false,
            limit: 100,
            used: 5,
            metadata: { title: "Diskon Medis 10%", min_subtotal: "200000" },
            method_type: "percentage",
            method_value: "10",
            target_type: "order",
            allocation: "across",
            max_quantity: null,
            campaign_name: "Promo Kampanye",
            campaign_description: "Hemat 10%",
            starts_at: "2026-12-01T00:00:00Z",
            ends_at: "2026-12-31T23:59:59Z",
            budget_limit: null,
            budget_used: null,
          },
          {
            id: "promo_2",
            code: "ONGKIR20",
            type: "standard",
            status: "active",
            is_automatic: false,
            limit: null,
            used: 0,
            metadata: null,
            method_type: "fixed",
            method_value: "20000",
            target_type: "shipping_methods",
            allocation: null,
            max_quantity: 1,
            campaign_name: null,
            campaign_description: null,
            starts_at: null,
            ends_at: null,
            budget_limit: "50",
            budget_used: "10",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          { promotion_id: "promo_2", attribute: "subtotal", operator: "gt", value: "149999" },
        ],
      })

    const promos = await listActivePublicPromotions()
    expect(promos).toHaveLength(2)
    expect(promos[0]).toMatchObject({
      code: "MEDIS10",
      title: "Diskon Medis 10%",
      application_method: { type: "percentage", value: 10, target_type: "order", min_subtotal: 200000 },
    })
    expect(promos[1]).toMatchObject({
      code: "ONGKIR20",
      title: "ONGKIR20",
      budget_limit: 50,
      budget_used: 10,
      application_method: { type: "fixed", value: 20000, target_type: "shipping", min_subtotal: 150000 },
    })
  })

  test("validatePromotionCode handles empty code, unknown code, and valid code calculation", async () => {
    await expect(validatePromotionCode({ code: "  ", subtotal: 100000 })).resolves.toMatchObject({
      is_valid: false,
      discount_amount: 0,
    })

    mockQuery.mockResolvedValueOnce({ rows: [] })
    await expect(validatePromotionCode({ code: "NOPE", subtotal: 100000 })).resolves.toMatchObject({
      is_valid: false,
      message: "Kode promo tidak ditemukan.",
    })

    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            id: "promo_1",
            code: "HEMAT10",
            type: "standard",
            status: "active",
            is_automatic: false,
            limit: 100,
            used: 1,
            metadata: null,
            method_type: "percentage",
            method_value: "10",
            target_type: "order",
            allocation: "across",
            max_quantity: null,
            campaign_name: null,
            campaign_description: null,
            starts_at: null,
            ends_at: null,
            budget_limit: null,
            budget_used: null,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] })

    const res = await validatePromotionCode({ code: "hemat10", subtotal: 150000, shippingFee: 12000 })
    expect(res).toMatchObject({
      is_valid: true,
      discount_amount: 15000,
      order_discount_amount: 15000,
    })
  })
})
