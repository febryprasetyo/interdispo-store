-- Rich text (WYSIWYG) article body. content_markdown stays as legacy fallback.
-- Keep in sync with apps/backend/src/lib/cms/schema.ts
ALTER TABLE interdispo_cms_articles
  ADD COLUMN IF NOT EXISTS content_html TEXT NOT NULL DEFAULT '';
