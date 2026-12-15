import { cache } from "react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { Clock, UserRound } from "lucide-react"
import { ArticleCard } from "@/components/edukasi/ArticleCard"
import { ArticleHtmlBody } from "@/components/edukasi/ArticleHtmlBody"
import { ArticleMarkdownBody } from "@/components/edukasi/ArticleMarkdownBody"
import { ProductCard } from "@/components/product/ProductCard"
import { Breadcrumb, MobileSnapRail } from "@/components/ui"
import { storefrontServerApi } from "@/lib/api/server"
import { formatArticleDate } from "@/lib/cms/article-format"
import { canOptimizeImage } from "@/lib/media/image-optimization"
import { JsonLd } from "@/components/seo/JsonLd"
import { articleJsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld/content"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSeoShell } from "@/lib/seo/page-data"

export const dynamic = "force-dynamic"

type PageProps = { params: Promise<{ slug: string }> }

const getArticle = cache((slug: string) => storefrontServerApi.getCmsArticleBySlug(slug))

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const detail = await getArticle(slug)
  if (!detail) return { title: "Artikel tidak ditemukan" }
  const { article } = detail
  const { branding } = await getSeoShell()
  const title = article.seoTitle ?? article.title
  const base = buildPageMetadata({
    title,
    description: article.seoDescription ?? article.excerpt,
    path: `/edukasi/${slug}`,
    images: article.coverImage ? [article.coverImage] : [],
    type: "article",
    siteName: branding.storeName,
    fallbackImage: branding.logoUrl || undefined,
  })
  return {
    ...base,
    title: article.seoTitle ? { absolute: article.seoTitle } : article.title,
    openGraph: { ...base.openGraph, type: "article", publishedTime: article.publishedAt ?? undefined },
  }
}

export default async function ArticleDetailPage({ params }: PageProps) {
  const { slug } = await params
  const [detail, { branding }] = await Promise.all([getArticle(slug), getSeoShell()])
  if (!detail) notFound()
  const { article, relatedProducts, relatedArticles } = detail
  const date = formatArticleDate(article.publishedAt)
  const crumbs = [{ label: "Beranda", href: "/" }, { label: "Berita & Edukasi", href: "/edukasi" }, { label: article.title }]

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      <JsonLd data={[articleJsonLd(article, branding.storeName), breadcrumbJsonLd(crumbs)]} />
      <div className="hidden sm:block max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <Breadcrumb items={crumbs} />
      </div>

      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-8 sm:py-8 space-y-6">
        <header className="space-y-3">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white" style={{ backgroundColor: article.tagColor }}>
            {article.tag}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D] tracking-tight leading-tight">{article.title}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="w-3.5 h-3.5" aria-hidden="true" />
              {article.authorName}
            </span>
            {date ? <time dateTime={article.publishedAt ?? undefined}>{date}</time> : null}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {article.readTimeMinutes} menit baca
            </span>
          </div>
        </header>

        <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#EEF5FC] border border-slate-200">
          <Image
            src={article.coverImage}
            alt={article.title}
            fill
            unoptimized={!canOptimizeImage(article.coverImage)}
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>

        <p className="text-base text-slate-600 leading-relaxed font-medium">{article.excerpt}</p>
        {article.contentHtml?.trim() ? (
          <ArticleHtmlBody html={article.contentHtml} />
        ) : (
          <ArticleMarkdownBody markdown={article.contentMarkdown} />
        )}
      </article>

      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {relatedProducts.length > 0 ? (
          <section aria-labelledby="related-products-heading" className="space-y-4">
            <h2 id="related-products-heading" className="text-lg font-bold text-[#0F172A]">
              Produk Medis Terkait
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        {relatedArticles.length > 0 ? (
          <section aria-labelledby="related-articles-heading" className="space-y-4">
            <h2 id="related-articles-heading" className="text-lg font-bold text-[#0F172A]">
              Artikel Terkait Lainnya
            </h2>
            <MobileSnapRail label="Artikel Terkait Lainnya">
              {relatedArticles.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </MobileSnapRail>
          </section>
        ) : null}
      </div>
    </div>
  )
}
