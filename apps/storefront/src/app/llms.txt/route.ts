import { storefrontServerApi } from "@/lib/api/server"
import { buildLlmsText } from "@/lib/seo/llms-text"
import { getIndexability } from "@/lib/seo/site"

export const dynamic = "force-dynamic"

const notFound = () => new Response("Not found", { status: 404 })

/** Fail closed: not indexable or any fetch error yields 404. */
export async function GET(): Promise<Response> {
  try {
    if (!(await getIndexability())) return notFound()
    const [shell, categories, location, articles, settings] = await Promise.all([
      storefrontServerApi.getCmsShell(),
      storefrontServerApi.getCategories(),
      storefrontServerApi.getStoreLocation(),
      storefrontServerApi.getCmsArticles(),
      storefrontServerApi.getStoreSettings(),
    ])
    const branding = shell.branding ?? settings.branding
    if (!branding) return notFound()
    const body = buildLlmsText({
      branding,
      contact: location.csCard,
      location,
      categories,
      articles: articles.items ?? [],
      infoLinks: [...(shell.footerServiceLinks ?? []), ...(shell.footerInfoLinks ?? [])],
    })
    return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } })
  } catch {
    return notFound()
  }
}
