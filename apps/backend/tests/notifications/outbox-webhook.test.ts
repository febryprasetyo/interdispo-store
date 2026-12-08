const mockQuery = jest.fn()
const mockRelease = jest.fn()
const mockClientQuery = jest.fn()
const mockConnect = jest.fn(async () => ({
  query: mockClientQuery,
  release: mockRelease,
}))

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
    connect: mockConnect,
  }),
}))

const mockQueueAdd = jest.fn(async () => ({ id: "job_mock_1" }))
const mockQueueClose = jest.fn(async () => {})
const mockWorkerClose = jest.fn(async () => {})

jest.mock("bullmq", () => ({
  Queue: jest.fn(() => ({
    add: mockQueueAdd,
    close: mockQueueClose,
  })),
  Worker: jest.fn(() => ({
    on: jest.fn(),
    close: mockWorkerClose,
  })),
  UnrecoverableError: class UnrecoverableError extends Error {},
}))

jest.mock("ioredis", () => {
  return jest.fn(() => ({
    quit: jest.fn(async () => "OK"),
    disconnect: jest.fn(),
    on: jest.fn(),
  }))
})

jest.mock("../../src/lib/cms/sections-store", () => ({
  ensureCmsSeeded: jest.fn(async () => {}),
}))

import { DEFAULT_PAYMENT_SETTINGS } from "../../src/lib/cms/unification-defaults"
import {
  NotificationOutboxError,
  enqueueGuestPaymentConfirmation,
  getOrderNotificationLogs,
  resendGuestPaymentConfirmation,
} from "../../src/lib/notifications/outbox-service"
import { processMidtransNotification } from "../../src/lib/providers/midtrans/webhook-processor"

describe("WhatsApp Notification Outbox & Midtrans Webhook Hook (Fase 4)", () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      WA_PROVIDER: "mock",
      TRACKING_TOKEN_SECRET: "unit-test-tracking-secret-2026",
      STOREFRONT_PUBLIC_URL: "https://interdispo.id",
    }
    mockQuery.mockReset()
    mockClientQuery.mockReset()
    mockRelease.mockReset()
    mockQueueAdd.mockClear()
  })

  afterEach(() => {
    process.env = originalEnv
  })

  describe("enqueueGuestPaymentConfirmation", () => {
    it("skips registered customer orders (customer_id IS NOT NULL) without queuing", async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [
          {
            order_id: "ord_reg_1",
            display_id: "IDP-20261202-0010",
            customer_id: "cus_12345",
            payment_status: "settlement",
            customer_contact: "081234567890",
            email: "buyer@example.com",
            metadata: { customer_name: "Andi" },
            first_name: "Andi",
            last_name: "Wijaya",
            phone: "081234567890",
          },
        ],
      })

      const result = await enqueueGuestPaymentConfirmation("ord_reg_1")

      expect(result.enqueued).toBe(false)
      expect(result.skipped).toBe(true)
      expect(result.reason).toBe("not_guest_order")
      expect(mockQueueAdd).not.toHaveBeenCalled()
      expect(mockQuery).toHaveBeenCalledTimes(1)
    })

    it("inserts idempotent log row and enqueues BullMQ job for guest orders", async () => {
      const insertedRow = {
        id: "notif_1",
        order_id: "ord_guest_1",
        display_id: "IDP-20261202-0042",
        recipient_scope: "guest",
        event_type: "payment_paid",
        channel: "whatsapp",
        trigger_source: "webhook",
        provider: "mock",
        recipient_phone: "6281234567890",
        idempotency_key: "notif:ord_guest_1:payment_paid:wa",
        status: "queued",
        attempt_count: 0,
        max_attempts: 5,
        provider_message_id: null,
        error_message: null,
        payload_preview: { displayId: "IDP-20261202-0042" },
        triggered_by: null,
        sent_at: null,
        created_at: new Date("2026-12-02T07:00:00.000Z"),
        updated_at: new Date("2026-12-02T07:00:00.000Z"),
      }

      mockQuery
        // 1. Order context
        .mockResolvedValueOnce({
          rows: [
            {
              order_id: "ord_guest_1",
              display_id: "IDP-20261202-0042",
              customer_id: null,
              payment_status: "settlement",
              customer_contact: "0812-3456-7890",
              email: "guest@example.com",
              metadata: { gross_amount: 145000 },
              first_name: "Budi",
              last_name: "Santoso",
              phone: "0812-3456-7890",
            },
          ],
        })
        // 2. Line items
        .mockResolvedValueOnce({
          rows: [{ title: "Masker Medis 3-Ply (Box)", quantity: "2" }],
        })
        // 3. Settled payment attempt gross_amount
        .mockResolvedValueOnce({
          rows: [{ gross_amount: "145000" }],
        })
        // 4. INSERT ON CONFLICT DO NOTHING RETURNING *
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [insertedRow],
        })

      const result = await enqueueGuestPaymentConfirmation("ord_guest_1")

      expect(result.enqueued).toBe(true)
      expect(result.skipped).toBe(false)
      expect(result.log?.idempotency_key).toBe("notif:ord_guest_1:payment_paid:wa")
      expect(mockQueueAdd).toHaveBeenCalledTimes(1)
      expect(mockQueueAdd).toHaveBeenCalledWith(
        "guest-payment-paid-wa",
        expect.objectContaining({
          logId: "notif_1",
          orderId: "ord_guest_1",
          displayId: "IDP-20261202-0042",
          recipientPhone: "6281234567890",
          provider: "mock",
        }),
        expect.objectContaining({
          jobId: "notif_ord_guest_1_payment_paid_wa",
        })
      )
    })

    it("does not enqueue BullMQ job when idempotency_key already exists (rowCount === 0)", async () => {
      mockQuery
        .mockResolvedValueOnce({
          rows: [
            {
              order_id: "ord_guest_1",
              display_id: "IDP-20261202-0042",
              customer_id: null,
              payment_status: "settlement",
              customer_contact: "081234567890",
              email: null,
              metadata: { gross_amount: 145000 },
              first_name: "Budi",
              last_name: null,
              phone: "081234567890",
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ title: "Alkohol Swab 70%", quantity: "1" }] })
        .mockResolvedValueOnce({ rows: [{ gross_amount: "145000" }] })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })

      const result = await enqueueGuestPaymentConfirmation("ord_guest_1")

      expect(result.enqueued).toBe(false)
      expect(result.skipped).toBe(true)
      expect(result.reason).toBe("duplicate_idempotency_key")
      expect(mockQueueAdd).not.toHaveBeenCalled()
    })
  })

  describe("processMidtransNotification webhook hook", () => {
    it("enqueues payment_paid email once after COMMIT when transitioning to settlement", async () => {
      const insertedRow = {
        id: "notif_hook_1",
        order_id: "ord_hook_1",
        display_id: "IDP-20261202-0099",
        recipient_scope: "guest",
        event_type: "payment_paid",
        channel: "whatsapp",
        trigger_source: "webhook",
        provider: "mock",
        recipient_phone: "628111222333",
        idempotency_key: "notif:ord_hook_1:payment_paid:wa",
        status: "queued",
        attempt_count: 0,
        max_attempts: 5,
        provider_message_id: null,
        error_message: null,
        payload_preview: {},
        triggered_by: null,
        sent_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      }

      // Transaction client queries during processMidtransNotification
      mockClientQuery
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              id: "pa_hook_1",
              order_id: "ord_hook_1",
              display_id: "IDP-20261202-0099",
              midtrans_order_id: "IDP-20261202-0099-1",
              transaction_status: "pending",
              instructions: { channel: "qris", expires_at: "2026-12-03T00:00:00.000Z" },
              settled_at: null,
            },
          ],
        }) // SELECT attempt FOR UPDATE
        .mockResolvedValueOnce({ rows: [] }) // UPDATE interdispo_payment_attempts
        .mockResolvedValueOnce({ rows: [{ payment_status: "pending" }] }) // SELECT interdispo_order_meta FOR UPDATE
        .mockResolvedValueOnce({ rows: [] }) // UPDATE interdispo_order_meta
        .mockResolvedValueOnce({ rows: [] }) // UPDATE "order"
        .mockResolvedValueOnce({ rows: [] }) // commitReservationsAndSoldCount: line items
        .mockResolvedValueOnce({ rows: [] }) // syncMedusaOrderPayment: SELECT payment_collection
        .mockResolvedValueOnce({ rows: [] }) // COMMIT

      // Pool queries: route by SQL so getPaymentSettingsConfig & outbox-service don't depend on call order
      mockQuery.mockImplementation(async (sql: string) => {
        if (sql.includes("interdispo_cms_sections")) {
          return { rows: [{ payload: DEFAULT_PAYMENT_SETTINGS }] }
        }
        if (sql.includes("FROM interdispo_order_meta")) {
          return {
            rows: [
              {
                order_id: "ord_hook_1",
                display_id: "IDP-20261202-0099",
                customer_id: null,
                payment_status: "settlement",
                customer_contact: "08111222333",
                email: "siti@example.com",
                metadata: { gross_amount: 95000 },
                first_name: "Siti",
                last_name: "Aminah",
                phone: "08111222333",
              },
            ],
          }
        }
        if (sql.includes("FROM order_item")) {
          return { rows: [{ title: "Kasa Steril", quantity: "1" }] }
        }
        if (sql.includes("FROM interdispo_payment_attempts")) {
          return { rows: [{ gross_amount: "95000" }] }
        }
        if (sql.includes("INSERT INTO interdispo_notification_logs")) {
          return { rowCount: 1, rows: [insertedRow] }
        }
        return { rows: [] }
      })

      const res = await processMidtransNotification({
        order_id: "IDP-20261202-0099-1",
        status_code: "200",
        gross_amount: "95000.00",
        transaction_status: "settlement",
      })

      expect(res.ok).toBe(true)
      expect(res.idempotent).toBe(false)
      expect(mockQueueAdd).toHaveBeenCalledTimes(1)
    })

    it("does NOT enqueue when webhook is duplicate settlement (isTerminalSame)", async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ payload: DEFAULT_PAYMENT_SETTINGS }] })
      mockClientQuery
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              id: "pa_dup_1",
              order_id: "ord_dup_1",
              display_id: "IDP-20261202-0100",
              midtrans_order_id: "IDP-20261202-0100-1",
              transaction_status: "settlement",
              instructions: { channel: "qris", expires_at: "2026-12-03T00:00:00.000Z" },
              settled_at: "2026-12-02T06:00:00.000Z",
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }) // COMMIT

      const res = await processMidtransNotification({
        order_id: "IDP-20261202-0100-1",
        status_code: "200",
        gross_amount: "95000.00",
        transaction_status: "settlement",
      })

      expect(res.ok).toBe(true)
      expect(res.idempotent).toBe(true)
      expect(mockQueueAdd).not.toHaveBeenCalled()
    })
  })

  describe("getOrderNotificationLogs & resendGuestPaymentConfirmation", () => {
    it("getOrderNotificationLogs returns OrderNotificationsResponse shape", async () => {
      mockQuery
        .mockResolvedValueOnce({
          rows: [
            {
              order_id: "ord_1",
              display_id: "IDP-20261202-0042",
              customer_id: null,
              payment_status: "settlement",
              customer_contact: "081234567890",
              phone: "081234567890",
              metadata: null,
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "notif_1",
              order_id: "ord_1",
              display_id: "IDP-20261202-0042",
              recipient_scope: "guest",
              event_type: "payment_paid",
              channel: "whatsapp",
              trigger_source: "webhook",
              provider: "mock",
              recipient_phone: "6281234567890",
              idempotency_key: "notif:ord_1:payment_paid:wa",
              status: "sent",
              attempt_count: 1,
              max_attempts: 5,
              provider_message_id: "mock_123",
              error_message: null,
              payload_preview: {},
              triggered_by: null,
              sent_at: new Date("2026-12-02T07:05:15.000Z"),
              created_at: new Date("2026-12-02T07:05:12.000Z"),
              updated_at: new Date("2026-12-02T07:05:15.000Z"),
            },
          ],
        })

        .mockResolvedValueOnce({ rows: [] }) // SELECT waybill_id FROM interdispo_shipments

      const res = await getOrderNotificationLogs("ord_1")
      expect(res).not.toBeNull()
      expect(res?.order_id).toBe("ord_1")
      expect(res?.is_guest).toBe(true)
      expect(res?.recipient_phone).toBe("6281234567890")
      expect(res?.notifications).toHaveLength(1)
      expect(res?.notifications[0].status).toBe("sent")
    })

    it("resendGuestPaymentConfirmation creates a unique resend log and enqueues BullMQ job", async () => {
      const resendRow = {
        id: "notif_resend_1",
        order_id: "ord_guest_2",
        display_id: "IDP-20261202-0055",
        recipient_scope: "guest",
        event_type: "payment_paid",
        channel: "whatsapp",
        trigger_source: "admin_resend",
        provider: "mock",
        recipient_phone: "6281999888777",
        idempotency_key: "notif:ord_guest_2:payment_paid:wa:resend:uuid-1",
        status: "queued",
        attempt_count: 0,
        max_attempts: 5,
        provider_message_id: null,
        error_message: null,
        payload_preview: {},
        triggered_by: "admin@interdispo.id",
        sent_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      }

      mockQuery
        // 1. Order context
        .mockResolvedValueOnce({
          rows: [
            {
              order_id: "ord_guest_2",
              display_id: "IDP-20261202-0055",
              customer_id: null,
              payment_status: "settlement",
              customer_contact: "081999888777",
              email: null,
              metadata: { gross_amount: 200000 },
              first_name: "Rina",
              last_name: null,
              phone: "081999888777",
            },
          ],
        })
        // 2. Cooldown check (none recent)
        .mockResolvedValueOnce({ rows: [] })
        // 3. Line items
        .mockResolvedValueOnce({ rows: [{ title: "Spuit 3ml", quantity: "5" }] })
        // 4. Settled payment attempt
        .mockResolvedValueOnce({ rows: [{ gross_amount: "200000" }] })
        // 5. INSERT log
        .mockResolvedValueOnce({ rowCount: 1, rows: [resendRow] })

      const res = await resendGuestPaymentConfirmation("ord_guest_2", "admin@interdispo.id")

      expect(res.ok).toBe(true)
      expect(res.log.trigger_source).toBe("admin_resend")
      expect(mockQueueAdd).toHaveBeenCalledTimes(1)
    })

    it("resendGuestPaymentConfirmation rejects non-settled orders with 400 ORDER_NOT_SETTLED", async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [
          {
            order_id: "ord_unpaid",
            display_id: "IDP-20261202-0060",
            customer_id: null,
            payment_status: "pending",
            customer_contact: "081999888777",
            email: null,
            metadata: null,
            first_name: "Rina",
            last_name: null,
            phone: "081999888777",
          },
        ],
      })

      await expect(resendGuestPaymentConfirmation("ord_unpaid")).rejects.toThrow(
        NotificationOutboxError
      )
      expect(mockQueueAdd).not.toHaveBeenCalled()
    })
  })
})
