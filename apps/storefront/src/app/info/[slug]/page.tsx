import { cache } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { FileText } from "lucide-react"
import { Breadcrumb } from "@/components/ui"
import { storefrontServerApi } from "@/lib/api/server"
import { sanitizeArticleHtml } from "@/lib/cms/sanitize-article-html"
import { JsonLd } from "@/components/seo/JsonLd"
import { breadcrumbJsonLd } from "@/lib/seo/jsonld/content"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSeoShell } from "@/lib/seo/page-data"

export const dynamic = "force-dynamic"

type PageProps = { params: Promise<{ slug: string }> }

const getStaticPage = cache((slug: string) =>
  storefrontServerApi.getStaticPageBySlug(slug)
)

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const page = await getStaticPage(slug)
  if (!page) {
    return { title: "Halaman tidak ditemukan" }
  }
  const { branding } = await getSeoShell()
  const base = buildPageMetadata({
    title: page.seoTitle ?? page.title,
    description: page.seoDescription || undefined,
    path: `/info/${slug}`,
    siteName: branding.storeName,
    fallbackImage: branding.logoUrl || undefined,
  })
  return { ...base, title: page.seoTitle ? { absolute: page.seoTitle } : page.title }
}

export default async function StaticInfoPage({ params }: PageProps) {
  const { slug } = await params
  if (slug === "pengiriman-instan-cargo" || slug === "kebijakan-retur-garansi") {
    permanentRedirect("/info/kebijakan-pengiriman")
  }
  const page = await getStaticPage(slug)
  if (!page) notFound()

  const safeHtml = sanitizeArticleHtml(page.contentHtml || "")
  const crumbs = [{ label: "Beranda", href: "/" }, { label: page.title }]

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-4">
          <Breadcrumb items={crumbs} />
          <div>
            {page.badge ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#014EA2] mb-3">
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                {page.badge}
              </span>
            ) : null}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D] tracking-tight leading-tight">
              {page.title}
            </h1>
          </div>
        </div>
      </section>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div
            className="cms-article"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <Link
            href="/katalog"
            className="font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors"
          >
            ← Jelajahi Katalog Produk
          </Link>
          <Link
            href="/lokasi-toko"
            className="font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors"
          >
            Informasi Lokasi &amp; Layanan Pelanggan →
          </Link>
        </div>
      </article>
    </div>
  )
}
