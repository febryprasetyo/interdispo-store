import { Client } from "pg"
import * as dotenv from "dotenv"

dotenv.config()

describe("Database Safety Constraints — Anti-Oversell & Integrity", () => {
  let client: Client

  beforeAll(async () => {
    const connectionString =
      process.env.DIRECT_DATABASE_URL ||
      process.env.DATABASE_URL ||
      "postgres://interdispo:915d9a019bb69333d823a421a85546e4@127.0.0.1:5436/bmhp_ecommerce"

    client = new Client({ connectionString })
    await client.connect()
  })

  afterAll(async () => {
    if (client) {
      await client.end()
    }
  })

  describe("inventory_level: chk_inventory_no_oversell", () => {
    const testItemId = "inv_test_constraint_item"
    const testLocationId = "sloc_gudang_pusat_surabaya"
    const testLevelId = "ilev_test_constraint_level"

    beforeEach(async () => {
      // Siapkan dummy item
      await client.query(`
        INSERT INTO inventory_item (id, sku, title, requires_shipping)
        VALUES ('${testItemId}', 'TEST-SKU-999', 'Test Item for Constraints', true)
        ON CONFLICT (id) DO NOTHING;
      `)
      // Bersihkan level jika ada sisa
      await client.query(`DELETE FROM inventory_level WHERE id = '${testLevelId}'`)
    })

    afterEach(async () => {
      await client.query(`DELETE FROM inventory_level WHERE id = '${testLevelId}'`)
      await client.query(`DELETE FROM inventory_item WHERE id = '${testItemId}'`)
    })

    test("Harus berhasil menyimpan stok dan reservasi yang valid (stocked >= reserved)", async () => {
      const res = await client.query(`
        INSERT INTO inventory_level (id, inventory_item_id, location_id, stocked_quantity, reserved_quantity)
        VALUES ('${testLevelId}', '${testItemId}', '${testLocationId}', 10, 5)
        RETURNING stocked_quantity, reserved_quantity;
      `)

      expect(res.rows[0].stocked_quantity).toBe("10")
      expect(res.rows[0].reserved_quantity).toBe("5")
    })

    test("Harus MENOLAK stocked_quantity negatif (< 0)", async () => {
      await expect(
        client.query(`
          INSERT INTO inventory_level (id, inventory_item_id, location_id, stocked_quantity, reserved_quantity)
          VALUES ('${testLevelId}', '${testItemId}', '${testLocationId}', -1, 0);
        `)
      ).rejects.toThrow(/chk_inventory_no_oversell/)
    })

    test("Harus MENOLAK reserved_quantity negatif (< 0)", async () => {
      await expect(
        client.query(`
          INSERT INTO inventory_level (id, inventory_item_id, location_id, stocked_quantity, reserved_quantity)
          VALUES ('${testLevelId}', '${testItemId}', '${testLocationId}', 10, -5);
        `)
      ).rejects.toThrow(/chk_inventory_no_oversell/)
    })

    test("Harus MENOLAK reserved_quantity melebihi stocked_quantity (reserved > stocked)", async () => {
      await expect(
        client.query(`
          INSERT INTO inventory_level (id, inventory_item_id, location_id, stocked_quantity, reserved_quantity)
          VALUES ('${testLevelId}', '${testItemId}', '${testLocationId}', 5, 10);
        `)
      ).rejects.toThrow(/chk_inventory_no_oversell/)
    })

    test("Harus MENOLAK mutasi stok UPDATE yang menyebabkan reserved > stocked (oversell)", async () => {
      await client.query(`
        INSERT INTO inventory_level (id, inventory_item_id, location_id, stocked_quantity, reserved_quantity)
        VALUES ('${testLevelId}', '${testItemId}', '${testLocationId}', 10, 8);
      `)

      await expect(
        client.query(`
          UPDATE inventory_level
          SET stocked_quantity = 5
          WHERE id = '${testLevelId}';
        `)
      ).rejects.toThrow(/chk_inventory_no_oversell/)
    })
  })

  describe("app_idempotency_keys: Anti-Double-Order Constraints", () => {
    const testKey = "test-idemp-key-12345"

    afterEach(async () => {
      await client.query(`DELETE FROM app_idempotency_keys WHERE idempotency_key = '${testKey}'`)
    })

    test("Harus MENOLAK duplikasi idempotency_key yang sama", async () => {
      await client.query(`
        INSERT INTO app_idempotency_keys (idempotency_key, scope, request_hash, expires_at)
        VALUES ('${testKey}', 'checkout_complete', 'hash123', NOW() + INTERVAL '1 hour');
      `)

      await expect(
        client.query(`
          INSERT INTO app_idempotency_keys (idempotency_key, scope, request_hash, expires_at)
          VALUES ('${testKey}', 'checkout_complete', 'hash456', NOW() + INTERVAL '1 hour');
        `)
      ).rejects.toThrow(/app_idempotency_keys_idempotency_key_key/)
    })
  })

  describe("app_payment_attempts: Anti-Duplicate-Payment Constraints", () => {
    const testOrderId = "order_test_999"
    const midtransId1 = "IDP-TEST-999-A1"
    const midtransId2 = "IDP-TEST-999-A2"

    afterEach(async () => {
      await client.query(`DELETE FROM app_payment_attempts WHERE order_id = '${testOrderId}'`)
    })

    test("Harus MENOLAK 2 payment attempt berstatus 'pending' secara bersamaan untuk order yang sama", async () => {
      await client.query(`
        INSERT INTO app_payment_attempts (
          order_id, attempt_no, midtrans_order_id, payment_channel, instruction_payload, gross_amount, status, expires_at
        ) VALUES (
          '${testOrderId}', 1, '${midtransId1}', 'va_bca', '{"va_number":"12345"}', 50000, 'pending', NOW() + INTERVAL '2 hour'
        );
      `)

      // Attempt kedua dengan status pending untuk order yang sama harus gagal karena unique partial index
      await expect(
        client.query(`
          INSERT INTO app_payment_attempts (
            order_id, attempt_no, midtrans_order_id, payment_channel, instruction_payload, gross_amount, status, expires_at
          ) VALUES (
            '${testOrderId}', 2, '${midtransId2}', 'qris', '{"qr_string":"000201..."}', 50000, 'pending', NOW() + INTERVAL '15 minute'
          );
        `)
      ).rejects.toThrow(/idx_payment_attempts_one_pending_per_order/)
    })

    test("Harus MEMBOLEHKAN attempt kedua jika attempt pertama sudah berstatus 'cancel' (Ganti Metode Pembayaran)", async () => {
      await client.query(`
        INSERT INTO app_payment_attempts (
          order_id, attempt_no, midtrans_order_id, payment_channel, instruction_payload, gross_amount, status, expires_at
        ) VALUES (
          '${testOrderId}', 1, '${midtransId1}', 'va_bca', '{"va_number":"12345"}', 50000, 'cancel', NOW() + INTERVAL '2 hour'
        );
      `)

      const res = await client.query(`
        INSERT INTO app_payment_attempts (
          order_id, attempt_no, midtrans_order_id, payment_channel, instruction_payload, gross_amount, status, expires_at
        ) VALUES (
          '${testOrderId}', 2, '${midtransId2}', 'qris', '{"qr_string":"000201..."}', 50000, 'pending', NOW() + INTERVAL '15 minute'
        ) RETURNING midtrans_order_id, status;
      `)

      expect(res.rows[0].midtrans_order_id).toBe(midtransId2)
      expect(res.rows[0].status).toBe("pending")
    })
  })

  describe("app_payment_webhook_events: Deduplikasi Webhook", () => {
    afterEach(async () => {
      await client.query(`DELETE FROM app_payment_webhook_events WHERE external_event_id = 'evt_test_dedup_1'`)
    })

    test("Harus MENOLAK event webhook dengan provider, external_event_id, dan event_status yang sama", async () => {
      await client.query(`
        INSERT INTO app_payment_webhook_events (
          provider, external_event_id, event_status, midtrans_order_id, payload
        ) VALUES (
          'midtrans', 'evt_test_dedup_1', 'settlement', 'IDP-TEST-1', '{"status_code":"200"}'
        );
      `)

      await expect(
        client.query(`
          INSERT INTO app_payment_webhook_events (
            provider, external_event_id, event_status, midtrans_order_id, payload
          ) VALUES (
            'midtrans', 'evt_test_dedup_1', 'settlement', 'IDP-TEST-1', '{"status_code":"200"}'
          );
        `)
      ).rejects.toThrow(/app_payment_webhook_events_provider_external_event_id_event_key/)
    })
  })
})
