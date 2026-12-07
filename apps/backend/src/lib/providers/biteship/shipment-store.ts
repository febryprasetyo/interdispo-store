import crypto from "crypto"
import type {
  BiteshipShipmentDestinationSnapshot,
  BiteshipShipmentRecord,
  BiteshipTrackingEvent,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getCmsSectionPayload } from "../../cms/sections-store"
import { getPublicStoreConfig } from "../../cms/store-config"
import { getStoreBrandingPolicies } from "../../cms/unification-store"
import { getPgPool } from "../../db"
import type { WarehouseOriginConfig } from "./types"

export interface ShipmentDbRow {
  id: string
  order_id: string
  display_id: string
  provider_mode: ProviderMode
  biteship_order_id: string | null
  waybill_id: string | null
  courier_code: string
  courier_service_code: string
  courier_name: string
  service_name: string
  shipping_fee: string | number
  insurance_fee: string | number
  status: string
  area_id: string
  destination_snapshot: BiteshipShipmentDestinationSnapshot
  tracking_history: BiteshipTrackingEvent[]
  delivered_at: string | Date | null
  created_at: string | Date
  updated_at: string | Date
}

function toIso(val: string | Date | null | undefined): string {
  if (!val) return new Date().toISOString()
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

export function mapShipmentRow(row: ShipmentDbRow): BiteshipShipmentRecord {
  return {
    id: row.id,
    order_id: row.order_id,
    display_id: row.display_id,
    provider_mode: row.provider_mode,
    biteship_order_id: row.biteship_order_id,
    waybill_id: row.waybill_id,
    courier_code: row.courier_code,
    courier_service_code: row.courier_service_code,
    courier_name: row.courier_name,
    service_name: row.service_name,
    shipping_fee: Math.round(Number(row.shipping_fee)),
    insurance_fee: Math.round(Number(row.insurance_fee)),
    status: row.status,
    area_id: row.area_id,
    destination_snapshot: row.destination_snapshot,
    tracking_history: Array.isArray(row.tracking_history) ? row.tracking_history : [],
    delivered_at: row.delivered_at ? toIso(row.delivered_at) : null,
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  }
}

export async function loadShippingConfigFromDb(overrides?: {
  activeCourierCodes?: string[]
  freeShippingThreshold?: number
  shippingInsuranceFee?: number
}): Promise<{
  activeCourierCodes: string[]
  freeShippingThreshold: number
  shippingInsuranceFee: number
}> {
  if (
    overrides?.activeCourierCodes &&
    overrides.freeShippingThreshold !== undefined &&
    overrides.shippingInsuranceFee !== undefined
  ) {
    return {
      activeCourierCodes: overrides.activeCourierCodes,
      freeShippingThreshold: overrides.freeShippingThreshold,
      shippingInsuranceFee: overrides.shippingInsuranceFee,
    }
  }

  const [storeConfig, brandingPolicies] = await Promise.all([
    getPublicStoreConfig(),
    getStoreBrandingPolicies(),
  ])

  const activeCourierCodes =
    overrides?.activeCourierCodes ??
    storeConfig.shippingPartners.filter((p) => p.is_active).map((p) => p.code)

  return {
    activeCourierCodes,
    freeShippingThreshold:
      overrides?.freeShippingThreshold ?? brandingPolicies.businessRules.freeShippingThreshold,
    shippingInsuranceFee:
      overrides?.shippingInsuranceFee ?? brandingPolicies.businessRules.shippingInsuranceFee,
  }
}

/** Nomor kontak pickup gudang: WhatsApp CS dari CMS "Lokasi Toko & CS" (format lokal 08…). */
async function resolveCmsWarehousePhone(): Promise<string> {
  try {
    const digits = (await getCmsSectionPayload("store_location")).csCard.whatsappNumber.replace(/\D/g, "")
    return digits.startsWith("62") ? `0${digits.slice(2)}` : digits
  } catch {
    return ""
  }
}

export async function resolveWarehouseOrigin(): Promise<WarehouseOriginConfig> {
  const envLat = Number(process.env.BITESHIP_ORIGIN_LATITUDE)
  const envLng = Number(process.env.BITESHIP_ORIGIN_LONGITUDE)
  const latitude = Number.isFinite(envLat) && envLat !== 0 ? envLat : -6.1959527615775665
  const longitude = Number.isFinite(envLng) && envLng !== 0 ? envLng : 106.91401294051448

  try {
    const res = await getPgPool().query<{
      name: string
      address_1: string | null
      postal_code: string | null
      phone: string | null
    }>(
      `SELECT sl.name, sla.address_1, sla.postal_code, sla.phone
       FROM stock_location sl
       LEFT JOIN stock_location_address sla ON sla.id = sl.address_id AND sla.deleted_at IS NULL
       WHERE sl.deleted_at IS NULL
       ORDER BY sl.created_at ASC
       LIMIT 1`
    )
    const row = res.rows[0]
    if (row) {
      return {
        contactName: row.name || "Gudang Pusat Interdispo Jakarta",
        contactPhone: row.phone || (await resolveCmsWarehousePhone()),
        address:
          row.address_1 ||
          "Jl. Rawagelam II No.3, RW.9, Jatinegara, Kec. Cakung, Jakarta Timur",
        postalCode: row.postal_code || process.env.BITESHIP_ORIGIN_POSTAL_CODE || "13930",
        areaId: "area_jkt_cakung",
        latitude,
        longitude,
      }
    }
  } catch {
    // Fallback to default origin if DB unavailable in unit tests
  }
  return {
    contactName: "Gudang Pusat Interdispo Jakarta",
    contactPhone: await resolveCmsWarehousePhone(),
    address: "Jl. Rawagelam II No.3, RW.9, Jatinegara, Kec. Cakung, Jakarta Timur",
    postalCode: process.env.BITESHIP_ORIGIN_POSTAL_CODE || "13930",
    areaId: "area_jkt_cakung",
    latitude,
    longitude,
  }
}

export async function saveShipmentRecord(params: {
  orderId: string
  displayId: string
  providerMode: ProviderMode
  biteshipOrderId: string
  waybillId: string
  courierCode: string
  courierServiceCode: string
  courierName: string
  serviceName: string
  shippingFee: number
  insuranceFee: number
  status: string
  areaId: string
  destination: BiteshipShipmentDestinationSnapshot
  initialEvent: BiteshipTrackingEvent
}): Promise<BiteshipShipmentRecord> {
  const pool = getPgPool()
  const existing = await pool.query<ShipmentDbRow>(
    `SELECT * FROM interdispo_shipments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [params.orderId]
  )
  if (existing.rows[0]) {
    const res = await pool.query<ShipmentDbRow>(
      `UPDATE interdispo_shipments
       SET provider_mode = $2,
           biteship_order_id = $3,
           waybill_id = $4,
           courier_code = $5,
           courier_service_code = $6,
           courier_name = $7,
           service_name = $8,
           shipping_fee = $9,
           insurance_fee = $10,
           status = $11,
           area_id = $12,
           destination_snapshot = $13::jsonb,
           tracking_history = $14::jsonb,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        existing.rows[0].id,
        params.providerMode,
        params.biteshipOrderId,
        params.waybillId,
        params.courierCode,
        params.courierServiceCode,
        params.courierName,
        params.serviceName,
        params.shippingFee,
        params.insuranceFee,
        params.status,
        params.areaId,
        JSON.stringify(params.destination),
        JSON.stringify([params.initialEvent]),
      ]
    )
    return mapShipmentRow(res.rows[0])
  }

  const id = `shp_${crypto.randomBytes(10).toString("hex")}`
  const res = await pool.query<ShipmentDbRow>(
    `INSERT INTO interdispo_shipments (
       id, order_id, display_id, provider_mode, biteship_order_id, waybill_id,
       courier_code, courier_service_code, courier_name, service_name,
       shipping_fee, insurance_fee, status, area_id, destination_snapshot, tracking_history
     ) VALUES (
       $1, $2, $3, $4, $5, $6,
       $7, $8, $9, $10,
       $11, $12, $13, $14, $15::jsonb, $16::jsonb
     )
     RETURNING *`,
    [
      id,
      params.orderId,
      params.displayId,
      params.providerMode,
      params.biteshipOrderId,
      params.waybillId,
      params.courierCode,
      params.courierServiceCode,
      params.courierName,
      params.serviceName,
      params.shippingFee,
      params.insuranceFee,
      params.status,
      params.areaId,
      JSON.stringify(params.destination),
      JSON.stringify([params.initialEvent]),
    ]
  )
  return mapShipmentRow(res.rows[0])
}
