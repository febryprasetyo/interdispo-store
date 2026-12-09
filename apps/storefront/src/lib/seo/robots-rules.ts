import type { MetadataRoute } from "next"
import { absoluteUrl } from "@/lib/seo/site"

export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "PerplexityBot",
  "Google-Extended",
  "Bingbot",
]

export const DISALLOWED_PATHS = [
  "/akun",
  "/checkout",
  "/masuk",
  "/daftar",
  "/lupa-sandi",
  "/reset-sandi",
  "/lacak-pesanan",
  "/api/",
  "/*?*q=",
  "/*?*sort=",
  "/*?*minPrice=",
  "/*?*maxPrice=",
  "/*?*izin=",
  "/*?*inStock=",
]

export function buildRobots(indexable: boolean): MetadataRoute.Robots {
  if (!indexable) {
    return { rules: [{ userAgent: "*", disallow: "/" }] }
  }
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOWED_PATHS },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: DISALLOWED_PATHS },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  }
}
