"use client"

import React, { useState } from "react"
import { Truck } from "lucide-react"
import { useCart, type PendingOrder } from "@/context/CartContext"
import { storefrontApi } from "@/lib/api/client"
import type { TrackedOrderResponse } from "@/lib/api/types"
import { OrderLookupForm } from "@/components/tracking/OrderLookupForm"
import { OrderStatusCard } from "@/components/tracking/OrderStatusCard"
import { TrackingTimelineCard } from "@/components/tracking/TrackingTimelineCard"
import { TrackedItemsSummary } from "@/components/tracking/TrackedItemsSummary"

function buildPendingOrderView(order: PendingOrder): TrackedOrderResponse {
  const isUnpaid =
    order.status === "awaiting_method" || order.status === "pending"
  const isPaid = order.status === "settlement"
  const isCancelled = order.status === "cancel"

  const createdTime = new Date(order.createdAt).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  return {
    displayId: order.displayId,
    customerName: order.customerName,
    courierName: order.courierName,
    serviceName: order.serviceName,
    waybillId: isPaid ? `BTS-${order.displayId.slice(-6)}91` : null,
    grossAmount: order.grossAmount,
    shippingAddress: order.shippingAddress,
    statusLabel: isCancelled
      ? "Pesanan Dibatalkan"
      : isPaid
        ? "Pembayaran Lunas — Diproses Gudang"
        : "Menunggu Pembayaran",
    statusTone: isCancelled ? "danger" : isPaid ? "success" : "warning",
    isUnpaid,
    paymentUrl: isUnpaid ? `/checkout/payment/${order.displayId}` : undefined,
    items: order.items.map((item) => ({
      title: item.variantLabel
        ? `${item.product.shortName} (${item.variantLabel})`
        : item.product.shortName,
      sku: item.sku,
      qty: item.quantity,
      subtotal: item.unitPrice * item.quantity,
    })),
    timeline: [
      {
        title: "Pesanan Dibuat",
        subtitle: `Pesanan atas nama ${order.customerName} berhasil dibuat.`,
        timestamp: `${createdTime} WIB`,
        status: "completed",
      },
      {
        title: isPaid
          ? "Pembayaran Lunas & Diproses Gudang"
          : isCancelled
            ? "Pesanan Dibatalkan"
            : "Menunggu Pembayaran",
        subtitle: isPaid
          ? "Pembayaran terverifikasi otomatis. Tim gudang sedang menyiapkan paket pesanan Anda."
          : isCancelled
            ? "Pesanan telah dibatalkan dan stok dikembalikan."
            : "Selesaikan pembayaran sebelum batas waktu agar stok tidak terlepas otomatis.",
        timestamp: isPaid ? "Terverifikasi" : "Menunggu aksi",
        status: isPaid ? "current" : isCancelled ? "completed" : "current",
      },
      {
        title: "Dikirim Kurir Ekspedisi",
        subtitle: `Kurir pilihan: ${order.courierName} (${order.serviceName}).`,
        timestamp: "Menunggu serah terima kurir",
        status: "upcoming",
      },
      {
        title: "Selesai",
        subtitle: "Paket diterima di alamat tujuan.",
        timestamp: "—",
        status: "upcoming",
      },
    ],
  }
}

export default function LacakPesananPage() {
  const { pendingOrder } = useCart()

  const [orderInput, setOrderInput] = useState("")
  const [contactInput, setContactInput] = useState("")
  const [trackedOrder, setTrackedOrder] =
    useState<TrackedOrderResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [copiedWaybill, setCopiedWaybill] = useState(false)

  const performLookup = async (rawId: string, rawContact: string) => {
    const normalizedId = rawId.trim().toUpperCase()
    const normalizedContact = rawContact.trim().toLowerCase()
    setErrorMessage(null)

    if (!normalizedId) {
      setTrackedOrder(null)
      setErrorMessage("Mohon masukkan Nomor Pesanan Anda (contoh: IDP-20261126-8842).")
      return
    }

    if (
      pendingOrder &&
      pendingOrder.displayId.toUpperCase() === normalizedId
    ) {
      if (
        normalizedContact &&
        !pendingOrder.customerEmail.toLowerCase().includes(normalizedContact) &&
        !pendingOrder.customerPhone
          .replace(/\D/g, "")
          .includes(normalizedContact.replace(/\D/g, "") || "___")
      ) {
        setTrackedOrder(null)
        setErrorMessage(
          "Nomor WhatsApp atau Email tidak cocok dengan data pesanan ini. Periksa kembali atau kosongkan kolom kontak untuk verifikasi cepat."
        )
        return
      }
      setTrackedOrder(buildPendingOrderView(pendingOrder))
      return
    }

    setIsLoading(true)
    try {
      const apiOrder = await storefrontApi.trackOrder({
        displayId: normalizedId,
        contact: rawContact.trim() || undefined,
      })

      if (apiOrder) {
        setTrackedOrder(apiOrder)
        return
      }

      setTrackedOrder(null)
      setErrorMessage(
        `Pesanan dengan nomor "${normalizedId}" tidak ditemukan. Coba gunakan contoh demo IDP-20261126-8842 atau periksa kembali link pada WhatsApp/Email Anda.`
      )
    } catch {
      setTrackedOrder(null)
      setErrorMessage(
        "Gagal menghubungi layanan pelacakan pesanan. Silakan coba beberapa saat lagi."
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void performLookup(orderInput, contactInput)
  }

  const handleQuickLookup = (displayId: string, contact: string) => {
    setOrderInput(displayId)
    setContactInput(contact)
    void performLookup(displayId, contact)
  }

  const handleCopyWaybill = async (waybill: string) => {
    try {
      await navigator.clipboard.writeText(waybill)
      setCopiedWaybill(true)
      setTimeout(() => setCopiedWaybill(false), 2000)
    } catch {
      setCopiedWaybill(false)
    }
  }

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#014EA2] mb-3">
            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
            Tanpa Perlu Login
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D] tracking-tight">
            Lacak Pesanan Interdispo
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-xl mx-auto">
            Pantau status pembayaran, pengemasan gudang resmi, hingga nomor resi
            pengiriman kurir secara real-time.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <OrderLookupForm
          orderInput={orderInput}
          contactInput={contactInput}
          isLoading={isLoading}
          errorMessage={errorMessage}
          pendingOrder={pendingOrder}
          onOrderInputChange={setOrderInput}
          onContactInputChange={setContactInput}
          onQuickLookup={handleQuickLookup}
          onSubmit={handleSubmit}
        />

        {trackedOrder && (
          <div className="space-y-5" aria-live="polite">
            <OrderStatusCard
              order={trackedOrder}
              copiedWaybill={copiedWaybill}
              onCopyWaybill={handleCopyWaybill}
            />
            <TrackingTimelineCard timeline={trackedOrder.timeline} />
            <TrackedItemsSummary
              displayId={trackedOrder.displayId}
              items={trackedOrder.items}
            />
          </div>
        )}
      </div>
    </div>
  )
}
