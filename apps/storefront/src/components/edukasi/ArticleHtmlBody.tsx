import { sanitizeArticleHtml } from "@/lib/cms/sanitize-article-html"

/** Renders WYSIWYG article HTML after server-side allowlist sanitization. */
export function ArticleHtmlBody({ html }: { html: string }) {
  return <div className="cms-article" dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(html) }} />
}
