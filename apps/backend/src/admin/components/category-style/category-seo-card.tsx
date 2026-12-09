import { useEffect, useState } from "react"
import { AdminFeedbackBanner, SpinnerIcon } from "../ui"
import { useAdminAccess } from "../../lib/admin-access"
import type { CategoryStyleTarget } from "./category-style-card"

const MAX_INTRO = 600
const MAX_TITLE = 70
const MAX_DESC = 160

const txt = (v: unknown) => (typeof v === "string" ? v : "")

const readValues = (c: CategoryStyleTarget) => ({
  title: txt(c.metadata?.seo_title),
  description: txt(c.metadata?.seo_description),
  intro: txt(c.metadata?.intro_text),
})

const inputStyle = {
  backgroundColor: "var(--id-surface)",
  border: "1px solid var(--id-border)",
  color: "var(--id-text)",
}

/** SEO title/description and intro text for a product category (stored in product_category.metadata). */
export function CategorySeoCard({ category }: { category: CategoryStyleTarget }) {
  const { can } = useAdminAccess()
  const canEdit = can("module.products")
  const [values, setValues] = useState(readValues(category))
  const [saved, setSaved] = useState(values)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    const next = readValues(category)
    setValues(next)
    setSaved(next)
  }, [category.id, category.metadata])

  const dirty = values.title !== saved.title || values.description !== saved.description || values.intro !== saved.intro
  const set = (key: keyof typeof values) => (v: string) => setValues((prev) => ({ ...prev, [key]: v }))

  const save = async () => {
    setSaving(true)
    setFeedback(null)
    try {
      // Only this card's keys are sent: Medusa merges metadata and a "" value removes the key.
      const res = await fetch(`/admin/product-categories/${encodeURIComponent(category.id)}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metadata: {
            seo_title: values.title.trim(),
            seo_description: values.description.trim(),
            intro_text: values.intro.trim(),
          },
        }),
      })
      if (!res.ok) throw new Error(res.status === 403 ? "Tidak punya izin mengubah kategori." : `Gagal menyimpan (HTTP ${res.status})`)
      setSaved(values)
      setFeedback({ type: "success", text: "SEO kategori tersimpan dan langsung tampil di storefront." })
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Gagal menyimpan." })
    } finally {
      setSaving(false)
    }
  }

  const field = (label: string, hint: string, el: React.ReactNode) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold" style={{ color: "var(--id-text)" }}>{label}</span>
      {el}
      <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>{hint}</span>
    </label>
  )

  return (
    <div className="rounded-lg p-5 flex flex-col gap-4" style={{ backgroundColor: "var(--id-surface)", border: "1px solid var(--id-border)" }}>
      <div>
        <p className="text-sm font-bold" style={{ color: "var(--id-heading, var(--id-text))" }}>SEO Kategori</p>
        <p className="text-[11px] mt-0.5" style={{ color: "var(--id-text-muted)" }}>
          Judul dan deskripsi untuk mesin pencari, serta teks pengantar di halaman kategori. Kosongkan untuk memakai nilai bawaan.
        </p>
      </div>
      {feedback ? <AdminFeedbackBanner type={feedback.type} message={feedback.text} onClose={() => setFeedback(null)} /> : null}
      {field(
        "Judul SEO",
        `${values.title.length}/${MAX_TITLE} karakter. Bawaan: nama kategori + "Alat Kesehatan". Nama toko ditambahkan otomatis di akhir judul.`,
        <input
          type="text"
          value={values.title}
          maxLength={MAX_TITLE}
          disabled={!canEdit || saving}
          onChange={(e) => set("title")(e.target.value)}
          className="w-full rounded-lg px-3 py-2 text-sm"
          style={inputStyle}
        />,
      )}
      {field(
        "Deskripsi SEO",
        `${values.description.length}/${MAX_DESC} karakter. Bawaan: deskripsi kategori.`,
        <textarea
          rows={3}
          value={values.description}
          maxLength={MAX_DESC}
          disabled={!canEdit || saving}
          onChange={(e) => set("description")(e.target.value)}
          className="w-full rounded-lg px-3 py-2 text-sm"
          style={inputStyle}
        />,
      )}
      {field(
        "Teks Pengantar",
        `${values.intro.length}/${MAX_INTRO} karakter. Tampil di bawah judul halaman kategori (teks biasa).`,
        <textarea
          rows={5}
          value={values.intro}
          maxLength={MAX_INTRO}
          disabled={!canEdit || saving}
          onChange={(e) => set("intro")(e.target.value)}
          className="w-full rounded-lg px-3 py-2 text-sm"
          style={inputStyle}
        />,
      )}
      {canEdit ? (
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={() => void save()}
          className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{ backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }}
        >
          {saving ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : null}
          Simpan SEO
        </button>
      ) : null}
    </div>
  )
}
