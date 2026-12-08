import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const cart = {
  pendingOrder: null as { displayId: string; guestToken: string } | null,
  clearPendingOrder: vi.fn(),
}

vi.mock("@/context/CartContext", () => ({ useCart: () => cart }))

import { GuestRecoveryBanner } from "@/components/shell/GuestRecoveryBanner"

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal("fetch", fn)
  return fn
}

const pendingOrder = {
  display_id: "IDP-20261208-0001",
  status: "pending",
  gross_amount: 275000,
  expires_at: new Date(Date.now() + 3600_000).toISOString(),
  active_attempt: null,
}

describe("GuestRecoveryBanner", () => {
  beforeEach(() => {
    cart.pendingOrder = { displayId: "IDP-20261208-0001", guestToken: "tok/abc" }
    cart.clearPendingOrder = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("renders nothing and does not fetch without a pending pointer", () => {
    cart.pendingOrder = null
    const fetchFn = mockFetch(200, pendingOrder)
    const { container } = render(<GuestRecoveryBanner />)
    expect(container).toBeEmptyDOMElement()
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it("shows the live order with amount and a tokenized payment link", async () => {
    const fetchFn = mockFetch(200, pendingOrder)
    render(<GuestRecoveryBanner />)
    const status = await screen.findByRole("status")
    expect(status).toHaveTextContent("#IDP-20261208-0001")
    expect(status).toHaveTextContent("Rp 275.000")
    await waitFor(() => expect(status).toHaveTextContent(/Sisa \d{2}:\d{2}:\d{2}/))
    expect(fetchFn).toHaveBeenCalledWith(
      "/api/store/interdispo/guest-orders/IDP-20261208-0001?token=tok%2Fabc",
      { cache: "no-store" }
    )
    expect(screen.getByRole("link", { name: /Lanjutkan Pembayaran/ })).toHaveAttribute(
      "href",
      "/checkout/payment/IDP-20261208-0001?token=tok%2Fabc"
    )
  })

  it.each([404, 403])("clears the pointer when the backend answers %d", async (status) => {
    mockFetch(status, { message: "x" })
    const { container } = render(<GuestRecoveryBanner />)
    await waitFor(() => expect(cart.clearPendingOrder).toHaveBeenCalledTimes(1))
    expect(container).toBeEmptyDOMElement()
  })

  it.each(["paid", "canceled", "expired"])("clears the pointer for a '%s' order", async (orderStatus) => {
    mockFetch(200, { ...pendingOrder, status: orderStatus })
    const { container } = render(<GuestRecoveryBanner />)
    await waitFor(() => expect(cart.clearPendingOrder).toHaveBeenCalledTimes(1))
    expect(container).toBeEmptyDOMElement()
  })

  it("keeps the pointer on a transient 500", async () => {
    const fetchFn = mockFetch(500, { message: "x" })
    const { container } = render(<GuestRecoveryBanner />)
    await waitFor(() => expect(fetchFn).toHaveBeenCalled())
    expect(cart.clearPendingOrder).not.toHaveBeenCalled()
    expect(container).toBeEmptyDOMElement()
  })

  it("dismisses via the close button", async () => {
    const user = userEvent.setup()
    mockFetch(200, pendingOrder)
    render(<GuestRecoveryBanner />)
    await user.click(await screen.findByRole("button", { name: /Tutup/ }))
    expect(cart.clearPendingOrder).toHaveBeenCalledTimes(1)
  })
})
