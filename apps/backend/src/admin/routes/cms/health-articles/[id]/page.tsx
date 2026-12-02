import { useParams } from "react-router-dom"
import "../../../../styles/interdispo-admin.css"
import { ArticleEditorPage } from "../../../../components/cms/health-articles/article-editor-page"

export default function CmsEditArticlePage() {
  const params = useParams<{ id?: string }>()
  const fallbackId = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() : undefined
  const articleId = params.id || fallbackId
  // key forces a fresh editor state when switching between articles
  return <ArticleEditorPage key={articleId} articleId={articleId} />
}
