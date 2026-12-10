import { Button, Copy } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminEmptyState,
  AdminPanel,
  ArrowUpRightOnBox,
  ImageFallbackIcon,
  MapPin,
  PencilSquare,
  TruckFast,
  Users,
} from "../ui"
import { formatDraftAddressDisplay } from "./DraftOrderAddressFields"
import { resolveDraftCustomerName, type DraftOrderRecord } from "./types"

export interface DraftOrderDetailSectionsProps {
  draft: DraftOrderRecord
  isCompleted: boolean
  onEditInfo: () => void
  onEditItems: () => void
}

/**
 * 2:1 detail layout for a Draft Order:
 * Left (2/3): Items & Cost Breakdown, Shipping & Fee, Draft Notes.
 * Right (1/3): Customer Info, Shipping & Billing Addresses.
 */
export function DraftOrderDetailSections({
  draft,
  isCompleted,
  onEditInfo,
  onEditItems,
}: DraftOrderDetailSectionsProps) {
  const totalQty = draft.items.reduce((sum, item) => sum + item.quantity, 0)
  const customerName = resolveDraftCustomerName(draft)
  const customerPhone =
    draft.customer?.phone ||
    draft.shipping_address?.phone ||
    draft.billing_address?.phone ||
    null
  const shippingAddr = formatDraftAddressDisplay(draft.shipping_address)
  const billingAddr = formatDraftAddressDisplay(draft.billing_address)

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
      {/* Left 2/3 column */}
      <div className="xl:col-span-2 flex flex-col gap-5">
        {/* 1. Daftar Item & Harga + Rincian Biaya */}
        <AdminPanel
          title="Daftar Item & Harga"
          description={`${draft.items.length} jenis produk • ${totalQty} total unit`}
          padding="flush"
          actions={
            !isCompleted ? (
              <Button variant="secondary" size="small" onClick={onEditItems}>
                <PencilSquare className="w-3.5 h-3.5" />
                Edit Item
              </Button>
            ) : null
          }
        >
          {draft.items.length === 0 ? (
            <div className="p-4">
              <AdminEmptyState
                title="Belum ada item produk"
                description="Tambahkan produk ke draf pesanan ini sebelum dikonversi menjadi pesanan aktif."
                action={
                  !isCompleted ? (
                    <Button variant="secondary" size="small" onClick={onEditItems}>
                      Edit Item Draf
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-[11px] font-semibold uppercase tracking-wide"
                    style={{
                      borderColor: "var(--id-border)",
                      backgroundColor: "var(--id-surface-subtle)",
                      color: "var(--id-text-muted)",
                    }}
                  >
                    <th className="py-2.5 px-4">Produk</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3 text-right">Harga Satuan</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-4 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--id-border)" }}>
                  {draft.items.map((item) => {
                    const thumb = item.thumbnail || item.variant?.product?.thumbnail
                    const variantLabel = item.variant_title || item.variant?.title || item.subtitle
                    const sku = item.variant_sku || item.variant?.sku
                    return (
                      <tr key={item.id} className="text-xs">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={item.title}
                                className="w-10 h-10 rounded-md object-cover border shrink-0"
                                style={{ borderColor: "var(--id-border)" }}
                              />
                            ) : (
                              <div
                                className="w-10 h-10 rounded-md border flex items-center justify-center shrink-0"
                                style={{
                                  borderColor: "var(--id-border)",
                                  backgroundColor: "var(--id-surface-subtle)",
                                  color: "var(--id-text-muted)",
                                }}
                              >
                                <ImageFallbackIcon className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                                {item.title}
                              </p>
                              {variantLabel ? (
                                <p className="text-[11px] truncate" style={{ color: "var(--id-text-muted)" }}>
                                  {variantLabel}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                          {sku || "—"}
                        </td>
                        <td className="py-3 px-3 text-right font-mono" style={{ color: "var(--id-text)" }}>
                          {formatRupiah(item.unit_price)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold" style={{ color: "var(--id-text)" }}>
                          {item.quantity}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold" style={{ color: "var(--id-heading)" }}>
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Rincian Biaya */}
          <div
            className="border-t px-5 py-4 flex flex-col gap-2 text-xs"
            style={{ borderColor: "var(--id-border)", backgroundColor: "var(--id-surface-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <span style={{ color: "var(--id-text-muted)" }}>Subtotal Produk</span>
              <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                {formatRupiah(draft.subtotal)}
              </span>
            </div>
            {draft.discount_total > 0 ? (
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--id-text-muted)" }}>Diskon / Potongan</span>
                <span className="font-mono font-medium" style={{ color: "var(--id-teal)" }}>
                  -{formatRupiah(draft.discount_total)}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span style={{ color: "var(--id-text-muted)" }}>Ongkos Kirim</span>
              <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                {formatRupiah(draft.shipping_total)}
              </span>
            </div>
            {draft.tax_total > 0 ? (
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--id-text-muted)" }}>Pajak</span>
                <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                  {formatRupiah(draft.tax_total)}
                </span>
              </div>
            ) : null}
            <div
              className="flex items-center justify-between pt-2 mt-1 border-t text-sm font-bold"
              style={{ borderColor: "var(--id-border)", color: "var(--id-heading)" }}
            >
              <span>Total Estimasi ({draft.currency_code})</span>
              <span className="font-mono">{formatRupiah(draft.total)}</span>
            </div>
          </div>
        </AdminPanel>

        {/* 2. Pengiriman & Ongkir */}
        <AdminPanel
          title="Pengiriman & Ongkir"
          description="Metode pengiriman dan estimasi ongkos kirim pada draf pesanan."
        >
          {draft.shipping_methods.length === 0 ? (
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2" style={{ color: "var(--id-text-muted)" }}>
                <TruckFast className="w-4 h-4 shrink-0" />
                <span>Belum ada metode pengiriman yang dipilih untuk draf ini.</span>
              </div>
              <span className="font-mono font-semibold" style={{ color: "var(--id-heading)" }}>
                {formatRupiah(draft.shipping_total)}
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 text-xs">
              {draft.shipping_methods.map((method, idx) => (
                <div
                  key={method.id ?? `${method.shipping_option_id ?? "method"}-${idx}`}
                  className="rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3"
                  style={{
                    borderColor: "var(--id-border)",
                    backgroundColor: "var(--id-surface-subtle)",
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex shrink-0" style={{ color: "var(--id-primary)" }}>
                      <TruckFast className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                        {method.name || "Metode Pengiriman"}
                      </p>
                      {method.shipping_option_id ? (
                        <p className="font-mono text-[11px] truncate" style={{ color: "var(--id-text-muted)" }}>
                          Opsi: {method.shipping_option_id}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <span className="font-mono font-semibold shrink-0" style={{ color: "var(--id-heading)" }}>
                    {formatRupiah(Number(method.amount ?? 0))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>

        {/* 3. Catatan Draf */}
        <AdminPanel
          title="Catatan Draf"
          description="Catatan internal atau instruksi khusus untuk draf pesanan ini."
          actions={
            !isCompleted ? (
              <Button variant="transparent" size="small" onClick={onEditInfo}>
                <PencilSquare className="w-3.5 h-3.5" />
                Edit Catatan
              </Button>
            ) : null
          }
        >
          <div className="flex flex-col gap-3 text-xs">
            <p
              className="rounded-md border px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap"
              style={{
                borderColor: "var(--id-border)",
                backgroundColor: "var(--id-surface-subtle)",
                color: draft.note ? "var(--id-text)" : "var(--id-text-muted)",
              }}
            >
              {draft.note || "Belum ada catatan untuk draf pesanan ini."}
            </p>
            <div
              className="pt-2.5 border-t grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]"
              style={{ borderColor: "var(--id-border)" }}
            >
              <div className="flex flex-col gap-0.5">
                <span style={{ color: "var(--id-text-muted)" }}>ID Draf Internal</span>
                <span className="font-mono truncate" style={{ color: "var(--id-text)" }} title={draft.id}>
                  {draft.id}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span style={{ color: "var(--id-text-muted)" }}>Mata Uang</span>
                <span className="font-mono" style={{ color: "var(--id-text)" }}>
                  {draft.currency_code}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span style={{ color: "var(--id-text-muted)" }}>Terakhir Diperbarui</span>
                <span style={{ color: "var(--id-text)" }}>
                  {formatDateTimeId(draft.updated_at || draft.created_at)}
                </span>
              </div>
            </div>
          </div>
        </AdminPanel>
      </div>

      {/* Right 1/3 column */}
      <div className="xl:col-span-1 flex flex-col gap-5">
        {/* 1. Informasi Pelanggan */}
        <AdminPanel
          title="Informasi Pelanggan"
          actions={
            <div className="flex items-center gap-1">
              {draft.customer_id ? (
                <Button
                  variant="transparent"
                  size="small"
                  onClick={() =>
                    navigateAdmin(`/app/interdispo-customers/${encodeURIComponent(draft.customer_id!)}`)
                  }
                >
                  <span>Profil</span>
                  <ArrowUpRightOnBox className="w-3.5 h-3.5" />
                </Button>
              ) : null}
              {!isCompleted ? (
                <Button variant="transparent" size="small" onClick={onEditInfo}>
                  <PencilSquare className="w-3.5 h-3.5" />
                </Button>
              ) : null}
            </div>
          }
        >
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)" }}
              >
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                  {customerName}
                </p>
                <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                  {draft.customer_id ? "Pelanggan Terdaftar" : "Pelanggan Manual / Tamu"}
                </p>
              </div>
            </div>

            <div
              className="pt-2.5 border-t flex flex-col gap-2"
              style={{ borderColor: "var(--id-border)" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span style={{ color: "var(--id-text-muted)" }}>Email</span>
                {draft.email ? (
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="truncate font-medium" style={{ color: "var(--id-text)" }}>
                      {draft.email}
                    </span>
                    <Copy content={draft.email} variant="mini" />
                  </div>
                ) : (
                  <span style={{ color: "var(--id-text-muted)" }}>—</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span style={{ color: "var(--id-text-muted)" }}>Telepon / WA</span>
                {customerPhone ? (
                  <div className="flex items-center gap-1">
                    <span className="font-medium font-mono" style={{ color: "var(--id-text)" }}>
                      {customerPhone}
                    </span>
                    <Copy content={customerPhone} variant="mini" />
                  </div>
                ) : (
                  <span style={{ color: "var(--id-text-muted)" }}>—</span>
                )}
              </div>
            </div>
          </div>
        </AdminPanel>

        {/* 2. Alamat Pengiriman & Alamat Tagihan */}
        <AdminPanel
          title="Alamat Pengiriman & Alamat Tagihan"
          actions={
            !isCompleted ? (
              <Button variant="transparent" size="small" onClick={onEditInfo}>
                <PencilSquare className="w-3.5 h-3.5" />
                Edit
              </Button>
            ) : null
          }
        >
          <div className="flex flex-col gap-4 text-xs">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5 font-semibold" style={{ color: "var(--id-heading)" }}>
                <span className="inline-flex" style={{ color: "var(--id-primary)" }}>
                  <MapPin className="w-3.5 h-3.5" />
                </span>
                <span>Alamat Pengiriman</span>
              </div>
              {shippingAddr ? (
                <div
                  className="rounded-lg border p-3 flex flex-col gap-1"
                  style={{
                    borderColor: "var(--id-border)",
                    backgroundColor: "var(--id-surface-subtle)",
                  }}
                >
                  <p className="font-semibold" style={{ color: "var(--id-heading)" }}>
                    {shippingAddr.recipient}
                  </p>
                  {shippingAddr.phone ? (
                    <p className="font-mono text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                      {shippingAddr.phone}
                    </p>
                  ) : null}
                  {shippingAddr.lines.map((line, idx) => (
                    <p key={idx} className="leading-relaxed" style={{ color: "var(--id-text)" }}>
                      {line}
                    </p>
                  ))}
                </div>
              ) : (
                <p style={{ color: "var(--id-text-muted)" }}>Belum ada alamat pengiriman.</p>
              )}
            </div>

            <div
              className="pt-3 border-t flex flex-col gap-1"
              style={{ borderColor: "var(--id-border)" }}
            >
              <span className="font-semibold" style={{ color: "var(--id-heading)" }}>
                Alamat Tagihan
              </span>
              {billingAddr ? (
                <div
                  className="rounded-lg border p-3 flex flex-col gap-1"
                  style={{
                    borderColor: "var(--id-border)",
                    backgroundColor: "var(--id-surface-subtle)",
                  }}
                >
                  <p className="font-semibold" style={{ color: "var(--id-heading)" }}>
                    {billingAddr.recipient}
                  </p>
                  {billingAddr.phone ? (
                    <p className="font-mono text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                      {billingAddr.phone}
                    </p>
                  ) : null}
                  {billingAddr.lines.map((line, idx) => (
                    <p key={idx} className="leading-relaxed" style={{ color: "var(--id-text)" }}>
                      {line}
                    </p>
                  ))}
                </div>
              ) : (
                <p style={{ color: "var(--id-text-muted)" }}>Sama dengan alamat pengiriman.</p>
              )}
            </div>
          </div>
        </AdminPanel>
      </div>
    </div>
  )
}
