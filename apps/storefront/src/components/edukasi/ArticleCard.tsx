import Image from "next/image"
import Link from "next/link"
import type { CmsArticleRecord } from "@/lib/api/types"
import { formatArticleDate } from "@/lib/cms/article-format"
import { canOptimizeImage } from "@/lib/media/image-optimization"

export function ArticleCard({ article }: { article: CmsArticleRecord }) {
  const href = article.externalHref || `/edukasi/${article.slug}`
  const date = formatArticleDate(article.publishedAt)
  return (
    <Link
      href={href}
      className="bg-white border border-[#E2E8F0] hover:border-[#014EA2]/50 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
    >
      <div>
        <div className="relative aspect-[16/9] overflow-hidden bg-[#EEF5FC]">
          <Image
            src={article.coverImage}
            alt={article.title}
            fill
            unoptimized={!canOptimizeImage(article.coverImage)}
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
          />
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white" style={{ backgroundColor: article.tagColor }}>
            {article.tag}
          </span>
        </div>
        <div className="p-4 space-y-1.5">
          <div className="text-[11px] text-[#64748B]">
            {date ? `${date} • ` : ""}
            {article.readTimeMinutes} menit baca
          </div>
          <h3 className="text-sm font-bold text-[#0F172A] leading-snug">{article.title}</h3>
          <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">{article.excerpt}</p>
        </div>
      </div>
      <div className="px-4 pb-4 text-xs font-bold text-[#048987]">Baca Selengkapnya &rarr;</div>
    </Link>
  )
}
