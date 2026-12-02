import type { CmsArticleRecord } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatDateId } from "../../../lib/format"
import { EditIcon, SearchIcon, SpinnerIcon, TrashIcon } from "../../ui"
import { CmsStatusPill, cmsInputClass, cmsInputStyle } from "../shared"
import type { ArticleStatusFilter } from "./use-health-articles"

interface Props {
  items: CmsArticleRecord[]
  tags: string[]
  loading: boolean
  canEdit: boolean
  busy: boolean
  search: string
  onSearch: (v: string) => void
  statusFilter: ArticleStatusFilter
  onStatusFilter: (v: ArticleStatusFilter) => void
  tagFilter: string
  onTagFilter: (v: string) => void
  onEdit: (a: CmsArticleRecord) => void
  onDelete: (a: CmsArticleRecord) => void
  onTogglePublish: (a: CmsArticleRecord) => void
  onToggleFeatured: (a: CmsArticleRecord) => void
}

const chip = (active: boolean) => ({
  backgroundColor: active ? "var(--id-primary)" : "var(--id-surface)",
  color: active ? "var(--id-on-primary)" : "var(--id-text)",
  border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
})

export function ArticlesTable(props: Props) {
  const { items, loading, canEdit, busy } = props
  const statusOptions: Array<{ value: ArticleStatusFilter; label: string }> = [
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
            placeholder="Cari judul, ringkasan, atau slug..."
            className={`${cmsInputClass} pl-8`}
            style={cmsInputStyle}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {statusOptions.map((o) => (
            <button key={o.value} type="button" onClick={() => props.onStatusFilter(o.value)} className="px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer" style={chip(props.statusFilter === o.value)}>
              {o.label}
            </button>
          ))}
          <select value={props.tagFilter} onChange={(e) => props.onTagFilter(e.target.value)} className={`${cmsInputClass} !w-auto`} style={cmsInputStyle}>
            <option value="">Semua Tag</option>
            {props.tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-14 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--id-text-muted)" }}>
          <SpinnerIcon className="w-4 h-4 animate-spin" /> Memuat artikel...
        </div>
      ) : items.length === 0 ? (
        <p className="py-14 text-center text-xs" style={{ color: "var(--id-text-muted)" }}>
          Tidak ada artikel yang cocok dengan filter.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead style={{ backgroundColor: "var(--id-table-head)", color: "var(--id-text-muted)" }}>
              <tr className="text-left">
                <th className="px-4 py-2.5 font-semibold">Artikel</th>
                <th className="px-4 py-2.5 font-semibold">Tag</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Beranda</th>
                <th className="px-4 py-2.5 font-semibold">Terbit</th>
                <th className="px-4 py-2.5 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id} style={{ borderTop: "1px solid var(--id-border)", color: "var(--id-text)" }}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 min-w-[260px]">
                      <img src={a.coverImage} alt="" className="w-14 h-9 rounded object-cover shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold truncate max-w-[340px]">{a.title}</p>
                        <p className="font-mono text-[10px] truncate" style={{ color: "var(--id-text-muted)" }}>
                          /edukasi/{a.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white whitespace-nowrap" style={{ backgroundColor: a.tagColor }}>
                      {a.tag}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button type="button" disabled={!canEdit || busy} onClick={() => props.onTogglePublish(a)} className="cursor-pointer disabled:cursor-default" title={canEdit ? "Klik untuk ubah status" : undefined}>
                      <CmsStatusPill active={a.status === "published"} activeLabel="Terbit" inactiveLabel="Draf" />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button type="button" disabled={!canEdit || busy} onClick={() => props.onToggleFeatured(a)} className="cursor-pointer disabled:cursor-default">
                      <CmsStatusPill active={a.isFeatured} activeLabel="Unggulan" inactiveLabel="Biasa" />
                    </button>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: "var(--id-text-muted)" }}>
                    {a.publishedAt ? formatDateId(a.publishedAt) : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => props.onEdit(a)} className="p-1.5 rounded-md cursor-pointer" style={cmsInputStyle} title={canEdit ? "Ubah" : "Lihat"}>
                        <EditIcon />
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit || busy}
                        onClick={() => props.onDelete(a)}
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
