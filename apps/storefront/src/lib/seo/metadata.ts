import type { Metadata } from "next"

export interface PageMetadataInput {
  title?: string
  description?: string
  path: string
  images?: string[]
  /** Used for og/twitter images when `images` is empty (e.g. CMS logo). */
  fallbackImage?: string
  type?: "website" | "article"
  siteName?: string
}

/**
 * Keys with no value are omitted entirely: Next's metadata merge iterates source keys,
 * so an explicit `undefined` would wipe the root layout's default title/description.
 */
export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const { title, description, path, images, fallbackImage, type = "website", siteName } = input
  const hasImages = Boolean(images?.length)
  const ogImages = hasImages ? images : fallbackImage ? [fallbackImage] : undefined
  const textFields = {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
  }
  return {
    ...textFields,
    alternates: { canonical: path },
    openGraph: {
      url: path,
      ...textFields,
      ...(ogImages ? { images: ogImages } : {}),
      type,
      locale: "id_ID",
      ...(siteName ? { siteName } : {}),
    },
    twitter: {
      card: hasImages ? "summary_large_image" : "summary",
      ...textFields,
      ...(ogImages ? { images: ogImages } : {}),
    },
  }
}
