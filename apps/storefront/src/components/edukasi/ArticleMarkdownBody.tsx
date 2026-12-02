import Link from "next/link"
import { Fragment, type ReactNode } from "react"
import { isSafeHref } from "@/lib/cms/icon-map"

/**
 * Safe pure-React renderer for the CMS Markdown subset:
 * ## / ### headings, paragraphs, "- " and "1. " lists, "> " callouts,
 * **bold**, *italic*, and [label](href) links with scheme validation.
 * Never uses dangerouslySetInnerHTML, so raw HTML in content is shown as text.
 */
const INLINE_TOKEN = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\s]+\))/g

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let key = 0
  for (const match of text.matchAll(INLINE_TOKEN)) {
    const index = match.index ?? 0
    if (index > last) nodes.push(<Fragment key={key++}>{text.slice(last, index)}</Fragment>)
    const token = match[0]
    if (token.startsWith("**")) {
      nodes.push(<strong key={key++} className="font-bold text-[#01244D]">{token.slice(2, -2)}</strong>)
    } else if (token.startsWith("[")) {
      const label = token.slice(1, token.indexOf("]("))
      const href = token.slice(token.indexOf("](") + 2, -1)
      if (!isSafeHref(href)) {
        nodes.push(<Fragment key={key++}>{label}</Fragment>)
      } else if (href.startsWith("/")) {
        nodes.push(
          <Link key={key++} href={href} className="font-semibold text-[#014EA2] underline underline-offset-2 hover:text-[#01244D]">
            {label}
          </Link>
        )
      } else {
        nodes.push(
          <a key={key++} href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-[#014EA2] underline underline-offset-2">
            {label}
          </a>
        )
      }
    } else {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>)
    }
    last = index + token.length
  }
  if (last < text.length) nodes.push(<Fragment key={key++}>{text.slice(last)}</Fragment>)
  return nodes
}

const LIST_ITEM = /^(\s*)(- |\d+\. )/

export function ArticleMarkdownBody({ markdown }: { markdown: string }) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n")
  const blocks: ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()
    if (!trimmed) {
      i++
      continue
    }
    if (trimmed.startsWith("### ")) {
      blocks.push(<h3 key={i} className="text-lg font-bold text-[#01244D] mt-6">{renderInline(trimmed.slice(4))}</h3>)
      i++
    } else if (trimmed.startsWith("## ")) {
      blocks.push(<h2 key={i} className="text-xl font-bold text-[#01244D] mt-8">{renderInline(trimmed.slice(3))}</h2>)
      i++
    } else if (trimmed.startsWith("> ")) {
      const quote: string[] = []
      while (i < lines.length && lines[i].trim().startsWith("> ")) quote.push(lines[i++].trim().slice(2))
      blocks.push(
        <blockquote key={`q${i}`} className="border-l-4 border-[#014EA2] bg-[#EEF5FC] rounded-r-xl px-4 py-3 text-sm text-[#01244D] leading-relaxed">
          {renderInline(quote.join(" "))}
        </blockquote>
      )
    } else if (LIST_ITEM.test(line)) {
      const ordered = /^\s*\d+\. /.test(line)
      const items: string[] = []
      while (i < lines.length && LIST_ITEM.test(lines[i])) items.push(lines[i++].replace(LIST_ITEM, ""))
      const ListTag = ordered ? "ol" : "ul"
      blocks.push(
        <ListTag key={`l${i}`} className={`${ordered ? "list-decimal" : "list-disc"} pl-6 space-y-1.5 text-[15px] text-slate-700 leading-relaxed`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ListTag>
      )
    } else {
      const para: string[] = []
      while (i < lines.length && lines[i].trim() && !/^(#{2,3} |> )/.test(lines[i].trim()) && !LIST_ITEM.test(lines[i])) {
        para.push(lines[i++].trim())
      }
      blocks.push(
        <p key={`p${i}`} className="text-[15px] text-slate-700 leading-relaxed">
          {renderInline(para.join(" "))}
        </p>
      )
    }
  }

  return <div className="space-y-4">{blocks}</div>
}
