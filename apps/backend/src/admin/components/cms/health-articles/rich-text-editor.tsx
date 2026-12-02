import { useEffect, useRef, useState, type ComponentType } from "react"
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Image from "@tiptap/extension-image"
import TextAlign from "@tiptap/extension-text-align"
import { Placeholder } from "@tiptap/extensions"
import { isSafeCmsHref, uploadCmsImage } from "../shared"
import { RteToolbar } from "./rte-toolbar"
import "./rich-text-editor.css"

// Monorepo has two @types/react copies; cast like the @medusajs/icons wrappers in admin-icons.tsx.
const TiptapContent = EditorContent as unknown as ComponentType<{ editor: Editor | null; className?: string }>

interface RichTextEditorProps {
  value: string
  onChange: (html: string, plainText: string) => void
  disabled?: boolean
  placeholder?: string
}

/** WYSIWYG article editor (Tiptap). Output HTML is sanitized again by the storefront before rendering. */
export function RichTextEditor({ value, onChange, disabled, placeholder }: RichTextEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, protocols: ["http", "https", "mailto"], isAllowedUri: (url) => isSafeCmsHref(url) || url.startsWith("mailto:") },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: placeholder ?? "Mulai menulis artikel..." }),
    ],
    content: value,
    editable: !disabled,
    immediatelyRender: true,
    onUpdate: ({ editor: ed }) => onChange(ed.isEmpty ? "" : ed.getHTML(), ed.getText()),
  })

  // Re-sync when a different article is loaded (value changed from outside the editor).
  useEffect(() => {
    if (editor && value !== editor.getHTML() && !(value === "" && editor.isEmpty)) {
      editor.commands.setContent(value, { emitUpdate: false })
    }
  }, [editor, value])

  useEffect(() => {
    editor?.setEditable(!disabled)
  }, [editor, disabled])

  const state = useEditorState({
    editor,
    selector: ({ editor: ed }: { editor: Editor | null }) => ({
      words: ed ? ed.getText().trim().split(/\s+/).filter(Boolean).length : 0,
    }),
  })

  const insertImage = async (file: File | undefined) => {
    if (!file || !editor) return
    setUploading(true)
    setError(null)
    try {
      const url = await uploadCmsImage(file)
      editor.chain().focus().setImage({ src: url, alt: file.name.replace(/\.[^.]+$/, "") }).run()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah gambar.")
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  if (!editor) return null

  return (
    <div className="id-rte rounded-xl" style={{ border: "1px solid var(--id-border)", backgroundColor: "var(--id-surface)" }}>
      <RteToolbar editor={editor} disabled={disabled} uploading={uploading} onPickImage={() => fileRef.current?.click()} />
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void insertImage(e.target.files?.[0])} />
      <TiptapContent editor={editor} className="id-rte-content" />
      <div className="flex items-center justify-between px-4 py-2 text-[11px]" style={{ borderTop: "1px solid var(--id-border)", color: "var(--id-text-muted)" }}>
        <span style={{ color: error ? "#ef4444" : undefined }}>{error ?? "Tempel dari Word/Google Docs didukung. Gambar: JPG/PNG/WebP maks. 5 MB."}</span>
        <span>{state?.words ?? 0} kata</span>
      </div>
    </div>
  )
}
