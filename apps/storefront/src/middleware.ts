import { NextResponse, type NextRequest } from "next/server"
import { legacyCatalogRedirect } from "@/lib/seo/category-href"
import {
  buildStorefrontCsp,
  CSP_NONCE_HEADER,
  generateCspNonce,
} from "@/lib/security/csp"

/**
 * Legacy `/katalog?kategori=x&...` -> 308 `/katalog/x?...`, plus per-request
 * CSP nonce injection for all HTML storefront routes.
 */
export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/katalog") {
    const params = Object.fromEntries(
      [...request.nextUrl.searchParams.keys()].map((key) => [
        key,
        request.nextUrl.searchParams.getAll(key),
      ])
    )
    const target = legacyCatalogRedirect(params)
    if (target) {
      return NextResponse.redirect(new URL(target, request.url), 308)
    }
  }

  const nonce = generateCspNonce()
  const csp = buildStorefrontCsp(nonce, {
    isDev: process.env.NODE_ENV !== "production",
  })

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(CSP_NONCE_HEADER, nonce)
  requestHeaders.set("Content-Security-Policy", csp)

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  })
  response.headers.set("Content-Security-Policy", csp)
  response.headers.set(CSP_NONCE_HEADER, nonce)
  return response
}

export const config = {
  matcher: [
    "/((?!api/|_next/static/|_next/image|icons/|favicon\\.ico|robots\\.txt|sitemap\\.xml|llms\\.txt).*)",
  ],
}
