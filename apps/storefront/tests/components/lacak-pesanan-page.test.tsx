import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const searchParamsState = {
  value: new URLSearchParams(),
}

const cartState = {
  pendingOrder: null as { displayId: string; guestToken: string } | null,
}

vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParamsState.value,
}))

vi.mock("@/context/CartContext", () => ({
  useCart: () => cartState,
}))

vi.mock("@/context/StoreSettingsContext", () => ({
  useStoreName: () => "Interdispo Store",
}))

import { CmsContactProvider } from "@/context/CmsContactContext"
import type { CmsContactInfo } from "@/lib/api/types"
import LacakPesananPage from "@/app/lacak-pesanan/page"

const contactFixture: CmsContactInfo = {
  title: "Layanan Pelanggan",
  subtitle: "Tim CS Interdispo siap membantu",
  schedules: [],
  whatsappDisplay: "0878-3492-8999",
  whatsappNumber: "087834928999",
  whatsappPrefillMessage: "Halo CS Interdispo",
  email: "cs@interdispo.id",
  ctaLabel: "Hubungi CS",
  compactHoursSummary: "Senin - Jumat 08:00 - 17:00 WIB",
}

function renderPage() {
  return render(
    <CmsContactProvider contact={contactFixture}>
      <LacakPesananPage />
    </CmsContactProvider>
  )
}

const trackedOrderFixture = {
  orderId: "ord_trk_1",
  displayId: "IDP-20261208-TRK1",
  status: "pending",
  paymentStatus: "settlement",
  shippingStatus: "dropping_off",
  paymentMode: "mock",
  shippingMode: "mock",
  createdAt: "2026-12-08T02:00:00.000Z",
  customerName: "Klinik Harapan",
  shippingSummary: "Jl. Kesehatan No. 8, Cakung, Jakarta Timur",
  subtotal: 100000,
  discountAmount: 0,
  shippingFee: 12000,
  insuranceFee: 2000,
  grossAmount: 114000,
  courierCode: "jne",
  courierName: "JNE",
  serviceName: "REG",
  waybillId: "JNE-RESI-8899",
  deliveredAt: null,
  returnEligible: false,
  returnClaimWindowHours: 72,
  items: [
    {
      id: "oli_1",
      title: "Masker Bedah 3-Ply",
      variant_title: "Box 50",
      sku: "MSK-3PLY",
      quantity: 2,
      unit_price: 50000,
      subtotal: 100000,
      thumbnail: null,
    },
  ],
  shipment: null,
  tracking_history: [
    {
      status: "dropping_off",
      note: "Paket dalam perjalanan ke alamat tujuan.",
      updated_at: "2026-12-08T05:00:00.000Z",
    },
  ],
}

describe("LacakPesananPage (/lacak-pesanan)", () => {
  beforeEach(() => {
    searchParamsState.value = new URLSearchParams()
    cartState.pendingOrder = null
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("validates empty order number and missing contact before calling API", async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)
    const user = userEvent.setup()

    renderPage()
    await user.click(screen.getByRole("button", { name: /Lacak Pesanan/i }))
    expect(screen.getByRole("alert")).toHaveTextContent("Mohon masukkan Nomor Pesanan Anda.")
    expect(fetchSpy).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/Nomor Pesanan/i), "idp-20261208-trk1")
    await user.click(screen.getByRole("button", { name: /Lacak Pesanan/i }))
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Mohon masukkan No. WhatsApp atau Email yang digunakan saat checkout."
    )
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("displays clear Indonesian error alerts on 404 and 403 responses", async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 403 }))
    vi.stubGlobal("fetch", fetchSpy)
    const user = userEvent.setup()

    renderPage()
    await user.type(screen.getByLabelText(/Nomor Pesanan/i), "idp-20261208-none")
    await user.type(screen.getByLabelText(/No. WhatsApp atau Email/i), "08123456789")
    await user.click(screen.getByRole("button", { name: /Lacak Pesanan/i }))

    expect(await screen.findByRole("alert")).toHaveTextContent('IDP-20261208-NONE" tidak ditemukan.')

    await user.click(screen.getByRole("button", { name: /Lacak Pesanan/i }))
    expect(await screen.findByRole("alert")).toHaveTextContent("Verifikasi gagal")
  })

  it("renders tracked order status, items, and copies waybill on lookup success", async () => {
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify(trackedOrderFixture), { status: 200 }))
    vi.stubGlobal("fetch", fetchSpy)
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue()
    renderPage()

    await user.type(screen.getByLabelText(/Nomor Pesanan/i), "idp-20261208-trk1")
    await user.type(screen.getByLabelText(/No. WhatsApp atau Email/i), "08123456789")
    await user.click(screen.getByRole("button", { name: /Lacak Pesanan/i }))

    expect(await screen.findByText("Klinik Harapan")).toBeInTheDocument()
    expect(screen.getByText("JNE-RESI-8899")).toBeInTheDocument()
    expect(screen.getByText(/Masker Bedah 3-Ply/)).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/store/interdispo/track-order",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ displayId: "IDP-20261208-TRK1", contact: "08123456789" }),
      })
    )

    await user.click(screen.getByRole("button", { name: /Salin Resi/i }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("JNE-RESI-8899"))
    expect(await screen.findByText("Tersalin")).toBeInTheDocument()
  })

  it("auto-triggers lookup when ?order=...&token=... query params are provided", async () => {
    searchParamsState.value = new URLSearchParams("order=IDP-20261208-TRK1&token=magic-tok")
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify(trackedOrderFixture), { status: 200 }))
    vi.stubGlobal("fetch", fetchSpy)

    renderPage()

    expect(await screen.findByText("Klinik Harapan")).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/store/interdispo/track-order",
      expect.objectContaining({
        body: JSON.stringify({ displayId: "IDP-20261208-TRK1", guestToken: "magic-tok" }),
      })
    )
  })
})
