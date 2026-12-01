import type { ChangeEvent, DragEvent, RefObject } from "react"
import {
  AlertCircleIcon,
  ImageFallbackIcon,
  SectionCard,
  SpinnerIcon,
  StarIcon,
  TrashIcon,
  UploadCloudIcon,
} from "../ui"
import { INPUT_CLASS_NAME, INPUT_STYLE, resolveImageUrl } from "./constants"

export interface MediaGallerySectionProps {
  images: string[]
  brokenImages: Record<string, boolean>
  onMarkBroken: (url: string) => void
  uploading: boolean
  uploadError: string | null
  isDragging: boolean
  onDragChange: (dragging: boolean) => void
  urlFallback: string
  onUrlFallbackChange: (value: string) => void
  fileInputRef: RefObject<HTMLInputElement>
  onFileInputChange: (e: ChangeEvent<HTMLInputElement>) => void
  onDrop: (e: DragEvent<HTMLDivElement>) => void
  onAddImageUrlFallback: () => void
  onSetPrimaryImage: (index: number) => void
  onRemoveImage: (index: number) => void
}

export function MediaGallerySection({
  images,
  brokenImages,
  onMarkBroken,
  uploading,
  uploadError,
  isDragging,
  onDragChange,
  urlFallback,
  onUrlFallbackChange,
  fileInputRef,
  onFileInputChange,
  onDrop,
  onAddImageUrlFallback,
  onSetPrimaryImage,
  onRemoveImage,
}: MediaGallerySectionProps) {
  return (
    <SectionCard
      number={2}
      title="Foto Produk"
      subtitle="Unggah foto produk berkualitas tinggi. Foto pertama akan tampil sebagai foto utama di katalog."
    >
      <div className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            onDragChange(true)
          }}
          onDragLeave={() => onDragChange(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors"
          style={{
            backgroundColor: isDragging
              ? "var(--id-tint)"
              : "var(--id-surface-subtle)",
            borderColor: isDragging ? "var(--id-primary)" : "var(--id-border)",
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={onFileInputChange}
            className="hidden"
          />
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: "var(--id-tint)",
                color: "var(--id-primary)",
              }}
            >
              {uploading ? (
                <SpinnerIcon className="w-5 h-5 animate-spin" />
              ) : (
                <UploadCloudIcon className="w-6 h-6" />
              )}
            </div>
            <div
              className="text-sm font-semibold"
              style={{ color: "var(--id-text)" }}
            >
              {uploading
                ? "Mengunggah foto ke penyimpanan..."
                : "Tarik & lepas foto di sini, atau klik untuk memilih file"}
            </div>
            <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
              Mendukung JPG, PNG, WebP (bisa unggah beberapa foto sekaligus)
            </p>
          </div>
        </div>

        {uploadError ? (
          <div className="text-xs font-medium text-red-500 flex items-center gap-1.5">
            <AlertCircleIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{uploadError}</span>
          </div>
        ) : null}

        {images.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="group relative rounded-xl border overflow-hidden flex flex-col"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  borderColor:
                    idx === 0 ? "var(--id-primary)" : "var(--id-border)",
                }}
              >
                <div className="aspect-square w-full overflow-hidden bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                  {!brokenImages[url] ? (
                    <img
                      src={resolveImageUrl(url)}
                      alt={`Foto produk ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onError={() => onMarkBroken(url)}
                    />
                  ) : (
                    <ImageFallbackIcon className="w-8 h-8 opacity-50" />
                  )}
                </div>
                {idx === 0 ? (
                  <span
                    className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm"
                    style={{
                      backgroundColor: "var(--id-primary)",
                      color: "var(--id-on-primary)",
                    }}
                  >
                    <StarIcon className="w-3 h-3" filled />
                    Foto Utama
                  </span>
                ) : null}
                <div
                  className="p-2 flex items-center justify-between gap-1 border-t"
                  style={{
                    backgroundColor: "var(--id-surface)",
                    borderColor: "var(--id-border)",
                  }}
                >
                  {idx > 0 ? (
                    <button
                      type="button"
                      onClick={() => onSetPrimaryImage(idx)}
                      className="text-[11px] font-semibold hover:underline truncate"
                      style={{ color: "var(--id-primary)" }}
                    >
                      Jadikan Foto Utama
                    </button>
                  ) : (
                    <span
                      className="text-[11px] font-medium"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      Utama
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveImage(idx)}
                    className="p-1 rounded text-red-500 hover:bg-red-500/10 transition-colors"
                    title="Hapus foto"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <input
            type="url"
            value={urlFallback}
            onChange={(e) => onUrlFallbackChange(e.target.value)}
            placeholder="Atau tempel URL gambar secara langsung (https://...)"
            className={INPUT_CLASS_NAME}
            style={INPUT_STYLE}
          />
          <button
            type="button"
            onClick={onAddImageUrlFallback}
            className="shrink-0 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors hover:opacity-85"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            Tambah URL
          </button>
        </div>
      </div>
    </SectionCard>
  )
}
