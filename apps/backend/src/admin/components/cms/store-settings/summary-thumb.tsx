/** 28 px leading thumbnail for list rows; shows a neutral placeholder when there is no image. */
export function SummaryThumb({ url }: { url: string }) {
  return (
    <span
      className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-md"
      style={{ backgroundColor: "var(--id-surface-muted)", border: "1px solid var(--id-border)" }}
    >
      {url ? <img src={url} alt="" className="h-full w-full object-contain p-0.5" /> : null}
    </span>
  )
}
