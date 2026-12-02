/**
 * Converts the legacy CMS Markdown subset (## / ###, lists, > quotes, **bold**, *italic*, [link](href))
 * into HTML so older articles open in the WYSIWYG editor. Text is HTML-escaped first.
 */
const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function inline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) =>
      /^(\/(?!\/)|https?:\/\/)/i.test(href) ? `<a href="${href}">${label}</a>` : label
    )
}

const LIST = /^\s*(- |\d+\. )/

export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n")
  const out: string[] = []
  let i = 0
  while (i < lines.length) {
    const t = lines[i].trim()
    if (!t) {
      i++
    } else if (t.startsWith("### ")) {
      out.push(`<h3>${inline(t.slice(4))}</h3>`)
      i++
    } else if (t.startsWith("## ")) {
      out.push(`<h2>${inline(t.slice(3))}</h2>`)
      i++
    } else if (t.startsWith("> ")) {
      const q: string[] = []
      while (i < lines.length && lines[i].trim().startsWith("> ")) q.push(lines[i++].trim().slice(2))
      out.push(`<blockquote><p>${inline(q.join(" "))}</p></blockquote>`)
    } else if (LIST.test(lines[i])) {
      const ordered = /^\s*\d+\. /.test(lines[i])
      const items: string[] = []
      while (i < lines.length && LIST.test(lines[i])) items.push(`<li><p>${inline(lines[i++].replace(LIST, ""))}</p></li>`)
      out.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`)
    } else {
      const p: string[] = []
      while (i < lines.length && lines[i].trim() && !/^(#{2,3} |> )/.test(lines[i].trim()) && !LIST.test(lines[i])) p.push(lines[i++].trim())
      out.push(`<p>${inline(p.join(" "))}</p>`)
    }
  }
  return out.join("")
}
