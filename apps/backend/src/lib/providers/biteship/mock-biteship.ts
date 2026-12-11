import crypto from "crypto"
import type {
  BiteshipAreaOption,
  BiteshipTrackingEvent,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../../db"
import { getShippingAreaById, queryLocalShippingAreas } from "./area-directory"
import { buildCourierRates, getWaybillPrefix } from "./courier-catalog"
import {
  createSimulatedInsufficientBalanceError,
  isSimulatedInsufficientBalanceRequested,
} from "./errors"
import {
  type ShipmentDbRow,
  loadShippingConfigFromDb,
  mapShipmentRow,
  saveShipmentRecord,
} from "./shipment-store"
import type {
  CancelShipmentResult,
  CreateShipmentInput,
  CreateShipmentResult,
  GetRatesInput,
  GetRatesResult,
  ShippingProvider,
} from "./types"

export class MockBiteshipProvider implements ShippingProvider {
  readonly mode = "mock" as const

  async searchAreas(query: string): Promise<BiteshipAreaOption[]> {
    return queryLocalShippingAreas(query, 15)
  }

  async getRates(input: GetRatesInput): Promise<GetRatesResult> {
    const [area, config] = await Promise.all([
      getShippingAreaById(input.areaId),
      loadShippingConfigFromDb({
        activeCourierCodes: input.activeCourierCodes,
        freeShippingThreshold: input.freeShippingThreshold,
        shippingInsuranceFee: input.shippingInsuranceFee,
      }),
    ])

    const zoneMultiplier = area?.zoneMultiplier ?? 1.0
    const instantAvailable = area?.instantAvailable ?? false
    const subtotal = Math.max(0, Math.round(input.subtotal ?? 0))

    const rates = buildCourierRates({
      activeCourierCodes: config.activeCourierCodes,
      weightGrams: input.weightGrams,
      zoneMultiplier,
      instantAvailable,
      subtotal,
      freeShippingThreshold: config.freeShippingThreshold,
      shippingInsuranceFee: config.shippingInsuranceFee,
    })

    return {
      rates,
      freeShippingThreshold: config.freeShippingThreshold,
      shippingInsuranceFee: config.shippingInsuranceFee,
    }
  }

  async createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult> {
    if (
      isSimulatedInsufficientBalanceRequested({
        simulateError: input.simulateError,
        orderNote: input.orderNote,
      })
    ) {
      throw createSimulatedInsufficientBalanceError()
    }

    const rand = crypto.randomBytes(4).toString("hex").toUpperCase()
    const biteshipOrderId = `btsh_mock_${crypto.randomBytes(8).toString("hex")}`
    const prefix = getWaybillPrefix(input.courierCode)
    const waybillId = `${prefix}-${rand}`
    const nowIso = new Date().toISOString()

    const initialEvent: BiteshipTrackingEvent = {
      status: "confirmed",
      note: `Pesanan pengiriman dibuat (${input.courierName} - ${input.serviceName}). Menunggu kurir pickup.`,
      updated_at: nowIso,
      location: input.origin?.address ?? "Gudang Pusat Interdispo Jakarta",
    }

    const shipment = await saveShipmentRecord({
      orderId: input.orderId,
      displayId: input.displayId,
      providerMode: "mock",
      biteshipOrderId,
      waybillId,
      courierCode: input.courierCode,
      courierServiceCode: input.courierServiceCode,
      courierName: input.courierName,
      serviceName: input.serviceName,
      shippingFee: input.shippingFee,
      insuranceFee: input.insuranceFee,
      status: "confirmed",
      areaId: input.areaId,
      destination: input.destination,
      initialEvent,
    })

    return {
      shipment,
      biteshipOrderId,
      waybillId,
      rawResponse: {
        id: biteshipOrderId,
        status: "confirmed",
        courier: {
          company: input.courierCode,
          type: input.courierServiceCode,
          waybill_id: waybillId,
        },
      },
    }
  }

  async getTracking(shipmentOrBiteshipId: string): Promise<BiteshipTrackingEvent[]> {
    const res = await getPgPool().query<ShipmentDbRow>(
      `SELECT * FROM interdispo_shipments
       WHERE id = $1 OR biteship_order_id = $1 OR waybill_id = $1 OR order_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [shipmentOrBiteshipId]
    )
    if (!res.rows[0]) return []
    return mapShipmentRow(res.rows[0]).tracking_history
  }

  async cancelShipment(biteshipOrderId: string): Promise<CancelShipmentResult> {
    const res = await getPgPool().query<ShipmentDbRow>(
      `UPDATE interdispo_shipments
       SET status = 'cancelled',
           tracking_history = COALESCE(tracking_history, '[]'::jsonb) || $2::jsonb,
           updated_at = NOW()
       WHERE (biteship_order_id = $1 OR id = $1) AND status <> 'delivered'
       RETURNING *`,
      [
        biteshipOrderId,
        JSON.stringify([
          {
            status: "cancelled",
            note: "Pengiriman dibatalkan.",
            updated_at: new Date().toISOString(),
          },
        ]),
      ]
    )
    return {
      biteshipOrderId,
      status: res.rows[0]?.status ?? "not_found",
      cancelled: Boolean(res.rows[0]),
    }
  }
}
