#!/usr/bin/env node
/**
 * Generates apps/backend/src/admin/i18n/id.json: overrides for Medusa's built-in Indonesian
 * admin translations, so wording follows common Indonesian e-commerce terms.
 *
 * Only changed keys are written; Medusa deep-merges them over its own `id` translation.
 * Re-run after upgrading @medusajs/dashboard:  node scripts/generate-admin-id-translations.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const require = createRequire(join(root, "apps/backend/package.json"))
const sourcePath = require.resolve("@medusajs/dashboard/package.json").replace(
  /package\.json$/,
  "src/i18n/translations/id.json"
)
const enPath = sourcePath.replace(/id\.json$/, "en.json")
const outPath = join(root, "apps/backend/src/admin/i18n/id.json")
/** Our translations for strings Medusa ships in English only (no `id` entry upstream). */
const missingPath = join(root, "scripts/admin-i18n/id-missing.json")

/** Exact replacements for high-visibility strings (key -> text). */
const MANUAL = {
  // Payment status (Midtrans / marketplace wording)
  "orders.payment.status.notPaid": "Belum dibayar",
  "orders.payment.status.awaiting": "Menunggu pembayaran",
  "orders.payment.status.authorized": "Terotorisasi",
  "orders.payment.status.partiallyAuthorized": "Terotorisasi sebagian",
  "orders.payment.status.captured": "Lunas",
  "orders.payment.status.partiallyCaptured": "Lunas sebagian",
  "orders.payment.status.refunded": "Dana dikembalikan",
  "orders.payment.status.partiallyRefunded": "Dana dikembalikan sebagian",
  "orders.payment.status.requiresAction": "Perlu tindakan",
  "orders.payment.isReadyToBeCaptured": "Pembayaran <0/> siap ditagih.",
  "orders.payment.capturePayment": "Pembayaran sebesar {{amount}} akan ditagih.",
  "orders.payment.capturePaymentSuccess": "Pembayaran sebesar {{amount}} berhasil ditagih",
  // Fulfillment status (packing -> shipping -> received)
  "orders.fulfillment.statusLabel": "Status pengiriman",
  "orders.fulfillment.statusTitle": "Status Pengiriman",
  "orders.fulfillment.status.notFulfilled": "Belum dikemas",
  "orders.fulfillment.status.partiallyFulfilled": "Dikemas sebagian",
  "orders.fulfillment.status.fulfilled": "Dikemas",
  "orders.fulfillment.status.partiallyShipped": "Dikirim sebagian",
  "orders.fulfillment.status.shipped": "Dikirim",
  "orders.fulfillment.status.partiallyDelivered": "Diterima sebagian",
  "orders.fulfillment.status.delivered": "Diterima",
  "orders.fulfillment.status.partiallyReturned": "Diretur sebagian",
  "orders.fulfillment.status.returned": "Diretur",
  "orders.fulfillment.status.requiresAction": "Perlu tindakan",
  "orders.shipment.title": "Tandai sudah dikirim",
  // Order status
  "orders.status.pending": "Menunggu",
  "orders.status.archived": "Diarsipkan",
  "orders.status.requires_action": "Perlu tindakan",
  "orders.fields.displayId": "No. pesanan",
  "orders.list.noRecordsMessage": "Pesanan yang masuk akan tampil di sini.",
  "customers.list.noRecordsMessage": "Pelanggan yang terdaftar akan tampil di sini.",
  // Generic UI
  "general.noRecordsFound": "Data tidak ditemukan",
  "general.noRecordsTitle": "Belum ada data",
  "general.noRecordsMessage": "Belum ada data untuk ditampilkan",
  "general.noResultsMessage": "Coba ubah filter atau kata kunci pencarian",
  "app.search.noResultsMessage": "Coba ubah filter atau kata kunci pencarian",
  "general.unsavedChangesTitle": "Keluar dari halaman ini?",
  "general.unsavedChangesDescription": "Perubahan yang belum disimpan akan hilang.",
  "general.timeline": "Riwayat",
  "general.modified": "Diubah",
  "general.enabled": "Aktif",
  "general.disabled": "Nonaktif",
  "general.error": "Terjadi kesalahan",
  "statuses.enabled": "Aktif",
  "statuses.disabled": "Nonaktif",
  "actions.edit": "Ubah",
  "actions.continueEdit": "Lanjut mengubah",
  "actions.idCopiedToClipboard": "ID berhasil disalin",
  "actions.addReason": "Tambah alasan",
  "actions.addNote": "Tambah catatan",
  "actions.continueWithEmail": "Lanjutkan dengan email",
  "actions.clear": "Hapus",
  "actions.clearAll": "Hapus semua",
  "actions.forceConfirm": "Tetap konfirmasi",
  "filters.radio.true": "Ya",
  "filters.radio.false": "Tidak",
  "filters.date.custom": "Pilih tanggal",
  "fields.totalRedemptions": "Total pemakaian",
  "fields.totalExclTax": "Total sebelum pajak",
  "app.nav.settings.myAccount": "Akun saya",
  // Catalog
  "categories.subtitle": "Kelompokkan produk ke dalam kategori, lalu atur urutan dan susunannya.",
  "categories.organize.action": "Atur urutan",
  "categories.create.tabs.organize": "Atur urutan",
  "products.fields.handle.label": "Slug URL",
  "products.fields.handle.tooltip":
    "Slug URL dipakai sebagai alamat produk di toko online. Jika dikosongkan, slug dibuat otomatis dari nama produk.",
  "collections.handleTooltip":
    "Slug URL dipakai sebagai alamat koleksi di toko online. Jika dikosongkan, slug dibuat otomatis dari nama koleksi.",
  // Profile (language row is hidden by locale-lock.js, which matches this label)
  "profile.fields.languageLabel": "Bahasa",
}

/** Word-level rules applied to every remaining string. */
const RULES = [
  [/\bKuantitas\b/g, "Jumlah"],
  [/\bkuantitas\b/g, "jumlah"],
  [/\bPeringkat\b/g, "Urutan"],
  [/\bperingkat\b/g, "urutan"],
  [/\bPemenuhan\b/g, "Pengiriman"],
  [/\bpemenuhan\b/g, "pengiriman"],
  [/\bHandle\b/g, "Slug URL"],
  [/\bhandle\b/g, "slug URL"],
  [/\bfrontend Anda\b/g, "toko online Anda"],
  [/\betalase Anda\b/g, "toko online Anda"],
  [/kueri pencarian/g, "kata kunci pencarian"],
  [/papan klip/g, "clipboard"],
  [/tidak dapat dibatalkan/g, "tidak bisa dibatalkan"],
  [/^Edit(?= |$)/, "Ubah"],
]

/** Payment "capture" was translated as "diambil" (taken); the industry term is "ditagih". */
const PAYMENT_RULES = [
  [/\bdiambil\b/g, "ditagih"],
  [/\bAmbil\b/g, "Tagih"],
  [/\bpengambilan\b/g, "penagihan"],
]

function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === "object") flatten(v, key, out)
    else out[key] = v
  }
  return out
}

function setPath(obj, path, value) {
  const parts = path.split(".")
  let node = obj
  for (const part of parts.slice(0, -1)) node = node[part] ??= {}
  node[parts.at(-1)] = value
}

const source = flatten(JSON.parse(readFileSync(sourcePath, "utf8")))
const overrides = {}
let changed = 0

for (const [key, original] of Object.entries(source)) {
  if (typeof original !== "string") continue
  let next = MANUAL[key]
  if (next === undefined) {
    next = original
    for (const [re, rep] of RULES) next = next.replace(re, rep)
    if (key.startsWith("orders.payment.")) {
      for (const [re, rep] of PAYMENT_RULES) next = next.replace(re, rep)
    }
  }
  if (next !== original) {
    setPath(overrides, key, next)
    changed++
  }
}

const english = flatten(JSON.parse(readFileSync(enPath, "utf8")))
const extra = JSON.parse(readFileSync(missingPath, "utf8"))
for (const [key, text] of Object.entries(extra)) {
  if (key in source || !(key in english)) continue
  setPath(overrides, key, MANUAL[key] ?? text)
  changed++
}
const untranslated = Object.keys(english).filter((k) => !(k in source) && !(k in extra))
if (untranslated.length) {
  console.warn(`${untranslated.length} Medusa strings still English-only; add them to ${missingPath}:`, untranslated)
}

const missing = Object.keys(MANUAL).filter((k) => !(k in source) && !(k in extra))
if (missing.length) console.warn("Keys not found in Medusa translation (check after upgrade):", missing)

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, JSON.stringify(overrides, null, 2) + "\n")
console.log(`Wrote ${changed} overridden strings to ${outPath}`)
