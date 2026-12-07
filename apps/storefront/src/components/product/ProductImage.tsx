import { ImageOff } from "lucide-react"

export interface ProductImageProps {
  src?: string | null
  alt: string
  className?: string
}

/**
 * Foto produk dari CMS/Garage. Bila produk belum punya foto, tampil kotak netral
 * "Foto belum tersedia" — tidak pernah memakai foto contoh.
 */
export function ProductImage({ src, alt, className = "" }: ProductImageProps) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={`${alt} — foto belum tersedia`}
        className={`flex flex-col items-center justify-center gap-1 text-slate-400 ${className}`}
      >
        <ImageOff className="h-6 w-6" aria-hidden="true" />
        <span className="text-[10px] font-medium">Foto belum tersedia</span>
      </div>
    )
  }
  return <img src={src} alt={alt} className={className} />
}
