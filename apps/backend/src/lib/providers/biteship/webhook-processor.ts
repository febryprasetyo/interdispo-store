import type { BiteshipTrackingEvent } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../../db"
import { syncMedusaOrderFulfillment } from "../../checkout/medusa-order-sync"
import { enqueueOrderShipmentDispatchedEmail } from "../../notifications/email-outbox-service"
import { type ShipmentDbRow, mapShipmentRow } from "./shipment-store"
import { isAllowedShippingTransition } from "./shipping-state-machine"
import type { BiteshipShipmentStatus, BiteshipWebhookBody, BiteshipWebhookResult } from "./types"
import { safeError } from "../../safe-error"

const VALID_STATUSES = new Set<string>([
  "confirmed",
  "allocated",
  "picking_up",
  "picked",
  "dropping_off",
  "delivered",
  "returned",
  "cancelled",
])

const DEFAULT_STATUS_NOTES: Record<string, string> = {
  confirmed: "Pesanan pengiriman terkonfirmasi. Menunggu alokasi kurir.",
  allocated: "Kurir telah dialokasikan untuk penjemputan paket.",
  picking_up: "Kurir sedang menuju lokasi gudang untuk menjemput paket.",
  picked: "Paket telah diserahkan ke kurir dan sedang diproses.",
  dropping_off: "Paket sedang dalam perjalanan menuju alamat tujuan.",
  delivered: "Paket telah diterima di alamat tujuan.",
  returned: "Paket dikembalikan ke pengirim.",
  cancelled: "Pengiriman dibatalkan.",
}

export function normalizeBiteshipStatus(raw: string): BiteshipShipmentStatus {
  const s = raw.trim().toLowerCase()
  if (s === "canceled") return "cancelled"
  if (VALID_STATUSES.has(s)) return s as BiteshipShipmentStatus
  return "confirmed"
}

export const SIMULATOR_STEP_ORDER: BiteshipShipmentStatus[] = [
  "confirmed",
  "picked",
  "dropping_off",
  "delivered",
]

export function getNextSimulatedStatus(currentStatus: string): BiteshipShipmentStatus | null {
  const normalized = normalizeBiteshipStatus(currentStatus)
  const idx = SIMULATOR_STEP_ORDER.indexOf(normalized)
  if (idx === -1) {
    if (normalized === "allocated" || normalized === "picking_up") return "picked"
    return null
  }
  if (idx >= SIMULATOR_STEP_ORDER.length - 1) return null
  return SIMULATOR_STEP_ORDER[idx + 1]
}

/**
 * Idempotent Biteship webhook processor shared by live webhooks and mock simulator.
 */
export async function processBiteshipWebhook(
  body: BiteshipWebhookBody
): Promise<BiteshipWebhookResult> {
  const nextStatus = normalizeBiteshipStatus(body.status)
  const lookupKey = body.order_id ?? body.courier_waybill_id ?? body.waybill_id ?? ""
  if (!lookupKey) {
    return { ok: false, notFound: true, status: "not_found" }
  }

  const client = await getPgPool().connect()
  try {
    await client.query("BEGIN")

    const shipRes = await client.query<ShipmentDbRow>(
      `SELECT * FROM interdispo_shipments
       WHERE biteship_order_id = $1 OR id = $1 OR waybill_id = $1 OR order_id = $1
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [lookupKey]
    )

    const existing = shipRes.rows[0]
    if (!existing) {
      await client.query("ROLLBACK")
      return { ok: false, notFound: true, status: "not_found" }
    }

    const mappedExisting = mapShipmentRow(existing)
    if (!isAllowedShippingTransition(normalizeBiteshipStatus(mappedExisting.status), nextStatus)) {
      console.warn(
        `[biteship-webhook] ignored regressive transition ${mappedExisting.status} -> ${nextStatus} for ${existing.id}`
      )
      await client.query("COMMIT")
      return {
        ok: true,
        idempotent: true,
        status: mappedExisting.status,
        shipment: mappedExisting,
      }
    }

    const note = (body.note && body.note.trim()) || DEFAULT_STATUS_NOTES[nextStatus] || `Status: ${nextStatus}`
    const updatedAt = body.updated_at || new Date().toISOString()

    const alreadyRecorded =
      mappedExisting.status === nextStatus &&
      (nextStatus !== "delivered" || mappedExisting.delivered_at !== null) &&
      mappedExisting.tracking_history.some(
        (ev) => ev.status === nextStatus && ev.note === note
      )

    if (alreadyRecorded) {
      await client.query("COMMIT")
      return {
        ok: true,
        idempotent: true,
        status: mappedExisting.status,
        shipment: mappedExisting,
      }
    }

    const newEvent: BiteshipTrackingEvent = {
      status: nextStatus,
      note,
      updated_at: updatedAt,
      ...(body.location ? { location: body.location } : {}),
    }

    const nextWaybill = body.courier_waybill_id ?? body.waybill_id ?? existing.waybill_id
    const nextHistory = [...mappedExisting.tracking_history, newEvent]

    const updatedShipRes = await client.query<ShipmentDbRow>(
      `UPDATE interdispo_shipments
       SET status = $2,
           waybill_id = COALESCE($3, waybill_id),
           tracking_history = $4::jsonb,
           delivered_at = CASE WHEN $2 = 'delivered' THEN COALESCE(delivered_at, NOW()) ELSE delivered_at END,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [existing.id, nextStatus, nextWaybill, JSON.stringify(nextHistory)]
    )

    const updatedShipment = mapShipmentRow(updatedShipRes.rows[0])

    await client.query(
      `UPDATE "order"
       SET metadata = COALESCE(metadata, '{}'::jsonb) || $2::jsonb,
           status = CASE WHEN $3 = 'delivered' AND status = 'pending' THEN 'completed'::order_status_enum ELSE status END,
           updated_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL`,
      [
        existing.order_id,
        JSON.stringify({
          shipping_status: nextStatus,
          waybill_id: updatedShipment.waybill_id,
          ...(updatedShipment.delivered_at ? { delivered_at: updatedShipment.delivered_at } : {}),
        }),
        nextStatus,
      ]
    )

    await syncMedusaOrderFulfillment(client, existing.order_id, nextStatus)

    await client.query("COMMIT")

    if (
      (nextStatus === "picked" || nextStatus === "dropping_off") &&
      updatedShipment.waybill_id
    ) {
      await enqueueOrderShipmentDispatchedEmail(existing.order_id, {
        waybillId: updatedShipment.waybill_id,
        courierName: updatedShipment.courier_name,
        courierServiceName: updatedShipment.courier_service_code,
      }).catch((err) => {
        console.error("[biteship-webhook] Failed to enqueue shipment_dispatched email:", safeError(err))
      })
    }

    return {
      ok: true,
      idempotent: false,
      status: updatedShipment.status,
      shipment: updatedShipment,
    }
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }
}
