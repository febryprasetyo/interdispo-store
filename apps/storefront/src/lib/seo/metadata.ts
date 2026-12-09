import type { Metadata } from "next"

export interface PageMetadataInput {
  title?: string
  description?: string
  path: string
  images?: string[]
  type?: "website" | "article"
  siteName?: string
}

export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const { title, description, path, images, type = "website", siteName } = input
  const hasImages = Boolean(images?.length)
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      url: path,
      title,
      description,
      images: hasImages ? images : undefined,
      type,
      locale: "id_ID",
      siteName,
    },
    twitter: {
      card: hasImages ? "summary_large_image" : "summary",
      title,
      description,
      images: hasImages ? images : undefined,
    },
  }
}
