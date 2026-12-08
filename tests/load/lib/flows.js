import http from "k6/http"
import { check, group, sleep } from "k6"
import { Counter } from "k6/metrics"
import { API, headers } from "./config.js"

export const checkoutServerErrors = new Counter("checkout_server_errors")
export const ordersCreated = new Counter("orders_created")
export const outOfStock = new Counter("checkout_out_of_stock")
export const checkoutRejected = new Counter("checkout_rejected")

const SEARCH_TERMS = ["kasa", "plester", "masker", "alkohol", "sarung tangan", "infus", "termometer", "perban"]
const SORTS = ["popular", "discount", "price-asc", "price-desc", "newest"]
const AREAS = [
  { q: "bekasi", postal: "17134" },
  { q: "jakarta", postal: "10110" },
  { q: "bandung", postal: "40111" },
]

function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

/** Loads the catalog once per test run (setup) so VUs browse real slugs and SKUs. */
export function loadCatalog() {
  const res = http.get(`${API}/products?limit=100`, headers())
  if (res.status !== 200) throw new Error(`catalog load failed: ${res.status} ${res.body}`)
  const products = res.json("products") || []
  const categories = (http.get(`${API}/categories`, headers()).json("categories") || []).map((c) => c.slug)
  return {
    slugs: products.map((p) => p.slug),
    // Multi-variant products have no product-level SKU: buy an in-stock variant, as the storefront does.
    buyable: products.flatMap((p) =>
      p.sku
        ? p.stock > 0 ? [{ sku: p.sku, price: p.price }] : []
        : (p.variants || []).filter((v) => v.sku && v.stock > 0).map((v) => ({ sku: v.sku, price: v.price }))
    ),
    categories,
  }
}

const get = (path, name) => http.get(`${API}${path}`, headers({ tags: { flow: "browse", name } }))

/** One shopper session: home -> catalog (sort / category / search) -> 1-2 product pages. */
export function browseSession(catalog) {
  group("browse", () => {
    const home = get("/homepage", "homepage")
    check(home, { "homepage 200": (r) => r.status === 200 })
    get("/cms/shell", "cms_shell")
    sleep(1 + Math.random() * 2)

    const roll = Math.random()
    if (roll < 0.4 && catalog.categories.length) {
      get(`/products?kategori=${pick(catalog.categories)}&sort=${pick(SORTS)}&limit=24`, "products_category")
    } else if (roll < 0.7) {
      get(`/products?q=${encodeURIComponent(pick(SEARCH_TERMS))}&limit=24`, "products_search")
    } else {
      get(`/products?sort=${pick(SORTS)}&limit=24&offset=${24 * Math.floor(Math.random() * 2)}`, "products_list")
    }
    sleep(1 + Math.random() * 2)

    for (let i = 0; i < 1 + Math.floor(Math.random() * 2); i++) {
      const pdp = get(`/products/${pick(catalog.slugs)}`, "product_detail")
      check(pdp, { "pdp 200": (r) => r.status === 200 })
      sleep(1 + Math.random() * 3)
    }
  })
}

const post = (path, body, name, ip) =>
  http.post(
    `${API}${path}`,
    JSON.stringify(body),
    headers({ tags: { flow: "checkout", name }, headers: ip ? { "x-forwarded-for": ip } : {} })
  )

let buyerSeq = 0
function buyerPhone() {
  buyerSeq += 1
  return `0812${String((__VU * 100000 + buyerSeq) % 100000000).padStart(8, "0")}`
}
function buyerIp() {
  return `10.${(Math.floor(__VU / 250) * 50 + (buyerSeq % 50)) % 256}.${__VU % 250}.${1 + (__ITER % 250)}`
}

/** Guest checkout: area search -> rates -> complete -> charge QRIS (providers mocked on the perf stack). */
export function checkoutSession(catalog, opts = {}) {
  group("checkout", () => {
    const item = opts.sku ? { sku: opts.sku, price: 0 } : pick(catalog.buyable)
    const quantity = opts.quantity || 1 + Math.floor(Math.random() * 2)
    const area = pick(AREAS)
    const areas = http.get(`${API}/shipping/areas?q=${area.q}`, headers({ tags: { flow: "checkout", name: "areas" } }))
    const areaId = areas.json("areas.0.id")
    if (!check(areas, { "area found": () => Boolean(areaId) })) return

    const rates = post("/shipping/rates", { areaId, postalCode: area.postal, weightGrams: 500 * quantity, subtotal: item.price * quantity }, "rates")
    const rate = rates.json("rates.0")
    if (!check(rates, { "rates ok": () => Boolean(rate) })) return
    sleep(2 + Math.random() * 3) // filling in the form

    const key = `load-${__VU}-${__ITER}-${Date.now()}`
    const body = {
      items: [{ sku: item.sku, quantity }],
      // A fresh buyer per order: the unpaid-order quota (3 per phone/email/IP) must not throttle the load itself.
      customer: { name: "Uji Beban", phone: buyerPhone(), email: `load+${__VU}-${__ITER}-${Date.now()}@example.invalid` },
      shipping: { areaId, streetAddress: "Jl. Uji Beban No. 1", postalCode: area.postal, courierCode: rate.courier_code, courierServiceCode: rate.courier_service_code, insuranceEnabled: false },
      acceptedTerms: true,
      idempotencyKey: key,
    }
    const done = post("/checkout/complete", body, "checkout_complete", buyerIp())
    if (done.status >= 500) checkoutServerErrors.add(1)
    if (done.status === 409) {
      outOfStock.add(1)
      return
    }
    if (!check(done, { "order created": (r) => r.status === 201 })) {
      if (done.status >= 400 && done.status < 500) {
        checkoutRejected.add(1, { code: String(done.json("code") || done.status) })
        console.warn(`checkout ${done.status}: ${done.body}`)
      }
      return
    }
    ordersCreated.add(1)

    // A double click / retry with the same key must return the same order, never a second one.
    // The replay rotates the guest token (only its hash is stored), so the latest response's token is the valid one.
    let order = done
    if (opts.retrySameKey) {
      const again = post("/checkout/complete", body, "checkout_retry", buyerIp())
      if (check(again, { "retry is idempotent": (r) => r.status === 200 && r.json("displayId") === done.json("displayId") })) order = again
    }

    const charge = post(`/guest-orders/${order.json("displayId")}/charge`, { token: order.json("guestToken"), channel: "qris" }, "charge")
    if (charge.status >= 500) checkoutServerErrors.add(1)
    check(charge, { "charge ok": (r) => r.status === 200 || r.status === 201 })
  })
}
