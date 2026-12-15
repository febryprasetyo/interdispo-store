import Image from "next/image"
import { ImageOff } from "lucide-react"
import { canOptimizeImage } from "@/lib/media/image-optimization"

export interface ProductImageProps {
  src?: string | null
  alt: string
  className?: string
  sizes?: string
  priority?: boolean
}

/**
 * Foto produk dari CMS/Garage. Bila produk belum punya foto, tampil kotak netral
 * "Foto belum tersedia" — tidak pernah memakai foto contoh.
 */
export function ProductImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
  priority = false,
}: ProductImageProps) {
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
  return (
    <Image
      src={src}
      alt={alt}
      width={800}
      height={800}
      sizes={sizes}
      priority={priority}
      unoptimized={!canOptimizeImage(src)}
      className={className}
    />
  )
}
