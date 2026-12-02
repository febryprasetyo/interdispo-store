-- Storefront CMS structured section storage (7 section keys)
-- Keep in sync with apps/backend/src/lib/cms/schema.ts (used for lazy auto-provisioning)
CREATE TABLE IF NOT EXISTS interdispo_cms_sections (
  section_key TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Health education & news articles
CREATE TABLE IF NOT EXISTS interdispo_cms_articles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  tag TEXT NOT NULL,
  tag_color TEXT NOT NULL DEFAULT '#014EA2',
  cover_image TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  read_time_minutes INT NOT NULL DEFAULT 3,
  external_href TEXT,
  related_product_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  author_name TEXT NOT NULL DEFAULT 'Tim Klinis Interdispo',
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cms_articles_pub_featured
  ON interdispo_cms_articles (status, is_featured, sort_order ASC, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_cms_articles_tag_status
  ON interdispo_cms_articles (tag, status);
