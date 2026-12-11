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

const mockQueueAdd = jest.fn(async () => ({ id: "job_email_1" }))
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

jest.mock("../../src/lib/checkout/medusa-order-sync", () => ({
  syncMedusaOrderPayment: jest.fn(async () => {}),
  syncMedusaOrderFulfillment: jest.fn(async () => {}),
}))

import { DEFAULT_PAYMENT_SETTINGS } from "../../src/lib/cms/unification-defaults"
import {
  enqueueOrderPaymentPaidEmail,
  enqueueOrderShipmentDispatchedEmail,
  resendOrderEmailNotification,
} from "../../src/lib/notifications/email-outbox-service"
import { NotificationOutboxError } from "../../src/lib/notifications/outbox-service"
import { processBiteshipWebhook } from "../../src/lib/providers/biteship/webhook-processor"
import { processMidtransNotification } from "../../src/lib/providers/midtrans/webhook-processor"

describe("Email Notification Outbox & Webhook Triggers", () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      RESEND_API_KEY: "re_test_key",
      EMAIL_FROM: "Interdispo <no-reply@interdispo.id>",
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

  it("enqueues payment_paid email for registered customer orders too", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            order_id: "ord_reg_1",
            display_id: "IDP-20261203-0010",
            customer_id: "cus_12345",
            payment_status: "settlement",
            customer_contact: "customer@klinik.id",
            email: "customer@klinik.id",
            metadata: { gross_amount: 120000 },
            first_name: "Budi",
            last_name: "Santoso",
            phone: "081234567890",
            addr_metadata: null,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [{ title: "Kasa Steril", quantity: "2" }],
      })
      .mockResolvedValueOnce({
        rows: [{ gross_amount: "120000" }],
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [
          {
            id: "log_email_1",
            order_id: "ord_reg_1",
            display_id: "IDP-20261203-0010",
            recipient_scope: "customer",
            event_type: "payment_paid",
            channel: "email",
            trigger_source: "webhook",
            provider: "resend",
            recipient_phone: null,
            recipient_email: "customer@klinik.id",
            idempotency_key: "notif:ord_reg_1:payment_paid:email",
            status: "queued",
            attempt_count: 0,
            max_attempts: 5,
            provider_message_id: null,
            error_message: null,
            payload_preview: {},
            triggered_by: null,
            sent_at: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      })

    const res = await enqueueOrderPaymentPaidEmail("ord_reg_1")
    expect(res.enqueued).toBe(true)
    expect(res.skipped).toBe(false)
    expect(mockQueueAdd).toHaveBeenCalledWith(
      "order-email-notification",
      expect.objectContaining({
        orderId: "ord_reg_1",
        eventType: "payment_paid",
        recipientEmail: "customer@klinik.id",
      }),
      expect.objectContaining({
        jobId: "notif_ord_reg_1_payment_paid_email",
      })
    )
  })

  it("enqueues shipment_dispatched email with waybill and magic link", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            order_id: "ord_guest_1",
            display_id: "IDP-20261203-0020",
            customer_id: null,
            payment_status: "settlement",
            customer_contact: "guest@klinik.id",
            email: "guest@klinik.id",
            metadata: { gross_amount: 250000 },
            first_name: "Siti",
            last_name: null,
            phone: "081111222333",
            addr_metadata: null,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [{ title: "Sarung Tangan Nitril", quantity: "3" }],
      })
      .mockResolvedValueOnce({
        rows: [{ gross_amount: "250000" }],
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [
          {
            id: "log_email_2",
            order_id: "ord_guest_1",
            display_id: "IDP-20261203-0020",
            recipient_scope: "guest",
            event_type: "shipment_dispatched",
            channel: "email",
            trigger_source: "webhook",
            provider: "resend",
            recipient_phone: null,
            recipient_email: "guest@klinik.id",
            idempotency_key: "notif:ord_guest_1:shipment_dispatched:email",
            status: "queued",
            attempt_count: 0,
            max_attempts: 5,
            provider_message_id: null,
            error_message: null,
            payload_preview: {},
            triggered_by: null,
            sent_at: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      })

    const res = await enqueueOrderShipmentDispatchedEmail("ord_guest_1", {
      waybillId: "JNE987654",
      courierName: "JNE",
      courierServiceName: "YES",
    })

    expect(res.enqueued).toBe(true)
    expect(mockQueueAdd).toHaveBeenCalledWith(
      "order-email-notification",
      expect.objectContaining({
        eventType: "shipment_dispatched",
        recipientEmail: "guest@klinik.id",
        sendInput: expect.objectContaining({
          sender: "transaction",
          html: expect.stringContaining("JNE987654"),
        }),
      }),
      expect.objectContaining({
        jobId: "notif_ord_guest_1_shipment_dispatched_email",
      })
    )
  })

  it("enforces 30s cooldown on resendOrderEmailNotification", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            order_id: "ord_1",
            display_id: "IDP-1",
            customer_id: null,
            payment_status: "settlement",
            customer_contact: "a@b.com",
            email: "a@b.com",
            metadata: {},
            first_name: "A",
            last_name: null,
            phone: null,
            addr_metadata: null,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ id: "recent_log_1" }] })

    await expect(
      resendOrderEmailNotification("ord_1", "payment_paid", "admin@interdispo.id")
    ).rejects.toBeInstanceOf(NotificationOutboxError)
  })

  it("triggers payment_paid email (not WA) on Midtrans settlement webhook", async () => {
    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({
        rows: [
          {
            id: "att_1",
            order_id: "ord_mid_1",
            display_id: "IDP-MID-1",
            midtrans_order_id: "IDP-MID-1-1",
            transaction_status: "pending",
            settled_at: null,
            payment_method: "bank_transfer",
            gross_amount: 100000,
            instructions: null,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }) // UPDATE attempts
      .mockResolvedValueOnce({ rows: [{ payment_status: "pending" }] }) // SELECT order_meta
      .mockResolvedValueOnce({ rows: [] }) // UPDATE order_meta
      .mockResolvedValueOnce({ rows: [] }) // UPDATE order
      .mockResolvedValueOnce({ rows: [] }) // SELECT reservations (commitReservationsAndSoldCount)
      .mockResolvedValueOnce({ rows: [] }) // COMMIT

    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("interdispo_cms_sections")) {
        return { rows: [{ payload: DEFAULT_PAYMENT_SETTINGS }] }
      }
      if (sql.includes("FROM interdispo_order_meta")) {
        return {
          rows: [
            {
              order_id: "ord_mid_1",
              display_id: "IDP-MID-1",
              customer_id: null,
              payment_status: "settlement",
              customer_contact: "mid@test.id",
              email: "mid@test.id",
              metadata: { gross_amount: 100000 },
              first_name: "Mid",
              last_name: null,
              phone: "081234567890",
              addr_metadata: null,
            },
          ],
        }
      }
      if (sql.includes("FROM order_item")) {
        return { rows: [{ title: "Spuit 3ml", quantity: "1" }] }
      }
      if (sql.includes("FROM interdispo_payment_attempts")) {
        return { rows: [{ gross_amount: "100000" }] }
      }
      if (sql.includes("INSERT INTO interdispo_notification_logs")) {
        return {
          rowCount: 1,
          rows: [
            {
              id: "log_mid_email",
              order_id: "ord_mid_1",
              display_id: "IDP-MID-1",
              recipient_scope: "guest",
              event_type: "payment_paid",
              channel: "email",
              trigger_source: "webhook",
              provider: "resend",
              recipient_phone: null,
              recipient_email: "mid@test.id",
              idempotency_key: "notif:ord_mid_1:payment_paid:email",
              status: "queued",
              attempt_count: 0,
              max_attempts: 5,
              provider_message_id: null,
              error_message: null,
              payload_preview: {},
              triggered_by: null,
              sent_at: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          ],
        }
      }
      return { rows: [] }
    })

    const result = await processMidtransNotification({
      order_id: "IDP-MID-1-1",
      status_code: "200",
      gross_amount: "100000.00",
      transaction_status: "settlement",
    })

    expect(result.status).toBe("settlement")
    expect(mockQueueAdd).toHaveBeenCalledTimes(1)
    expect(mockQueueAdd).toHaveBeenCalledWith(
      "order-email-notification",
      expect.objectContaining({ recipientEmail: "mid@test.id" }),
      expect.anything()
    )
  })

  it("triggers shipment_dispatched email when Biteship webhook enters picked status", async () => {
    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ship_1",
            order_id: "ord_ship_1",
            display_id: "IDP-SHIP-1",
            provider_mode: "live",
            biteship_order_id: "bit_1",
            waybill_id: "RESI-001",
            courier_code: "jne",
            courier_service_code: "reg",
            courier_name: "JNE",
            courier_service_name: "REG",
            status: "confirmed",
            tracking_history: [],
            shipping_cost: 15000,
            delivered_at: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ship_1",
            order_id: "ord_ship_1",
            display_id: "IDP-SHIP-1",
            provider_mode: "live",
            biteship_order_id: "bit_1",
            waybill_id: "RESI-001",
            courier_code: "jne",
            courier_service_code: "reg",
            courier_name: "JNE",
            courier_service_name: "REG",
            status: "picked",
            tracking_history: [{ status: "picked", note: "Picked", updated_at: new Date().toISOString() }],
            shipping_cost: 15000,
            delivered_at: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }) // UPDATE order
      .mockResolvedValueOnce({ rows: [] }) // COMMIT

    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            order_id: "ord_ship_1",
            display_id: "IDP-SHIP-1",
            customer_id: "cus_9",
            payment_status: "settlement",
            customer_contact: "ship@test.id",
            email: "ship@test.id",
            metadata: {},
            first_name: "Dian",
            last_name: null,
            phone: null,
            addr_metadata: null,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ title: "Termometer", quantity: "1" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [
          {
            id: "log_ship_email",
            order_id: "ord_ship_1",
            display_id: "IDP-SHIP-1",
            recipient_scope: "customer",
            event_type: "shipment_dispatched",
            channel: "email",
            trigger_source: "webhook",
            provider: "resend",
            recipient_phone: null,
            recipient_email: "ship@test.id",
            idempotency_key: "notif:ord_ship_1:shipment_dispatched:email",
            status: "queued",
            attempt_count: 0,
            max_attempts: 5,
            provider_message_id: null,
            error_message: null,
            payload_preview: {},
            triggered_by: null,
            sent_at: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      })

    const res = await processBiteshipWebhook({
      order_id: "bit_1",
      status: "picked",
    })

    expect(res.ok).toBe(true)
    expect(mockQueueAdd).toHaveBeenCalledTimes(1)
    expect(mockQueueAdd).toHaveBeenCalledWith(
      "order-email-notification",
      expect.objectContaining({
        eventType: "shipment_dispatched",
        recipientEmail: "ship@test.id",
      }),
      expect.anything()
    )
  })
})
