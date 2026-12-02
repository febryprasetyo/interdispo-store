import crypto from "crypto"
import type {
  StaticPageRecord,
  StaticPageStatus,
  StaticPageUpsertPayload,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { CmsStoreError } from "./articles-store"
import { DEFAULT_STATIC_PAGES } from "./unification-defaults"

const STATIC_PAGES_SCHEMA_SQL = `CREATE TABLE IF NOT EXISTS interdispo_static_pages (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  badge TEXT,
  content_html TEXT NOT NULL DEFAULT '',
  seo_title TEXT,
  seo_description TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_static_pages_status_slug
  ON interdispo_static_pages (status, slug);`

interface StaticPageRow {
  id: string
  slug: string
  title: string
  badge: string | null
  content_html: string
  seo_title: string | null
  seo_description: string | null
  status: StaticPageStatus
  updated_by: string | null
  created_at: Date | string
  updated_at: Date | string
}

let staticPagesSeedPromise: Promise<void> | null = null

const toIso = (v: Date | string): string =>
  v instanceof Date ? v.toISOString() : new Date(v).toISOString()

export function mapStaticPageRow(row: StaticPageRow): StaticPageRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    badge: row.badge,
    contentHtml: row.content_html ?? "",
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    status: row.status,
    updatedBy: row.updated_by,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  }
}

/** Lazily ensures `interdispo_static_pages` exists and seeds default policy pages once per process. */
export function ensureStaticPagesSeeded(): Promise<void> {
  if (!staticPagesSeedPromise) {
    staticPagesSeedPromise = (async () => {
      const pool = getPgPool()
      await pool.query(STATIC_PAGES_SCHEMA_SQL)
      for (const page of DEFAULT_STATIC_PAGES) {
        await pool.query(
          `INSERT INTO interdispo_static_pages (
             id, slug, title, badge, content_html, seo_title, seo_description, status, updated_by
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'system-seed')
           ON CONFLICT (slug) DO NOTHING`,
          [
            `cmspage_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
            page.slug,
            page.title,
            page.badge ?? null,
            page.contentHtml,
            page.seoTitle ?? null,
            page.seoDescription ?? null,
            page.status,
          ]
        )
      }
    })().catch((err) => {
      staticPagesSeedPromise = null
      throw err
    })
  }
  return staticPagesSeedPromise
}

export interface StaticPageListFilter {
  status?: StaticPageStatus
  q?: string
  limit?: number
  offset?: number
}

export async function listStaticPages(
  filter: StaticPageListFilter = {}
): Promise<{ items: StaticPageRecord[]; count: number }> {
  await ensureStaticPagesSeeded()
  const where: string[] = []
  const params: unknown[] = []
  const add = (sql: string, value: unknown) => {
    params.push(value)
    where.push(sql.split("?").join(`$${params.length}`))
  }
  if (filter.status) add("status = ?", filter.status)
  if (filter.q) add("(title ILIKE ? OR slug ILIKE ?)", `%${filter.q}%`)

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : ""
  const limit = Math.min(Math.max(filter.limit ?? 100, 1), 200)
  const offset = Math.max(filter.offset ?? 0, 0)

  const pool = getPgPool()
  const [rows, count] = await Promise.all([
    pool.query<StaticPageRow>(
      `SELECT * FROM interdispo_static_pages ${whereSql}
       ORDER BY created_at ASC, title ASC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    ),
    pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM interdispo_static_pages ${whereSql}`,
      params
    ),
  ])

  return {
    items: rows.rows.map(mapStaticPageRow),
    count: Number(count.rows[0]?.count ?? 0),
  }
}

export async function getStaticPageById(id: string): Promise<StaticPageRecord | null> {
  await ensureStaticPagesSeeded()
  const res = await getPgPool().query<StaticPageRow>(
    "SELECT * FROM interdispo_static_pages WHERE id = $1",
    [id]
  )
  return res.rows[0] ? mapStaticPageRow(res.rows[0]) : null
}

export async function getPublishedStaticPageBySlug(slug: string): Promise<StaticPageRecord | null> {
  await ensureStaticPagesSeeded()
  const res = await getPgPool().query<StaticPageRow>(
    "SELECT * FROM interdispo_static_pages WHERE slug = $1 AND status = 'published'",
    [slug]
  )
  return res.rows[0] ? mapStaticPageRow(res.rows[0]) : null
}

function rethrowSlugConflict(err: unknown): never {
  if ((err as { code?: string })?.code === "23505") {
    throw new CmsStoreError(409, "SLUG_CONFLICT", "Slug halaman statis sudah dipakai halaman lain")
  }
  throw err
}

export async function createStaticPage(
  payload: StaticPageUpsertPayload,
  actorEmail: string | null
): Promise<StaticPageRecord> {
  await ensureStaticPagesSeeded()
  const id = `cmspage_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`
  try {
    const res = await getPgPool().query<StaticPageRow>(
      `INSERT INTO interdispo_static_pages (
         id, slug, title, badge, content_html, seo_title, seo_description, status, updated_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        id,
        payload.slug,
        payload.title,
        payload.badge ?? null,
        payload.contentHtml,
        payload.seoTitle ?? null,
        payload.seoDescription ?? null,
        payload.status,
        actorEmail,
      ]
    )
    return mapStaticPageRow(res.rows[0])
  } catch (err) {
    rethrowSlugConflict(err)
  }
}

const STATIC_PAGE_COLUMNS: Record<keyof StaticPageUpsertPayload, string> = {
  slug: "slug",
  title: "title",
  badge: "badge",
  contentHtml: "content_html",
  seoTitle: "seo_title",
  seoDescription: "seo_description",
  status: "status",
}

export async function updateStaticPage(
  id: string,
  patch: Partial<StaticPageUpsertPayload>,
  actorEmail: string | null
): Promise<StaticPageRecord | null> {
  const current = await getStaticPageById(id)
  if (!current) return null

  const keys = (Object.keys(patch) as Array<keyof StaticPageUpsertPayload>).filter(
    (k) => patch[k] !== undefined && k in STATIC_PAGE_COLUMNS
  )
  if (keys.length === 0) return current

  const params: unknown[] = [id]
  const sets = keys.map((k) => {
    params.push(k === "contentHtml" ? patch[k] ?? "" : patch[k] ?? null)
    return `${STATIC_PAGE_COLUMNS[k]} = $${params.length}`
  })
  params.push(actorEmail)
  sets.push(`updated_by = $${params.length}`)

  try {
    const res = await getPgPool().query<StaticPageRow>(
      `UPDATE interdispo_static_pages SET ${sets.join(", ")}, updated_at = NOW() WHERE id = $1 RETURNING *`,
      params
    )
    return res.rows[0] ? mapStaticPageRow(res.rows[0]) : null
  } catch (err) {
    rethrowSlugConflict(err)
  }
}

export async function deleteStaticPage(id: string): Promise<boolean> {
  await ensureStaticPagesSeeded()
  const res = await getPgPool().query("DELETE FROM interdispo_static_pages WHERE id = $1", [id])
  return (res.rowCount ?? 0) > 0
}
