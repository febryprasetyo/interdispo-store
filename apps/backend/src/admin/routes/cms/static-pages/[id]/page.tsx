import { useParams } from "react-router-dom"
import "../../../../styles/interdispo-admin.css"
import { StaticPageEditorPage } from "../../../../components/cms/static-pages/static-page-editor-page"

export default function CmsEditStaticPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() : undefined
  const pageId = params.id || fallbackId
  return <StaticPageEditorPage key={pageId} pageId={pageId} />
}
