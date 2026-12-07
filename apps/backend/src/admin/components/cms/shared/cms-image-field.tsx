import { useRef, useState } from "react"
import { ImageFallbackIcon, SpinnerIcon, UploadCloudIcon } from "../../ui"
import { isSafeCmsHref, uploadCmsImage } from "./cms-api"
import { CmsFieldShell, cmsInputClass, cmsInputStyle } from "./cms-form-controls"

interface CmsImageFieldProps {
  label: string
  value: string
  onChange: (next: string) => void
  /** Recommended dimension guide, e.g. "1200 x 680 px". */
  sizeGuide: string
  /** CSS aspect-ratio for the preview box, e.g. "1200 / 680". */
  aspectRatio: string
  disabled?: boolean
}

/** Image URL input with Garage S3 upload (JPG/PNG/WebP, max 5 MB) and ratio-accurate preview. */
export function CmsImageField({ label, value, onChange, sizeGuide, aspectRatio, disabled }: CmsImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [broken, setBroken] = useState(false)

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const url = await uploadCmsImage(file)
      setBroken(false)
      onChange(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah file.")
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const urlError = value && !isSafeCmsHref(value) ? "URL gambar harus diawali '/' atau https://" : null

  return (
    <CmsFieldShell label={label} error={error ?? urlError} hint={`Rekomendasi ${sizeGuide} • JPG/PNG/WebP maks. 5 MB`}>
      <div className="flex flex-col sm:flex-row gap-3">
        <div
          className="w-full sm:w-44 shrink-0 rounded-lg overflow-hidden flex items-center justify-center"
          style={{ aspectRatio, backgroundColor: "var(--id-surface-subtle)", border: "1px solid var(--id-border)" }}
        >
          {value && !broken ? (
            <img src={value} alt="" className="w-full h-full object-cover" onError={() => setBroken(true)} />
          ) : (
            <span style={{ color: "var(--id-text-muted)" }}>
              <ImageFallbackIcon className="w-6 h-6" />
            </span>
          )}
        </div>
        <div className="flex-1 flex flex-col gap-2">
          <input
            value={value}
            disabled={disabled}
            placeholder="Upload gambar atau tempel URL https://..."
            onChange={(e) => {
              setBroken(false)
              onChange(e.target.value)
            }}
            className={`${cmsInputClass} font-mono`}
            style={cmsInputStyle}
          />
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
            className="self-start inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)", border: "1px solid var(--id-badge-blue-border)" }}
          >
            {uploading ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : <UploadCloudIcon className="w-3.5 h-3.5" />}
            {uploading ? "Mengunggah..." : value ? "Ganti Gambar" : "Unggah Gambar"}
          </button>
        </div>
      </div>
    </CmsFieldShell>
  )
}
