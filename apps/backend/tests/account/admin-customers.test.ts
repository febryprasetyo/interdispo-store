import {
  AdminCustomerError,
  escapeCsvCell,
  exportAdminCustomersCsv,
  getAdminCustomerDetail,
  listAdminCustomers,
  updateAdminCustomer,
} from "../../src/lib/customers"

const mockQuery = jest.fn()
const mockConnect = jest.fn()
const mockClientQuery = jest.fn()
const mockClientRelease = jest.fn()

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
    connect: mockConnect,
  }),
}))

jest.mock("../../src/lib/account/address-service", () => ({
  listCustomerAddresses: jest.fn(async () => [
    {
      id: "caddr_1",
      label: "Klinik Utama",
      recipient_name: "Dr. Budi Santoso",
      phone: "081234567890",
      street_address: "Jl. Kesehatan No. 10",
      area_id: "IDNP6IDNC146IDND814IDZ10110",
      district: "Gambir",
      city: "Jakarta Pusat",
      province: "DKI Jakarta",
      postal_code: "10110",
      pinpoint_note: "Sebelah Apotek",
      is_default: true,
    },
  ]),
}))

const RECENT_DATE = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
const OLD_DATE = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()

const SAMPLE_CUSTOMER_ROWS = [
  {
    id: "cus_member_1",
    company_name: "Klinik Medika",
    first_name: "Budi",
    last_name: "Santoso",
    email: "budi@klinik.id",
    phone: "081234567890",
    has_account: true,
    metadata: { account_status: "active", admin_notes: "Pelanggan VIP" },
    created_at: OLD_DATE,
    orders_count: 3,
    paid_orders_count: 2,
    total_spent: "450000",
    addresses_count: 1,
    last_order_at: RECENT_DATE,
  },
  {
    id: "cus_guest_1",
    company_name: null,
    first_name: "Siti",
    last_name: "Rahma",
    email: "siti@example.com",
    phone: "+6281398765432",
    has_account: false,
    metadata: {},
    created_at: OLD_DATE,
    orders_count: 1,
    paid_orders_count: 1,
    total_spent: "120000",
    addresses_count: 0,
    last_order_at: OLD_DATE,
  },
  {
    id: "cus_suspended_1",
    company_name: null,
    first_name: "=CMD",
    last_name: "User",
    email: "suspend@example.com",
    phone: "invalid-phone",
    has_account: true,
    metadata: { account_status: "suspended", suspended_reason: "Fraud terindikasi" },
    created_at: OLD_DATE,
    orders_count: 0,
    paid_orders_count: 0,
    total_spent: "0",
    addresses_count: 0,
    last_order_at: null,
  },
]

const SAMPLE_GROUPS = [
  { id: "cg_vip", name: "Klinik VIP" },
  { id: "cg_b2b", name: "Rumah Sakit" },
]

const SAMPLE_MEMBERSHIPS = [
  { customer_id: "cus_member_1", id: "cg_vip", name: "Klinik VIP" },
]

function setupListMocks() {
  mockQuery.mockImplementation(async (sql: string) => {
    if (sql.includes("FROM customer c")) {
      return { rows: SAMPLE_CUSTOMER_ROWS }
    }
    if (sql.includes("FROM customer_group WHERE deleted_at IS NULL")) {
      return { rows: SAMPLE_GROUPS }
    }
    if (sql.includes("FROM customer_group_customer cgc")) {
      return { rows: SAMPLE_MEMBERSHIPS }
    }
    return { rows: [] }
  })
}

describe("Admin Customers Service & CSV Export", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockConnect.mockResolvedValue({
      query: mockClientQuery,
      release: mockClientRelease,
    })
  })

  test("escapeCsvCell mitigates formula injection and escapes quotes/commas per RFC-4180", () => {
    expect(escapeCsvCell("=CMD|'/C calc'!A0")).toBe(`"'=CMD|'/C calc'!A0"`)
    expect(escapeCsvCell("+1234")).toBe(`"'+1234"`)
    expect(escapeCsvCell("-100")).toBe(`"'-100"`)
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe(`"'@SUM(A1:A2)"`)
    expect(escapeCsvCell("\tTAB")).toBe(`"'\tTAB"`)
    expect(escapeCsvCell("\rCR")).toBe(`"'\rCR"`)
    expect(escapeCsvCell(`Dr. "Budi", Sp.PD`)).toBe(`"Dr. ""Budi"", Sp.PD"`)
    expect(escapeCsvCell(null)).toBe(`""`)
  })

  test("exportAdminCustomersCsv includes UTF-8 BOM, headers, and formula-safe cells", async () => {
    setupListMocks()
    const csv = await exportAdminCustomersCsv({ segment: "all" })

    expect(csv.startsWith("\uFEFF")).toBe(true)
    const lines = csv.slice(1).split("\r\n")
    expect(lines).toHaveLength(4)
    expect(lines[0]).toContain(`"ID Pelanggan","Nama Lengkap","Email"`)
    expect(lines[1]).toContain(`"cus_member_1","Budi Santoso","budi@klinik.id"`)
    expect(lines[1]).toContain(`"6281234567890","Member","Aktif","Klinik VIP"`)
    expect(lines[3]).toContain(`"'=CMD User"`)
    expect(lines[3]).toContain(`"Ditangguhkan"`)
  })

  test("listAdminCustomers computes global KPI counts and filters by segment, group, q, and pagination", async () => {
    setupListMocks()

    const allRes = await listAdminCustomers({ segment: "all", limit: 2, offset: 0 })
    expect(allRes.counts).toEqual({
      all: 3,
      members: 2,
      guests: 1,
      suspended: 1,
      active_30d: 1,
    })
    expect(allRes.total).toBe(3)
    expect(allRes.customers).toHaveLength(2)
    expect(allRes.customers[0].whatsapp_e164).toBe("6281234567890")
    expect(allRes.customers[1].whatsapp_e164).toBe("6281398765432")

    const guestRes = await listAdminCustomers({ segment: "guest" })
    expect(guestRes.total).toBe(1)
    expect(guestRes.customers[0].id).toBe("cus_guest_1")

    const vipRes = await listAdminCustomers({ group_id: "cg_vip" })
    expect(vipRes.total).toBe(1)
    expect(vipRes.customers[0].id).toBe("cus_member_1")

    const searchWaRes = await listAdminCustomers({ q: "628139876" })
    expect(searchWaRes.total).toBe(1)
    expect(searchWaRes.customers[0].email).toBe("siti@example.com")
  })

  test("getAdminCustomerDetail returns combined detail and throws 404 when customer missing", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] })
    await expect(getAdminCustomerDetail("cus_missing")).rejects.toMatchObject({
      status: 404,
      code: "CUSTOMER_NOT_FOUND",
    })

    mockQuery
      .mockResolvedValueOnce({ rows: [SAMPLE_CUSTOMER_ROWS[0]] })
      .mockResolvedValueOnce({ rows: SAMPLE_GROUPS })
      .mockResolvedValueOnce({ rows: [{ id: "cg_vip", name: "Klinik VIP" }] })
      .mockResolvedValueOnce({
        rows: [
          {
            order_id: "ord_1",
            display_id: "IDP-20261208-0001",
            order_status: "completed",
            payment_status: "settlement",
            shipping_status: "delivered",
            gross_amount: "300000",
            item_count: 2,
            courier_name: "JNE",
            waybill_id: "JNE12345",
            created_at: RECENT_DATE,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] })

    const detail = await getAdminCustomerDetail("cus_member_1")
    expect(detail.full_name).toBe("Budi Santoso")
    expect(detail.admin_notes).toBe("Pelanggan VIP")
    expect(detail.addresses).toHaveLength(1)
    expect(detail.orders).toHaveLength(1)
    expect(detail.paid_orders_count).toBe(1)
    expect(detail.total_spent).toBe(300000)
    expect(detail.available_groups).toHaveLength(2)
  })

  test("updateAdminCustomer updates status, admin_notes, and syncs group memberships transactionally", async () => {
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM customer") && sql.includes("FOR UPDATE")) {
        return {
          rows: [
            {
              id: "cus_member_1",
              first_name: "Budi",
              last_name: "Santoso",
              phone: "081234567890",
              metadata: { account_status: "active" },
            },
          ],
        }
      }
      if (sql.includes("FROM customer_group WHERE id = ANY")) {
        return { rows: [{ id: "cg_b2b" }] }
      }
      if (sql.includes("SELECT customer_group_id")) {
        return { rows: [] }
      }
      return { rows: [] }
    })

    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            ...SAMPLE_CUSTOMER_ROWS[0],
            metadata: {
              account_status: "suspended",
              suspended_reason: "Verifikasi ulang",
              admin_notes: "Hubungi via WA",
            },
          },
        ],
      })
      .mockResolvedValueOnce({ rows: SAMPLE_GROUPS })
      .mockResolvedValueOnce({ rows: [{ id: "cg_b2b", name: "Rumah Sakit" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })

    const updated = await updateAdminCustomer(
      "cus_member_1",
      {
        admin_notes: "Hubungi via WA",
        account_status: "suspended",
        suspended_reason: "Verifikasi ulang",
        group_ids: ["cg_b2b"],
      },
      "ops@interdispo.id"
    )

    expect(updated.account_status).toBe("suspended")
    expect(updated.suspended_reason).toBe("Verifikasi ulang")
    expect(updated.groups).toEqual([{ id: "cg_b2b", name: "Rumah Sakit" }])
    expect(mockClientQuery).toHaveBeenCalledWith("BEGIN")
    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT")
    expect(mockClientRelease).toHaveBeenCalled()
  })

  test("updateAdminCustomer rejects invalid status and unknown groups with rollback", async () => {
    await expect(
      updateAdminCustomer(
        "cus_member_1",
        { account_status: "banned" as never },
        "ops@interdispo.id"
      )
    ).rejects.toBeInstanceOf(AdminCustomerError)

    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FOR UPDATE")) {
        return {
          rows: [
            {
              id: "cus_member_1",
              first_name: "Budi",
              last_name: "Santoso",
              phone: "081234567890",
              metadata: {},
            },
          ],
        }
      }
      if (sql.includes("FROM customer_group WHERE id = ANY")) {
        return { rows: [] }
      }
      return { rows: [] }
    })

    await expect(
      updateAdminCustomer("cus_member_1", { group_ids: ["cg_unknown"] }, "ops@interdispo.id")
    ).rejects.toMatchObject({ status: 400, code: "INVALID_CUSTOMER_GROUP" })

    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK")
    expect(mockClientRelease).toHaveBeenCalled()
  })
})
