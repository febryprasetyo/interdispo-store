import { useState, type ReactNode } from "react"
import { useEditorState, type Editor } from "@tiptap/react"
import { SpinnerIcon } from "../../ui"
import { isSafeCmsHref } from "../shared"

const svg = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
)

const ICONS = {
  bold: svg(<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />),
  italic: svg(<path d="M19 4h-9M14 20H5M15 4 9 20" />),
  underline: svg(<path d="M6 4v6a6 6 0 0 0 12 0V4M4 20h16" />),
  strike: svg(<path d="M16 4H9a3 3 0 0 0-2.83 4M14 12a4 4 0 0 1 0 8H6M4 12h16" />),
  bullet: svg(<path d="M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13" />),
  ordered: svg(<path d="M10 12h11M10 18h11M10 6h11M4 10h2M4 6h1v4M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />),
  quote: svg(<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2zM5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" />),
  left: svg(<path d="M15 12H3M17 18H3M21 6H3" />),
  center: svg(<path d="M17 12H7M19 18H5M21 6H3" />),
  right: svg(<path d="M21 12H9M21 18H7M21 6H3" />),
  link: svg(<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />),
  image: svg(<><rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" /></>),
  hr: svg(<path d="M5 12h14" />),
  undo: svg(<path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />),
  redo: svg(<path d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />),
  clear: svg(<path d="M4 7V4h16v3M5 20h6M13 4 8 20M15 15l5 5M20 15l-5 5" />),
}

interface ToolbarProps {
  editor: Editor
  disabled?: boolean
  uploading: boolean
  onPickImage: () => void
}

export function RteToolbar({ editor, disabled, uploading, onPickImage }: ToolbarProps) {
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState("")
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: e.isActive("heading", { level: 2 }) ? "h2" : e.isActive("heading", { level: 3 }) ? "h3" : "p",
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      left: e.isActive({ textAlign: "left" }),
      center: e.isActive({ textAlign: "center" }),
      right: e.isActive({ textAlign: "right" }),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  })
  const chain = () => editor.chain().focus()

  const btn = (key: keyof typeof ICONS, label: string, active: boolean, run: () => void, extraDisabled = false) => (
    <button
      key={key}
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled || extraDisabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
      className="w-8 h-8 rounded-md inline-flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
      style={{ backgroundColor: active ? "var(--id-tint)" : "transparent", color: active ? "var(--id-primary)" : "var(--id-text)" }}
    >
      {ICONS[key]}
    </button>
  )
  const sep = (k: string) => <span key={k} className="w-px h-5 mx-1" style={{ backgroundColor: "var(--id-border)" }} />

  const applyLink = () => {
    const url = linkUrl.trim()
    if (!url) chain().extendMarkRange("link").unsetLink().run()
    else if (isSafeCmsHref(url) || url.startsWith("mailto:")) {
      chain().extendMarkRange("link").setLink({ href: url, target: url.startsWith("/") ? null : "_blank" }).run()
    } else return
    setLinkOpen(false)
  }

  return (
    <div className="sticky top-0 z-10 rounded-t-xl" style={{ backgroundColor: "var(--id-surface-subtle)", borderBottom: "1px solid var(--id-border)" }}>
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5">
        <select
          value={s.block}
          disabled={disabled}
          onChange={(e) => {
            const v = e.target.value
            if (v === "p") chain().setParagraph().run()
            else chain().toggleHeading({ level: v === "h2" ? 2 : 3 }).run()
          }}
          className="h-8 rounded-md px-2 text-xs mr-1"
          style={{ border: "1px solid var(--id-border)", backgroundColor: "var(--id-surface)", color: "var(--id-text)" }}
        >
          <option value="p">Paragraf</option>
          <option value="h2">Judul Besar (H2)</option>
          <option value="h3">Subjudul (H3)</option>
        </select>
        {btn("bold", "Tebal (Ctrl+B)", s.bold, () => chain().toggleBold().run())}
        {btn("italic", "Miring (Ctrl+I)", s.italic, () => chain().toggleItalic().run())}
        {btn("underline", "Garis bawah (Ctrl+U)", s.underline, () => chain().toggleUnderline().run())}
        {btn("strike", "Coret", s.strike, () => chain().toggleStrike().run())}
        {sep("s1")}
        {btn("bullet", "Daftar poin", s.bullet, () => chain().toggleBulletList().run())}
        {btn("ordered", "Daftar bernomor", s.ordered, () => chain().toggleOrderedList().run())}
        {btn("quote", "Kutipan / catatan", s.quote, () => chain().toggleBlockquote().run())}
        {btn("hr", "Garis pemisah", false, () => chain().setHorizontalRule().run())}
        {sep("s2")}
        {btn("left", "Rata kiri", s.left, () => chain().setTextAlign("left").run())}
        {btn("center", "Rata tengah", s.center, () => chain().setTextAlign("center").run())}
        {btn("right", "Rata kanan", s.right, () => chain().setTextAlign("right").run())}
        {sep("s3")}
        {btn("link", "Tautan", s.link, () => {
          setLinkUrl((editor.getAttributes("link").href as string) ?? "")
          setLinkOpen((o) => !o)
        })}
        {uploading ? (
          <span className="w-8 h-8 inline-flex items-center justify-center" style={{ color: "var(--id-text-muted)" }}>
            <SpinnerIcon className="w-4 h-4 animate-spin" />
          </span>
        ) : (
          btn("image", "Sisipkan gambar", false, onPickImage)
        )}
        {btn("clear", "Hapus format", false, () => chain().unsetAllMarks().clearNodes().run())}
        {sep("s4")}
        {btn("undo", "Urungkan (Ctrl+Z)", false, () => chain().undo().run(), !s.canUndo)}
        {btn("redo", "Ulangi (Ctrl+Shift+Z)", false, () => chain().redo().run(), !s.canRedo)}
      </div>
      {linkOpen ? (
        <div className="flex flex-wrap items-center gap-2 px-3 pb-2">
          <input
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                applyLink()
              }
            }}
            placeholder="/katalog?kategori=... atau https://..."
            className="flex-1 min-w-[220px] h-8 rounded-md px-2 text-xs font-mono"
            style={{ border: "1px solid var(--id-border)", backgroundColor: "var(--id-surface)", color: "var(--id-text)" }}
          />
          <button type="button" onClick={applyLink} className="h-8 px-3 rounded-md text-xs font-semibold cursor-pointer" style={{ backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }}>
            {linkUrl.trim() ? "Pasang Tautan" : "Hapus Tautan"}
          </button>
          {linkUrl.trim() && !(isSafeCmsHref(linkUrl) || linkUrl.startsWith("mailto:")) ? (
            <span className="text-[11px]" style={{ color: "#ef4444" }}>
              Tautan harus diawali / atau https://
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
