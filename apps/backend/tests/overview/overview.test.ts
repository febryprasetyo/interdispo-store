import {
  buildDailyTrendSeries,
  computeCategorySalesPercentages,
  mapLowStockRow,
  mapRecentOrderRow,
  mapTopProductRow,
  parseOverviewRangeDays,
} from "../../src/lib/overview/overview-queries"

describe("Admin Overview Aggregation Helpers", () => {
  test("parseOverviewRangeDays maps 7d, 30d, 90d and defaults to 30", () => {
    expect(parseOverviewRangeDays("7d")).toBe(7)
    expect(parseOverviewRangeDays("90d")).toBe(90)
    expect(parseOverviewRangeDays("30d")).toBe(30)
    expect(parseOverviewRangeDays("invalid")).toBe(30)
    expect(parseOverviewRangeDays(undefined)).toBe(30)
  })

  test("buildDailyTrendSeries fills missing days with zero revenue and orders", () => {
    const nowMs = Date.UTC(2026, 11, 1, 5, 0, 0) // 2026-12-01 12:00 WIB
    const series = buildDailyTrendSeries(
      3,
      [
        { day_key: "2026-11-29", revenue: "150000", orders_count: "2" },
        { day_key: "2026-12-01", revenue: "300000", orders_count: "3" },
      ],
      nowMs
    )

    expect(series).toHaveLength(3)
    expect(series[0]).toEqual({
      date: "2026-11-29",
      label: "29 Nov",
      revenue: 150000,
      ordersCount: 2,
    })
    expect(series[1]).toEqual({
      date: "2026-11-30",
      label: "30 Nov",
      revenue: 0,
      ordersCount: 0,
    })
    expect(series[2]).toEqual({
      date: "2026-12-01",
      label: "1 Des",
      revenue: 300000,
      ordersCount: 3,
    })
  })

  test("computeCategorySalesPercentages computes share percentages accurately", () => {
    const sales = computeCategorySalesPercentages([
      { category_name: "Alat Suntik & Infus", revenue: "750000", orders_count: "5" },
      { category_name: "Perawatan Luka", revenue: "250000", orders_count: "2" },
    ])

    expect(sales[0].percentage).toBe(75)
    expect(sales[1].percentage).toBe(25)

    const empty = computeCategorySalesPercentages([
      { category_name: null, revenue: "0", orders_count: "0" },
    ])
    expect(empty[0].percentage).toBe(0)
    expect(empty[0].categoryName).toBe("Perlengkapan Medis Lainnya")
  })

  test("mapLowStockRow, mapTopProductRow, and mapRecentOrderRow normalize fields cleanly", () => {
    const lowStock = mapLowStockRow({
      variant_id: "var_1",
      product_id: "prod_1",
      product_title: "Spuit 3ml",
      variant_title: "Box 100 pcs",
      sku: "SP-3ML",
      stocked_quantity: "12",
      reserved_quantity: "4",
    })
    expect(lowStock.availableQuantity).toBe(8)
    expect(lowStock.title).toBe("Spuit 3ml (Box 100 pcs)")

    const topProd = mapTopProductRow({
      product_id: "prod_1",
      sku: "SP-3ML",
      title: "Spuit 3ml",
      category_name: "Alat Suntik",
      nie_akd_akl: "AKD 20902123456",
      units_sold: "40",
      revenue: "2400000",
    })
    expect(topProd.nieAkdAkl).toBe("AKD 20902123456")
    expect(topProd.unitsSold).toBe(40)

    const recent = mapRecentOrderRow({
      order_id: "ord_1",
      display_id: "IDP-20261201-ABCD",
      created_at: "2026-12-01T08:00:00.000Z",
      customer_name: "RS Harapan",
      customer_phone: "08123456789",
      primary_item_title: "Spuit 3ml",
      item_count: "3",
      payment_method: "qris",
      payment_status: "settlement",
      courier_name: "JNE",
      waybill_id: "JNE123",
      shipping_status: "in_transit",
      gross_amount: "350000",
    })
    expect(recent.grossAmount).toBe(350000)
    expect(recent.waybillId).toBe("JNE123")
  })
})
