import { Client } from "pg"
import * as dotenv from "dotenv"

dotenv.config()

/**
 * DB-level guarantees on the interdispo_* tables the live code writes to (migrations 005-008).
 * The app_* tables covered by inventory-constraints.test.ts come from migration 001 and are not
 * used by the current checkout/payment code.
 */
describe("Database Constraints — interdispo_* tables (live checkout/payment path)", () => {
  let client: Client
  const PREFIX = "dbtest_interdispo_"

  beforeAll(async () => {
    const connectionString =
      process.env.DIRECT_DATABASE_URL ||
      process.env.DATABASE_URL ||
      "postgres://interdispo@127.0.0.1:5436/interdispo_sandbox"
    client = new Client({ connectionString })
    await client.connect()
  })

  afterAll(async () => {
    if (client) {
      await client.end()
    }
  })

  afterEach(async () => {
    await client.query(`DELETE FROM interdispo_payment_attempts WHERE id LIKE $1`, [`${PREFIX}%`])
    await client.query(`DELETE FROM interdispo_order_meta WHERE order_id LIKE $1`, [`${PREFIX}%`])
    await client.query(`DELETE FROM interdispo_notification_logs WHERE order_id LIKE $1`, [`${PREFIX}%`])
    await client.query(`DELETE FROM interdispo_shipments WHERE id LIKE $1`, [`${PREFIX}%`])
  })

  async function insertAttempt(opts: {
    id: string
    midtransOrderId: string
    status?: string
    providerMode?: string
  }) {
    return client.query(
      `INSERT INTO interdispo_payment_attempts (
         id, order_id, display_id, attempt_no, midtrans_order_id, channel, provider_mode,
         payment_type, transaction_status, gross_amount, instructions, expires_at
       ) VALUES ($1, $2, 'IDP-DBTEST-0001', 1, $3, 'qris', $4, 'qris', $5, 50000, '{}'::jsonb,
                 NOW() + INTERVAL '15 minute')`,
      [
        `${PREFIX}${opts.id}`,
        `${PREFIX}order_1`,
        opts.midtransOrderId,
        opts.providerMode ?? "mock",
        opts.status ?? "pending",
      ]
    )
  }

  describe("interdispo_payment_attempts: Anti-Duplicate-Payment", () => {
    test("Harus MENOLAK midtrans_order_id ganda (charge ke Midtrans tidak boleh dobel)", async () => {
      await insertAttempt({ id: "pa_1", midtransOrderId: "IDP-DBTEST-0001-A1" })
      await expect(
        insertAttempt({ id: "pa_2", midtransOrderId: "IDP-DBTEST-0001-A1", status: "cancel" })
      ).rejects.toThrow(/interdispo_payment_attempts_midtrans_order_id_key/)
    })

    test("Harus MENOLAK provider_mode selain mock/live", async () => {
      await expect(
        insertAttempt({ id: "pa_3", midtransOrderId: "IDP-DBTEST-0001-A3", providerMode: "sandbox" })
      ).rejects.toThrow(/interdispo_payment_attempts_provider_mode_check/)
    })

    // Migration 010: partial unique index idx_interdispo_payment_attempts_one_pending_per_order.
    test("Harus MENOLAK 2 attempt 'pending' bersamaan untuk order yang sama", async () => {
      await insertAttempt({ id: "pa_4", midtransOrderId: "IDP-DBTEST-0001-4" })
      await expect(
        insertAttempt({ id: "pa_5", midtransOrderId: "IDP-DBTEST-0001-5" })
      ).rejects.toThrow(/idx_interdispo_payment_attempts_one_pending_per_order/)
    })

    test("Harus MEMBOLEHKAN attempt pending baru setelah yang lama di-cancel (Ganti Metode Pembayaran)", async () => {
      await insertAttempt({ id: "pa_6", midtransOrderId: "IDP-DBTEST-0001-6" })
      await client.query(
        `UPDATE interdispo_payment_attempts SET transaction_status = 'cancel' WHERE id = $1`,
        [`${PREFIX}pa_6`]
      )
      const res = await insertAttempt({ id: "pa_7", midtransOrderId: "IDP-DBTEST-0001-7" })
      expect(res.rowCount).toBe(1)
    })

    test("Harus MENOLAK menghidupkan lagi attempt lama ke 'pending' saat sudah ada pending lain", async () => {
      await insertAttempt({ id: "pa_8", midtransOrderId: "IDP-DBTEST-0001-8", status: "cancel" })
      await insertAttempt({ id: "pa_9", midtransOrderId: "IDP-DBTEST-0001-9" })
      await expect(
        client.query(
          `UPDATE interdispo_payment_attempts SET transaction_status = 'pending' WHERE id = $1`,
          [`${PREFIX}pa_8`]
        )
      ).rejects.toThrow(/idx_interdispo_payment_attempts_one_pending_per_order/)
    })
  })

  describe("interdispo_order_meta: Anti-Double-Order", () => {
    async function insertMeta(orderId: string, displayId: string) {
      return client.query(
        `INSERT INTO interdispo_order_meta (
           order_id, display_id, guest_token_hash, customer_contact, payment_status,
           payment_mode, shipping_mode
         ) VALUES ($1, $2, 'hash', '081200000000', 'pending', 'mock', 'mock')`,
        [`${PREFIX}${orderId}`, displayId]
      )
    }

    test("Harus MENOLAK display_id ganda untuk order berbeda", async () => {
      await insertMeta("order_a", "IDP-DBTEST-0100")
      await expect(insertMeta("order_b", "IDP-DBTEST-0100")).rejects.toThrow(
        /interdispo_order_meta_display_id_key/
      )
    })

    // Migration 011: idx_interdispo_order_meta_idempotency_key (PRD AC-2 backstop).
    async function insertMetaWithKey(orderId: string, displayId: string, key: string | null) {
      return client.query(
        `INSERT INTO interdispo_order_meta (
           order_id, display_id, guest_token_hash, customer_contact, payment_status,
           payment_mode, shipping_mode, idempotency_key
         ) VALUES ($1, $2, 'hash', '081200000000', 'pending', 'mock', 'mock', $3)`,
        [`${PREFIX}${orderId}`, displayId, key]
      )
    }

    test("Harus MENOLAK Idempotency-Key checkout yang sama untuk dua order (anti order ganda)", async () => {
      await insertMetaWithKey("order_k1", "IDP-DBTEST-0110", `${PREFIX}idem-1`)
      await expect(insertMetaWithKey("order_k2", "IDP-DBTEST-0111", `${PREFIX}idem-1`)).rejects.toThrow(
        /idx_interdispo_order_meta_idempotency_key/
      )
    })

    test("Harus MEMBOLEHKAN banyak order lama tanpa Idempotency-Key (NULL)", async () => {
      await insertMetaWithKey("order_k3", "IDP-DBTEST-0112", null)
      const res = await insertMetaWithKey("order_k4", "IDP-DBTEST-0113", null)
      expect(res.rowCount).toBe(1)
    })

    test("Harus MENOLAK meta ganda untuk order_id yang sama", async () => {
      await insertMeta("order_c", "IDP-DBTEST-0101")
      await expect(insertMeta("order_c", "IDP-DBTEST-0102")).rejects.toThrow(
        /interdispo_order_meta_pkey/
      )
    })
  })

  describe("interdispo_notification_logs: Notifikasi tidak terkirim dobel", () => {
    async function insertLog(id: string, idempotencyKey: string) {
      return client.query(
        `INSERT INTO interdispo_notification_logs (
           id, order_id, display_id, provider, channel, recipient_email, idempotency_key
         ) VALUES ($1, $2, 'IDP-DBTEST-0200', 'mock', 'email', 'qa@example.com', $3)`,
        [`${PREFIX}${id}`, `${PREFIX}order_n`, idempotencyKey]
      )
    }

    test("Harus MENOLAK idempotency_key ganda (payment_paid tidak dikirim dua kali)", async () => {
      const key = `notif:${PREFIX}order_n:payment_paid:email`
      await insertLog("log_1", key)
      await expect(insertLog("log_2", key)).rejects.toThrow(
        /interdispo_notification_logs_idempotency_key_key/
      )
    })
  })

  describe("interdispo_shipments: Anti-Double-Booking Kurir", () => {
    async function insertShipment(id: string, biteshipOrderId: string) {
      return client.query(
        `INSERT INTO interdispo_shipments (
           id, order_id, display_id, provider_mode, biteship_order_id, courier_code,
           courier_service_code, courier_name, service_name, shipping_fee, status, area_id,
           destination_snapshot
         ) VALUES ($1, $2, 'IDP-DBTEST-0300', 'mock', $3, 'jne', 'reg', 'JNE', 'REG', 10000,
                   'confirmed', 'area_1', '{}'::jsonb)`,
        [`${PREFIX}${id}`, `${PREFIX}order_s`, biteshipOrderId]
      )
    }

    test("Harus MENOLAK biteship_order_id ganda", async () => {
      await insertShipment("shp_1", `${PREFIX}bs_1`)
      await expect(insertShipment("shp_2", `${PREFIX}bs_1`)).rejects.toThrow(
        /interdispo_shipments_biteship_order_id_key/
      )
    })
  })
})
