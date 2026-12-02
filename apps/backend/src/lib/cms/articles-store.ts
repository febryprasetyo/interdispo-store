import crypto from "crypto"
import type {
  CmsArticleRecord,
  CmsArticleStatus,
  CmsArticleUpsertPayload,
  CmsOverviewResponse,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { ensureCmsSeeded } from "./sections-store"

export class CmsStoreError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "CmsStoreError"
    this.status = status
    this.code = code
  }
}

interface ArticleRow {
  id: string
  slug: string
  title: string
  tag: string
  tag_color: string
  cover_image: string
  excerpt: string
  content_markdown: string
  content_html: string | null
  read_time_minutes: number
  external_href: string | null
  related_product_ids: unknown
  status: CmsArticleStatus
  is_featured: boolean
  sort_order: number
  published_at: Date | string | null
  author_name: string
  seo_title: string | null
  seo_description: string | null
  created_at: Date | string
  updated_at: Date | string
}

const iso = (v: Date | string | null): string | null =>
  v === null ? null : v instanceof Date ? v.toISOString() : new Date(v).toISOString()

export function mapArticleRow(row: ArticleRow): CmsArticleRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tag: row.tag,
    tagColor: row.tag_color,
    coverImage: row.cover_image,
    excerpt: row.excerpt,
    contentMarkdown: row.content_markdown,
    contentHtml: row.content_html ?? "",
    readTimeMinutes: row.read_time_minutes,
    externalHref: row.external_href,
    relatedProductIds: Array.isArray(row.related_product_ids) ? (row.related_product_ids as string[]) : [],
    status: row.status,
    isFeatured: row.is_featured,
    sortOrder: row.sort_order,
    publishedAt: iso(row.published_at),
    authorName: row.author_name,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    createdAt: iso(row.created_at) ?? "",
    updatedAt: iso(row.updated_at) ?? "",
  }
}

export interface ArticleListFilter {
  status?: CmsArticleStatus
  tag?: string
  q?: string
  featured?: boolean
  excludeId?: string
  limit?: number
  offset?: number
}

export async function listCmsArticles(
  filter: ArticleListFilter = {}
): Promise<{ items: CmsArticleRecord[]; count: number }> {
  await ensureCmsSeeded()
  const where: string[] = []
  const params: unknown[] = []
  const add = (sql: string, value: unknown) => {
    params.push(value)
    where.push(sql.split("?").join(`$${params.length}`))
  }
  if (filter.status) add("status = ?", filter.status)
  if (filter.tag) add("tag = ?", filter.tag)
  if (typeof filter.featured === "boolean") add("is_featured = ?", filter.featured)
  if (filter.excludeId) add("id <> ?", filter.excludeId)
  if (filter.q) add("(title ILIKE ? OR excerpt ILIKE ?)", `%${filter.q}%`)

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : ""
  const limit = Math.min(Math.max(filter.limit ?? 50, 1), 100)
  const offset = Math.max(filter.offset ?? 0, 0)

  const pool = getPgPool()
  const [rows, count] = await Promise.all([
    pool.query<ArticleRow>(
      `SELECT * FROM interdispo_cms_articles ${whereSql}
       ORDER BY is_featured DESC, sort_order ASC, published_at DESC NULLS LAST, created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    ),
    pool.query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM interdispo_cms_articles ${whereSql}`, params),
  ])
  return { items: rows.rows.map(mapArticleRow), count: Number(count.rows[0]?.count ?? 0) }
}

export async function getDistinctTags(status?: CmsArticleStatus): Promise<string[]> {
  await ensureCmsSeeded()
  const res = await getPgPool().query<{ tag: string }>(
    status
      ? "SELECT DISTINCT tag FROM interdispo_cms_articles WHERE status = $1 ORDER BY tag"
      : "SELECT DISTINCT tag FROM interdispo_cms_articles ORDER BY tag",
    status ? [status] : []
  )
  return res.rows.map((r) => r.tag)
}

export async function getCmsArticleById(id: string): Promise<CmsArticleRecord | null> {
  await ensureCmsSeeded()
  const res = await getPgPool().query<ArticleRow>("SELECT * FROM interdispo_cms_articles WHERE id = $1", [id])
  return res.rows[0] ? mapArticleRow(res.rows[0]) : null
}

export async function getPublishedArticleBySlug(slug: string): Promise<CmsArticleRecord | null> {
  await ensureCmsSeeded()
  const res = await getPgPool().query<ArticleRow>(
    "SELECT * FROM interdispo_cms_articles WHERE slug = $1 AND status = 'published'",
    [slug]
  )
  return res.rows[0] ? mapArticleRow(res.rows[0]) : null
}

const COLUMN_MAP: Record<keyof CmsArticleUpsertPayload, string> = {
  slug: "slug",
  title: "title",
  tag: "tag",
  tagColor: "tag_color",
  coverImage: "cover_image",
  excerpt: "excerpt",
  contentMarkdown: "content_markdown",
  contentHtml: "content_html",
  readTimeMinutes: "read_time_minutes",
  externalHref: "external_href",
  relatedProductIds: "related_product_ids",
  status: "status",
  isFeatured: "is_featured",
  sortOrder: "sort_order",
  publishedAt: "published_at",
  authorName: "author_name",
  seoTitle: "seo_title",
  seoDescription: "seo_description",
}

function toDbValue(key: keyof CmsArticleUpsertPayload, value: unknown): unknown {
  if (key === "relatedProductIds") return JSON.stringify(value ?? [])
  if (key === "contentHtml" || key === "contentMarkdown") return value ?? ""
  return value ?? null
}

function rethrowSlugConflict(err: unknown): never {
  if ((err as { code?: string })?.code === "23505") {
    throw new CmsStoreError(409, "SLUG_CONFLICT", "Slug artikel sudah dipakai artikel lain")
  }
  throw err
}

/** Ensures published articles always carry a publish timestamp. */
function withPublishDate<T extends Partial<CmsArticleUpsertPayload>>(payload: T, current?: CmsArticleRecord | null): T {
  const status = payload.status ?? current?.status
  const publishedAt = payload.publishedAt !== undefined ? payload.publishedAt : current?.publishedAt
  if (status === "published" && !publishedAt) return { ...payload, publishedAt: new Date().toISOString() }
  return payload
}

export async function createCmsArticle(payload: CmsArticleUpsertPayload): Promise<CmsArticleRecord> {
  await ensureCmsSeeded()
  const data = withPublishDate(payload)
  const keys = Object.keys(COLUMN_MAP) as Array<keyof CmsArticleUpsertPayload>
  const cols = ["id", ...keys.map((k) => COLUMN_MAP[k])]
  const values = [
    `cmsart_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
    ...keys.map((k) => toDbValue(k, data[k])),
  ]
  const placeholders = cols.map((c, i) => (c === "related_product_ids" ? `$${i + 1}::jsonb` : `$${i + 1}`))
  try {
    const res = await getPgPool().query<ArticleRow>(
      `INSERT INTO interdispo_cms_articles (${cols.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING *`,
      values
    )
    return mapArticleRow(res.rows[0])
  } catch (err) {
    rethrowSlugConflict(err)
  }
}

export async function updateCmsArticle(
  id: string,
  patch: Partial<CmsArticleUpsertPayload>
): Promise<CmsArticleRecord | null> {
  const current = await getCmsArticleById(id)
  if (!current) return null
  const data = withPublishDate(patch, current)
  const keys = (Object.keys(data) as Array<keyof CmsArticleUpsertPayload>).filter((k) => k in COLUMN_MAP)
  if (keys.length === 0) return current
  const sets = keys.map((k, i) => `${COLUMN_MAP[k]} = $${i + 2}${k === "relatedProductIds" ? "::jsonb" : ""}`)
  try {
    const res = await getPgPool().query<ArticleRow>(
      `UPDATE interdispo_cms_articles SET ${sets.join(", ")}, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id, ...keys.map((k) => toDbValue(k, data[k]))]
    )
    return res.rows[0] ? mapArticleRow(res.rows[0]) : null
  } catch (err) {
    rethrowSlugConflict(err)
  }
}

export async function deleteCmsArticle(id: string): Promise<boolean> {
  await ensureCmsSeeded()
  const res = await getPgPool().query("DELETE FROM interdispo_cms_articles WHERE id = $1", [id])
  return (res.rowCount ?? 0) > 0
}

export async function getArticleCounts(): Promise<CmsOverviewResponse["articles"]> {
  await ensureCmsSeeded()
  const res = await getPgPool().query<{ total: string; published: string; draft: string; featured: string }>(
    `SELECT COUNT(*)::text AS total,
            COUNT(*) FILTER (WHERE status = 'published')::text AS published,
            COUNT(*) FILTER (WHERE status = 'draft')::text AS draft,
            COUNT(*) FILTER (WHERE is_featured AND status = 'published')::text AS featured
       FROM interdispo_cms_articles`
  )
  const r = res.rows[0]
  return {
    total: Number(r?.total ?? 0),
    published: Number(r?.published ?? 0),
    draft: Number(r?.draft ?? 0),
    featured: Number(r?.featured ?? 0),
  }
}
