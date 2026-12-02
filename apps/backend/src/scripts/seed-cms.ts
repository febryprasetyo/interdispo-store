import crypto from "crypto"
import * as dotenv from "dotenv"
import type { Pool, PoolClient } from "pg"
import { getPgPool } from "../lib/db"
import { CMS_SCHEMA_SQL } from "../lib/cms/schema"
import { CMS_SECTION_KEYS, DEFAULT_CMS_ARTICLES, DEFAULT_CMS_SECTIONS } from "../lib/cms/defaults"

dotenv.config()

export interface CmsSeedResult {
  sectionsInserted: number
  articlesInserted: number
}

/**
 * Idempotently provisions CMS tables and inserts baseline sections & articles.
 * Existing rows are never overwritten (`ON CONFLICT DO NOTHING`).
 */
export async function seedCmsData(pool: Pool | PoolClient): Promise<CmsSeedResult> {
  await pool.query(CMS_SCHEMA_SQL)

  let sectionsInserted = 0
  for (const key of CMS_SECTION_KEYS) {
    const res = await pool.query(
      `INSERT INTO interdispo_cms_sections (section_key, payload, updated_by)
       VALUES ($1, $2::jsonb, 'system-seed')
       ON CONFLICT (section_key) DO NOTHING`,
      [key, JSON.stringify(DEFAULT_CMS_SECTIONS[key])]
    )
    sectionsInserted += res.rowCount ?? 0
  }

  let articlesInserted = 0
  for (const article of DEFAULT_CMS_ARTICLES) {
    const res = await pool.query(
      `INSERT INTO interdispo_cms_articles (
         id, slug, title, tag, tag_color, cover_image, excerpt, content_markdown,
         read_time_minutes, external_href, related_product_ids, status, is_featured,
         sort_order, published_at, author_name, seo_title, seo_description
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16,$17,$18)
       ON CONFLICT (slug) DO NOTHING`,
      [
        `cmsart_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
        article.slug,
        article.title,
        article.tag,
        article.tagColor,
        article.coverImage,
        article.excerpt,
        article.contentMarkdown,
        article.readTimeMinutes,
        article.externalHref ?? null,
        JSON.stringify(article.relatedProductIds),
        article.status,
        article.isFeatured,
        article.sortOrder,
        article.publishedAt ?? null,
        article.authorName,
        article.seoTitle ?? null,
        article.seoDescription ?? null,
      ]
    )
    articlesInserted += res.rowCount ?? 0
  }

  return { sectionsInserted, articlesInserted }
}

async function main() {
  const pool = getPgPool()
  try {
    const result = await seedCmsData(pool)
    console.log(
      `Storefront CMS seed done: ${result.sectionsInserted} section(s), ${result.articlesInserted} article(s) inserted.`
    )
  } catch (err) {
    console.error("Failed to seed Storefront CMS:", err)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}

if (require.main === module) {
  void main()
}
