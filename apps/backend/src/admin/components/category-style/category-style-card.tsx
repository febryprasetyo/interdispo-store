import { useEffect, useState } from "react"
import { CmsIcon, CmsIconPicker } from "../cms/shared/cms-icon-picker"
import { CmsColorField } from "../cms/shared/cms-form-controls"
import { AdminFeedbackBanner, SpinnerIcon } from "../ui"
import { useAdminAccess } from "../../lib/admin-access"

export interface CategoryStyleTarget {
  id: string
  name: string
  metadata?: Record<string, unknown> | null
}

const ACCENT_PRESETS = [
  { value: "#014EA2", label: "Biru Interdispo" },
  { value: "#048987", label: "Teal Klinis" },
  { value: "#01244D", label: "Navy Gelap" },
  { value: "#05B2B0", label: "Teal Terang" },
  { value: "#09ACE2", label: "Sky" },
]

const str = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v : fallback)

/** Storefront icon & accent color for a product category (stored in product_category.metadata). */
export function CategoryStyleCard({ category }: { category: CategoryStyleTarget }) {
  const { can } = useAdminAccess()
  const canEdit = can("module.products")
  const [icon, setIcon] = useState(str(category.metadata?.icon_name, "Package"))
  const [color, setColor] = useState(str(category.metadata?.accent_color, "#014EA2"))
  const [saved, setSaved] = useState({ icon, color })
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    const next = { icon: str(category.metadata?.icon_name, "Package"), color: str(category.metadata?.accent_color, "#014EA2") }
    setIcon(next.icon)
    setColor(next.color)
    setSaved(next)
  }, [category.id, category.metadata])

  const dirty = icon !== saved.icon || color !== saved.color
  const save = async () => {
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return setFeedback({ type: "error", text: "Warna harus hex 6 digit." })
    setSaving(true)
    setFeedback(null)
    try {
      const res = await fetch(`/admin/product-categories/${encodeURIComponent(category.id)}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metadata: { ...(category.metadata ?? {}), icon_name: icon, accent_color: color.toUpperCase() } }),
      })
      if (!res.ok) throw new Error(res.status === 403 ? "Tidak punya izin mengubah kategori." : `Gagal menyimpan (HTTP ${res.status})`)
      setSaved({ icon, color })
      setFeedback({ type: "success", text: "Tampilan kategori tersimpan dan langsung tampil di storefront." })
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Gagal menyimpan." })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-lg p-5 flex flex-col gap-4" style={{ backgroundColor: "var(--id-surface)", border: "1px solid var(--id-border)" }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold" style={{ color: "var(--id-heading, var(--id-text))" }}>
            Tampilan di Storefront
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: "var(--id-text-muted)" }}>
            Ikon dan warna aksen kategori pada beranda, menu kategori, dan katalog.
          </p>
        </div>
        <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "#E8F2FC", color }}>
          <CmsIcon name={icon} className="w-5 h-5" />
        </span>
      </div>
      {feedback ? <AdminFeedbackBanner type={feedback.type} message={feedback.text} onClose={() => setFeedback(null)} /> : null}
      <CmsIconPicker label="Ikon Kategori" value={icon} disabled={!canEdit || saving} onChange={setIcon} />
      <CmsColorField label="Warna Aksen" value={color} presets={ACCENT_PRESETS} disabled={!canEdit || saving} onChange={setColor} />
      {canEdit ? (
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={() => void save()}
          className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{ backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }}
        >
          {saving ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : null}
          Simpan Tampilan
        </button>
      ) : null}
    </div>
  )
}
