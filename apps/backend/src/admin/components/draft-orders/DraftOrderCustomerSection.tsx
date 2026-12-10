import { useEffect, useState } from "react"
import { AdminPanel, MagnifyingGlass, Users, XMark } from "../ui"
import { searchInterdispoCustomersApi } from "./draft-order-api"
import type { CustomerSearchOption, RegionOption } from "./types"

export interface DraftOrderCustomerSectionProps {
  selectedCustomer: CustomerSearchOption | null
  manualEmail: string
  regionId: string
  regions: RegionOption[]
  loadingOptions: boolean
  disabled?: boolean
  onSelectCustomer: (cust: CustomerSearchOption) => void
  onClearCustomer: () => void
  onEmailChange: (nextEmail: string) => void
  onRegionChange: (nextRegionId: string) => void
}

const INPUT_CLASS =
  "w-full rounded-lg border px-3 py-2 text-xs focus:outline-none disabled:opacity-60"
const INPUT_STYLE = {
  backgroundColor: "var(--id-surface)",
  borderColor: "var(--id-border)",
  color: "var(--id-text)",
} as const

/**
 * Customer picker, manual email input, and region/currency selector panel for DraftOrderForm.
 */
export function DraftOrderCustomerSection({
  selectedCustomer,
  manualEmail,
  regionId,
  regions,
  loadingOptions,
  disabled = false,
  onSelectCustomer,
  onClearCustomer,
  onEmailChange,
  onRegionChange,
}: DraftOrderCustomerSectionProps) {
  const [customerQuery, setCustomerQuery] = useState("")
  const [customerResults, setCustomerResults] = useState<CustomerSearchOption[]>([])
  const [searchingCustomers, setSearchingCustomers] = useState(false)

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setSearchingCustomers(true)
      try {
        const list = await searchInterdispoCustomersApi(customerQuery, 8)
        if (!cancelled) setCustomerResults(list)
      } catch {
        if (!cancelled) setCustomerResults([])
      } finally {
        if (!cancelled) setSearchingCustomers(false)
      }
    }, 280)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [customerQuery])

  return (
    <AdminPanel
      title="Pelanggan & Wilayah"
      description="Pilih pelanggan terdaftar dari direktori atau masukkan email secara manual."
    >
      <div className="flex flex-col gap-4">
        {selectedCustomer ? (
          <div
            className="rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
            style={{
              borderColor: "var(--id-primary)",
              backgroundColor: "var(--id-tint)",
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex shrink-0" style={{ color: "var(--id-primary)" }}>
                <Users className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                  {selectedCustomer.name}
                </p>
                <p className="text-[11px] truncate" style={{ color: "var(--id-text-muted)" }}>
                  {selectedCustomer.email}
                  {selectedCustomer.phone ? ` • ${selectedCustomer.phone}` : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={onClearCustomer}
              className="p-1 rounded hover:opacity-80"
              style={{ color: "var(--id-text-muted)" }}
              aria-label="Hapus pilihan pelanggan"
            >
              <XMark className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <label htmlFor="draft-customer-search" className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
              Cari Pelanggan Terdaftar
            </label>
            <div className="relative">
              <span
                className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--id-text-muted)" }}
              >
                <MagnifyingGlass className="w-3.5 h-3.5" />
              </span>
              <input
                id="draft-customer-search"
                type="text"
                value={customerQuery}
                disabled={disabled}
                onChange={(e) => setCustomerQuery(e.target.value)}
                placeholder="Cari nama atau email pelanggan..."
                className={`${INPUT_CLASS} pl-8`}
                style={INPUT_STYLE}
              />
            </div>
            {customerResults.length > 0 ? (
              <div
                className="rounded-lg border max-h-40 overflow-y-auto divide-y"
                style={{ borderColor: "var(--id-border)" }}
              >
                {customerResults.map((cust) => (
                  <button
                    key={cust.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectCustomer(cust)}
                    className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs hover:opacity-85 transition-opacity"
                    style={{ backgroundColor: "var(--id-surface)" }}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                        {cust.name}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: "var(--id-text-muted)" }}>
                        {cust.email || "Tanpa email"}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold shrink-0" style={{ color: "var(--id-primary)" }}>
                      Pilih
                    </span>
                  </button>
                ))}
              </div>
            ) : searchingCustomers ? (
              <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                Mencari pelanggan...
              </p>
            ) : null}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="draft-manual-email" className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
              Email Pelanggan *
            </label>
            <input
              id="draft-manual-email"
              type="email"
              value={manualEmail}
              disabled={disabled}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="pelanggan@klinik.id"
              className={INPUT_CLASS}
              style={INPUT_STYLE}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="draft-region" className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
              Wilayah &amp; Mata Uang *
            </label>
            <select
              id="draft-region"
              value={regionId}
              disabled={disabled || loadingOptions}
              onChange={(e) => onRegionChange(e.target.value)}
              className={INPUT_CLASS}
              style={INPUT_STYLE}
            >
              {regions.length === 0 ? (
                <option value="">{loadingOptions ? "Memuat wilayah..." : "Tidak ada wilayah"}</option>
              ) : (
                regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.currency_code.toUpperCase()})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </div>
    </AdminPanel>
  )
}
