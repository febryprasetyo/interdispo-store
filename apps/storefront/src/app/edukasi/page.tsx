import type { Metadata } from "next"
import { BookOpen } from "lucide-react"
import { ArticlesListClient } from "@/components/edukasi/ArticlesListClient"
import { Breadcrumb } from "@/components/ui"
import { storefrontServerApi } from "@/lib/api/server"
import { JsonLd } from "@/components/seo/JsonLd"
import { breadcrumbJsonLd } from "@/lib/seo/jsonld/content"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSeoShell } from "@/lib/seo/page-data"

export const dynamic = "force-dynamic"

const getEdukasiSettings = async () => (await getSeoShell()).storeSettings

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getEdukasiSettings()
  const edu = settings.edukasiSettings
  const base = buildPageMetadata({
    title: edu.seoTitle || edu.pageTitle,
    description: edu.seoDescription || undefined,
    path: "/edukasi",
    siteName: settings.branding.storeName,
    fallbackImage: settings.branding.logoUrl || undefined,
  })
  return { ...base, title: edu.seoTitle ? { absolute: edu.seoTitle } : edu.pageTitle }
}

export default async function EdukasiPage() {
  const [{ items, tags }, storeSettings] = await Promise.all([
    storefrontServerApi.getCmsArticles(),
    getEdukasiSettings(),
  ])
  const edu = storeSettings.edukasiSettings
  const crumbs = [{ label: "Beranda", href: "/" }, { label: edu.pageTitle }]

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-4">
          <Breadcrumb items={crumbs} />
          <div className="max-w-3xl">
            {edu.pageBadge ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#014EA2] mb-3">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                {edu.pageBadge}
              </span>
            ) : null}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D] tracking-tight">
              {edu.pageTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              {edu.pageDescription}
            </p>
          </div>
        </div>
      </section>
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ArticlesListClient articles={items} tags={tags} />
      </div>
    </div>
  )
}
