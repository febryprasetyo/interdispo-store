export interface JsonLdProps {
  data: object | object[] | null
}

/** Server component emitting JSON-LD; `<` is escaped so field text can never close the script tag. */
export function JsonLd({ data }: JsonLdProps) {
  if (!data) return null
  const json = JSON.stringify(data).replace(/</g, "\\u003c")
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
