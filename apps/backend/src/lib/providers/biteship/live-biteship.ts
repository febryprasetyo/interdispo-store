import crypto from "crypto"
import type {
  BiteshipAreaOption,
  BiteshipRateOption,
  BiteshipTrackingEvent,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import {
  loadShippingConfigFromDb,
  resolveWarehouseOrigin,
  saveShipmentRecord,
} from "./shipment-store"
import { getShippingAreaById, queryLocalShippingAreas } from "./area-directory"
import { createBiteshipApiError } from "./errors"
import type {
  CancelShipmentResult,
  CreateShipmentInput,
  CreateShipmentResult,
  GetRatesInput,
  GetRatesResult,
  ShippingProvider,
} from "./types"

const BITESHIP_BASE_URL = "https://api.biteship.com/v1"

/**
 * Melengkapi kode pos & koordinat tujuan dari direktori wilayah lokal bila area bukan ID
 * Biteship (`IDN…`), sehingga tarif bisa dihitung hanya dengan kode pos/koordinat.
 */
async function withLocalAreaDestination(input: GetRatesInput): Promise<GetRatesInput> {
  if (input.areaId.startsWith("IDN")) return input
  const hasPostal = Boolean(input.destinationPostalCode?.trim())
  const hasCoords =
    typeof input.destinationLatitude === "number" &&
    typeof input.destinationLongitude === "number"
  if (hasPostal && hasCoords) return input
  const area = await getShippingAreaById(input.areaId).catch(() => null)
  if (!area) return input
  return {
    ...input,
    destinationPostalCode: hasPostal ? input.destinationPostalCode : area.postalCode,
    destinationLatitude: hasCoords ? input.destinationLatitude : area.latitude,
    destinationLongitude: hasCoords ? input.destinationLongitude : area.longitude,
  }
}

export class LiveBiteshipProvider implements ShippingProvider {
  readonly mode = "live" as const

  constructor(
    private readonly apiKey: string,
    private readonly webhookSecret: string = process.env.BITESHIP_WEBHOOK_SECRET ?? ""
  ) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${BITESHIP_BASE_URL}${path}`, {
      ...init,
      headers: {
        Authorization: this.apiKey,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    })
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (!res.ok) {
      throw createBiteshipApiError(res.status, json)
    }
    return json as T
  }

  /** Area tujuan dari direktori wilayah lokal — tidak memanggil Biteship Maps API (berbayar). */
  async searchAreas(query: string): Promise<BiteshipAreaOption[]> {
    return queryLocalShippingAreas(query, 15)
  }

  async getRates(rawInput: GetRatesInput): Promise<GetRatesResult> {
    const input = await withLocalAreaDestination(rawInput)
    const [config, origin] = await Promise.all([
      loadShippingConfigFromDb({
        activeCourierCodes: input.activeCourierCodes,
        freeShippingThreshold: input.freeShippingThreshold,
        shippingInsuranceFee: input.shippingInsuranceFee,
      }),
      resolveWarehouseOrigin(),
    ])

    const couriers = config.activeCourierCodes.join(",") || "jne,sicepat,gojek,grab"
    const payload = {
      ...(origin.areaId && origin.areaId.startsWith("IDN")
        ? { origin_area_id: origin.areaId }
        : {}),
      origin_postal_code: Number(origin.postalCode) || 13930,
      ...(typeof origin.latitude === "number" && typeof origin.longitude === "number"
        ? { origin_latitude: origin.latitude, origin_longitude: origin.longitude }
        : {}),
      ...(input.areaId && input.areaId.startsWith("IDN")
        ? { destination_area_id: input.areaId }
        : {}),
      ...(input.destinationPostalCode
        ? { destination_postal_code: Number(input.destinationPostalCode) || undefined }
        : {}),
      ...(typeof input.destinationLatitude === "number" &&
      typeof input.destinationLongitude === "number"
        ? {
            destination_latitude: input.destinationLatitude,
            destination_longitude: input.destinationLongitude,
          }
        : {}),
      couriers,
      items: [
        {
          name: "Produk Medis Interdispo",
          value: Math.max(10000, Math.round(input.subtotal ?? 100000)),
          weight: Math.max(100, Math.round(input.weightGrams)),
          quantity: 1,
        },
      ],
    }

    const data = await this.request<{
      pricing?: Array<{
        courier_code: string
        courier_service_code: string
        courier_name: string
        courier_service_name: string
        service_type?: string
        price: number
        duration?: string
        description?: string
      }>
    }>("/rates/couriers", { method: "POST", body: JSON.stringify(payload) })

    const subtotal = Math.max(0, Math.round(input.subtotal ?? 0))
    const qualifiesFree =
      config.freeShippingThreshold > 0 && subtotal >= config.freeShippingThreshold

    const rates: BiteshipRateOption[] = (data.pricing ?? []).map((p) => {
      const isInstant = p.courier_service_code.toLowerCase().includes("instant")
      const freeEligible = qualifiesFree && !isInstant
      return {
        courier_code: p.courier_code,
        courier_service_code: p.courier_service_code,
        courier_name: p.courier_name,
        service_name: p.courier_service_name,
        price: freeEligible ? 0 : Math.round(Number(p.price)),
        insurance_fee: config.shippingInsuranceFee,
        duration_text: p.duration ?? "1 - 3 hari",
        is_instant: isInstant,
        service_type: p.service_type,
        description: p.description,
        free_shipping_eligible: freeEligible,
      }
    })

    return {
      rates,
      freeShippingThreshold: config.freeShippingThreshold,
      shippingInsuranceFee: config.shippingInsuranceFee,
    }
  }

  async createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult> {
    const origin = input.origin ?? (await resolveWarehouseOrigin())
    let destLat = input.destinationLatitude
    let destLng = input.destinationLongitude

    if ((typeof destLat !== "number" || typeof destLng !== "number") && input.areaId) {
      const area = await getShippingAreaById(input.areaId).catch(() => null)
      if (typeof area?.latitude === "number" && typeof area?.longitude === "number") {
        destLat = area.latitude
        destLng = area.longitude
      }
    }

    if (
      (typeof destLat !== "number" || typeof destLng !== "number") &&
      (input.courierCode === "grab" || input.courierCode === "gojek")
    ) {
      try {
        const q = encodeURIComponent(
          `${input.destination.postalCode}, Indonesia`
        )
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${q}`,
          { headers: { "User-Agent": "InterdispoStore/1.0" } }
        )
        const geoRows = (await geoRes.json()) as Array<{ lat?: string; lon?: string }>
        if (Array.isArray(geoRows) && geoRows[0]?.lat && geoRows[0]?.lon) {
          destLat = Number(geoRows[0].lat)
          destLng = Number(geoRows[0].lon)
        }
      } catch {
        // Ignore geocoding fallback error
      }
    }

    const body = {
      shipper_contact_name: origin.contactName,
      shipper_contact_phone: origin.contactPhone,
      origin_contact_name: origin.contactName,
      origin_contact_phone: origin.contactPhone,
      origin_address: origin.address,
      origin_postal_code: Number(origin.postalCode) || 13930,
      ...(typeof origin.latitude === "number" && typeof origin.longitude === "number"
        ? { origin_coordinate: { latitude: origin.latitude, longitude: origin.longitude } }
        : {}),
      destination_contact_name: input.destination.recipientName,
      destination_contact_phone: input.destination.recipientPhone,
      destination_address: input.destination.streetAddress,
      destination_postal_code: Number(input.destination.postalCode) || 10110,
      ...(typeof destLat === "number" && typeof destLng === "number"
        ? { destination_coordinate: { latitude: destLat, longitude: destLng } }
        : {}),
      destination_note: input.destination.pinpointNote ?? undefined,
      courier_company: input.courierCode,
      courier_type: input.courierServiceCode,
      courier_insurance: input.insuranceFee > 0 ? input.insuranceFee : undefined,
      delivery_type: "now",
      reference_id: input.displayId,
      order_note: input.orderNote ?? `Pesanan ${input.displayId}`,
      items: input.items.map((it) => ({
        name: it.name,
        description: it.description ?? it.sku ?? it.name,
        value: Math.round(it.value),
        quantity: it.quantity,
        weight: Math.max(50, Math.round(it.weightGrams)),
      })),
    }

    const res = await this.request<{
      id: string
      status?: string
      courier?: { waybill_id?: string }
    }>("/orders", { method: "POST", body: JSON.stringify(body) })

    const waybillId = res.courier?.waybill_id ?? `BTSH-${res.id}`
    const status = res.status ?? "confirmed"
    const shipment = await saveShipmentRecord({
      orderId: input.orderId,
      displayId: input.displayId,
      providerMode: "live",
      biteshipOrderId: res.id,
      waybillId,
      courierCode: input.courierCode,
      courierServiceCode: input.courierServiceCode,
      courierName: input.courierName,
      serviceName: input.serviceName,
      shippingFee: input.shippingFee,
      insuranceFee: input.insuranceFee,
      status,
      areaId: input.areaId,
      destination: input.destination,
      initialEvent: {
        status,
        note: `Pesanan pengiriman dibuat (resi ${waybillId}). Menunggu kurir pickup.`,
        updated_at: new Date().toISOString(),
        location: origin.address,
      },
    })

    return {
      shipment,
      biteshipOrderId: res.id,
      waybillId,
      rawResponse: res as unknown as Record<string, unknown>,
    }
  }

  async getTracking(shipmentOrBiteshipId: string): Promise<BiteshipTrackingEvent[]> {
    const res = await this.request<{
      history?: Array<{ status: string; note: string; updated_at: string }>
    }>(`/trackings/${encodeURIComponent(shipmentOrBiteshipId)}`)
    return (res.history ?? []).map((h) => ({
      status: h.status,
      note: h.note,
      updated_at: h.updated_at,
    }))
  }

  async cancelShipment(biteshipOrderId: string): Promise<CancelShipmentResult> {
    const res = await this.request<{ status?: string }>(
      `/orders/${encodeURIComponent(biteshipOrderId)}`,
      { method: "DELETE" }
    )
    return {
      biteshipOrderId,
      status: res.status ?? "cancelled",
      cancelled: true,
    }
  }

  verifyWebhookSecret(headerSecret: string | undefined): boolean {
    const expected = this.webhookSecret.trim()
    if (!expected) return false
    const provided = (headerSecret ?? "").trim()
    if (!provided) return false
    const bufA = Buffer.from(provided, "utf8")
    const bufB = Buffer.from(expected, "utf8")
    if (bufA.length !== bufB.length) return false
    return crypto.timingSafeEqual(bufA, bufB)
  }
}
