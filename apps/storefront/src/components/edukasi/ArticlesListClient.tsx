"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import type { CmsArticleRecord } from "@/lib/api/types"
import { EmptyStateCard } from "@/components/ui"
import { ArticleCard } from "./ArticleCard"

export function ArticlesListClient({ articles, tags }: { articles: CmsArticleRecord[]; tags: string[] }) {
  const [query, setQuery] = useState("")
  const [activeTag, setActiveTag] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return articles.filter(
      (a) => (!activeTag || a.tag === activeTag) && (!q || `${a.title} ${a.excerpt}`.toLowerCase().includes(q))
    )
  }, [articles, query, activeTag])

  const chip = (active: boolean) =>
    `px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
      active ? "bg-[#014EA2] border-[#014EA2] text-white" : "bg-white border-slate-200 text-slate-700 hover:border-[#014EA2]"
    }`

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <label className="relative flex-1 max-w-xl">
          <span className="sr-only">Cari artikel</span>
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari artikel kesehatan..."
            className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#014EA2]"
          />
        </label>
        {tags.length > 1 ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter topik">
            <button type="button" className={chip(activeTag === null)} onClick={() => setActiveTag(null)}>
              Semua Topik
            </button>
            {tags.map((tag) => (
              <button key={tag} type="button" className={chip(activeTag === tag)} onClick={() => setActiveTag(tag)}>
                {tag}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyStateCard
          title="Artikel tidak ditemukan"
          description="Coba kata kunci lain atau tampilkan semua topik."
          actions={
            <button
              type="button"
              onClick={() => {
                setQuery("")
                setActiveTag(null)
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#014EA2] text-white text-sm font-semibold hover:bg-[#01244D]"
            >
              Tampilkan Semua Artikel
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((a) => (
            <ArticleCard key={a.id} article={a} />
          ))}
        </div>
      )}
    </div>
  )
}
