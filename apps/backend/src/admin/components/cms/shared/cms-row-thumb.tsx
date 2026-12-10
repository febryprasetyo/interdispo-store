export interface CmsRowThumbProps {
  /** `wide` is 40x20 (banners), `square` is 28x28 (logos, badges). */
  variant: "wide" | "square"
  src: string
  alt: string
}

/** Leading thumbnail for CMS list rows; shows a neutral placeholder when the trimmed `src` is empty. */
export function CmsRowThumb({ variant, src, alt }: CmsRowThumbProps) {
  const url = src.trim()
  const wide = variant === "wide"
  return (
    <span
      className={`flex items-center justify-center overflow-hidden ${wide ? "h-5 w-10 rounded-sm" : "h-7 w-7 rounded-md"}`}
      style={{ backgroundColor: "var(--id-surface-muted)", border: "1px solid var(--id-border)" }}
    >
      {url ? (
        <img src={url} alt={alt} className={wide ? "h-full w-full object-cover" : "h-full w-full object-contain p-0.5"} />
      ) : null}
    </span>
  )
}
