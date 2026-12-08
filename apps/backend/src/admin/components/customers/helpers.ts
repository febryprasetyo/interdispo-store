import type {
  AdminCustomerCounts,
  AdminCustomerDetailPayload,
  AdminCustomerGroupRef,
  AdminCustomerListItem,
  AdminCustomerSegmentFilter,
  AdminCustomersListResponse,
  AdminCustomerUpdateInput,
  CustomerAccountStatus,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export type {
  AdminCustomerCounts,
  AdminCustomerDetailPayload,
  AdminCustomerGroupRef,
  AdminCustomerListItem,
  AdminCustomerSegmentFilter,
  AdminCustomersListResponse,
  AdminCustomerUpdateInput,
  CustomerAccountStatus,
}
import type { AdminSegmentedOption, AdminStatusTone } from "../ui"
import {
  fulfillmentStatusTone,
  paymentStatusTone,
  returnStatusTone,
} from "../../lib/status-tone"

export const CUSTOMER_SEGMENT_OPTIONS: AdminSegmentedOption<AdminCustomerSegmentFilter>[] = [
  { value: "all", label: "Semua" },
  { value: "member", label: "Member" },
  { value: "guest", label: "Guest" },
  { value: "suspended", label: "Ditangguhkan" },
]

export function getSegmentBadge(hasAccount: boolean): {
  label: string
  tone: AdminStatusTone
} {
  return hasAccount
    ? { label: "Member", tone: "info" }
    : { label: "Guest", tone: "neutral" }
}

export function getAccountStatusBadge(status: CustomerAccountStatus): {
  label: string
  tone: AdminStatusTone
} {
  return status === "suspended"
    ? { label: "Ditangguhkan", tone: "danger" }
    : { label: "Aktif", tone: "success" }
}

export function buildWhatsAppUrl(whatsappE164: string | null | undefined): string | null {
  if (!whatsappE164) return null
  const digits = whatsappE164.replace(/\D/g, "")
  if (!digits) return null
  return `https://wa.me/${digits}`
}

export function formatPhoneDisplay(
  phone: string | null | undefined,
  whatsappE164: string | null | undefined
): string {
  if (phone && phone.trim()) return phone.trim()
  if (whatsappE164) return `+${whatsappE164}`
  return "—"
}

const PAYMENT_LABELS: Record<string, string> = {
  settlement: "Lunas",
  capture: "Lunas",
  paid: "Lunas",
  captured: "Lunas",
  pending: "Menunggu Bayar",
  awaiting_method: "Belum Pilih Metode",
  expire: "Kedaluwarsa",
  expired: "Kedaluwarsa",
  cancel: "Dibatalkan",
  canceled: "Dibatalkan",
  deny: "Ditolak",
  failure: "Gagal",
  refunded: "Dana Dikembalikan",
}

const SHIPPING_LABELS: Record<string, string> = {
  awaiting_shipment: "Menunggu Dikirim",
  confirmed: "Dikonfirmasi",
  allocated: "Kurir Dialokasikan",
  picking_up: "Dijemput Kurir",
  picked: "Sudah Dijemput",
  dropping_off: "Dalam Pengiriman",
  delivered: "Terkirim",
  returned: "Dikembalikan",
  cancelled: "Dibatalkan",
  canceled: "Dibatalkan",
}

const RETURN_LABELS: Record<string, string> = {
  pending_review: "Menunggu Tinjauan",
  approved: "Disetujui",
  rejected: "Ditolak",
  refunded: "Dana Dikembalikan",
}

export function getCustomerOrderPaymentMeta(status: string | null | undefined): {
  label: string
  tone: AdminStatusTone
} {
  const key = (status ?? "").trim().toLowerCase()
  return {
    label: PAYMENT_LABELS[key] ?? (status || "Menunggu"),
    tone: paymentStatusTone(status),
  }
}

export function getCustomerOrderShippingMeta(status: string | null | undefined): {
  label: string
  tone: AdminStatusTone
} {
  const key = (status ?? "").trim().toLowerCase()
  return {
    label: SHIPPING_LABELS[key] ?? (status || "Menunggu"),
    tone: fulfillmentStatusTone(status),
  }
}

export function getCustomerReturnMeta(status: string | null | undefined): {
  label: string
  tone: AdminStatusTone
} {
  const key = (status ?? "").trim().toLowerCase()
  return {
    label: RETURN_LABELS[key] ?? (status || "Menunggu"),
    tone: returnStatusTone(status),
  }
}
