import { NextResponse, type NextRequest } from "next/server"
import { legacyCatalogRedirect } from "@/lib/seo/category-href"

/**
 * Legacy `/katalog?kategori=x&...` → 308 `/katalog/x?...`. Done here because the page
 * streams under the root loading boundary, so a page-level redirect could only be a
 * 200 + meta refresh instead of a real HTTP 308.
 */
export function middleware(request: NextRequest) {
  const params = Object.fromEntries(
    [...request.nextUrl.searchParams.keys()].map((key) => [key, request.nextUrl.searchParams.getAll(key)])
  )
  const target = legacyCatalogRedirect(params)
  if (!target) return NextResponse.next()
  return NextResponse.redirect(new URL(target, request.url), 308)
}

export const config = { matcher: "/katalog" }
