import type { StaticPageRecord } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatDateId } from "../../../lib/format"
import { EditIcon, SearchIcon, SpinnerIcon, TrashIcon } from "../../ui"
import { CmsStatusPill, cmsInputClass, cmsInputStyle } from "../shared"
import type { StaticPageStatusFilter } from "./use-static-pages"

interface Props {
  items: StaticPageRecord[]
  loading: boolean
  canEdit: boolean
  busy: boolean
  search: string
  onSearch: (v: string) => void
  statusFilter: StaticPageStatusFilter
  onStatusFilter: (v: StaticPageStatusFilter) => void
  onEdit: (page: StaticPageRecord) => void
  onDelete: (page: StaticPageRecord) => void
  onTogglePublish: (page: StaticPageRecord) => void
}

const chip = (active: boolean) => ({
  backgroundColor: active ? "var(--id-primary)" : "var(--id-surface)",
  color: active ? "var(--id-on-primary)" : "var(--id-text)",
  border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
})

export function StaticPagesTable(props: Props) {
  const { items, loading, canEdit, busy } = props
  const statusOptions: Array<{ value: StaticPageStatusFilter; label: string }> = [
    { value: "all", label: "Semua" },
    { value: "published", label: "Terbit" },
    { value: "draft", label: "Draf" },
  ]

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--id-border)", backgroundColor: "var(--id-surface)" }}>
      <div className="p-4 flex flex-col md:flex-row md:items-center gap-3" style={{ borderBottom: "1px solid var(--id-border)" }}>
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--id-text-muted)" }}>
            <SearchIcon className="w-3.5 h-3.5" />
          </span>
          <input
            value={props.search}
            onChange={(e) => props.onSearch(e.target.value)}
            placeholder="Cari judul, slug (/info/...), atau badge..."
            className={`${cmsInputClass} pl-8`}
            style={cmsInputStyle}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {statusOptions.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => props.onStatusFilter(o.value)}
              className="px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer"
              style={chip(props.statusFilter === o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-14 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--id-text-muted)" }}>
          <SpinnerIcon className="w-4 h-4 animate-spin" /> Memuat halaman statis...
        </div>
      ) : items.length === 0 ? (
        <p className="py-14 text-center text-xs" style={{ color: "var(--id-text-muted)" }}>
          Tidak ada halaman statis yang cocok dengan filter.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead style={{ backgroundColor: "var(--id-table-head)", color: "var(--id-text-muted)" }}>
              <tr className="text-left">
                <th className="px-4 py-2.5 font-semibold">Halaman &amp; Rute</th>
                <th className="px-4 py-2.5 font-semibold">Badge</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Diperbarui</th>
                <th className="px-4 py-2.5 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} style={{ borderTop: "1px solid var(--id-border)", color: "var(--id-text)" }}>
                  <td className="px-4 py-3">
                    <div className="min-w-[220px]">
                      <p className="font-semibold truncate max-w-[360px]">{p.title}</p>
                      <p className="font-mono text-[10px] truncate" style={{ color: "var(--id-text-muted)" }}>
                        /info/{p.slug}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {p.badge ? (
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap"
                        style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)", border: "1px solid var(--id-badge-blue-border)" }}
                      >
                        {p.badge}
                      </span>
                    ) : (
                      <span style={{ color: "var(--id-text-muted)" }}>-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={!canEdit || busy}
                      onClick={() => props.onTogglePublish(p)}
                      className="cursor-pointer disabled:cursor-default"
                      title={canEdit ? "Klik untuk ubah status" : undefined}
                    >
                      <CmsStatusPill active={p.status === "published"} activeLabel="Terbit" inactiveLabel="Draf" />
                    </button>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: "var(--id-text-muted)" }}>
                    {formatDateId(p.updatedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => props.onEdit(p)}
                        className="p-1.5 rounded-md cursor-pointer"
                        style={cmsInputStyle}
                        title={canEdit ? "Ubah" : "Lihat"}
                      >
                        <EditIcon />
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit || busy}
                        onClick={() => props.onDelete(p)}
                        className="p-1.5 rounded-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        style={{ ...cmsInputStyle, color: "#ef4444" }}
                        title="Hapus"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
